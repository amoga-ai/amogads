// POST /api/agents/:id/runs/:runId/actions: button actions on a run's card (e.g. convert)
import { handleAgentRunAction } from '@/agents/runtime/handler'

export const runtime = 'nodejs'
export const POST = handleAgentRunAction