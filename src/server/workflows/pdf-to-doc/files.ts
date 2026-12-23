import { userSegment } from '@/server/storage'
// Shared limits, types and bucket paths for the PDF to Doc flow (used by routes and the workflow).
export const MAX_PDF_BYTES = 20 * 1024 * 1024
export const PDF_TYPE = 'application/pdf'
export const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

const ROOT = 'pdf-to-doc'

// Each user's files live in their own folder
export const userFolder = (userId: string) => `${ROOT}/${userSegment(userId)}`

// All files of one conversion live together in one folder
export const filesFor = (folder: string) => ({
    pdf: `${folder}/original.pdf`,
    json: `${folder}/docling.json`,
    docx: `${folder}/converted.docx`,
})

// True only for a source PDF inside this user's own folder
export const isOwnPdfKey = (key: string, userId: string) =>
    key.startsWith(`${userFolder(userId)}/`) && key.endsWith('/original.pdf') && !key.includes('..')

export type FileRef = { key: string; name: string; size: number }

// What the chat card shows; the workflow updates this one data part as the flow moves on
export type PdfToDocData = {
    runId?: string
    stage: 'uploaded' | 'converting' | 'done' | 'error'
    source: FileRef
    result?: FileRef
    progress?: number
    message?: string
}