// Chat with File's server code: upload link, start run, resume stream and the card's actions. Called only through the shared agent door.
import { createModelCallToUIChunkTransform } from '@ai-sdk/workflow'
import { getWorld } from 'workflow/runtime'
import { headFile } from '@/server/storage'
import { askFile } from './qa-workflow'
import { createUIMessageStreamResponse, type UIMessage } from 'ai'
import { getRun, resumeHook, start } from 'workflow/api'
import { createUploadUrl } from '@/server/storage'
import { jsonError, storageErrorResponse } from '@/server/files.handler'
import type { AgentContext, InternalAgentServer, RunContext } from '../runtime/handler'
import { convertHookToken, chatWithFile } from './workflow'
import { filesFor, isOwnPdfKey, MAX_PDF_BYTES, PDF_TYPE, userFolder } from './lib/files'

// Checks the file details and returns a 5-minute upload link
async function upload(req: Request, { userId }: AgentContext) {
    let body: { fileName?: unknown; size?: unknown; contentType?: unknown }
    try {
        body = await req.json()
    } catch {
        return jsonError(400, 'Invalid request')
    }

    const fileName = typeof body.fileName === 'string' ? body.fileName.trim() : ''
    const size = typeof body.size === 'number' ? body.size : 0
    if (!fileName.toLowerCase().endsWith('.pdf') || (body.contentType && body.contentType !== PDF_TYPE)) {
        return jsonError(400, 'Invalid file format. Please upload a PDF.')
    }
    if (size <= 0 || size > MAX_PDF_BYTES) return jsonError(400, 'The file must be smaller than 20 MB.')

    const key = filesFor(`${userFolder(userId)}/${crypto.randomUUID()}`).pdf
    try {
        return Response.json({ key, uploadUrl: await createUploadUrl(key, PDF_TYPE), contentType: PDF_TYPE })
    } catch (err) {
        return storageErrorResponse(err)
    }
}

// Finds the uploaded PDF in the latest user message (its url is our /api/files?key=... link)
function findPdf(messages: UIMessage[]) {
    const last = [...messages].reverse().find((m) => m.role === 'user')
    const part = last?.parts.find((p) => p.type === 'file' && p.mediaType === PDF_TYPE)
    if (!part || part.type !== 'file') return null
    try {
        const key = new URL(part.url, 'http://local').searchParams.get('key')
        return key ? { key, name: (part.filename || 'document.pdf').slice(0, 200) } : null
    } catch {
        return null
    }
}

const MAX_BODY_CHARS = 500_000 // guards the server against oversized chat histories
const MAX_QA_MESSAGES = 12 // the latest questions and answers sent with each question

// A message with a PDF starts the upload flow; a text message is a question about the chat's document
async function chat(req: Request, { userId, runAttributes }: AgentContext) {
    let body: { messages?: unknown; document?: { key?: unknown } }
    try {
        const raw = await req.text()
        if (raw.length > MAX_BODY_CHARS) return jsonError(413, 'This chat is too long. Please start a new chat.')
        body = JSON.parse(raw)
    } catch {
        return jsonError(400, 'Invalid request')
    }
    const messages = body.messages as UIMessage[]
    if (!Array.isArray(messages) || messages.length === 0) return jsonError(400, 'Invalid request')

    // Upload flow (unchanged)
    const file = findPdf(messages)
    if (file) {
        if (!isOwnPdfKey(file.key, userId)) return jsonError(403, 'You can only use your own files.')
        try {
            const run = await start(chatWithFile, [{ userId, file }], { attributes: runAttributes })
            return createUIMessageStreamResponse({ stream: run.readable, headers: { 'x-workflow-run-id': run.runId } })
        } catch (err) {
            console.error('[chat-with-file] start failed:', err)
            return jsonError(500, 'Could not start. Please try again.')
        }
    }

    // Question flow: the document must be this user's and ready for chat
    const sourceKey = typeof body.document?.key === 'string' ? body.document.key : ''
    if (!sourceKey) return jsonError(400, 'Please upload a PDF and click "Chat with file" first.')
    if (!isOwnPdfKey(sourceKey, userId)) return jsonError(403, 'You can only chat with your own files.')
    const textKey = filesFor(sourceKey.slice(0, sourceKey.lastIndexOf('/'))).text
    if (!(await headFile(textKey).catch(() => null))) return jsonError(404, 'This document is not ready for chat. Please upload it again.')

    // Only the text of recent messages goes to the AI (never the PDF or cards)
    const textOnly = messages
        .map((m) => ({ ...m, parts: m.parts.filter((p) => p.type === 'text') }))
        .filter((m) => m.parts.length > 0)
        .slice(-MAX_QA_MESSAGES)
    const fileName = findPdf(messages.filter((m) => m.role === 'user').slice(0, 1))?.name ?? 'document.pdf'

    try {
        const run = await start(askFile, [{ messages: textOnly, textKey, fileName }], { attributes: { ...runAttributes, mode: 'qa' } })
        return createUIMessageStreamResponse({
            stream: run.readable.pipeThrough(createModelCallToUIChunkTransform()),
            headers: { 'x-workflow-run-id': run.runId },
        })
    } catch (err) {
        console.error('[chat-with-file] question failed:', err)
        return jsonError(500, 'Could not answer right now. Please try again.')
    }
}

// Resumes a run's stream; question runs (mode "qa") stream model output, upload runs stream cards
async function stream(req: Request, { runId }: RunContext) {
    const startIndex = Number(new URL(req.url).searchParams.get('startIndex') ?? '0')
    if (!Number.isSafeInteger(startIndex) || startIndex < 0) return jsonError(400, 'Invalid startIndex')
    try {
        const info = await (await getWorld()).runs.get(runId, { resolveData: 'none' })
        const isQuestion = (info as { attributes?: Record<string, string> }).attributes?.mode === 'qa'
        const run = await getRun(runId)
        const readable = isQuestion
            ? run.getReadable({ startIndex: 0 }).pipeThrough(createModelCallToUIChunkTransform({ uiStartIndex: startIndex }))
            : run.getReadable({ startIndex })
        return createUIMessageStreamResponse({ stream: readable, headers: { 'x-workflow-run-id': runId } })
    } catch (err) {
        console.error('[chat-with-file] stream failed:', runId, err)
        return jsonError(404, 'Run not found')
    }
}

// Buttons on the card. "convert" wakes the waiting run; the token only matches the run's own user.
async function action(name: string, _payload: Record<string, unknown>, { userId, runId }: RunContext) {
    if (name !== 'convert' && name !== 'chat' && name !== 'scan') return jsonError(400, 'Unknown action')
    try {
        await resumeHook(convertHookToken(runId, userId), { action: name })
        return Response.json({ ok: true })
    } catch (err) {
        console.warn('[chat-with-file] convert: run is not waiting', runId, err)
        return jsonError(409, 'This file is not waiting for conversion (already converted or expired).')
    }
}

export const chatWithFileServer: InternalAgentServer = { upload, chat, stream, action }