// HTTP handlers for the PDF to Doc agent: upload link, start run, resume stream, and the Convert click.
import { createUIMessageStreamResponse, type UIMessage } from 'ai'
import { getRun, resumeHook, start } from 'workflow/api'
import { createUploadUrl } from './storage'
import { getUserId, jsonError, storageErrorResponse } from './files.handler'
import { convertHookToken, pdfToDoc } from '@/agents/pdf-to-doc/workflow'
import { filesFor, isOwnPdfKey, MAX_PDF_BYTES, PDF_TYPE, userFolder } from '@/agents/pdf-to-doc/lib/files'

const RUN_ID = /^[\w-]{8,100}$/

// POST /api/workflows/pdf-to-doc/upload — validates the file details and returns a 5-minute upload link
export async function handlePdfToDocUploadUrl(req: Request) {
    const userId = await getUserId()
    if (!userId) return jsonError(401, 'Please sign in')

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
        return Response.json({ key, uploadUrl: await createUploadUrl(key, PDF_TYPE) })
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

// POST /api/workflows/pdf-to-doc — starts a run for the uploaded PDF and streams its updates
export async function handlePdfToDocPost(req: Request) {
    const userId = await getUserId()
    if (!userId) return jsonError(401, 'Please sign in')

    let messages: UIMessage[]
    try {
        messages = (await req.json()).messages
        if (!Array.isArray(messages)) throw new Error('messages missing')
    } catch {
        return jsonError(400, 'Invalid request')
    }

    const file = findPdf(messages)
    if (!file) return jsonError(400, 'Please upload a PDF file to convert.')
    if (!isOwnPdfKey(file.key, userId)) return jsonError(403, 'You can only convert your own files.')

    try {
        const run = await start(pdfToDoc, [{ userId, file }])
        return createUIMessageStreamResponse({ stream: run.readable, headers: { 'x-workflow-run-id': run.runId } })
    } catch (err) {
        console.error('[pdf-to-doc] start failed:', err)
        return jsonError(500, 'Could not start the conversion. Please try again.')
    }
}

type RunParams = { params: Promise<{ runId: string }> }

// GET /api/workflows/pdf-to-doc/:runId/stream?startIndex=N — resumes from where the chat left off (no repeats)
export async function handlePdfToDocStream(req: Request, { params }: RunParams) {
    if (!(await getUserId())) return jsonError(401, 'Please sign in')
    const { runId } = await params
    if (!RUN_ID.test(runId)) return jsonError(400, 'Invalid run id')

    const startIndex = Number(new URL(req.url).searchParams.get('startIndex') ?? '0')
    if (!Number.isSafeInteger(startIndex) || startIndex < 0) return jsonError(400, 'Invalid startIndex')

    try {
        const run = await getRun(runId)
        return createUIMessageStreamResponse({
            stream: run.getReadable({ startIndex }),
            headers: { 'x-workflow-run-id': runId },
        })
    } catch (err) {
        console.error('[pdf-to-doc] stream failed:', runId, err)
        return jsonError(404, 'Conversion not found')
    }
}

// POST /api/workflows/pdf-to-doc/:runId/convert — wakes the waiting run; the token only matches the run's own user
export async function handlePdfToDocConvert(_req: Request, { params }: RunParams) {
    const userId = await getUserId()
    if (!userId) return jsonError(401, 'Please sign in')
    const { runId } = await params
    if (!RUN_ID.test(runId)) return jsonError(400, 'Invalid run id')

    try {
        await resumeHook(convertHookToken(runId, userId), { action: 'convert' })
        return Response.json({ ok: true })
    } catch (err) {
        console.warn('[pdf-to-doc] convert: run is not waiting', runId, err)
        return jsonError(409, 'This file is not waiting for conversion (already converted or expired).')
    }
}