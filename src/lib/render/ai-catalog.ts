// Minimal AI catalog: the only components an AI may use for chat UI, with a short description and strict checks
import { defineCatalog } from '@json-render/core'
import { schema } from '@json-render/react/schema'
import { z } from 'zod'

const row = z.record(z.string(), z.union([z.string(), z.number()]))
const series = z.array(z.object({ dataKey: z.string(), label: z.string().optional() }).strict()).min(1).max(6)

// Same names and props as the main registry, so the same renderer draws AI specs.
// Only components with slots (Card, Stack) can hold children.
const AI_COMPONENTS = {
    Card: { props: z.object({ title: z.string().optional(), description: z.string().optional() }), slots: ['default'], description: 'Card' },
    Stack: { props: z.object({ direction: z.enum(['horizontal', 'vertical']).optional(), gap: z.enum(['sm', 'md', 'lg']).optional() }), slots: ['default'], description: 'Stack' },
    Heading: { props: z.object({ text: z.string().max(200), level: z.enum(['h2', 'h3', 'h4']).optional() }), description: 'Heading' },
    Text: { props: z.object({ text: z.string().max(2000), variant: z.enum(['body', 'muted', 'caption']).optional() }), description: 'Text' },
    Table: { props: z.object({ columns: z.array(z.string()).min(1).max(12), rows: z.array(z.array(z.string())).max(100), caption: z.string().optional() }), description: 'Table' },
    Metric: { props: z.object({ label: z.string(), value: z.string(), change: z.string().optional(), changeType: z.enum(['positive', 'negative', 'neutral']).optional(), prefix: z.string().optional(), suffix: z.string().optional() }), description: 'Metric' },
    BarChart: { props: z.object({ data: z.array(row).min(1).max(100), categoryKey: z.string(), series, showLegend: z.boolean().optional() }), description: 'Bar chart' },
    LineChart: { props: z.object({ data: z.array(row).min(1).max(200), categoryKey: z.string(), series, showLegend: z.boolean().optional() }), description: 'Line chart' },
    PieChart: { props: z.object({ data: z.array(z.object({ name: z.string(), value: z.number() }).strict()).min(1).max(20), showLegend: z.boolean().optional() }), description: 'Pie chart' },
}

export const aiCatalog = defineCatalog(schema, { components: AI_COMPONENTS, actions: {} })

export type AiComponentName = keyof typeof AI_COMPONENTS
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
    PieChart: 'PieChart { data: [{ name: "April", value: 18900 }] } parts of a whole; no categoryKey or series.',
}

// Short instructions for an agent, listing only the components it may use
export function aiUiInstructions(allowed: readonly string[]): string {
    const names = AI_COMPONENT_NAMES.filter((n) => allowed.includes(n))
    if (!names.length) return ''
    return [
        '## Visual answers (render_ui)',
        'When a table, chart or KPI makes the answer clearer, call the render_ui tool with a UI spec; otherwise answer in text only.',
        'Spec format: { "root": "<id>", "elements": { "<id>": { "type": "<Component>", "props": { ... }, "children": ["<id>", ...] } } }.',
        'Rules: use only these components and only their listed props; only Card and Stack have children (charts, tables, headings, text and metrics have "children": []); use every element exactly once in the tree under root; at most 30 elements; use only numbers and facts from your data or the document.',
        'Typical shape: a Card with a title as root, its children the chart or table (and an optional Text note).',
        'Call render_ui once per answer. If it returns ok: false, fix the spec using its error and call it again; do not repeat a spec that was accepted.',
        'Order: call render_ui first, then write your text once (never repeat the same sentence). Keep the text short and do not repeat the numbers the visual already shows (if a skill defines a report format, follow it).',
        'The visual is shown next to your text (in the chat or in the workspace panel), so never say "above" or "below"; refer to it as "the chart" or "the table".',
        'Skip the visual when there is no data or all values are zero: answer in one sentence instead.',
        'Components:',
        ...names.map((n) => `- ${DOCS[n]}`),
    ].join('\n')
}

type SpecElement = { type?: unknown; props?: unknown; children?: unknown; on?: unknown; repeat?: unknown }
const MAX_ELEMENTS = 30
const MAX_SPEC_BYTES = 60_000

// The first props problem as one short line for the AI, e.g. "data.0.name: Required"
function issueText(error: z.ZodError): string {
    const issue = error.issues[0]
    if (!issue) return 'invalid props'
    const path = issue.path.map(String).join('.')
    return `${path || 'props'}: ${issue.message}`
}

// Checks an AI spec: valid for the AI catalog, only allowed components, each component's exact props,
// children only on Card/Stack, one sound tree (no loops, nothing used twice or left unused), size limits, no actions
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
        if (typeof el.type !== 'string' || !allowed.includes(el.type) || !(el.type in AI_COMPONENTS)) {
            return { ok: false, error: `Element "${id}" uses "${String(el.type)}", which is not allowed here.` }
        }
        if (el.on !== undefined || el.repeat !== undefined) return { ok: false, error: `Element "${id}": actions and repeat are not allowed in AI UI.` }

        // Exact props: wrong shapes and unknown props are rejected, with the right props in the message
        const type = el.type as AiComponentName
        const def = AI_COMPONENTS[type]
        const props = def.props.strict().safeParse(el.props ?? {})
        if (!props.success) return { ok: false, error: `Element "${id}" (${type}) has wrong props: ${issueText(props.error)}. Use: ${DOCS[type]}` }

        const children = Array.isArray(el.children) ? el.children : []
        if (children.length && !('slots' in def)) {
            return { ok: false, error: `Element "${id}" (${type}) cannot have children; give it "children": [] and put it inside a Card or Stack.` }
        }
        for (const child of children) {
            if (typeof child !== 'string' || !(child in elements)) return { ok: false, error: `Element "${id}" has a missing child "${String(child)}".` }
        }
    }

    // One tree from root: no loops, no element used twice, no unused elements
    const seen = new Set<string>()
    const stack: string[] = [root]
    while (stack.length) {
        const id = stack.pop()!
        if (seen.has(id)) return { ok: false, error: `Element "${id}" is used more than once (or in a loop); each element appears once in the tree.` }
        seen.add(id)
        const children = Array.isArray(elements[id].children) ? (elements[id].children as string[]) : []
        stack.push(...children)
    }
    const unused = ids.filter((id) => !seen.has(id))
    if (unused.length) return { ok: false, error: `Element(s) ${unused.map((u) => `"${u}"`).join(', ')} are not in the tree under root; add them to a Card or Stack's children, or remove them.` }

    return { ok: true, spec }
}