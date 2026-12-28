// Generates the agent settings reference from the settings schema (src/agents/types.ts):
// - src/agents/agent.schema.json: JSON Schema for agent.json (editor autocomplete/validation; a settings UI can read it)
// - src/agents/AGENT_SETTINGS.md: a table of every setting (values, default, meaning) for docs
// Run: pnpm agents:settings
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { AgentSettingsSchema } from '../src/agents/types'

type Json = {
    type?: string | string[]
    description?: string
    default?: unknown
    enum?: unknown[]
    const?: unknown
    properties?: Record<string, Json>
    required?: string[]
    items?: Json
    anyOf?: Json[]
    oneOf?: Json[]
    additionalProperties?: Json | boolean
    minimum?: number
    maximum?: number
    minItems?: number
    maxItems?: number
    maxLength?: number
    $ref?: string
    $defs?: Record<string, Json>
}

const OUT_DIR = path.join(process.cwd(), 'src', 'agents')

// "input" = what you write in agent.json (fields with defaults are optional)
const schema = z.toJSONSchema(AgentSettingsSchema, { io: 'input', unrepresentable: 'any' }) as Json
const defs = schema.$defs ?? {}

// Follows a $ref to its definition
function resolve(s: Json): Json {
    if (s.$ref) {
        const name = s.$ref.split('/').pop() ?? ''
        return defs[name] ?? s
    }
    return s
}

// Short "allowed values" text for one setting
function valuesOf(raw: Json): string {
    const s = resolve(raw)
    if (s.const !== undefined) return JSON.stringify(s.const)
    if (s.enum) return s.enum.map((v) => JSON.stringify(v)).join(' | ')
    const type = Array.isArray(s.type) ? s.type.join(' | ') : s.type
    if (type === 'boolean') return 'true / false'
    if (type === 'number' || type === 'integer') {
        const range = s.minimum !== undefined || s.maximum !== undefined ? ` ${s.minimum ?? ''}–${s.maximum ?? ''}` : ''
        return `${type === 'integer' ? 'whole number' : 'number'}${range}`
    }
    if (type === 'string') return s.maxLength ? `text (max ${s.maxLength})` : 'text'
    if (type === 'array') {
        const count = s.maxItems ? ` (max ${s.maxItems})` : ''
        const item = s.items ? resolve(s.items) : undefined
        const inner = item && !item.properties && !item.anyOf && !item.oneOf ? ` of ${valuesOf(item)}` : ''
        return `list${inner}${count}`
    }
    if (type === 'object') return s.properties ? 'object' : 'map'
    if (s.anyOf || s.oneOf) return 'one of the kinds below'
    return type ?? '—'
}

// Markdown-safe cell text
function cell(text: unknown): string {
    if (text === undefined) return ''
    const t = typeof text === 'string' ? text : JSON.stringify(text)
    return t.replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

type Row = { path: string; note: string; values: string; def: string; required: boolean; description: string }

// Walks one schema node and adds one row per setting (plain list items without a description are skipped)
function walk(raw: Json, at: string, required: boolean, note: string, out: Row[]): void {
    const s = resolve(raw)
    const isPlainItem = at.endsWith('[]') && !s.description && !s.properties && !s.anyOf && !s.oneOf
    if (at && !isPlainItem) {
        out.push({
            path: at,
            note,
            values: valuesOf(s),
            def: s.default !== undefined ? JSON.stringify(s.default) : '',
            required,
            description: s.description ?? '',
        })
    }
    const options = s.anyOf ?? s.oneOf
    if (options) {
        for (const option of options) walkObject(resolve(option), at, `${note}${tagOf(resolve(option))}`, out)
        return
    }
    if (s.properties) walkObject(s, at, note, out)
    if (s.items) walk(s.items, `${at}[]`, false, note, out)
    if (s.additionalProperties && typeof s.additionalProperties === 'object') walk(s.additionalProperties, `${at}.<key>`, false, note, out)
}

function walkObject(s: Json, at: string, note: string, out: Row[]): void {
    for (const [name, child] of Object.entries(s.properties ?? {})) {
        walk(child, at ? `${at}.${name}` : name, (s.required ?? []).includes(name), note, out)
    }
}

// " (kind: table)" for an option that has a type/kind discriminator, else ""
function tagOf(o: Json): string {
    const tag = Object.entries(o.properties ?? {}).find(([name, p]) => (name === 'type' || name === 'kind') && resolve(p).const !== undefined)
    return tag ? ` (${tag[0]}: ${String(resolve(tag[1]).const)})` : ''
}

// The root is a choice of agent types: settings every type has are listed once, then each type's own settings
const rootOptions = (schema.anyOf ?? schema.oneOf ?? [schema]).map(resolve)
const perType = rootOptions.map((o) => {
    const out: Row[] = []
    walkObject(o, '', '', out)
    return { tag: tagOf(o), rows: out }
})
const signature = (r: Row) => `${r.path}|${r.note}|${r.values}|${r.def}|${r.required}|${r.description}`
const common = perType[0].rows.filter((r) => perType.every((t) => t.rows.some((x) => signature(x) === signature(r)) ) && r.path !== 'type')
const commonKeys = new Set(common.map(signature))
// Rows without a description are inner list items / map values already explained by their parent
const keep = (r: Row) => r.description.length > 0
const table = (list: Row[]) => [
    '| Setting | Values | Default | Required | What it does |',
    '|---|---|---|---|---|',
    ...list
        .filter(keep)
        .map((r) => `| \`${r.path}\`${r.note} | ${cell(r.values)} | ${r.def ? `\`${cell(r.def)}\`` : ''} | ${r.required ? 'yes' : ''} | ${cell(r.description)} |`),
]
const sections = [
    { title: 'All agents', rows: common },
    ...perType.map((t) => ({
        title: `Only for ${t.tag.replace(/^ \(|\)$/g, '').replace('type: ', '')} agents`,
        rows: t.rows.filter((r) => !commonKeys.has(signature(r))),
    })),
]
const count = sections.reduce((n, sec) => n + sec.rows.filter(keep).length, 0)

const markdown = [
    '# Agent settings (agent.json)',
    '',
    'Generated from `src/agents/types.ts` by `pnpm agents:settings`. Do not edit by hand.',
    '',
    '`[]` = each item of a list; `(kind: …)` = only for that section kind. Required = must be set (others have a default or are optional).',
    '',
    ...sections.flatMap((sec) => [`## ${sec.title}`, '', ...table(sec.rows), '']),
].join('\n')

writeFileSync(path.join(OUT_DIR, 'agent.schema.json'), `${JSON.stringify(schema, null, 2)}\n`)
writeFileSync(path.join(OUT_DIR, 'AGENT_SETTINGS.md'), markdown)
console.log(`Wrote agent.schema.json and AGENT_SETTINGS.md (${count} settings) to src/agents/`)