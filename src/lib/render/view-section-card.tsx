'use client'
// One section of a view (start message / view buttons): a skeleton shaped like the section while its data loads,
// then the design-system template, faded in. The template itself is drawn by AgentUiCard (unchanged).
import type { FileArtifact } from '@/features/ai-chat/types'
import { Skeleton } from '@/design-system/components/ui/skeleton'
import { AgentUiCard } from '@/lib/render/agent-ui-card'

export type ViewSectionData = {
    template: string
    title: string
    /** The template's state; null while the section's data is loading */
    state: Record<string, unknown> | null
    /** Fade-in time in ms (agent.json ui.motion.fadeMs); 0 = no animation */
    fadeMs?: number
}

type Props = {
    data: ViewSectionData
    onOpenFile: (file: FileArtifact) => void
    onNewChat?: () => void
    onSend?: (text: string) => void
}

// Placeholder blocks shaped like each template, so the page doesn't jump when the data arrives
function SectionSkeleton({ template, title }: { template: string; title: string }) {
    return (
        <div
            className='border border-border rounded-xl p-5 bg-card text-card-foreground shadow-sm w-full'
            role='status'
            aria-busy='true'
            aria-label={`Loading ${title}`}
        >
            <div className='mb-4 space-y-2'>
                <p className='font-semibold text-lg tracking-tight'>{title}</p>
                <Skeleton className='h-3 w-24' />
            </div>
            {template === 'kpi-cards' ? (
                <div className='grid grid-cols-2 gap-3'>
                    {[0, 1, 2, 3].map((i) => (
                        <div key={i} className='rounded-xl border border-border p-4 space-y-2'>
                            <Skeleton className='h-3 w-16' />
                            <Skeleton className='h-6 w-10' />
                            <Skeleton className='h-3 w-24' />
                        </div>
                    ))}
                </div>
            ) : template === 'bar-chart' ? (
                <Skeleton className='h-[260px] w-full' />
            ) : (
                <div className='space-y-2'>
                    {[0, 1, 2, 3, 4].map((i) => (
                        <Skeleton key={i} className='h-6 w-full' />
                    ))}
                </div>
            )}
        </div>
    )
}

export function ViewSectionCard({ data, onOpenFile, onNewChat, onSend }: Props) {
    if (!data.state) return <SectionSkeleton template={data.template} title={data.title} />
    const fadeMs = data.fadeMs ?? 0
    return (
        // Full width like the card it wraps; the fade runs only when a fade time is set
        <div
            className={`w-full ${fadeMs > 0 ? 'animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none' : ''}`}
            style={fadeMs > 0 ? { animationDuration: `${fadeMs}ms` } : undefined}
        >
            <AgentUiCard data={{ template: data.template, state: data.state }} onOpenFile={onOpenFile} onNewChat={onNewChat} onSend={onSend} />
        </div>
    )
}