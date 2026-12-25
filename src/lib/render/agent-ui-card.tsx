'use client'
// AgentUiCard: draws an agent's UI from a design-system template + state, with agent actions wired to the chat
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { PlaygroundRenderer, type AgentActionHandlers } from './renderer'
import { getAgentUiTemplate } from '@/design-system/agent-ui-templates'
import type { FileArtifact } from '@/features/ai-chat/types'

// What an agent sends: a template name and the data it shows
export type AgentUiData = { template: string; state?: Record<string, unknown> }

const AGENT_ID = /^[a-z][a-z0-9-]{1,40}$/
const RUN_ID = /^[A-Za-z0-9_-]{1,120}$/
const ACTION = /^[a-z][a-z0-9_-]{0,30}$/

// Short stable key for a state, so the UI redraws when the agent sends new data
function hashKey(text: string) {
    let h = 5381
    for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0
    return (h >>> 0).toString(36)
}

export function AgentUiCard({
    data,
    onOpenFile,
    onNewChat,
    onSend,
}: {
    data: AgentUiData
    onOpenFile: (file: FileArtifact) => void
    onNewChat?: () => void
    onSend?: (text: string) => void
}) {
    const spec = useMemo(() => getAgentUiTemplate(data?.template ?? ''), [data?.template])
    const stateJson = useMemo(() => JSON.stringify(data?.state ?? {}), [data?.state])
    const [busy, setBusy] = useState(false)

    // New data from the agent means the last click was handled
    useEffect(() => setBusy(false), [stateJson])

    const state = useMemo(() => ({ ...(data?.state ?? {}), busy }), [data?.state, busy])

    const handlers = useMemo<AgentActionHandlers>(
        () => ({
            // Tells the agent's waiting run which button was clicked; the card then updates from the stream
            runAction: async (params) => {
                const action = typeof params.action === 'string' ? params.action : ''
                const agentId = String(data?.state?.agentId ?? '')
                const runId = String(data?.state?.runId ?? '')
                if (busy || !ACTION.test(action) || !AGENT_ID.test(agentId) || !RUN_ID.test(runId)) return
                setBusy(true)
                try {
                    const res = await fetch(`/api/agents/${agentId}/runs/${encodeURIComponent(runId)}/actions`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action }),
                    })
                    if (!res.ok) {
                        const body = (await res.json().catch(() => ({}))) as { error?: string }
                        throw new Error(body.error || 'Could not start. Please try again.')
                    }
                } catch (err) {
                    toast.error((err as Error).message)
                    setBusy(false)
                }
            },
            // Opens a file in the side panel (same-origin file links only)
            openFile: (params) => {
                const url = typeof params.url === 'string' ? params.url : ''
                const name = typeof params.name === 'string' ? params.name : 'File'
                if (url.startsWith('/api/files?')) onOpenFile({ url, name })
            },
            // Sends a suggested question as a chat message
            sendMessage: (params) => {
                const text = typeof params.text === 'string' ? params.text.trim() : ''
                if (text && onSend) onSend(text.slice(0, 2000))
            },
            newChat: () => onNewChat?.(),
        }),
        [data?.state, busy, onOpenFile, onSend, onNewChat],
    )

    if (!spec) {
        return <p className='text-xs text-muted-foreground'>This content can&apos;t be shown.</p>
    }

    return (
        <div className='w-full max-w-xl'>
            <PlaygroundRenderer key={`${hashKey(stateJson)}-${busy ? 1 : 0}`} spec={spec} data={state} handlers={handlers} />
        </div>
    )
}