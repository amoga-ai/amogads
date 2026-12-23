// PDF to Doc workflow (no AI): verify upload → wait for "Convert" → Docling → save JSON → build .docx → show result.
import type { UIMessageChunk } from 'ai'
import { createHook, FatalError, getWorkflowMetadata, getWritable, sleep } from 'workflow'
import { filesFor, type FileRef, type PdfToDocData } from './files'
import { buildDocx, checkDocling, emit, saveDoclingJson, startDocling, verifyPdf } from './steps'

export type PdfToDocInput = { userId: string; file: { key: string; name: string } }
export type ConvertEvent = { action: 'convert' }

// Only the same user can wake their own run: the server builds this from the session, never from the browser
export const convertHookToken = (runId: string, userId: string) => `pdf-to-doc:${runId}:${userId}`

const MAX_POLLS = 60 // ~10 minutes (each check waits up to 10 s)
const GENERIC_ERROR = 'Conversion failed. Please try again or check if the PDF is corrupted.'

const card = (runId: string, data: PdfToDocData): UIMessageChunk => ({
    type: 'data-pdf-to-doc',
    id: 'card',
    data: { ...data, runId },
})

const say = (id: string, text: string): UIMessageChunk[] => [
    { type: 'text-start', id },
    { type: 'text-delta', id, delta: text },
    { type: 'text-end', id },
]

export async function pdfToDoc(input: PdfToDocInput) {
    'use workflow'

    const { workflowRunId: runId } = getWorkflowMetadata()
    const writable = getWritable<UIMessageChunk>()
    const paths = filesFor(input.file.key.slice(0, input.file.key.lastIndexOf('/')))
    const baseName = input.file.name.replace(/\.pdf$/i, '').trim() || 'document'
    let source: FileRef = { key: input.file.key, name: input.file.name, size: 0 }

    await emit(writable, [{ type: 'start' }])

    try {
        // 1. Check the uploaded file
        source = { ...source, size: (await verifyPdf(source.key)).size }

        // 2. Create the Convert hook BEFORE showing the button, so even an instant click finds it
        const hook = createHook<ConvertEvent>({ token: convertHookToken(runId, input.userId) })
        await emit(writable, [...say('uploaded', 'File uploaded successfully.'), card(runId, { stage: 'uploaded', source })])

        // 3. Wait for the Convert click (max 24 h)
        const clicked = await Promise.race([hook, sleep('24h').then(() => null)])
        if (!clicked) {
            await emit(
                writable,
                [card(runId, { stage: 'error', source, message: 'This conversion expired. Upload the file again to start over.' }), { type: 'finish' }],
                true,
            )
            return { status: 'expired' as const }
        }

        // 4. Convert with Docling, polling until done (max ~10 min)
        await emit(writable, [card(runId, { stage: 'converting', source, progress: 10, message: 'Sending to converter…' })])
        const taskId = await startDocling(source.key, source.name)

        let finished = false
        for (let i = 0; i < MAX_POLLS && !finished; i++) {
            const { status, error } = await checkDocling(taskId)
            if (status === 'success') finished = true
            else if (status === 'failure') throw new FatalError(error ? `Conversion failed: ${error}` : GENERIC_ERROR)
            else {
                await emit(writable, [
                    card(runId, {
                        stage: 'converting',
                        source,
                        progress: Math.min(20 + i * 2, 75),
                        message: status === 'pending' ? 'Waiting in queue…' : 'Reading PDF structure…',
                    }),
                ])
            }
        }
        if (!finished) throw new FatalError('Conversion took too long. Please try again.')

        // 5. Keep the JSON, build the Word file, show the result
        await emit(writable, [card(runId, { stage: 'converting', source, progress: 85, message: 'Creating Word document…' })])
        await saveDoclingJson(taskId, paths.json)
        const { size } = await buildDocx(paths.json, paths.docx, baseName)
        const result: FileRef = { key: paths.docx, name: `${baseName}.docx`, size }

        await emit(
            writable,
            [card(runId, { stage: 'done', source, result, progress: 100 }), ...say('done', 'Your Word document is ready.'), { type: 'finish' }],
            true,
        )
        return { status: 'done' as const, result }
    } catch (err) {
        const message = err instanceof Error && err.name === 'FatalError' ? err.message : GENERIC_ERROR
        try {
            await emit(writable, [card(runId, { stage: 'error', source, message }), { type: 'finish' }], true)
        } catch {
            // stream already closed; the run is still marked failed below
        }
        throw err // marks the run as failed in the workflow tables
    }
}