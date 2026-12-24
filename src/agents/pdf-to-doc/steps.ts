// Steps of the PDF to Doc workflow. Results are saved per step; failures retry unless they throw FatalError.
import type { UIMessageChunk } from 'ai'
import { FatalError } from 'workflow'
import { deleteFile, getFileBytes, headFile, putFile, readFileStart } from '@/server/storage'
import { getResult, getStatus, startConversion, type DoclingDocument } from './lib/docling'
import { doclingToDocx } from './lib/to-docx'
import { DOCX_TYPE, MAX_PDF_BYTES } from './lib/files'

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

// Sends the PDF to Docling and returns its task id
export async function startDocling(key: string, fileName: string) {
    'use step'
    const pdf = (await getFileBytes(key)) as Uint8Array<ArrayBuffer>
    return startConversion(pdf, fileName)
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