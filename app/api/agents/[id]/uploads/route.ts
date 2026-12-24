// POST /api/agents/:id/uploads: returns a short-lived upload link for the agent's file input
import { handleAgentUpload } from '@/agents/runtime/handler'

export const runtime = 'nodejs'
export const POST = handleAgentUpload