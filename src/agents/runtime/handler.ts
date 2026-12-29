// The shared door for internal agents: checks login, finds the agent in the registry, checks status, web channel and env, then calls that agent's own server code.
import { getAgent, missingEnv } from '../registry'
import { AGENT_CHANNEL_HEADER, type AgentSettings } from '../types'
import { getUserId, jsonError } from '@/server/files.handler'
import { pdfToDocServer } from '../pdf-to-doc/server'
import { getWorld } from 'workflow/runtime'
import { commerceAnalystServer } from '../commerce-analyst/server'
import { chatWithFileServer } from '../chat-with-file/server'
import { findView, runView, streamView } from './views'

export type Channel = 'web' | 'link' | 'api' | 'slack' | 'telegram'

export type AgentContext = {
    agent: AgentSettings
    userId: string
    channel: Channel
    /** Tags to pass to start({ attributes }); stored with the run and used for ownership and Agent Flow Runs */
    runAttributes: Record<string, string>
}
export type RunContext = AgentContext & { runId: string }

// What each internal agent's server.ts provides
export interface InternalAgentServer {
    chat(req: Request, ctx: AgentContext): Promise<Response>
    stream(req: Request, ctx: RunContext): Promise<Response>
    upload?(req: Request, ctx: AgentContext): Promise<Response>
    action?(action: string, payload: Record<string, unknown>, ctx: RunContext): Promise<Response>
}

// internal.workflow in agent.json → that agent's server code (one line per internal agent)
const SERVERS: Readonly<Record<string, InternalAgentServer>> = {
    'pdf-to-doc': pdfToDocServer,
    'commerce-analyst': commerceAnalystServer,
    'chat-with-file': chatWithFileServer,
}

const RUN_ID = /^[\w-]{8,100}$/
const ACTION = /^[a-z][a-z0-9-]{0,40}$/

type IdParams = { params: Promise<{ id: string }> }
type RunParams = { params: Promise<{ id: string; runId: string }> }
type Opened = { server: InternalAgentServer; ctx: AgentContext }

// Which surface sent the request: the agent's own page sends "link"; anything else counts as AI Chat ("web")
function channelOf(req: Request): Channel {
    return req.headers.get(AGENT_CHANNEL_HEADER) === 'link' ? 'link' : 'web'
}

// The checks every request goes through, in this order
async function open(id: unknown, channel: Channel | null): Promise<Opened | Response> {
    const userId = await getUserId()
    if (!userId) return jsonError(401, 'Please sign in')

    const agent = typeof id === 'string' ? getAgent(id) : null
    if (!agent || agent.type !== 'internal' || agent.status === 'disabled') return jsonError(404, 'Agent not found')
    if (agent.status === 'maintenance') return jsonError(503, `${agent.name} is under maintenance. Please try again later.`)
    if (channel && !agent.channels[channel]) return jsonError(403, `${agent.name} is not available here.`)

    const server = SERVERS[agent.internal.workflow]
    if (!server) {
        console.error(`[agents] ${agent.id}: no server code registered for "${agent.internal.workflow}"`)
        return jsonError(500, `${agent.name} is not set up correctly.`)
    }
    const missing = missingEnv(agent)
    if (missing.length) {
        console.error(`[agents] ${agent.id}: missing env ${missing.join(', ')}`)
        return jsonError(503, `${agent.name} is not set up yet. Please try again later.`)
    }
    const ch: Channel = channel ?? 'web'
    return { server, ctx: { agent, userId, channel: ch, runAttributes: { agentId: agent.id, channel: ch, userId } } }
}

// Same checks plus a valid run id that belongs to this user and this agent, for /runs/:runId routes
async function openRun(params: RunParams['params']) {
    const { id, runId } = await params
    const opened = await open(id, null)
    if (opened instanceof Response) return opened
    if (typeof runId !== 'string' || !RUN_ID.test(runId)) return jsonError(400, 'Invalid run id')
    const ctx: RunContext = { ...opened.ctx, runId }
    // Same answer as "doesn't exist", so run ids can't be probed
    if (!(await ownsRun(ctx))) return jsonError(404, 'Run not found')
    return { server: opened.server, ctx }
}

