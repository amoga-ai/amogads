// Views: preset buttons that show design-system templates filled with MCP data, no AI (agent.json "views")
import { getAgent } from '../registry'
import type { AgentView, AgentViewSection } from '../types'
import { callMcpTool } from './mcp'

type Format = 'text' | 'number' | 'money' | 'percent' | 'date' | 'datetime'
type Source = { server: string; tool: string; args: Record<string, string | number | boolean> }
type Loaded = { ok: true; result: unknown } | { ok: false }
export type ViewResult = {
    label: string
    sections: { template: string; state: Record<string, unknown> }[]
    followUps: { label: string; view?: string; prompt?: string }[]
}

// Which design-system template shows each section kind
const SECTION_TEMPLATES = { kpi: 'kpi-cards', table: 'data-table', chart: 'bar-chart' } as const
const MAX_CELL = 120
const EMPTY = '—'

// Reads a dot path from a tool result; "key=value" picks the list item whose key equals value
function pick(value: unknown, path: string): unknown {
    let current: unknown = value
    for (const part of path.split('.')) {
        if (current === null || typeof current !== 'object') return undefined
        const eq = part.indexOf('=')
        if (eq > 0) {
            if (!Array.isArray(current)) return undefined
            const field = part.slice(0, eq)
            const want = part.slice(eq + 1)
            current = current.find((item) => item && typeof item === 'object' && String((item as Record<string, unknown>)[field]) === want)
        } else {
            current = (current as Record<string, unknown>)[part]
        }
    }
    return current
}

// Turns a value into display text in the given format (always a string, as the templates expect)
function format(value: unknown, as: Format): string {
    if (value === null || value === undefined || value === '') return EMPTY
    if (as === 'money' || as === 'number' || as === 'percent') {
        const n = typeof value === 'number' ? value : Number(value)
        if (!Number.isFinite(n)) return EMPTY
        if (as === 'money') return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        return `${n.toLocaleString('en-US', { maximumFractionDigits: as === 'percent' ? 1 : 2 })}${as === 'percent' ? '%' : ''}`
    }
    const text = typeof value === 'string' ? value : typeof value === 'object' ? '' : String(value)
    if (!text) return EMPTY
    if (as === 'date') return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : text.slice(0, MAX_CELL)
    if (as === 'datetime') return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text) ? text.slice(0, 16).replace('T', ' ') : text.slice(0, MAX_CELL)
    return text.replace(/\s+/g, ' ').trim().slice(0, MAX_CELL) || EMPTY
}

// Fills {path} placeholders in a caption from the tool result, e.g. "From {ordersRead} paid orders"
function fill(text: string | undefined, result: unknown): string | null {
    if (!text) return null
    return text.replace(/\{([A-Za-z0-9_.=-]+)\}/g, (_, path: string) => format(pick(result, path), 'number'))
}

// Calls one source; a failure becomes ok:false so one bad section never breaks the whole view
async function load(agentId: string, source: Source): Promise<Loaded> {
    try {
        const result = await callMcpTool(agentId, source.server, source.tool, source.args)
        if (result && typeof result === 'object' && 'error' in result) {
            console.warn(`[views] ${agentId}: ${source.tool} returned an error: ${String((result as { error: unknown }).error).slice(0, 200)}`)
            return { ok: false }
        }
        return { ok: true, result }
    } catch (err) {
        console.error(`[views] ${agentId}: ${source.tool} failed:`, err instanceof Error ? err.message : err)
        return { ok: false }
    }
}

