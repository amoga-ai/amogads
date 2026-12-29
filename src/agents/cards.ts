// Agent cards for the chat: which component shows each agent's data part (one line per card). Used by both chat pages.
import type { ComponentType } from 'react'
import type { FileArtifact } from '@/features/ai-chat/types'
import { AgentUiCard } from '@/lib/render/agent-ui-card'
import { AiUiCard } from '@/lib/render/ai-ui-card'
import { ViewSectionCard } from '@/lib/render/view-section-card'

// The props every agent card gets
export type AgentCardProps<T = unknown> = {
    data: T
    onOpenFile: (file: FileArtifact) => void
    onNewChat?: () => void
    onSend?: (text: string) => void
}

// Lets each card keep its own data type in its own file
const card = <T,>(component: ComponentType<AgentCardProps<T>>) => component as ComponentType<AgentCardProps<unknown>>

export const AGENT_CARDS: Readonly<Record<string, ComponentType<AgentCardProps<unknown>>>> = {
    'data-agent-ui': card(AgentUiCard),
    'data-ai-ui': card(AiUiCard),
    'data-view-section': card(ViewSectionCard),
}