// True only if the run's tags say it was started by this user through this agent
async function ownsRun({ runId, userId, agent }: RunContext): Promise<boolean> {
    try {
        const world = await getWorld()
        const run = await world.runs.get(runId, { resolveData: 'none' })
        const attrs = (run as { attributes?: Record<string, string> }).attributes ?? {}
        return attrs.userId === userId && attrs.agentId === agent.id
    } catch (err) {
        console.warn('[agents] could not read run', runId, err instanceof Error ? err.message : err)
        return false // not found or unreadable: treated as not yours
    }
}

// Catches anything unexpected so a bug never leaks details or leaves a request hanging
async function guard(label: string, fn: () => Promise<Response>): Promise<Response> {
    try {
        return await fn()
    } catch (err) {
        console.error(`[agents] ${label} failed:`, err)
        return jsonError(500, 'Something went wrong. Please try again.')
    }
}

// POST /api/agents/:id/chat
export function handleAgentChat(req: Request, { params }: IdParams) {
    return guard('chat', async () => {
        const opened = await open((await params).id, channelOf(req));
        if (opened instanceof Response) return opened
        return opened.server.chat(req, opened.ctx)
    })
}

// POST /api/agents/:id/uploads
export function handleAgentUpload(req: Request, { params }: IdParams) {
    return guard('upload', async () => {
        const opened = await open((await params).id, channelOf(req));
        if (opened instanceof Response) return opened
        if (!opened.server.upload || opened.ctx.agent.chat.input !== 'file') return jsonError(404, 'This agent does not take files')
        return opened.server.upload(req, opened.ctx)
    })
}

// GET /api/agents/:id/runs/:runId/stream?startIndex=N
export function handleAgentRunStream(req: Request, { params }: RunParams) {
    return guard('stream', async () => {
        const opened = await openRun(params)
        if (opened instanceof Response) return opened
        return opened.server.stream(req, opened.ctx)
    })
}

// POST /api/agents/:id/runs/:runId/actions   body: { "action": "convert", ...details }
export function handleAgentRunAction(req: Request, { params }: RunParams) {
    return guard('action', async () => {
        const opened = await openRun(params)
        if (opened instanceof Response) return opened
        if (!opened.server.action) return jsonError(404, 'This agent has no actions')

        let body: Record<string, unknown>
        try {
            const parsed: unknown = await req.json()
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
            body = parsed as Record<string, unknown>
        } catch {
            return jsonError(400, 'Invalid request')
        }
        const { action, ...payload } = body
        if (typeof action !== 'string' || !ACTION.test(action)) return jsonError(400, 'Invalid action')
        return opened.server.action(action, payload, opened.ctx)
    })
}

// POST /api/agents/:id/views/:viewId   a preset button: MCP data shown in design-system templates, no AI.
// With "Accept: application/x-ndjson" the view streams: section frames first, then each section as its data is ready.
export function handleAgentView(req: Request, { params }: { params: Promise<{ id: string; viewId: string }> }) {
    return guard('view', async () => {
        const { id, viewId } = await params
        const opened = await open(id, channelOf(req))
        if (opened instanceof Response) return opened
        if (typeof viewId !== 'string' || !/^[a-z][a-z0-9-]{1,40}$/.test(viewId)) return jsonError(400, 'Invalid view')
        const agentId = opened.ctx.agent.id
        const view = findView(agentId, viewId)
        if (!view) return jsonError(404, 'View not found')

        if (!(req.headers.get('accept') ?? '').includes('application/x-ndjson')) {
            return Response.json(await runView(agentId, viewId), { headers: { 'Cache-Control': 'no-store' } })
        }

        const encoder = new TextEncoder()
        // Streams the view as NDJSON; stops quietly if the page goes away (no writes after close)
        let closed = false
        const body = new ReadableStream<Uint8Array>({
            async start(controller) {
                const send = (event: unknown) => {
                    if (closed) return
                    try {
                        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
                    } catch {
                        closed = true
                    }
                }
                try {
                    for await (const event of streamView(agentId, view)) {
                        if (closed) break
                        send(event)
                    }
                } catch (err) {
                    console.error('[agents] view stream failed:', err)
                    send({ type: 'error', message: 'Could not load this view. Please try again.' })
                } finally {
                    if (!closed) {
                        closed = true
                        try {
                            controller.close()
                        } catch {
                            // already closed by the client
                        }
                    }
                }
            },
            cancel() {
                // The page stopped reading (new chat, left the page)
                closed = true
            },
        })
        return new Response(body, {
            headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' },
        })
    })
}