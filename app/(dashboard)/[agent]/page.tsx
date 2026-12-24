// /<agent>: an agent's own chat page inside the app layout (agents in src/agents with channels.link on). Login is handled by the middleware.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getAgent, hasAgentPage } from '@/agents/registry'
import { toChatAgent } from '@/agents/chat-agents'
import type { AgentSettings } from '@/agents/types'
import { AgentAiChatPage } from '@/standard-pages/agent-ai-chat'

type Props = { params: Promise<{ agent: string }> }

// Only internal agents that are on and have their own link enabled get a page
function findAgent(id: string): (AgentSettings & { type: 'internal' }) | null {
    const agent = getAgent(id)
    return agent && hasAgentPage(agent) ? agent : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const agent = findAgent((await params).agent)
    return { title: agent?.name ?? 'Agent not found' }
}

export default async function Page({ params }: Props) {
    const agent = findAgent((await params).agent)
    if (!agent) notFound()
    return <AgentAiChatPage agent={toChatAgent(agent)} />
}