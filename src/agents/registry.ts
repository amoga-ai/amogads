// Loads and validates every agent's settings (agent.json). The only place the app reads agent settings from.
import { z } from 'zod'
import { AgentSettingsSchema, type AgentSettings } from './types'
import pdfToDoc from './pdf-to-doc/agent.json'

// Each agent's agent.json is listed here (one line per agent)
const SOURCES: unknown[] = [pdfToDoc]

function load(): ReadonlyMap<string, AgentSettings> {
    const agents = new Map<string, AgentSettings>()
    for (const raw of SOURCES) {
        const label = (raw as { id?: unknown })?.id ?? 'unknown'
        const parsed = AgentSettingsSchema.safeParse(raw)
        if (!parsed.success) {
            throw new Error(`Invalid agent.json for "${String(label)}":\n${z.prettifyError(parsed.error)}`)
        }
        if (agents.has(parsed.data.id)) throw new Error(`Duplicate agent id "${parsed.data.id}"`)
        agents.set(parsed.data.id, Object.freeze(parsed.data))
    }
    return agents
}

const AGENTS = load()

export const listAgents = (): AgentSettings[] => [...AGENTS.values()]

export const getAgent = (id: string): AgentSettings | null => AGENTS.get(id) ?? null

// Server only: env variables the agent needs that are not set (empty list = ready). Throws if called in the browser.
export function missingEnv(agent: AgentSettings): string[] {
  if (typeof window !== 'undefined') {
    throw new Error('missingEnv() can only run on the server')
  }
  return agent.env.filter((name) => !process.env[name]?.trim())
}