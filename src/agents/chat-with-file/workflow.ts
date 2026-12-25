// Chat with File workflow: verify upload → wait for a button → Docling → save JSON → build .docx (chat steps added next).
import type { UIMessageChunk } from 'ai'
import { createHook, FatalError, getWorkflowMetadata, getWritable, sleep } from 'workflow'
import { filesFor, MAX_CHAT_CHARS, type FileRef, type ChatWithFileData } from './lib/files'
import { buildDocx, checkDocling, emit, saveDocumentText, saveDoclingJson, startDocling, verifyPdf, suggestQuestions } from './steps'
import { CARD_TEMPLATE, fileCardState } from './lib/ui'

export type ChatWithFileInput = { userId: string; file: { key: string; name: string } }
export type ConvertEvent = { action: 'convert' | 'chat' | 'scan' }

// Only the same user can wake their own run: the server builds this from the session, never from the browser
export const convertHookToken = (runId: string, userId: string) => `chat-with-file:${runId}:${userId}`

const POLL_INTERVAL = '3s' // pause between Docling checks (workflow sleep: costs nothing while waiting)
const MAX_CONVERT_MS = 10 * 60_000 // give up after 10 minutes of real time
const GENERIC_ERROR = 'Conversion failed. Please try again or check if the PDF is corrupted.'

const card = (runId: string, data: ChatWithFileData): UIMessageChunk => ({
    type: 'data-agent-ui',
    id: 'card',
    data: { template: CARD_TEMPLATE, state: fileCardState(runId, data) },
})

const say = (id: string, text: string): UIMessageChunk[] => [
    { type: 'text-start', id },
    { type: 'text-delta', id, delta: text },
    { type: 'text-end', id },
]

export async function chatWithFile(input: ChatWithFileInput) {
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
        await emit(writable, [...say('uploaded', 'File uploaded successfully.'), card(runId, { stage: 'uploaded', source, inputHint: 'Choose an option on the card to continue' })])

        // 3. Clicks arrive through the same hook: first a button on the PDF, later "Chat with file" on the scanned doc
        const clicks = hook[Symbol.asyncIterator]()
        const nextClick = async () => {
            const result = await Promise.race([clicks.next(), sleep('24h').then(() => null)])
            return result && !result.done ? result.value : null
        }
        const clicked = await nextClick()
        if (!clicked) {
            await emit(
                writable,
                [card(runId, { stage: 'error', source, message: 'This file expired. Upload it again to start over.' }), { type: 'finish' }],
                true,
            )
            return { status: 'expired' as const }
        }
        const scanning = clicked.action === 'scan'

        // 4. Convert with Docling, polling until done (max ~10 min)
        await emit(writable, [card(runId, { stage: 'converting', source, progress: 10, message: scanning ? 'Sending to scanner…' : 'Sending to converter…' })])
        const taskId = await startDocling(source.key, source.name, scanning)

        // Poll Docling every few seconds until done; the limit is real time, not a number of polls
        const convertStart = Date.now() // deterministic inside workflows (replays see the same value)
        let lastShown = ''
        while (true) {
            const { status, error } = await checkDocling(taskId)
            if (status === 'success') break
            if (status === 'failure') throw new FatalError(error ? `Conversion failed: ${error}` : GENERIC_ERROR)

            const elapsed = Date.now() - convertStart
            if (elapsed > MAX_CONVERT_MS) throw new FatalError('Conversion took too long. Please try again.')

            // Update the card only when what it shows changes (message, or progress in 5% steps)
            const message = status === 'pending' ? 'Waiting in queue…' : scanning ? 'Scanning pages (OCR)…' : 'Reading PDF structure…'
            const progress = 20 + Math.min(55, Math.floor(elapsed / 10_000) * 5)
            if (`${message}|${progress}` !== lastShown) {
                lastShown = `${message}|${progress}`
                await emit(writable, [card(runId, { stage: 'converting', source, progress, message })])
            }

            await sleep(POLL_INTERVAL)
        }

        // 5. Keep the JSON (needed by both paths)
        const jsonKey = scanning ? paths.scanJson : paths.json
        await saveDoclingJson(taskId, jsonKey)

        // Makes the document ready for chat: text for the AI, size check, suggestions, "You're now chatting…"
        const startChat = async (fromKey: string, chatName: string, scanned?: FileRef) => {
            await emit(writable, [card(runId, { stage: 'converting', source, scanned, progress: 90, message: 'Preparing the document for chat…' })])
            const document = await saveDocumentText(fromKey, paths.text)
            if (document.chars === 0) throw new FatalError('No readable text was found in this document.')
            if (document.chars > MAX_CHAT_CHARS) {
                throw new FatalError(`This document is too large to chat with (about ${document.pages} pages). Please upload a shorter file.`)
            }
            await emit(writable, [card(runId, { stage: 'converting', source, scanned, progress: 95, message: 'Suggesting questions…' })])
            const suggestions = await suggestQuestions(paths.text, chatName)
            await emit(
                writable,
                [
                    card(runId, { stage: 'chat-ready', source, scanned, document, suggestions, progress: 100 }),
                    ...say('chat-ready', `You're now chatting with ${chatName}.`),
                    { type: 'finish' },
                ],
                true,
            )
            return { status: 'chat-ready' as const, document }
        }

        // 6a. "Chat with file" on the PDF
        if (clicked.action === 'chat') return await startChat(jsonKey, source.name)

        // 6b. "Scan PDF": Word file from the scanned text, then wait for "Chat with file" on it
        if (scanning) {
            await emit(writable, [card(runId, { stage: 'converting', source, progress: 90, message: 'Creating the scanned Word document…' })])
            const scannedName = `${baseName}-ocr.docx`
            const { size } = await buildDocx(jsonKey, paths.scanDocx, `${baseName}-ocr`)
            const scanned: FileRef = { key: paths.scanDocx, name: scannedName, size }
            await emit(writable, [
                card(runId, { stage: 'scanned', source, scanned, progress: 100, inputHint: 'Click "Chat with file" to ask questions' }),
                ...say('scanned', 'Your scanned document is ready. Click "Chat with file" to ask questions about it.'),
            ])

            // Other buttons can't be clicked now; anything but "chat" is ignored
            let next = await nextClick()
            while (next && next.action !== 'chat') next = await nextClick()
            if (!next) {
                await emit(writable, [{ type: 'finish' }], true)
                return { status: 'scanned' as const, scanned }
            }
            return await startChat(jsonKey, scannedName, scanned)
        }

        // 6c. "Convert to Doc": build the Word file and show the result
        await emit(writable, [card(runId, { stage: 'converting', source, progress: 85, message: 'Creating Word document…' })])
        const { size } = await buildDocx(jsonKey, paths.docx, baseName)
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