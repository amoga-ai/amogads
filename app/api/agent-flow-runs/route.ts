// Lists internal agent workflow runs for the Agent Flow Runs page
import { handleAgentFlowRunsList } from '@/server/agent-flow-runs.handler'

export const runtime = 'nodejs'
export const GET = handleAgentFlowRunsList