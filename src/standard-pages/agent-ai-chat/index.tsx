'use client'
// Standard page for an agent's own chat page (/<agent>)
import { AgentAiChat } from '@/features/agent-ai-chat'
import type { ChatAgent } from '@/agents/chat-agents'

export function AgentAiChatPage({ agent }: { agent: ChatAgent }) {
  return <AgentAiChat agent={agent} />
}

export { AgentAiChat }
export default AgentAiChatPage