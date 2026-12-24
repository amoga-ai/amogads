// POST /api/agents/:id/chat: starts a run of an internal agent
import { handleAgentChat } from '@/agents/runtime/handler'

export const runtime = 'nodejs'
export const POST = handleAgentChat