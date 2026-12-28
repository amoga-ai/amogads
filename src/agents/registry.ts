// Loads and validates every agent's settings (agent.json). The only place the app reads agent settings from.
import { z } from 'zod'
import { AgentSettingsSchema, type AgentSettings } from './types'
import pdfToDoc from './pdf-to-doc/agent.json'
import commerceAnalyst from './commerce-analyst/agent.json'
import chatWithFile from './chat-with-file/agent.json'
import { readAgentEnv } from './runtime/env'

// Each agent's agent.json is listed here (one line per agent)
const SOURCES: unknown[] = [pdfToDoc, commerceAnalyst, chatWithFile]

// Agent pages live at /<id>, so an id must never match a top-level app path.
// Keep in sync with app/, app/(auth) and app/(dashboard) when pages are added.
const RESERVED_IDS: ReadonlySet<string> = new Set([
  'api', 'auth', 'go', 'l',
  'sign-in', 'sign-up', 'forgot-password', 'otp',
  'agent_flow_runs', 'ai_chat', 'ai_search', 'app-settings', 'appfiles', 'big-calendar', 'charttemplate',
  'chattemplate', 'design-system', 'email-settings', 'filestempalte', 'map', 'message', 'message-components',
  'ordertemplate', 'vouchers', 'routedoc', 'link-maker', 'help-center',
  'agents', 'admin', 'settings',
])

function load(): ReadonlyMap<string, AgentSettings> {
  const agents = new Map<string, AgentSettings>()
  for (const raw of SOURCES) {
    const label = (raw as { id?: unknown })?.id ?? 'unknown'
    const parsed = AgentSettingsSchema.safeParse(raw)
    if (!parsed.success) {
      throw new Error(`Invalid agent.json for "${String(label)}":\n${z.prettifyError(parsed.error)}`)
    }
    if (agents.has(parsed.data.id)) throw new Error(`Duplicate agent id "${parsed.data.id}"`)
    if (RESERVED_IDS.has(parsed.data.id)) {
      throw new Error(`Agent id "${parsed.data.id}" clashes with an app page (/${parsed.data.id}); choose another id`)
    }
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
  return agent.env.filter((name) => !readAgentEnv(agent, name))
}

// Agents that have their own page at /<id>: internal, not disabled, with the link channel on
export function hasAgentPage(agent: AgentSettings): agent is AgentSettings & { type: 'internal' } {
  return agent.type === 'internal' && agent.status !== 'disabled' && agent.channels.link
}