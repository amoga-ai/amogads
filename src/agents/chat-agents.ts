// The agent list for the chat UI: external agents from config/agents.json plus internal agents from their agent.json (registry), in the shape the chat uses.
import external from '@/config/agents.json'
import { listAgents } from './registry'
import { modelKey, type AgentSettings, type UiMotion, type UiWorkspace } from './types'

// One model in the chat's provider/model picker (from agent.json ai.models)
export type ChatAgentModel = { id: string; provider: string; providerName: string; label: string; isDefault: boolean }

// Display names of AI providers
const PROVIDER_NAMES: Record<string, string> = { openrouter: 'OpenRouter' }

export type ChatAgent = {
    id: string
    name: string
    description: string
    welcome: string
    type?: 'workflow'
    api?: string
    url?: string
    uiMode?: string
    internal?: boolean
    input?: 'text' | 'file'
    accept?: string[]
    maxFileBytes?: number
    placeholder?: string
    startView?: string
    models?: ChatAgentModel[]
    defaultModelId?: string
    motion?: UiMotion
    workspace?: UiWorkspace
}

// The chat shape of an internal agent (used by AI Chat's menu and by the agent's own page)
export function toChatAgent(a: AgentSettings & { type: 'internal' }): ChatAgent {
    return {
        id: a.id,
        name: a.name,
        description: a.description,
        welcome: a.chat.welcome,
        type: 'workflow',
        api: `/api/agents/${a.id}/chat`,
        uiMode: a.ui.mode,
        internal: true,
        input: a.chat.input,
        accept: a.chat.accept,
        maxFileBytes: a.limits.maxFileMb * 1024 * 1024,
        placeholder: a.chat.placeholder,
        startView: a.startView,
        models: a.ai.models.map((m) => ({
            id: modelKey(m),
            provider: m.provider,
            providerName: PROVIDER_NAMES[m.provider] ?? m.provider,
            label: m.label,
            isDefault: m.default,
        })),
        defaultModelId: (() => {
            const d = a.ai.models.find((m) => m.default) ?? a.ai.models[0]
            return d ? modelKey(d) : undefined
        })(),
        motion: a.ui.motion,
        workspace: a.ui.workspace,
    }
}

const internalAgents: ChatAgent[] = listAgents()
    .filter((a): a is AgentSettings & { type: 'internal' } => a.type === 'internal' && a.status !== 'disabled' && a.channels.web)
    .map(toChatAgent)

function build(): readonly ChatAgent[] {
    const list = [...(external as ChatAgent[]), ...internalAgents]
    if (list.length === 0) throw new Error('No chat agents configured')
    const seen = new Set<string>()
    for (const a of list) {
        if (seen.has(a.id)) throw new Error(`Agent id "${a.id}" is in both config/agents.json and src/agents`)
        seen.add(a.id)
    }
    return Object.freeze(list)
}

export const CHAT_AGENTS = build()

// Fills the welcome text: {agentName} = the agent's name, {userName} = the user's first name (removed cleanly when unknown)
export function welcomeText(agent: { name: string; welcome: string }, fullName?: string | null): string {
    const first = (fullName ?? '').trim().split(/\s+/)[0] ?? ''
    // Letters, numbers and a few name characters only, so the name can't add formatting or links
    const userName = first.replace(/[^\p{L}\p{N} .'-]/gu, '').slice(0, 40)
    const filled = agent.welcome.replace(/\{agentName\}/g, agent.name)
    return userName
        ? filled.replace(/\{userName\}/g, userName)
        : filled.replace(/[,\s]*\{userName\}/g, '').replace(/\s+([.!?])/g, '$1').trim()
}