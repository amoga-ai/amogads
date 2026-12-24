// The agent list for the chat UI: external agents from config/agents.json plus internal agents from their agent.json (registry), in the shape the chat uses.
import external from '@/config/agents.json'
import { listAgents } from './registry'

export type ChatAgent = {
    id: string
    name: string
    description: string
    welcome: string
    type?: 'workflow'
    api?: string
    url?: string
    uiMode?: string
    /** True for agents from src/agents (served by /api/agents/:id/...) */
    internal?: boolean
    input?: 'text' | 'file'
    accept?: string[]
    maxFileBytes?: number
    placeholder?: string
}

const internalAgents: ChatAgent[] = listAgents()
    .filter((a) => a.type === 'internal' && a.status !== 'disabled' && a.channels.web)
    .map((a) => ({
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
    }))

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