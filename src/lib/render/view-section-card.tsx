'use client'
// One section of a view (start message / view buttons): a skeleton shaped like the section while its data loads,
// then the design-system template, faded in. The template itself is drawn by AgentUiCard (unchanged).
import type { FileArtifact } from '@/features/ai-chat/types'
import { Loader2 } from 'lucide-react'
import { AgentUiCard } from '@/lib/render/agent-ui-card'

export type ViewSectionData = {
    template: string
    title: string
    state: Record<string, unknown> | null
    fadeMs?: number
    viewLabel?: string
}

type Props = {
    data: ViewSectionData
    onOpenFile: (file: FileArtifact) => void
    onNewChat?: () => void
    onSend?: (text: string) => void
}

// Space above each section, the same while loading and when loaded, so sections are easy to tell apart without frames
const SECTION_SPACING = 'pt-3'

// Loading state: the section title and a small neutral spinner (simple and theme-safe)
function SectionSkeleton({ title }: { title: string }) {
    return (
        <div className={`w-full ${SECTION_SPACING}`} role='status' aria-busy='true' aria-label={`Loading ${title}`}>
            <p className='mb-3 sm:mb-4 font-semibold text-base sm:text-lg tracking-tight'>{title}</p>
            <div className='flex h-24 items-center justify-center'>
                <Loader2 className='size-5 animate-spin text-muted-foreground motion-reduce:animate-none' aria-hidden='true' />
            </div>
        </div>
    )
}

export function ViewSectionCard({ data, onOpenFile, onNewChat, onSend }: Props) {
    if (!data.state) return <SectionSkeleton title={data.title} />
    const fadeMs = data.fadeMs ?? 0
    return (
        // Full width with the same top spacing as the skeleton; the fade runs only when a fade time is set
        <div
            className={`w-full ${SECTION_SPACING} ${fadeMs > 0 ? 'animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none' : ''}`}
            style={fadeMs > 0 ? { animationDuration: `${fadeMs}ms` } : undefined}
        >
            <AgentUiCard data={{ template: data.template, state: data.state }} onOpenFile={onOpenFile} onNewChat={onNewChat} onSend={onSend} />
        </div>
    )
}