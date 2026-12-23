// Returns one run and its steps for the Agent Flow Runs page
import { handleAgentFlowRunGet } from '@/server/agent-flow-runs.handler'

export const runtime = 'nodejs'
export const GET = handleAgentFlowRunGet