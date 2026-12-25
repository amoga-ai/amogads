// Steps of the Chat with File workflow. Results are saved per step; failures retry unless they throw FatalError.
import type { UIMessageChunk } from 'ai'
import { FatalError } from 'workflow'
import { deleteFile, getFileBytes, headFile, putFile, readFileStart } from '@/server/storage'
import { getResult, getStatus, startConversion, type DoclingDocument } from '../pdf-to-doc/lib/docling'
import { doclingToDocx } from '../pdf-to-doc/lib/to-docx'
import { DOCX_TYPE, MAX_CHAT_CHARS, MAX_PDF_BYTES, TEXT_TYPE } from './lib/files'
import { doclingToMarkdown } from './lib/to-markdown'
import { generateText } from 'ai'
import { z } from 'zod'
import settings from './agent.json'
import { openRouterModel } from '../runtime/ai'
import { getSkillInstructions } from '../runtime/skills'
import { scanOptions } from './lib/scan'

// Confirms the uploaded file exists, is within the size limit and really is a PDF; removes it if not
export async function verifyPdf(key: string) {
    'use step'
    const info = await headFile(key)
    if (!info) throw new FatalError('The uploaded file was not found. Please upload it again.')

    if (info.size === 0 || info.size > MAX_PDF_BYTES) {
        await deleteFile(key)
        throw new FatalError(info.size === 0 ? 'The file is empty.' : 'The file is larger than 20 MB.')
    }

    const start = await readFileStart(key, 5)
    if (new TextDecoder().decode(start) !== '%PDF-') {
        await deleteFile(key)
        throw new FatalError('Invalid file format. Please upload a PDF.')
    }
    return { size: info.size }
}

// Sends the PDF to Docling and returns its task id; `scan` turns on the scan (OCR) settings from agent.json
export async function startDocling(key: string, fileName: string, scan = false) {
    'use step'
    const pdf = (await getFileBytes(key)) as Uint8Array<ArrayBuffer>
    return startConversion(pdf, fileName, scan ? scanOptions(settings.id) : undefined)
}

// Checks the Docling job (waits up to 10 s on Docling's side)
export async function checkDocling(taskId: string) {
    'use step'
    return getStatus(taskId, 10)
}

// Fetches the result once and keeps it in MinIO, so a retry never needs Docling's (single-use) result again
export async function saveDoclingJson(taskId: string, jsonKey: string) {
    'use step'
    if (await headFile(jsonKey)) return
    const doc = await getResult(taskId)
    await putFile(jsonKey, new TextEncoder().encode(JSON.stringify(doc)), 'application/json')
}

// Builds the Word file from the saved JSON and stores it next to the PDF
export async function buildDocx(jsonKey: string, docxKey: string, title: string) {
    'use step'
    let doc: DoclingDocument
    try {
        doc = JSON.parse(new TextDecoder().decode(await getFileBytes(jsonKey)))
    } catch (err) {
        if (err instanceof SyntaxError) throw new FatalError('Saved conversion data is corrupted')
        throw err
    }
    const bytes = await doclingToDocx(doc, title)
    await putFile(docxKey, bytes, DOCX_TYPE)
    return { size: bytes.byteLength }
}

// Turns the saved Docling JSON into the document text the AI reads, and stores it next to the PDF
export async function saveDocumentText(jsonKey: string, textKey: string) {
    'use step'
    let doc: unknown
    try {
        doc = JSON.parse(new TextDecoder().decode(await getFileBytes(jsonKey)))
    } catch (err) {
        if (err instanceof SyntaxError) throw new FatalError('Saved conversion data is corrupted')
        throw err
    }
    const { markdown, pages } = doclingToMarkdown(doc)
    await putFile(textKey, new TextEncoder().encode(markdown), TEXT_TYPE)
    return { pages, chars: markdown.length }
}

// Reads the saved document text for a question (the AI's only source)
export async function readDocumentText(textKey: string) {
    'use step'
    if (!(await headFile(textKey))) throw new FatalError('This document is no longer available. Please upload it again.')
    const text = new TextDecoder().decode(await getFileBytes(textKey))
    if (text.length > MAX_CHAT_CHARS) throw new FatalError('This document is too large to chat with.')
    return text
}

// Writes chat stream chunks (cards, text) for the browser; closes the stream at the end of the run
export async function emit(writable: WritableStream<UIMessageChunk>, chunks: UIMessageChunk[], close = false) {
    'use step'
    const writer = writable.getWriter()
    try {
        for (const chunk of chunks) await writer.write(chunk)
    } finally {
        writer.releaseLock()
    }
    if (close) await writable.close()
}

const SUGGEST_MAX_CHARS = 60_000 // enough of the document to suggest good questions
const SuggestionsSchema = z.array(z.string())

// Asks the AI (with the suggest-questions skill) for exactly 3 questions the document answers.
// Suggestions are optional: after 2 tries without a usable list, it returns [] instead of failing the run.
export async function suggestQuestions(textKey: string, fileName: string): Promise<string[]> {
    'use step'
    try {
        const [instructions, bytes] = await Promise.all([getSkillInstructions(settings.id, 'suggest-questions'), getFileBytes(textKey)])
        const text = new TextDecoder().decode(bytes).slice(0, SUGGEST_MAX_CHARS)
        const prompt = `<document name="${fileName.replace(/["<>]/g, '')}">\n${text}\n</document>`

        for (let attempt = 1; attempt <= 2; attempt++) {
            const { text: reply, finishReason } = await generateText({
                model: openRouterModel(settings.id),
                system: instructions,
                prompt,
                // A short task: little thinking needed; room for thinking + the list (thinking counts against this limit)
                reasoning: 'low',
                maxOutputTokens: 6_000,
                abortSignal: AbortSignal.timeout(60_000),
            })
            const json = reply.match(/\[[\s\S]*\]/)?.[0]
            const parsed = SuggestionsSchema.safeParse(json ? JSON.parse(json) : null)
            const unique = parsed.success
                ? [...new Set(parsed.data.map((q) => q.trim()).filter((q) => q.length >= 5 && q.length <= 120))]
                : []
            if (unique.length >= 3) return unique.slice(0, 3)
            console.warn(
                `[chat-with-file] suggestions attempt ${attempt}: ${unique.length} usable (finish: ${finishReason}):`,
                reply.slice(0, 200),
            )
        }
        return []
    } catch (err) {
        console.warn('[chat-with-file] suggestions failed:', err instanceof Error ? err.message : err)
        return []
    }
}