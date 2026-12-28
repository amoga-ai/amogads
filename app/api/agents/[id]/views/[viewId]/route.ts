// POST /api/agents/:id/views/:viewId: runs a preset button's view (MCP data into a design-system template, no AI)
import { handleAgentView } from '@/agents/runtime/handler'

export const runtime = 'nodejs'
export const POST = handleAgentView