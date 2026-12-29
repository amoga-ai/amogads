// The Commerce Analyst's server code: start a run for each chat turn, and resume its stream. Called only through the shared agent door.
import { createModelCallToUIChunkTransform } from '@ai-sdk/workflow'
import { createUIMessageStreamResponse, type UIMessage } from 'ai'
import { getRun, start } from 'workflow/api'
import { jsonError } from '@/server/files.handler'
import type { AgentContext, InternalAgentServer, RunContext } from '../runtime/handler'
import { commerceAnalyst } from './workflow'
import { findModelChoice } from '../runtime/ai'

const MAX_BODY_CHARS = 500_000 // guards the server against oversized chat histories
const MAX_MESSAGES = 40 // only the latest messages go to the model

// Starts one run for this chat turn and streams it to the chat
async function chat(req: Request, { runAttributes, agent }: AgentContext) {
    let messages: UIMessage[]
    let model: string | undefined
    try {
        const raw = await req.text()
        if (raw.length > MAX_BODY_CHARS) return jsonError(413, 'This chat is too long. Please start a new chat.')
        const body = JSON.parse(raw) as { messages?: unknown; model?: unknown }
        if (!Array.isArray(body.messages) || body.messages.length === 0) throw new Error('messages missing')
        messages = body.messages as UIMessage[]
        // Only models from this agent's ai.models list are accepted
        if (body.model !== undefined && body.model !== null) {
            if (agent.type !== 'internal' || !findModelChoice(agent, body.model)) return jsonError(400, 'This model is not available for this agent.')
            model = body.model as string
        }
    } catch {
        return jsonError(400, 'Invalid request')
    }

    try {
        const run = await start(commerceAnalyst, [messages.slice(-MAX_MESSAGES), model], { attributes: { ...runAttributes, model: model ?? 'default' } })
        return createUIMessageStreamResponse({
            stream: run.readable.pipeThrough(createModelCallToUIChunkTransform()),
            headers: { 'x-workflow-run-id': run.runId },
        })
    } catch (err) {
        console.error('[commerce-analyst] start failed:', err)
        return jsonError(500, 'Could not start the analyst. Please try again.')
    }
}

// Resumes the stream, skipping the UI chunks the chat already has
async function stream(req: Request, { runId }: RunContext) {
    const startIndex = Number(new URL(req.url).searchParams.get('startIndex') ?? '0')
    if (!Number.isSafeInteger(startIndex) || startIndex < 0) return jsonError(400, 'Invalid startIndex')
    try {
        const run = await getRun(runId)
        return createUIMessageStreamResponse({
            stream: run.getReadable({ startIndex: 0 }).pipeThrough(createModelCallToUIChunkTransform({ uiStartIndex: startIndex })),
            headers: { 'x-workflow-run-id': runId },
        })
    } catch (err) {
        console.error('[commerce-analyst] stream failed:', runId, err)
        return jsonError(404, 'Run not found')
    }
}

export const commerceAnalystServer: InternalAgentServer = { chat, stream }