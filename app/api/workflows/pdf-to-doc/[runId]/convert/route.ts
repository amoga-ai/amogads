// Wakes the waiting run when the user clicks "Convert to Doc"
import { handlePdfToDocConvert } from '@/server/workflow-pdf-to-doc.handler'

export const runtime = 'nodejs'
export const POST = handlePdfToDocConvert