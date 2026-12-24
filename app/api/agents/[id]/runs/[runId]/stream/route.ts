// GET /api/agents/:id/runs/:runId/stream: resumes a run's live updates
import { handleAgentRunStream } from '@/agents/runtime/handler'

export const runtime = 'nodejs'
export const GET = handleAgentRunStream