// Shapes one section's data into its template's state (see each template's manifest.json)
async function buildSection(section: AgentViewSection, get: (s: Source) => Promise<Loaded>): Promise<Record<string, unknown>> {
    const base = { title: section.title, subtitle: section.subtitle ?? null }

    if (section.kind === 'kpi') {
        const cards = await Promise.all(
            section.cards.map(async (card) => {
                const r = await get((card.source ?? section.source)!)
                if (!r.ok) return { label: card.label, value: EMPTY, note: 'Could not load', prefix: null }
                const extra = card.note ? `${format(pick(r.result, card.note), card.noteFormat)}${card.noteLabel ?? ''}` : card.noteLabel
                const note = [card.description, extra].filter(Boolean).join(' · ') || null
                return { label: card.label, value: `${card.prefix ?? ''}${format(pick(r.result, card.value), card.format)}`, note, prefix: null }
            }),
        )
        return { ...base, columns: Math.min(4, cards.length), cards }
    }

    const r = await get(section.source)
    const list = r.ok ? pick(r.result, section.rows) : undefined
    const items = Array.isArray(list) ? list : []
    const failed = !r.ok ? 'Could not load this data. Please try again.' : null

    if (section.kind === 'chart') {
        const data = items
            .map((item) => ({ name: format(pick(item, section.category), 'text'), value: Number(pick(item, section.value)) }))
            .filter((d) => Number.isFinite(d.value) && (!section.skipZero || d.value !== 0))
            .slice(0, section.limit)
        return {
            ...base,
            data,
            series: [{ dataKey: 'value', label: section.valueLabel, color: 'var(--chart-1)' }],
            categoryKey: 'name',
            hasData: data.length > 0,
            isEmpty: data.length === 0,
            emptyText: failed ?? section.emptyText ?? 'No data yet.',
        }
    }

    const rows = items.slice(0, section.limit).map((item) =>
        section.columns.map((col) => {
            const parts = col.fields.map((f) => pick(item, f)).filter((v) => v !== undefined && v !== null && v !== '')
            if (!parts.length) return EMPTY
            return col.format === 'text' ? format(parts.join(' '), 'text') : format(parts[0], col.format)
        }),
    )
    return {
        ...base,
        columns: section.columns.map((c) => c.label),
        rows,
        caption: r.ok && rows.length ? fill(section.caption, r.result) : null,
        hasRows: rows.length > 0,
        isEmpty: rows.length === 0,
        emptyText: failed ?? section.emptyText ?? 'No data yet.',
    }
}

// Events of a streamed view: the section frames first, then each section when its data is ready, then the follow-ups
export type ViewEvent =
    | { type: 'start'; label: string; sections: { index: number; template: string; title: string }[] }
    | { type: 'section'; index: number; template: string; state: Record<string, unknown> }
    | { type: 'done'; followUps: ViewResult['followUps'] }

// Shown in a section whose data could not be built (fits every view template)
function failedState(section: AgentViewSection): Record<string, unknown> {
    const emptyText = 'Could not load this data. Please try again.'
    return { title: section.title, subtitle: section.subtitle ?? null, cards: [], columns: [], rows: [], data: [], series: [], hasRows: false, hasData: false, isEmpty: true, emptyText }
}

// The agent's view by id, or null
export function findView(agentId: string, viewId: string): AgentView | null {
    const agent = getAgent(agentId)
    if (!agent || agent.type !== 'internal') return null
    return agent.views.find((v) => v.id === viewId) ?? null
}

// Runs a view and yields its parts as they become ready; each distinct tool call runs once
export async function* streamView(agentId: string, view: AgentView): AsyncGenerator<ViewEvent> {
    const calls = new Map<string, Promise<Loaded>>()
    const get = (source: Source) => {
        const key = JSON.stringify([source.server, source.tool, source.args])
        if (!calls.has(key)) calls.set(key, load(agentId, source))
        return calls.get(key)!
    }

    yield {
        type: 'start',
        label: view.label,
        sections: view.sections.map((s, index) => ({ index, template: SECTION_TEMPLATES[s.kind], title: s.title })),
    }

    // All sections load at once; each is sent as soon as it is ready
    const pending = new Map(
        view.sections.map((section, index) => [
            index,
            buildSection(section, get)
                .catch((err) => {
                    console.error(`[views] ${agentId}: section ${index} of "${view.id}" failed:`, err instanceof Error ? err.message : err)
                    return failedState(section)
                })
                .then((state) => ({ index, state })),
        ]),
    )
    while (pending.size) {
        const { index, state } = await Promise.race(pending.values())
        pending.delete(index)
        yield { type: 'section', index, template: SECTION_TEMPLATES[view.sections[index].kind], state }
    }

    yield { type: 'done', followUps: view.followUps.map((f) => ({ label: f.label, view: f.view, prompt: f.prompt })) }
}

// Runs one view and returns everything at once (for callers that don't stream, e.g. channels later); null if not found
export async function runView(agentId: string, viewId: string): Promise<ViewResult | null> {
    const view = findView(agentId, viewId)
    if (!view) return null
    const sections: ViewResult['sections'] = []
    let followUps: ViewResult['followUps'] = []
    for await (const event of streamView(agentId, view)) {
        if (event.type === 'section') sections[event.index] = { template: event.template, state: event.state }
        if (event.type === 'done') followUps = event.followUps
    }
    return { label: view.label, sections, followUps }
}