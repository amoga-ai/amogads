// Returns a run and its event log for the Timeline tab
import { handleAgentFlowRunTrace } from '@/server/agent-flow-runs.handler'

export const runtime = 'nodejs'
export const GET = handleAgentFlowRunTrace