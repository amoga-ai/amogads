// workflow-flight.handler.ts: Routes for the AI SDK workflow flight agent: start a run for each chat turn, and reconnect to a run's stream.
import { getServerSession } from 'next-auth'
import { createModelCallToUIChunkTransform } from '@ai-sdk/workflow'
import { createUIMessageStreamResponse, type UIMessage } from 'ai'
import { getRun, start } from 'workflow/api'
import { authOptions } from '@/lib/auth'
import { flightChat } from './workflows/flight'

// Starts one workflow run for this chat turn and streams it to useChat; the run id lets the client reconnect.
export async function handleWorkflowFlightPost(request: Request) {
  if (!(await getServerSession(authOptions))) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { messages } = (await request.json()) as { messages?: UIMessage[] }
  if (!Array.isArray(messages) || !messages.length) return Response.json({ error: 'messages are required' }, { status: 400 })

  const run = await start(flightChat, [messages])
  return createUIMessageStreamResponse({
    stream: run.readable.pipeThrough(createModelCallToUIChunkTransform()),
    headers: { 'x-workflow-run-id': run.runId },
  })
}

// Replays a run's stream from the start, skipping the UI chunks the client already has (startIndex).
export async function handleWorkflowFlightStream(request: Request, { params }: { params: Promise<{ runId: string }> }) {
  if (!(await getServerSession(authOptions))) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { runId } = await params
  const startIndex = Number(new URL(request.url).searchParams.get('startIndex') ?? '0')
  if (!Number.isSafeInteger(startIndex) || startIndex < 0) {
    return Response.json({ error: 'startIndex must be a non-negative safe integer' }, { status: 400 })
  }
  const run = await getRun(runId)
  return createUIMessageStreamResponse({
    stream: run.getReadable({ startIndex: 0 }).pipeThrough(createModelCallToUIChunkTransform({ uiStartIndex: startIndex })),
    headers: { 'x-workflow-run-id': runId },
  })
}