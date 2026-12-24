// Read-only API for the Agent Flow Runs page: lists workflow runs and one run's steps (never inputs/outputs).
import { getAgent } from '@/agents/registry'
import { getWorld } from 'workflow/runtime'
import { getUserId, jsonError } from './files.handler'

// Known internal agent workflows (exact workflow names, as stored) → names shown on the page
export const AGENT_WORKFLOWS: Record<string, string> = {
    'workflow//./src/server/workflows/flight/index//flightChat': 'AI SDK Workflow Flight',
    'workflow//./src/server/workflows/pdf-to-doc/index//pdfToDoc': 'PDF to Doc',
    'workflow//./src/agents/pdf-to-doc/workflow//pdfToDoc': 'PDF to Doc',
}

const FILTER_OPTIONS: Record<string, string> = Object.fromEntries(
    [...new Map(Object.entries(AGENT_WORKFLOWS).map(([name, label]) => [label, name]))].map(([label, name]) => [name, label]),
)

const STATUSES = new Set(['pending', 'running', 'completed', 'failed', 'cancelled'])
const RUN_ID = /^[\w-]{8,100}$/
const MAX_STEP_PAGES = 5 // up to 500 steps per run

type RunParams = { params: Promise<{ runId: string }> }

// Who may see this page. Logged-in users for now; change only here when roles are added.
async function canViewRuns() {
    return Boolean(await getUserId())
}

// "workflow//./src/.../index//pdfToDoc" → "pdfToDoc"
const shortName = (name: string) => name.split('//').pop() || name
type RunTags = { agentId: string | null; channel: string | null }
function tagsOf(run: unknown): RunTags {
    const attrs = (run as { attributes?: unknown })?.attributes
    if (!attrs || typeof attrs !== 'object') return { agentId: null, channel: null }
    const { agentId, channel } = attrs as Record<string, unknown>
    return {
        agentId: typeof agentId === 'string' ? agentId : null,
        channel: typeof channel === 'string' ? channel : null,
    }
}
// Name from agent.json when the run is tagged; otherwise the fallback map, then the short workflow name
const agentLabel = (workflowName: string, agentId: string | null) =>
    (agentId ? getAgent(agentId)?.name : undefined) ?? AGENT_WORKFLOWS[workflowName] ?? shortName(workflowName)
const iso = (d?: Date | string | null) => (d ? new Date(d).toISOString() : null)

// The SDK stores errors as bytes: "devl" + devalue JSON (a flat array where objects point to other entries by index).
// Finds the first object with a "message" and returns that text.
function messageFromDevalue(flat: unknown): string | null {
    if (!Array.isArray(flat)) return null
    for (const item of flat) {
        if (item && typeof item === 'object' && !Array.isArray(item) && 'message' in item) {
            const ref = (item as Record<string, unknown>).message
            const value = typeof ref === 'number' ? flat[ref] : ref
            if (typeof value === 'string') return value
        }
    }
    return null
}

// Short, readable error text (never stacks). Falls back to the error code if decoding fails.
function errorMessage(error: unknown, code?: string | null): string | null {
    if (!error) return code ?? null
    try {
        if (typeof error === 'string') return error.slice(0, 500)
        if (error instanceof Uint8Array) {
            let text = new TextDecoder().decode(error)
            if (text.startsWith('devl')) text = text.slice(4)
            const message = messageFromDevalue(JSON.parse(text))
            if (message) return message.slice(0, 500)
        } else {
            const message = (error as { message?: unknown }).message
            if (typeof message === 'string') return message.slice(0, 500)
        }
    } catch {
        // unreadable format: fall back below
    }
    return code ?? 'Failed'
}

const noStore = { headers: { 'Cache-Control': 'no-store' } }

// GET /api/agent-flow-runs?workflow=&status=&cursor=&limit= — newest runs first
export async function handleAgentFlowRunsList(req: Request) {
    if (!(await canViewRuns())) return jsonError(401, 'Please sign in')

    const url = new URL(req.url)
    const workflowName = url.searchParams.get('workflow') || undefined
    const status = url.searchParams.get('status') || undefined
    const cursor = url.searchParams.get('cursor') || undefined
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 25, 1), 100)

    if (workflowName && !(workflowName in AGENT_WORKFLOWS)) return jsonError(400, 'Unknown agent')
    if (status && !STATUSES.has(status)) return jsonError(400, 'Invalid status')

    try {
        const world = await getWorld()
        const page = await world.runs.list({
            workflowName,
            status: status as 'pending' | 'running' | 'completed' | 'failed' | 'cancelled' | undefined,
            pagination: { limit, cursor, sortOrder: 'desc' },
            resolveData: 'none',
        })
        return Response.json(
            {
                agents: FILTER_OPTIONS,
                runs: page.data.map((r) => {
                    const tags = tagsOf(r)
                    return {
                        runId: r.runId,
                        agent: agentLabel(r.workflowName, tags.agentId),
                        agentId: tags.agentId,
                        channel: tags.channel,
                        status: r.status,
                        createdAt: iso(r.createdAt),
                        startedAt: iso(r.startedAt),
                        completedAt: iso(r.completedAt),
                        error: errorMessage(r.error, r.errorCode),
                    }
                }),
                cursor: page.cursor,
                hasMore: page.hasMore,
            },
            noStore,
        )
    } catch (err) {
        console.error('[agent-flow-runs] list failed:', err)
        return jsonError(502, 'Could not load runs. Please try again.')
    }
}

