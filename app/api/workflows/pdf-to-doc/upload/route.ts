// Returns a short-lived link for uploading a PDF straight to MinIO
import { handlePdfToDocUploadUrl } from '@/server/workflow-pdf-to-doc.handler'

export const runtime = 'nodejs'
export const POST = handlePdfToDocUploadUrl