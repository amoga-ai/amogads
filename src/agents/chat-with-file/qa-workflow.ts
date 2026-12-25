// Chat with File Q&A: one durable run per question; the AI answers only from the saved document text.
import { WorkflowAgent, type ModelCallStreamPart } from '@ai-sdk/workflow'
import { convertToModelMessages, isStepCount, type UIMessage } from 'ai'
import { getWritable } from 'workflow'
import settings from './agent.json'
import { openRouterModel, readAgentPrompt } from '../runtime/ai'
import { readDocumentText } from './steps'
import { readUiScope, uiTools } from '../runtime/ui'

const AGENT_ID = settings.id

// Creates the model inside the model step (the API key is read there, never saved)
async function createModel() {
    'use step'
    return openRouterModel(AGENT_ID)
}

export type AskInput = { messages: UIMessage[]; textKey: string; fileName: string }

export async function askFile({ messages, textKey, fileName }: AskInput) {
    'use workflow'
        // Prompt, document text and the agent's AI UI scope (ui.aiComponents in agent.json)
    const [prompt, text, ui] = await Promise.all([readAgentPrompt(AGENT_ID), readDocumentText(textKey), readUiScope(AGENT_ID)])
    const safeName = fileName.replace(/["<>]/g, '')

    const agent = new WorkflowAgent({
        model: createModel,
        instructions: [prompt, ui.instructions, `<document name="${safeName}">\n${text}\n</document>`].filter(Boolean).join('\n\n'),
        // render_ui only when AI UI is on for this agent
        tools: ui.enabled ? uiTools(AGENT_ID) : {},
        includeMessagesInToolExecution: false,
    })
    // With AI UI: room for the tool call, one fix if the spec is rejected, and the short text answer
    const maxSteps = ui.enabled ? Math.max(settings.ai.maxSteps ?? 1, 3) : (settings.ai.maxSteps ?? 1)
    await agent.stream({
        messages: await convertToModelMessages(messages),
        writable: getWritable<ModelCallStreamPart>(),
        stopWhen: isStepCount(maxSteps),
    })
    return { ok: true }
}