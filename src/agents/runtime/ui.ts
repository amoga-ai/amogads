// AI UI for agents: the render_ui tool and its instructions, limited to the agent's ui.aiComponents (agent.json)
import { tool } from 'ai'
import { z } from 'zod'
import { getAgent } from '@/agents/registry'
import { aiUiInstructions, validateAiSpec } from '@/lib/render/ai-catalog'

// The AI components this agent may use; empty when its UI is fixed-only
function allowedFor(agentId: string): readonly string[] {
    const agent = getAgent(agentId)
    if (!agent || agent.ui.mode === 'fixed') return []
    return agent.ui.aiComponents
}

// Step: whether AI UI is on for this agent, and the short instructions for it
export async function readUiScope(agentId: string) {
    'use step'
    const allowed = allowedFor(agentId)
    return { enabled: allowed.length > 0, instructions: allowed.length ? aiUiInstructions(allowed) : '' }
}

// Step: checks an AI spec on the server against the agent's allowed components (never trusts the model)
export async function checkUiSpec(agentId: string, spec: unknown) {
    'use step'
    const allowed = allowedFor(agentId)
    if (!allowed.length) return { ok: false as const, error: 'Visual answers are not enabled for this agent.' }
    const result = validateAiSpec(spec, allowed)
    if (!result.ok) console.warn(`[agent-ui] ${agentId}: render_ui rejected: ${result.error}`)
    return result
}

// Loose input shape; the real checks happen in checkUiSpec
const renderUiInput = z.object({
    spec: z.object({
        root: z.string(),
        elements: z.record(
            z.string(),
            z
                .object({
                    type: z.string(),
                    props: z.record(z.string(), z.unknown()).default({}),
                    children: z.array(z.string()).default([]),
                })
                .passthrough(),
        ),
    }),
})

// The render_ui tool for an agent (add it only when readUiScope says AI UI is enabled)
export function uiTools(agentId: string) {
    return {
        render_ui: tool({
            description:
                'Show a visual answer (table, chart or KPI) built only from the allowed components. Returns ok:true when it is shown, or an error to fix and call again once.',
            inputSchema: renderUiInput,
            execute: async ({ spec }) => checkUiSpec(agentId, spec),
        }),
    }
}