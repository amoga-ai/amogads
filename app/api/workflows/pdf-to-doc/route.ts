// Starts a PDF to Doc run for the uploaded file
import { handlePdfToDocPost } from '@/server/workflow-pdf-to-doc.handler'

export const runtime = 'nodejs'
export const POST = handlePdfToDocPost