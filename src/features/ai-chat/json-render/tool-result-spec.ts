function unwrap(output: unknown): unknown {
    if (typeof output === 'string') {
        try {
            return JSON.parse(output)
        } catch {
            return output
        }
    }
    const content = (output as { content?: { type: string; text?: string }[] })?.content
    const text = content?.find((c) => c.type === 'text')?.text
    if (text) {
        try {
            return JSON.parse(text)
        } catch {
            return text
        }
    }
    return output
}

const label = (key: string) =>
    key
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .trim()
        .toLowerCase()
        .replace(/^\w/, (c) => c.toUpperCase())

const cell = (v: unknown): string =>
    v === null || v === undefined
        ? ''
        : typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)
            ? v.slice(0, 16).replace('T', ' ')
            : Array.isArray(v)
                ? v.every((x) => typeof x !== 'object')
                    ? v.join(', ')
                    : `${v.length} items`
                : typeof v === 'object'
                    ? JSON.stringify(v)
                    : String(v)

// Keys meant for the AI model or plumbing, not for the user.
const HIDDEN_KEYS = new Set(['ok', 'success', 'note'])

const isRecordList = (v: unknown): v is Record<string, unknown>[] =>
    Array.isArray(v) && v.length > 0 && v.every((r) => r && typeof r === 'object' && !Array.isArray(r))

function table(rows: Record<string, unknown>[], caption: string | null) {
    const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r)))).slice(0, 8)
    return {
        type: 'Table',
        props: { columns: cols.map(label), rows: rows.map((r) => cols.map((c) => cell(r[c]))), caption },
        children: [],
    }
}

export function toolResultSpec(toolName: string, output: unknown) {
    const data = unwrap(output)
    const elements: Record<string, any> = {}
    const children: string[] = []

    if (isRecordList(data)) {
        elements.t = table(data, null)
        children.push('t')
    } else if (data && typeof data === 'object' && !Array.isArray(data)) {
        const entries = Object.entries(data as Record<string, unknown>).filter(([k]) => !HIDDEN_KEYS.has(k))
        const simple = entries.filter(([, v]) => v === null || typeof v !== 'object')
        const tiles = simple.filter(([, v]) => cell(v).length <= 24)
        const lines = simple.filter(([, v]) => cell(v).length > 24)
        lines.forEach(([, v], i) => {
            elements[`l${i}`] = { type: 'Text', props: { text: cell(v), variant: null }, children: [] }
            children.push(`l${i}`)
        })
        if (tiles.length) {
            elements.kpis = { type: 'Grid', props: { columns: 2, gap: 'sm' }, children: tiles.map((_, i) => `k${i}`) }
            tiles.forEach(([k, v], i) => {
                elements[`k${i}`] = {
                    type: 'Metric',
                    props: { label: label(k), value: cell(v), change: null, changeType: null, prefix: null, suffix: null },
                    children: [],
                }
            })
            children.push('kpis')
        }
        entries.forEach(([k, v], i) => {
            if (isRecordList(v)) {
                elements[`t${i}`] = table(v, label(k))
                children.push(`t${i}`)
            }
        })
    } else if (data !== null && data !== undefined && data !== '') {
        elements.text = { type: 'Text', props: { text: cell(data), variant: null }, children: [] }
        children.push('text')
    }

    if (!children.length) return null
    elements.card = {
        type: 'Card',
        props: { title: label(toolName.replace(/^[a-z0-9]+__/i, '')), description: null, maxWidth: 'full', centered: null },
        children,
    }
    return { root: 'card', elements }
}

// Turns a result spec (Card, Grid of Metrics, Tables, Text) into Notion-style document blocks for the read-only view.
export function specToPlateValue(spec: { root: string; elements: Record<string, any> }) {
    const text = (t: unknown) => ({ text: String(t ?? '') })
    let cellId = 0
    const cellOf = (type: 'td' | 'th', t: unknown) => ({ type, id: `cell-${cellId++}`, children: [{ type: 'p', children: [text(t)] }] })
    const blocks: any[] = []
    const walk = (id: string) => {
        const el = spec.elements[id]
        if (!el) return
        const p = el.props ?? {}
        if (el.type === 'Card') blocks.push({ type: 'h1', children: [text(p.title)] })
        if (el.type === 'Text') blocks.push({ type: 'p', children: [text(p.text)] })
        if (el.type === 'Metric') blocks.push({ type: 'p', children: [{ text: `${p.label}: `, bold: true }, text(p.value)] })
        if (el.type === 'Table') {
            if (p.caption) blocks.push({ type: 'h2', children: [text(p.caption)] })
            const colSizes = p.columns.map((c: string, i: number) => {
                const longest = Math.max(String(c).length, ...p.rows.map((r: string[]) => String(r[i] ?? '').length))
                return Math.min(320, Math.max(64, longest * 8 + 40))
            })
            blocks.push({
                type: 'table',
                colSizes,
                children: [
                    { type: 'tr', children: p.columns.map((c: string) => cellOf('th', c)) },
                    ...p.rows.map((r: string[]) => ({ type: 'tr', children: r.map((v) => cellOf('td', v)) })),
                ],
            })
        }
        ; (el.children ?? []).forEach(walk)
    }
    walk(spec.root)
    return blocks
}