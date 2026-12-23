// Reconnects the chat to a run's stream, from where it left off
import { handlePdfToDocStream } from '@/server/workflow-pdf-to-doc.handler'

export const runtime = 'nodejs'
export const GET = handlePdfToDocStream