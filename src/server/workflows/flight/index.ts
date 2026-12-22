// index.ts: The AI SDK workflow flight agent. One durable workflow run per chat turn; each model call and tool call is a saved step.
import { WorkflowAgent, type ModelCallStreamPart } from '@ai-sdk/workflow'
import { createOpenAI } from '@ai-sdk/openai'
import { convertToModelMessages, isStepCount, type UIMessage } from 'ai'
import { getWritable } from 'workflow'
import { flightTools, FLIGHT_ASSISTANT_PROMPT } from './tools'

// Creates the model inside each model step, so the OpenRouter key is read from env there and never saved in the workflow tables.
async function createModel() {
  'use step'
  const openrouter = createOpenAI({ baseURL: 'https://openrouter.ai/api/v1', apiKey: process.env.OPENROUTER_API_KEY })
  return openrouter.chat(process.env.SDK_FLIGHT_MODEL || 'qwen/qwen3.6-flash')
}

export async function flightChat(messages: UIMessage[]) {
  'use workflow'

  const agent = new WorkflowAgent({
    model: createModel,
    instructions: FLIGHT_ASSISTANT_PROMPT,
    tools: flightTools,
    includeMessagesInToolExecution: false,
  })

  const result = await agent.stream({
    messages: await convertToModelMessages(messages),
    writable: getWritable<ModelCallStreamPart>(),
    stopWhen: isStepCount(10),
  })

  return { messages: result.messages }
}