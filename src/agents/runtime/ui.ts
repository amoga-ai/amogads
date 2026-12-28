// AI UI for agents: the render_ui tool and its instructions, limited to the agent's ui.aiComponents (agent.json)
import { tool, type StopCondition, type ToolSet } from 'ai'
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

// Follow-up suggestions for this agent (chat.suggestions in agent.json); 0 when off
function suggestionCount(agentId: string): number {
    const agent = getAgent(agentId)
    if (!agent || agent.type !== 'internal' || agent.ai.mode !== 'model') return 0
    return agent.chat.suggestions.enabled ? agent.chat.suggestions.count : 0
}

// Step: whether suggestion buttons are on for this agent, and the short instructions for them
export async function readSuggestScope(agentId: string) {
    'use step'
    const count = suggestionCount(agentId)
    return {
        enabled: count > 0,
        instructions: count
            ? `Follow-ups: write your full answer first, then call suggest_followups as your very last action, with ${count} short questions (under 80 characters each) the user is likely to ask next and that you can answer with your tools. Write them the way the user would type them. Never write anything after calling it, and do not mention the questions in your text. Skip it if you could not answer the question.`
            : '',
    }
}

// Step: cleans the model's suggestions on the server (one line each, no duplicates, at most the agent's count)
export async function checkSuggestions(agentId: string, questions: string[]) {
    'use step'
    const count = suggestionCount(agentId)
    if (!count) return { ok: false as const, error: 'Suggestions are not enabled for this agent.' }
    const seen = new Set<string>()
    const clean: string[] = []
    for (const raw of questions) {
        const text = raw.replace(/\s+/g, ' ').trim().slice(0, 120)
        const key = text.toLowerCase()
        if (text.length < 3 || seen.has(key)) continue
        seen.add(key)
        clean.push(text)
        if (clean.length === count) break
    }
    return clean.length ? { ok: true as const, questions: clean } : { ok: false as const, error: 'No usable suggestions.' }
}

// The suggest_followups tool (add it only when readSuggestScope says suggestions are on)
export function suggestTools(agentId: string) {
    return {
        suggest_followups: tool({
            description: 'Offer the user a few short follow-up questions, shown as buttons under your answer. Call once, right before your final text.',
            inputSchema: z.object({ questions: z.array(z.string().min(1).max(200)).min(1).max(5) }),
            execute: async ({ questions }) => checkSuggestions(agentId, questions),
        }),
    }
}

// Stop rule for agents with suggestion buttons: end the run once suggest_followups was called AND an answer text exists,
// so the answer is never written twice (stops right after) and never lost (if the buttons come first, the model still writes it)
export const followUpsDone: StopCondition<ToolSet> = ({ steps }) => {
    const last = steps[steps.length - 1]
    const called = last?.toolCalls?.some((c) => c.toolName === 'suggest_followups') ?? false
    return called && steps.some((s) => s.text.trim().length > 0)
}