// GET /api/agent-flow-runs/:runId — one run and its steps, in order
export async function handleAgentFlowRunGet(_req: Request, { params }: RunParams) {
    if (!(await canViewRuns())) return jsonError(401, 'Please sign in')
    const { runId } = await params
    if (typeof runId !== 'string' || !RUN_ID.test(runId)) return jsonError(400, 'Invalid run id')

    try {
        const world = await getWorld()

        let run
        try {
            run = await world.runs.get(runId, { resolveData: 'none' })
        } catch (err) {
            if ((err as Error)?.name?.includes('NotFound')) {
                console.warn('[agent-flow-runs] run not found:', runId, (err as Error).name, (err as Error).message)
                return jsonError(404, 'Run not found')
            }
            throw err
        }

        // Steps come in pages; read up to MAX_STEP_PAGES pages, oldest first
        const steps = []
        let cursor: string | undefined
        for (let i = 0; i < MAX_STEP_PAGES; i++) {
            const page = await world.steps.list({
                runId,
                pagination: { limit: 100, cursor, sortOrder: 'asc' },
                resolveData: 'none',
            })
            steps.push(...page.data)
            if (!page.hasMore || !page.cursor) break
            cursor = page.cursor
        }

        return Response.json(
            {
                run: (() => {
                    const tags = tagsOf(run)
                    return {
                        runId: run.runId,
                        agent: agentLabel(run.workflowName, tags.agentId),
                        agentId: tags.agentId,
                        channel: tags.channel,
                        status: run.status,
                        createdAt: iso(run.createdAt),
                        startedAt: iso(run.startedAt),
                        completedAt: iso(run.completedAt),
                        error: errorMessage(run.error, run.errorCode),
                    }
                })(),
                steps: steps.map((s) => ({
                    stepId: s.stepId,
                    name: shortName(s.stepName),
                    status: s.status,
                    attempt: s.attempt,
                    createdAt: iso(s.createdAt),
                    startedAt: iso(s.startedAt),
                    completedAt: iso(s.completedAt),
                    error: errorMessage(s.error),
                })),
            },
            noStore,
        )
    } catch (err) {
        console.error('[agent-flow-runs] get failed:', runId, err)
        return jsonError(502, 'Could not load this run. Please try again.')
    }
}

const isNotFound = (err: unknown) => Boolean((err as Error)?.name?.includes('NotFound'))
const MAX_EVENT_PAGES = 10 // up to 5,000 events per run

// Makes world records safe for the browser: binary data dropped, errors as text, hook tokens (they contain emails) removed
function sanitize(value: unknown, depth = 0): unknown {
    if (value == null || depth > 20 || value instanceof Date) return value
    if (value instanceof Uint8Array) return undefined
    if (Array.isArray(value)) return value.map((v) => sanitize(v, depth + 1))
    if (typeof value !== 'object') return value
    const out: Record<string, unknown> = {}
    for (const [key, v] of Object.entries(value)) {
        if (key === 'token' || key === 'encryptionPublicKey') continue
        // Tags: only agentId and channel go to the browser (userId holds the user's email)
        if (key === 'attributes') {
            const { agentId, channel } = tagsOf({ attributes: v })
            out.attributes = { agentId, channel }
            continue
        }
        if (key === 'error') {
            const message = errorMessage(v)
            if (message) out.error = { message }
            continue
        }
        out[key] = sanitize(v, depth + 1)
    }
    return out
}

// GET /api/agent-flow-runs/:runId/trace — the run and its full event log, for the Timeline tab
export async function handleAgentFlowRunTrace(_req: Request, { params }: RunParams) {
    if (!(await canViewRuns())) return jsonError(401, 'Please sign in')
    const { runId } = await params
    if (typeof runId !== 'string' || !RUN_ID.test(runId)) return jsonError(400, 'Invalid run id')

    try {
        const world = await getWorld()
        let run
        try {
            run = await world.runs.get(runId, { resolveData: 'none' })
        } catch (err) {
            if (isNotFound(err)) return jsonError(404, 'Run not found')
            throw err
        }

        const events: unknown[] = []
        let cursor: string | undefined
        let truncated = false
        for (let i = 0; i < MAX_EVENT_PAGES; i++) {
            const page = await world.events.list({
                runId,
                pagination: { limit: 500, cursor, sortOrder: 'asc' },
                resolveData: 'none',
            })
            events.push(...page.data)
            if (!page.hasMore || !page.cursor) break
            cursor = page.cursor
            truncated = i === MAX_EVENT_PAGES - 1
        }

        return Response.json({ run: sanitize(run), events: sanitize(events), truncated }, noStore)
    } catch (err) {
        console.error('[agent-flow-runs] trace failed:', runId, err)
        return jsonError(502, 'Could not load the timeline. Please try again.')
    }
}

type StepParams = { params: Promise<{ runId: string; stepId: string }> }

// GET /api/agent-flow-runs/:runId/steps/:stepId — one step's details when a bar is clicked (no inputs/outputs)
export async function handleAgentFlowStepGet(_req: Request, { params }: StepParams) {
    if (!(await canViewRuns())) return jsonError(401, 'Please sign in')
    const { runId, stepId } = await params
    if (typeof runId !== 'string' || !RUN_ID.test(runId)) return jsonError(400, 'Invalid run id')
    if (typeof stepId !== 'string' || !RUN_ID.test(stepId)) return jsonError(400, 'Invalid step id')

    try {
        const world = await getWorld()
        const step = await world.steps.get(runId, stepId, { resolveData: 'none' })
        return Response.json(sanitize(step), noStore)
    } catch (err) {
        if (isNotFound(err)) return jsonError(404, 'Step not found')
        console.error('[agent-flow-runs] step failed:', runId, stepId, err)
        return jsonError(502, 'Could not load this step. Please try again.')
    }
}