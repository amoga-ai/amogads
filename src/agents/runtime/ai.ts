// Shared AI helpers for internal agents (server only): the agent's OpenRouter model, and its prompt file.
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createOpenAI } from '@ai-sdk/openai'
import { FatalError } from 'workflow'
import { getAgent } from '../registry'
import { envNotSetMessage, readAgentEnv } from './env'
import { modelKey, type AgentSettings } from '../types'

type AiAgent = AgentSettings & { type: 'internal' }

// The agent's settings, only if it is an internal AI agent
function aiAgent(agentId: string): AiAgent {
    const agent = getAgent(agentId)
    if (!agent || agent.type !== 'internal' || agent.ai.mode !== 'model') throw new FatalError(`"${agentId}" is not an AI agent`)
    return agent
}

// The model picker entry for a chosen id, if it is in the agent's ai.models list
export function findModelChoice(agent: AiAgent, choice: unknown) {
    return typeof choice === 'string' ? agent.ai.models.find((m) => modelKey(m) === choice) : undefined
}

// Which model a run uses: the user's choice (from ai.models), else modelEnv, else the ai.models default, else defaultModel
function pickModelName(agent: AiAgent, choice?: string): string | undefined {
    return (
        findModelChoice(agent, choice)?.model ||
        (agent.ai.modelEnv && readAgentEnv(agent, agent.ai.modelEnv)) ||
        agent.ai.models.find((m) => m.default)?.model ||
        agent.ai.defaultModel
    )
}

// The agent's model: name from its modelEnv, else defaultModel. Call it only inside the agent's model step,
// so the API key is read from env there and never saved in the workflow tables.
export function openRouterModel(agentId: string, choice?: string) {
    const agent = aiAgent(agentId)
    const apiKey = readAgentEnv(agent, 'OPENROUTER_API_KEY')
    if (!apiKey) throw new FatalError(envNotSetMessage(agent, 'OPENROUTER_API_KEY'))
    const modelName = pickModelName(agent, choice)
    if (!modelName) throw new FatalError(`No model set for "${agentId}"`)
    return createOpenAI({ baseURL: 'https://openrouter.ai/api/v1', apiKey }).chat(modelName)
}

const promptCache = new Map<string, string>()
const MAX_PROMPT_CHARS = 50_000

// Reads the agent's prompt file (src/agents/<id>/prompts/*.md), once per server process
export async function readAgentPrompt(agentId: string): Promise<string> {
    'use step'
    const cached = promptCache.get(agentId)
    if (cached) return cached

    const relative = aiAgent(agentId).ai.prompt
    if (!relative) throw new FatalError(`"${agentId}" has no prompt file`)
    const file = path.join(process.cwd(), 'src', 'agents', agentId, relative)
    let text: string
    try {
        text = (await readFile(file, 'utf8')).trim()
    } catch (err) {
        // Missing file is a setup problem, not something a retry fixes
        throw new FatalError(`Prompt file not found for "${agentId}" (${relative}): ${err instanceof Error ? err.message : err}`)
    }
    if (!text) throw new FatalError(`Prompt file for "${agentId}" is empty`)
    if (text.length > MAX_PROMPT_CHARS) throw new FatalError(`Prompt file for "${agentId}" is too long`)
    promptCache.set(agentId, text)
    return text
}

// Step: today's date for the AI's instructions (models don't know it), in the agent's ai.timeZone; read once per run and saved with it
export async function todayLine(agentId: string): Promise<string> {
    'use step'
    const timeZone = aiAgent(agentId).ai.timeZone
    const now = new Date()
    const date = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
    const weekday = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long' }).format(now)
    return `Today's date is ${date} (${weekday}, ${timeZone}). Use it for words like today, this week, recent or old.`
}