// Minimal AI catalog: the only components an AI may use for chat UI, with a short description and strict checks
import { defineCatalog } from '@json-render/core'
import { schema } from '@json-render/react/schema'
import { z } from 'zod'

const row = z.record(z.string(), z.union([z.string(), z.number()]))
const series = z.array(z.object({ dataKey: z.string(), label: z.string().optional() }).strict()).min(1).max(6)

// Same names and props as the main registry, so the same renderer draws AI specs
export const aiCatalog = defineCatalog(schema, {
    components: {
        Card: { props: z.object({ title: z.string().optional(), description: z.string().optional() }), slots: ['default'], description: 'Card' },
        Stack: { props: z.object({ direction: z.enum(['horizontal', 'vertical']).optional(), gap: z.enum(['sm', 'md', 'lg']).optional() }), slots: ['default'], description: 'Stack' },
        Heading: { props: z.object({ text: z.string().max(200), level: z.enum(['h2', 'h3', 'h4']).optional() }), description: 'Heading' },
        Text: { props: z.object({ text: z.string().max(2000), variant: z.enum(['body', 'muted', 'caption']).optional() }), description: 'Text' },
        Table: { props: z.object({ columns: z.array(z.string()).min(1).max(12), rows: z.array(z.array(z.string())).max(100), caption: z.string().optional() }), description: 'Table' },
        Metric: { props: z.object({ label: z.string(), value: z.string(), change: z.string().optional(), changeType: z.enum(['positive', 'negative', 'neutral']).optional(), prefix: z.string().optional(), suffix: z.string().optional() }), description: 'Metric' },
        BarChart: { props: z.object({ data: z.array(row).min(1).max(100), categoryKey: z.string(), series, showLegend: z.boolean().optional() }), description: 'Bar chart' },
        LineChart: { props: z.object({ data: z.array(row).min(1).max(200), categoryKey: z.string(), series, showLegend: z.boolean().optional() }), description: 'Line chart' },
        PieChart: { props: z.object({ data: z.array(z.object({ name: z.string(), value: z.number() }).strict()).min(1).max(20), showLegend: z.boolean().optional() }), description: 'Pie chart' },
    },
    actions: {},
})

export type AiComponentName = 'Card' | 'Stack' | 'Heading' | 'Text' | 'Table' | 'Metric' | 'BarChart' | 'LineChart' | 'PieChart'
export const AI_COMPONENT_NAMES: readonly AiComponentName[] = ['Card', 'Stack', 'Heading', 'Text', 'Table', 'Metric', 'BarChart', 'LineChart', 'PieChart']

// One line per component for the AI: what it is and the exact props (kept short to keep the prompt cheap)
const DOCS: Record<AiComponentName, string> = {
    Card: 'Card { title?, description? } container; children go inside.',
    Stack: 'Stack { direction?: "horizontal"|"vertical", gap?: "sm"|"md"|"lg" } layout; children go inside.',
    Heading: 'Heading { text, level?: "h2"|"h3"|"h4" }',
    Text: 'Text { text, variant?: "body"|"muted"|"caption" }',
    Table: 'Table { columns: string[], rows: string[][] (each row = cell strings in column order), caption? }',
    Metric: 'Metric { label, value (string), change?, changeType?: "positive"|"negative"|"neutral", prefix?, suffix? } one KPI.',
    BarChart: 'BarChart { data: [{ <categoryKey>: "Jan", <seriesKey>: 1200 }], categoryKey: "month", series: [{ dataKey: "sales", label? }] }',
    LineChart: 'LineChart { data, categoryKey, series } same shape as BarChart; use for trends over time.',
    PieChart: 'PieChart { data: [{ name: "April", value: 18900 }] } parts of a whole.',
}

// Short instructions for an agent, listing only the components it may use
export function aiUiInstructions(allowed: readonly string[]): string {
    const names = AI_COMPONENT_NAMES.filter((n) => allowed.includes(n))
    if (!names.length) return ''
    return [
        '## Visual answers (render_ui)',
        'When a table, chart or KPI makes the answer clearer, call the render_ui tool with a UI spec; otherwise answer in text only.',
        'Spec format: { "root": "<id>", "elements": { "<id>": { "type": "<Component>", "props": { ... }, "children": ["<id>", ...] } } }.',
        'Rules: use only these components; every id in children must exist in elements; leaf elements have "children": []; at most 30 elements; use only numbers and facts from your data or the document.',
        'Order: call render_ui first, then write your text once (never repeat the same sentence). Keep the text short and do not repeat the numbers the visual already shows (if a skill defines a report format, follow it). The visual appears above your text, so never say "below" or "above"; refer to it as "the chart" or "the table".',
        'Skip the visual when there is no data or all values are zero: answer in one sentence instead.',
        'Components:',
        ...names.map((n) => `- ${DOCS[n]}`),
    ].join('\n')
}

type SpecElement = { type?: unknown; props?: unknown; children?: unknown; on?: unknown; repeat?: unknown }
const MAX_ELEMENTS = 30
const MAX_SPEC_BYTES = 60_000

// Checks an AI spec: valid for the AI catalog, only allowed components, a sound tree, size limits, no actions
export function validateAiSpec(spec: unknown, allowed: readonly string[]): { ok: true; spec: unknown } | { ok: false; error: string } {
    let size = 0
    try {
        size = JSON.stringify(spec ?? null).length
    } catch {
        return { ok: false, error: 'Spec is not valid JSON.' }
    }
    if (size > MAX_SPEC_BYTES) return { ok: false, error: `Spec is too large (${size} bytes, max ${MAX_SPEC_BYTES}).` }

    const result = aiCatalog.validate(spec)
    if (!result.success) return { ok: false, error: `Spec does not match the components: ${result.error?.message ?? 'invalid'}`.slice(0, 1500) }

    const { root, elements } = spec as { root?: unknown; elements?: Record<string, SpecElement> }
    if (typeof root !== 'string' || !elements || !(root in elements)) return { ok: false, error: '"root" must be the id of an element in "elements".' }
    const ids = Object.keys(elements)
    if (ids.length > MAX_ELEMENTS) return { ok: false, error: `Too many elements (${ids.length}, max ${MAX_ELEMENTS}).` }

    for (const [id, el] of Object.entries(elements)) {
        if (typeof el.type !== 'string' || !allowed.includes(el.type)) return { ok: false, error: `Element "${id}" uses "${String(el.type)}", which is not allowed here.` }
        if (el.on !== undefined || el.repeat !== undefined) return { ok: false, error: `Element "${id}": actions and repeat are not allowed in AI UI.` }
        const children = Array.isArray(el.children) ? el.children : []
        for (const child of children) {
            if (typeof child !== 'string' || !(child in elements)) return { ok: false, error: `Element "${id}" has a missing child "${String(child)}".` }
        }
    }
    return { ok: true, spec }
}