// The Commerce Analyst workflow: one durable run per chat turn; the model call and each Woo tool call are saved steps.
import { WorkflowAgent, type ModelCallStreamPart } from '@ai-sdk/workflow'
import { convertToModelMessages, hasToolCall, isStepCount, type UIMessage } from 'ai'
import { getWritable } from 'workflow'
import settings from './agent.json'
import { openRouterModel, readAgentPrompt, todayLine } from '../runtime/ai'
import { buildMcpTools } from '../runtime/mcp'
import { readSkillSummaries, skillsPrompt, skillTools } from '../runtime/skills'
import { readUiScope, uiTools, readSuggestScope, suggestTools } from '@/agents/runtime/ui'

const AGENT_ID = settings.id

// Creates the model inside the model step (the API key is read there, never saved)
async function createModel() {
    'use step'
    return openRouterModel(AGENT_ID)
}

export async function commerceAnalyst(messages: UIMessage[]) {
    'use workflow'

    const [prompt, skills, mcpTools, ui, suggest, today] = await Promise.all([
        readAgentPrompt(AGENT_ID),
        readSkillSummaries(AGENT_ID),
        buildMcpTools(AGENT_ID, settings.mcp.map((s) => s.name)),
        readUiScope(AGENT_ID),
        readSuggestScope(AGENT_ID),
        todayLine(AGENT_ID),
    ])

    const agent = new WorkflowAgent({
        model: createModel,
        instructions: [prompt, today, skillsPrompt(skills), ui.instructions, suggest.instructions].filter(Boolean).join('\n\n'),
        tools: { ...mcpTools, ...skillTools, ...(ui.enabled ? uiTools(AGENT_ID) : {}), ...(suggest.enabled ? suggestTools(AGENT_ID) : {}) },
        includeMessagesInToolExecution: false,
        providerOptions: { openai: { parallelToolCalls: settings.ai.parallelToolCalls ?? false } },
    })

    const result = await agent.stream({
        messages: await convertToModelMessages(messages),
        writable: getWritable<ModelCallStreamPart>(),
        stopWhen: suggest.enabled
            ? [isStepCount(settings.ai.maxSteps ?? 10), hasToolCall('suggest_followups')]
            : isStepCount(settings.ai.maxSteps ?? 10),
    })

    // Only a count is kept as the run's output; the conversation itself is in the stream
    return { messages: result.messages.length }
}