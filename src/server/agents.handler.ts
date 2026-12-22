import { createUIMessageStream, createUIMessageStreamResponse } from 'ai'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import agents from '../config/agents.json';

type AgentEntry = { id: string; url: string; aguiPath?: string; uiMode?: 'fixed' | 'ai' }
type AgUiEvent = { type: string } & Record<string, any>

const UPSTREAM_CONNECT_TIMEOUT_MS = 60_000
const SAFE_ID = /^(?!\.+$)[A-Za-z0-9_.:-]{1,128}$/

async function* readSse(body: ReadableStream<Uint8Array>): AsyncGenerator<AgUiEvent> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
    let end: number
    while ((end = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, end)
      buffer = buffer.slice(end + 2)
      const data = block
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trimStart())
        .join('\n')
      if (data) yield JSON.parse(data) as AgUiEvent
    }
  }
}

function parseJson(value: unknown) {
  if (typeof value !== 'string') return value
  try {
    return JSON.parse(value)
  } catch {
    return value
  }
}

function lastUserText(messages: unknown): string {
  const list = Array.isArray(messages) ? messages : []
  const last = [...list].reverse().find((m: { role?: string }) => m.role === 'user')
  return (last?.parts ?? [])
    .filter((p: { type: string }) => p.type === 'text')
    .map((p: { text: string }) => p.text)
    .join('')
    .trim()
}

async function fetchWithConnectTimeout(url: string, init: RequestInit, ms: number): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error(`Request to ${new URL(url).host} timed out after ${ms} ms`)), ms)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

export async function handleAgentAguiPost(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return Response.json({ error: 'Please sign in first.' }, { status: 401 })

  const { id } = await params
  const agent = (agents as AgentEntry[]).find((a) => a.id === id)
  if (!agent?.url) return Response.json({ error: `Unknown agent: ${id}` }, { status: 404 })

  const prefix = id.toUpperCase().replace(/[^A-Z0-9]/g, '_')
  const user = process.env[`${prefix}_USER`]
  const password = process.env[`${prefix}_PASSWORD`]
  if (!user || !password) return Response.json({ error: `${prefix}_USER or ${prefix}_PASSWORD is not set` }, { status: 500 })
  const authHeader = `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`

  const body = await request.json()
  const threadId = body.id === undefined ? 'default' : body.id
  if (typeof threadId !== 'string' || !SAFE_ID.test(threadId)) return Response.json({ error: 'Invalid chat id' }, { status: 400 })

  const approval = body.approval as { requestId?: string; optionId?: string; text?: string } | undefined
  const forwardedProps: Record<string, unknown> = { uiMode: agent.uiMode ?? 'fixed' }
  let messages: { id: string; role: string; content: string }[] = []
  if (approval?.requestId && (approval.optionId || approval.text)) {
    forwardedProps.answer = { interactionId: approval.requestId, optionId: approval.optionId, text: approval.text }
  } else {
    const text = lastUserText(body.messages)
    if (!text) return Response.json({ error: 'A user message is required' }, { status: 400 })
    messages = [{ id: crypto.randomUUID(), role: 'user', content: text }]
  }

  let upstream: Response
  try {
    upstream = await fetchWithConnectTimeout(
      `${agent.url}${agent.aguiPath ?? '/agui'}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', Authorization: authHeader },
        body: JSON.stringify({ threadId, runId: crypto.randomUUID(), messages, tools: [], context: [], state: {}, forwardedProps }),
        cache: 'no-store',
      },
      UPSTREAM_CONNECT_TIMEOUT_MS,
    )
  } catch (error) {
    console.error(`Agent ${id}: request failed:`, error instanceof Error ? error.message : error)
    return Response.json({ error: `Agent ${id} is not reachable right now. Please try again.` }, { status: 502 })
  }
  if (!upstream.ok || !upstream.body) return Response.json({ error: `Agent ${id} returned ${upstream.status}` }, { status: 502 })
  const agentBody = upstream.body

  const stream = createUIMessageStream({
    async execute({ writer }) {
      const toolNames = new Map<string, string>()
      const args = new Map<string, string>()
      for await (const e of readSse(agentBody)) {
        switch (e.type) {
          case 'TEXT_MESSAGE_START':
            writer.write({ type: 'text-start', id: e.messageId })
            break
          case 'TEXT_MESSAGE_CONTENT':
            writer.write({ type: 'text-delta', id: e.messageId, delta: e.delta ?? '' })
            break
          case 'TEXT_MESSAGE_END':
            writer.write({ type: 'text-end', id: e.messageId })
            break
          case 'TOOL_CALL_START':
            toolNames.set(e.toolCallId, e.toolCallName ?? '')
            writer.write({ type: 'tool-input-start', toolCallId: e.toolCallId, toolName: e.toolCallName ?? '', dynamic: true })
            break
          case 'TOOL_CALL_ARGS':
            args.set(e.toolCallId, (args.get(e.toolCallId) ?? '') + (e.delta ?? ''))
            break
          case 'TOOL_CALL_END':
            writer.write({
              type: 'tool-input-available',
              toolCallId: e.toolCallId,
              toolName: toolNames.get(e.toolCallId) ?? '',
              input: parseJson(args.get(e.toolCallId) ?? '{}'),
              dynamic: true,
            })
            break
          case 'TOOL_CALL_RESULT': {
            const output = parseJson(e.content)
            const onlyOutcome = output && typeof output === 'object' && Object.keys(output).length === 1 && 'outcome' in output
            if (onlyOutcome) {
              writer.write({ type: 'tool-output-error', toolCallId: e.toolCallId, errorText: String((output as { outcome: unknown }).outcome), dynamic: true })
            } else {
              writer.write({ type: 'tool-output-available', toolCallId: e.toolCallId, output, dynamic: true })
            }
            break
          }
          case 'CUSTOM':
            if (e.name === 'approval_request') {
              const v = e.value ?? {}
              writer.write({
                type: 'data-approval',
                data: {
                  requestId: v.interactionId,
                  prompt: v.prompt ?? '',
                  purpose: v.title ?? '',
                  options: (v.options ?? []).map((o: { id: string; label: string }) => ({ id: o.id, label: o.label })),
                  input: v.input,
                },
              })
            }
            break
          case 'RUN_ERROR':
            writer.write({ type: 'error', errorText: e.message ?? 'Agent error.' })
            break
        }
      }
    },
  })
  return createUIMessageStreamResponse({ stream })
}