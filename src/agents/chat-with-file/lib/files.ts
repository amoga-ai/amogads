import { userSegment } from '@/server/storage'
// Shared limits, types and bucket paths for the Chat with File flow (used by routes and the workflow).
export const MAX_PDF_BYTES = 20 * 1024 * 1024
export const PDF_TYPE = 'application/pdf'
export const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
export const TEXT_TYPE = 'text/markdown; charset=utf-8'
// Largest document text we chat with (about 60k tokens, roughly 100 pages); bigger files get a clear message
export const MAX_CHAT_CHARS = 250_000

const ROOT = 'chat-with-file'

// Each user's files live in their own folder
export const userFolder = (userId: string) => `${ROOT}/${userSegment(userId)}`

// All files of one conversion live together in one folder
export const filesFor = (folder: string) => ({
    pdf: `${folder}/original.pdf`,
    json: `${folder}/docling.json`,
    docx: `${folder}/converted.docx`,
    text: `${folder}/document.md`,
    scanJson: `${folder}/docling-scan.json`,
    scanDocx: `${folder}/scanned.docx`,
})

// True only for a source PDF inside this user's own folder
export const isOwnPdfKey = (key: string, userId: string) =>
    key.startsWith(`${userFolder(userId)}/`) && key.endsWith('/original.pdf') && !key.includes('..')

export type FileRef = { key: string; name: string; size: number }

// What the chat card shows; the workflow updates this one data part as the flow moves on
export type ChatWithFileData = {
    runId?: string
    stage: 'uploaded' | 'converting' | 'done' | 'scanned' | 'chat-ready' | 'error'
    scanned?: FileRef
    source: FileRef
    result?: FileRef
    document?: { pages: number; chars: number }
    suggestions?: string[]
    progress?: number
    message?: string
    inputHint?: string
}