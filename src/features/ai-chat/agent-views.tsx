'use client'
// Agent views on a chat page: the start message (the agent's start view) and the follow-up buttons under the latest answer.
// A view = MCP data shown in design-system templates, run on the server (no AI); a prompt follow-up goes to the AI.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import type { UIMessage } from 'ai'
import type { ViewResult } from '@/agents/runtime/views'
import { Button } from '@/design-system/components/ui/button'

export type FollowUp = { label: string; view?: string; prompt?: string }

// A view's sections as the chat's agent UI cards (design-system templates filled on the server)
export function viewCards(view: ViewResult) {
    return view.sections.map((s) => ({ type: 'data-agent-ui', data: { template: s.template, state: s.state } }))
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
}

export function useAgentViews({ agentId, startView: startViewId, chatKey, messages, setMessages, busy, send, fetchImpl }: Options) {
    const [startView, setStartView] = useState<ViewResult | null>(null)
    const [startLoading, setStartLoading] = useState(false)
    const [viewBusy, setViewBusy] = useState(false)
    const doFetch = fetchImpl ?? fetch

    // Runs one of the agent's views on the server
    const fetchView = useCallback(
        async (viewId: string): Promise<ViewResult | null> => {
            try {
                const res = await doFetch(`/api/agents/${encodeURIComponent(agentId)}/views/${encodeURIComponent(viewId)}`, { method: 'POST' })
                const data = (await res.json().catch(() => ({}))) as Partial<ViewResult> & { error?: string }
                if (!res.ok || !Array.isArray(data.sections)) throw new Error(data.error || 'Could not load this view.')
                return data as ViewResult
            } catch (err) {
                toast.error((err as Error).message || 'Could not load this view.')
                return null
            }
        },
        [agentId, doFetch]
    )

    // The start message, loaded again for each new chat (and for each agent on AI Chat)
    useEffect(() => {
        setStartView(null)
        if (!startViewId) return setStartLoading(false)
        setStartLoading(true)
        let cancelled = false
        void fetchView(startViewId).then((view) => {
            if (cancelled) return
            setStartView(view)
            setStartLoading(false)
        })
        return () => {
            cancelled = true
        }
    }, [startViewId, chatKey, fetchView])

    // Buttons under the latest answer: the start view's follow-ups, a view's follow-ups, or the AI's suggest_followups
    const followUps = useMemo<FollowUp[]>(() => {
        if (busy || viewBusy) return []
        if (messages.length === 0) return startView?.followUps ?? []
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
    }, [messages, busy, viewBusy, startView])

    // A follow-up button: a prompt goes to the AI; a view shows the button text right away, then its cards
    const runFollowUp = useCallback(
        async (f: FollowUp) => {
            if (busy || viewBusy) return
            if (f.prompt) return send(f.prompt)
            if (!f.view) return
            const question = { id: crypto.randomUUID(), role: 'user', parts: [{ type: 'text', text: f.label }] } as UIMessage
            setMessages((prev) => [...prev, question])
            setViewBusy(true)
            try {
                const view = await fetchView(f.view)
                // If it failed (a toast already says so), take the question back out so it isn't left unanswered
                if (!view) return setMessages((prev) => prev.filter((m) => m.id !== question.id))
                setMessages((prev) => [
                    ...prev,
                    {
                        id: crypto.randomUUID(),
                        role: 'assistant',
                        parts: [
                            { type: 'text', text: `Here is the ${view.label.toLowerCase()}.` },
                            ...viewCards(view),
                            { type: 'data-view-followups', data: { followUps: view.followUps } },
                        ],
                    } as UIMessage,
                ])
            } finally {
                setViewBusy(false)
            }
        },
        [busy, viewBusy, send, fetchView, setMessages]
    )

    return {
        startView,
        /** True while the start message or a view is loading (show the typing dots) */
        loading: viewBusy || (startLoading && messages.length === 0),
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