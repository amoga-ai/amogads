// Shared MCP support for internal agents: lists a server's allowed tools and calls them, each as a saved, retried workflow step.
import { createMCPClient } from '@ai-sdk/mcp'
import { jsonSchema, tool, type ToolSet } from 'ai'
import { FatalError } from 'workflow'
import { getAgent } from '../registry'
import { envNotSetMessage, readAgentEnv } from './env'

type McpServer = Extract<NonNullable<ReturnType<typeof getAgent>>, { type: 'internal' }>['mcp'][number]
type McpToolDef = { name: string; description: string; inputSchema: Record<string, unknown> }

const LIST_TTL_MS = 5 * 60_000
const MAX_TOOL_NAME = 64 // limit for tool names sent to the model
const MAX_ERROR_CHARS = 500

// The agent's MCP server settings (from agent.json)
function serverOf(agentId: string, serverName: string): McpServer {
    const agent = getAgent(agentId)
    const server = agent?.type === 'internal' ? agent.mcp.find((s) => s.name === serverName) : undefined
    if (!server) throw new FatalError(`MCP server "${serverName}" is not set up for "${agentId}"`)
    return server
}

// Opens a client; URL and token are read from env here (by the agent's envMap), so they are never saved in the run
async function connect(agentId: string, server: McpServer) {
    const agent = getAgent(agentId)
    if (!agent) throw new FatalError(`Agent "${agentId}" not found`)
    const url = readAgentEnv(agent, server.urlEnv)
    if (!url) throw new FatalError(envNotSetMessage(agent, server.urlEnv))
    const token = server.tokenEnv ? readAgentEnv(agent, server.tokenEnv) : undefined
    if (server.tokenEnv && !token) throw new FatalError(envNotSetMessage(agent, server.tokenEnv))
    return createMCPClient({
        transport: { type: 'http', url, headers: token ? { Authorization: `Bearer ${token}` } : undefined },
        clientName: 'amogads-agents',
        initializationOptions: { timeout: server.timeoutMs },
    })
}

const listCache = new Map<string, { at: number; tools: McpToolDef[] }>()

// Lists the server's tools that agent.json allows (cached per server process). Network errors throw and the step is retried.
export async function listMcpTools(agentId: string, serverName: string): Promise<McpToolDef[]> {
    'use step'
    const key = `${agentId}:${serverName}`
    const hit = listCache.get(key)
    if (hit && Date.now() - hit.at < LIST_TTL_MS) return hit.tools

    const server = serverOf(agentId, serverName)
    const client = await connect(agentId, server)
    try {
        const allowed = new Set(server.allow)
        const tools: McpToolDef[] = []
        let cursor: string | undefined
        for (let page = 0; page < 10; page++) {
            const res = await client.listTools({ params: cursor ? { cursor } : undefined, options: { timeout: server.timeoutMs } })
            for (const t of res.tools) {
                if (!allowed.has(t.name)) continue
                if (`${serverName}_${t.name}`.length > MAX_TOOL_NAME) {
                    console.warn(`[mcp] ${serverName}: tool name too long, skipped: ${t.name}`)
                    continue
                }
                tools.push({
                    name: t.name,
                    description: (t.description ?? t.title ?? t.name).slice(0, 1_000),
                    inputSchema: { ...t.inputSchema, type: 'object' },
                })
            }
            if (!res.nextCursor) break
            cursor = res.nextCursor
        }
        const missing = server.allow.filter((name) => !tools.some((t) => t.name === name))
        if (missing.length) console.warn(`[mcp] ${serverName}: allowed tools not offered by the server: ${missing.join(', ')}`)
        if (!tools.length) throw new FatalError(`MCP server "${serverName}" offers none of the allowed tools`)
        listCache.set(key, { at: Date.now(), tools })
        return tools
    } finally {
        await client.close().catch(() => { })
    }
}

// Keeps an AI tool result under the size cap: trims list items first, else cuts the text; either way it says so
function capResult(result: unknown, maxKb: number): unknown {
    const max = maxKb * 1024
    const size = (value: unknown) => Buffer.byteLength(JSON.stringify(value) ?? '', 'utf8')
    if (size(result) <= max) return result
    if (result && typeof result === 'object' && Array.isArray((result as { items?: unknown }).items)) {
        const r = result as { items: unknown[] }
        let lo = 0
        let hi = r.items.length
        while (lo < hi) {
            const mid = Math.ceil((lo + hi) / 2)
            if (size({ ...r, items: r.items.slice(0, mid) }) <= max) lo = mid
            else hi = mid - 1
        }
        if (lo > 0) {
            return { ...r, items: r.items.slice(0, lo), trimmed: `Only the first ${lo} of ${r.items.length} items fit the size limit. Ask again with fewer fields or a smaller page for the rest.` }
        }
    }
    const text = JSON.stringify(result) ?? ''
    return { trimmed: `The result was too large (${Math.round(text.length / 1024)} KB) and was cut. Ask again with fewer fields or a smaller page.`, partial: text.slice(0, max) }
}

// Calls one allowed tool. A tool-level error goes back to the model as text; network errors throw and the step is retried.
export async function callMcpTool(agentId: string, serverName: string, toolName: string, args: Record<string, unknown>, cap = false): Promise<unknown> {
    'use step'
    const server = serverOf(agentId, serverName)
    if (!server.allow.includes(toolName)) throw new FatalError(`Tool "${toolName}" is not allowed for "${agentId}"`)
    const client = await connect(agentId, server)
    try {
        const res = (await client.callTool({ name: toolName, arguments: args, options: { timeout: server.timeoutMs } })) as {
            content?: Array<{ type: string; text?: string }>
            structuredContent?: unknown
            isError?: boolean
        }
        const text = (res.content ?? []).filter((c) => c.type === 'text' && c.text).map((c) => c.text).join('\n')
        if (res.isError) return { error: text.slice(0, MAX_ERROR_CHARS) || 'The tool returned an error' }
        const done = (value: unknown) => (cap ? capResult(value, server.maxResultKb) : value)
        if (res.structuredContent !== undefined) return done(res.structuredContent)
        try {
            return done(JSON.parse(text))
        } catch {
            return done(text)
        }
    } finally {
        await client.close().catch(() => { })
    }
}

// Builds the AI SDK tools for the agent's MCP servers, named <server>_<tool>. Runs in the workflow; network work is in the steps above.
export async function buildMcpTools(agentId: string, serverNames: string[]): Promise<ToolSet> {
    const tools: ToolSet = {}
    for (const serverName of serverNames) {
        const defs = await listMcpTools(agentId, serverName)
        for (const def of defs) {
            tools[`${serverName}_${def.name}`] = tool({
                description: def.description,
                inputSchema: jsonSchema(def.inputSchema),
                execute: (input) => callMcpTool(agentId, serverName, def.name, (input ?? {}) as Record<string, unknown>, true),
            })
        }
    }
    return tools
}