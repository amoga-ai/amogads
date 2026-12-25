// Chat with File Q&A: one durable run per question; the AI answers only from the saved document text.
import { WorkflowAgent, type ModelCallStreamPart } from '@ai-sdk/workflow'
import { convertToModelMessages, isStepCount, type UIMessage } from 'ai'
import { getWritable } from 'workflow'
import settings from './agent.json'
import { openRouterModel, readAgentPrompt } from '../runtime/ai'
import { readDocumentText } from './steps'

const AGENT_ID = settings.id

// Creates the model inside the model step (the API key is read there, never saved)
async function createModel() {
    'use step'
    return openRouterModel(AGENT_ID)
}

export type AskInput = { messages: UIMessage[]; textKey: string; fileName: string }

export async function askFile({ messages, textKey, fileName }: AskInput) {
    'use workflow'
    const [prompt, text] = await Promise.all([readAgentPrompt(AGENT_ID), readDocumentText(textKey)])
    const safeName = fileName.replace(/["<>]/g, '')

    const agent = new WorkflowAgent({
        model: createModel,
        instructions: `${prompt}\n\n<document name="${safeName}">\n${text}\n</document>`,
        includeMessagesInToolExecution: false,
    })
    await agent.stream({
        messages: await convertToModelMessages(messages),
        writable: getWritable<ModelCallStreamPart>(),
        stopWhen: isStepCount(settings.ai.maxSteps ?? 1),
    })
    return { ok: true }
}