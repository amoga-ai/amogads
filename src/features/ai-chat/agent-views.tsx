'use client'
// Agent views on a chat page: the start message (the agent's start view) and the follow-up buttons under the latest answer.
// A view = MCP data shown in design-system templates, run on the server (no AI) and streamed: the section frames appear
// at once as skeletons, then each section fills in as its data arrives (paced by agent.json ui.motion).
// A prompt follow-up goes to the AI.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { UIMessage } from 'ai'
import type { ViewEvent } from '@/agents/runtime/views'
import { DEFAULT_UI_MOTION, type UiMotion } from '@/agents/types'
import { Button } from '@/design-system/components/ui/button'

export type FollowUp = { label: string; view?: string; prompt?: string }
type Slot = { template: string; title: string; state: Record<string, unknown> | null }
type StreamEvent = ViewEvent | { type: 'error'; message: string }

const FAILED_TEXT = 'Could not load this data. Please try again.'

// True when the device asks for less motion
function prefersReducedMotion() {
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

// A view's sections as chat cards: a skeleton while a section loads, then its template (see view-section-card.tsx); viewLabel names its workspace tab
export function viewCards(slots: Slot[], fadeMs: number, viewLabel?: string) {
    return slots.map((s) => ({ type: 'data-view-section', data: { template: s.template, title: s.title, state: s.state, fadeMs, viewLabel } }))
}

// Fills sections that never arrived with an empty-state message (fits every view template)
function failRemaining(slots: Slot[]): Slot[] {
    return slots.map((s) =>
        s.state
            ? s
            : {
                  ...s,
                  state: { title: s.title, subtitle: null, cards: [], columns: [], rows: [], data: [], series: [], hasRows: false, hasData: false, isEmpty: true, emptyText: FAILED_TEXT },
              },
    )
}

// Reads a streamed view (one JSON event per line) and calls onEvent for each.
// Sections are shown top to bottom (a section waits for those above it), at least gapMs apart.
async function readViewStream(res: Response, gapMs: number, onEvent: (event: StreamEvent) => void, signal: { cancelled: boolean }) {
    if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(data.error || 'Could not load this view.')
    }
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    const ready = new Map<number, Extract<StreamEvent, { type: 'section' }>>()
    let buffer = ''
    let nextIndex = 0
    let nextAt = 0

    // Shows every section that is ready and next in line, paced gapMs apart
    const reveal = async () => {
        while (ready.has(nextIndex)) {
            const event = ready.get(nextIndex)!
            ready.delete(nextIndex)
            nextIndex++
            if (gapMs > 0) {
                const wait = nextAt - performance.now()
                if (wait > 0) await new Promise((r) => setTimeout(r, wait))
                nextAt = performance.now() + gapMs
            }
            if (signal.cancelled) return
            onEvent(event)
        }
    }

    for (;;) {
        const { value, done } = await reader.read()
        if (done || signal.cancelled) break
        buffer += decoder.decode(value, { stream: true })
        let newline: number
        while ((newline = buffer.indexOf('\n')) >= 0) {
            const line = buffer.slice(0, newline).trim()
            buffer = buffer.slice(newline + 1)
            if (!line) continue
            const event = JSON.parse(line) as StreamEvent
            if (event.type === 'section') {
                ready.set(event.index, event)
                await reveal()
                continue
            }
            if (event.type === 'done') {
                // Any section that never arrived is skipped so the rest still show, in order
                while (ready.size) {
                    if (!ready.has(nextIndex)) nextIndex++
                    else await reveal()
                }
            }
            if (signal.cancelled) return
            onEvent(event)
        }
    }
}

type Options = {
    agentId: string
    /** agent.json startView; nothing is loaded when empty */
    startView?: string
    /** Changes on "New chat", so the start view loads again */
    chatKey: number
    messages: UIMessage[]
    setMessages: (update: (prev: UIMessage[]) => UIMessage[]) => void
    /** True while the AI is answering */
    busy: boolean
    /** Sends a question to the AI */
    send: (text: string) => void
    /** fetch to use (the agent page adds its channel header); defaults to fetch */
    fetchImpl?: typeof fetch
    /** agent.json ui.motion; missing = design-system defaults */
    motion?: UiMotion
}

