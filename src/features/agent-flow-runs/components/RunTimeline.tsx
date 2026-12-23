'use client'
// RunTimeline.tsx: The Workflow SDK's timeline (TraceViewer) for one run, read-only, fed by our trace API.
import { Component, useEffect, useMemo, useState, type ReactNode } from 'react'
import { TraceViewer, type DetailResource, type Event, type SpanSelectionInfo, type WorkflowRun } from '@workflow/web-shared'
import { Button } from '@/design-system/components/ui/button'
import { Skeleton } from '@/design-system/components/ui/skeleton'

// Turns ISO strings back into Dates for fields like createdAt / completedAt / retryAfter
const DATE_KEY = /(At|retryAfter)$/
const reviveDates = (key: string, value: unknown) =>
    typeof value === 'string' && DATE_KEY.test(key) && !Number.isNaN(Date.parse(value)) ? new Date(value) : value

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
    const res = await fetch(url, { signal, cache: 'no-store' })
    const text = await res.text()
    if (!res.ok) {
        let message = 'Request failed.'
        try {
            message = (JSON.parse(text) as { error?: string }).error || message
        } catch {
            // not JSON
        }
        throw new Error(message)
    }
    return JSON.parse(text, reviveDates) as T
}

// Keeps a timeline crash inside the tab instead of breaking the page
class TimelineBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false }
    static getDerivedStateFromError() {
        return { failed: true }
    }
    componentDidCatch(error: unknown) {
        console.error('[agent-flow-runs] timeline crashed:', error)
    }
    render() {
        return this.state.failed ? (
            <p role='alert' className='text-sm text-destructive'>The timeline could not be shown for this run.</p>
        ) : (
            this.props.children
        )
    }
}

type Trace = { run: WorkflowRun; events: Event[]; truncated?: boolean }

export function RunTimeline({ runId }: { runId: string }) {
    const [trace, setTrace] = useState<Trace | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [reload, setReload] = useState(0)

    useEffect(() => {
        const controller = new AbortController()
        setTrace(null)
        setError(null)
        getJson<Trace>(`/api/agent-flow-runs/${encodeURIComponent(runId)}/trace`, controller.signal)
            .then(setTrace)
            .catch((err: Error) => {
                if (err.name !== 'AbortError') setError(err.message)
            })
        return () => controller.abort()
    }, [runId, reload])

    // Read-only: only the required run, events and detail lookup; no wake/resolve/decrypt actions
    const sidebarData = useMemo(() => {
        if (!trace) return null
        return {
            run: trace.run,
            events: trace.events,
            fetchSpanDetail: async (selection: SpanSelectionInfo): Promise<DetailResource> => {
                if (selection.resource === 'run') return trace.run
                if (selection.resource === 'step') {
                    return getJson<DetailResource>(
                        `/api/agent-flow-runs/${encodeURIComponent(runId)}/steps/${encodeURIComponent(selection.resourceId)}`,
                    )
                }
                const event = trace.events.find(
                    (e) => (e as { correlationId?: string }).correlationId === selection.resourceId ||
                        (e as { eventId?: string }).eventId === selection.resourceId,
                )
                if (event) return event
                throw new Error('No details for this item.')
            },
        }
    }, [trace, runId])

    if (error) {
        return (
            <div className='flex flex-col items-start gap-2'>
                <p role='alert' className='text-sm text-destructive'>{error}</p>
                <Button variant='outline' size='sm' onClick={() => setReload((n) => n + 1)}>
                    Retry
                </Button>
            </div>
        )
    }

    if (!trace || !sidebarData) return <Skeleton className='h-80 w-full' />

    return (
        <TimelineBoundary>
            {trace.truncated && (
                <p className='mb-2 text-xs text-muted-foreground'>Very long run: only the first 5,000 events are shown.</p>
            )}
            <div className='h-[520px] overflow-hidden rounded-lg border border-border'>
                <TraceViewer run={trace.run} events={trace.events} sidebarData={sidebarData} />
            </div>
        </TimelineBoundary>
    )
}