export function useAgentViews({ agentId, startView: startViewId, chatKey, messages, setMessages, busy, send, fetchImpl, motion }: Options) {
    const [startSlots, setStartSlots] = useState<Slot[] | null>(null)
    const [startFollowUps, setStartFollowUps] = useState<FollowUp[]>([])
    const [startLoading, setStartLoading] = useState(false)
    const [startLabel, setStartLabel] = useState<string | undefined>(undefined)
    const [viewBusy, setViewBusy] = useState(false)
    const doFetch = fetchImpl ?? fetch
    const reduced = prefersReducedMotion()
    const gapMs = reduced ? 0 : (motion?.sectionGapMs ?? DEFAULT_UI_MOTION.sectionGapMs)
    const fadeMs = reduced ? 0 : (motion?.fadeMs ?? DEFAULT_UI_MOTION.fadeMs)
    const activeView = useRef<{ cancelled: boolean } | null>(null)

    // Starts a streamed view on the server
    const openView = useCallback(
        (viewId: string) =>
            doFetch(`/api/agents/${encodeURIComponent(agentId)}/views/${encodeURIComponent(viewId)}`, {
                method: 'POST',
                headers: { Accept: 'application/x-ndjson' },
            }),
        [agentId, doFetch],
    )

    // The start message, streamed again for each new chat (and for each agent on AI Chat)
    useEffect(() => {
        setStartSlots(null)
        setStartLabel(undefined)
        setStartFollowUps([])
        if (!startViewId) return setStartLoading(false)
        setStartLoading(true)
        const signal = { cancelled: false }
        ;(async () => {
            try {
                await readViewStream(await openView(startViewId), gapMs, (event) => {
                    if (event.type === 'start') {
                        setStartLoading(false)
                        setStartLabel(event.label)
                        setStartSlots(event.sections.map((s) => ({ template: s.template, title: s.title, state: null })))
                    } else if (event.type === 'section') {
                        setStartSlots((prev) => prev && prev.map((s, i) => (i === event.index ? { ...s, state: event.state } : s)))
                    } else if (event.type === 'done') {
                        setStartSlots((prev) => prev && failRemaining(prev))
                        setStartFollowUps(event.followUps)
                    } else if (event.type === 'error') {
                        throw new Error(event.message)
                    }
                }, signal)
            } catch (err) {
                if (signal.cancelled) return
                toast.error((err as Error).message || 'Could not load the start message.')
                setStartSlots((prev) => prev && failRemaining(prev))
            } finally {
                if (!signal.cancelled) setStartLoading(false)
            }
        })()
        return () => {
            signal.cancelled = true
        }
    }, [startViewId, chatKey, openView, gapMs])

    // Stops a view that is still streaming when the chat is reset
    useEffect(() => () => {
        if (activeView.current) activeView.current.cancelled = true
    }, [chatKey])

    // Buttons under the latest answer: the start view's follow-ups, a view's follow-ups, or the AI's suggest_followups
    const followUps = useMemo<FollowUp[]>(() => {
        if (busy || viewBusy) return []
        if (messages.length === 0) return startFollowUps
        const last = messages[messages.length - 1]
        if (last.role !== 'assistant') return []
        const viewPart = last.parts.find((p) => p.type === 'data-view-followups') as { data?: { followUps?: FollowUp[] } } | undefined
        if (viewPart?.data?.followUps) return viewPart.data.followUps.slice(0, 4)
        for (let i = last.parts.length - 1; i >= 0; i--) {
            const p = last.parts[i] as { type: string; toolName?: string; state?: string; output?: { ok?: unknown; questions?: unknown } }
            const name = p.type === 'dynamic-tool' ? p.toolName : p.type.startsWith('tool-') ? p.type.slice(5) : undefined
            if (name !== 'suggest_followups' || p.state !== 'output-available' || p.output?.ok !== true || !Array.isArray(p.output.questions)) continue
            return p.output.questions
                .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
                .slice(0, 5)
                .map((q) => ({ label: q, prompt: q }))
        }
        return []
    }, [messages, busy, viewBusy, startFollowUps])

    // A follow-up button: a prompt goes to the AI; a view shows the button text at once, then its sections build up
    const runFollowUp = useCallback(
        async (f: FollowUp) => {
            if (busy || viewBusy) return
            if (f.prompt) return send(f.prompt)
            if (!f.view) return
            const question = { id: crypto.randomUUID(), role: 'user', parts: [{ type: 'text', text: f.label }] } as UIMessage
            const answerId = crypto.randomUUID()
            let slots: Slot[] = []
            let label = f.label
            let started = false
            // Rewrites the answer message from the current sections (and the follow-ups once done)
            const writeAnswer = (followUps?: FollowUp[]) =>
                setMessages((prev) => {
                    const answer = {
                        id: answerId,
                        role: 'assistant',
                        parts: [
                            { type: 'text', text: `Here is the ${label.toLowerCase()}.` },
                            ...viewCards(slots, fadeMs, label),
                            ...(followUps ? [{ type: 'data-view-followups', data: { followUps } }] : []),
                        ],
                    } as UIMessage
                    return prev.some((m) => m.id === answerId) ? prev.map((m) => (m.id === answerId ? answer : m)) : [...prev, answer]
                })

            setMessages((prev) => [...prev, question])
            setViewBusy(true)
            const signal = { cancelled: false }
            activeView.current = signal
            try {
                await readViewStream(await openView(f.view), gapMs, (event) => {
                    if (event.type === 'start') {
                        started = true
                        label = event.label
                        slots = event.sections.map((s) => ({ template: s.template, title: s.title, state: null }))
                        writeAnswer()
                    } else if (event.type === 'section') {
                        slots = slots.map((s, i) => (i === event.index ? { ...s, state: event.state } : s))
                        writeAnswer()
                    } else if (event.type === 'done') {
                        slots = failRemaining(slots)
                        writeAnswer(event.followUps)
                    } else if (event.type === 'error') {
                        throw new Error(event.message)
                    }
                }, signal)
            } catch (err) {
                if (signal.cancelled) return
                toast.error((err as Error).message || 'Could not load this view.')
                if (started) {
                    slots = failRemaining(slots)
                    writeAnswer()
                } else {
                    // Nothing was shown yet: take the question back out so it isn't left unanswered
                    setMessages((prev) => prev.filter((m) => m.id !== question.id))
                }
            } finally {
                if (activeView.current === signal) activeView.current = null
                setViewBusy(false)
            }
        },
        [busy, viewBusy, send, openView, setMessages, gapMs, fadeMs],
    )

    // Stable between renders, so the chat only re-renders (and scrolls) when a section changes
    const startCards = useMemo(() => (startSlots ? viewCards(startSlots, fadeMs, startLabel) : null), [startSlots, fadeMs, startLabel])

    return {
        /** The start view's sections as chat cards (skeletons while loading); null when there is none */
        startCards,
        /** True until the start view's frames arrive (show the typing dots) */
        loading: startLoading && messages.length === 0,
        viewBusy,
        followUps,
        runFollowUp,
    }
}

// The follow-up buttons row under the latest answer
export function FollowUpButtons({ items, disabled, onPick }: { items: FollowUp[]; disabled?: boolean; onPick: (f: FollowUp) => void }) {
    if (!items.length) return null
    return (
        <div className='mt-2 flex flex-wrap gap-2' aria-label='Suggested follow-ups'>
            {items.map((f) => (
                <Button
                    key={`${f.view ?? ''}|${f.label}`}
                    variant='outline'
                    size='sm'
                    className='h-auto whitespace-normal text-left'
                    disabled={disabled}
                    onClick={() => onPick(f)}
                >
                    {f.label}
                </Button>
            ))}
        </div>
    )
}