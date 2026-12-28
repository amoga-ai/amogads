// Agent UI templates: named json-render specs + manifests; agents pick them by name in agent.json ui.templates
import type { Spec } from '@json-render/react'
import { z } from 'zod'
import { playgroundCatalog } from '@/lib/render/catalog'
import fileCardTemplate from './file-card/template.json'
import fileCardManifest from './file-card/manifest.json'
import kpiCardsTemplate from './kpi-cards/template.json'
import kpiCardsManifest from './kpi-cards/manifest.json'
import dataTableTemplate from './data-table/template.json'
import dataTableManifest from './data-table/manifest.json'
import barChartTemplate from './bar-chart/template.json'
import barChartManifest from './bar-chart/manifest.json'

// Add new templates here: one folder each, with template.json and manifest.json
const SOURCES = [
    { template: fileCardTemplate, manifest: fileCardManifest },
    { template: kpiCardsTemplate, manifest: kpiCardsManifest },
    { template: dataTableTemplate, manifest: dataTableManifest },
    { template: barChartTemplate, manifest: barChartManifest },
] as const

const manifestSchema = z
    .object({
        name: z.string().regex(/^[a-z][a-z0-9-]{1,40}$/),
        description: z.string().min(1).max(300),
        components: z.array(z.object({ name: z.string().min(1), path: z.string().min(1) }).strict()).min(1),
        actions: z.array(z.string()),
        state: z.record(z.string(), z.string()),
    })
    .strict()

export type AgentUiManifest = z.infer<typeof manifestSchema>
type Entry = { spec: Spec; manifest: AgentUiManifest }

type Element = { type?: string; on?: Record<string, { action?: string } | Array<{ action?: string }>> }

const catalogComponents = new Set<string>(playgroundCatalog.componentNames as readonly string[])
const catalogActions = new Set<string>(playgroundCatalog.actionNames as readonly string[])

// Checks one template against its manifest and the catalog; throws with a clear message
function checkTemplate(template: unknown, rawManifest: unknown): Entry {
    const manifest = manifestSchema.parse(rawManifest)
    const where = `[agent-ui-templates] "${manifest.name}"`

    const result = playgroundCatalog.validate(template)
    if (!result.success) throw new Error(`${where}: template does not match the catalog: ${result.error?.message ?? 'invalid'}`)

    const listed = new Set(manifest.components.map((c) => c.name))
    for (const name of listed) if (!catalogComponents.has(name)) throw new Error(`${where}: manifest component "${name}" is not in the catalog`)
    for (const action of manifest.actions) if (!catalogActions.has(action)) throw new Error(`${where}: manifest action "${action}" is not in the catalog`)

    // The template may only use what its manifest lists
    const elements = Object.values((template as { elements?: Record<string, Element> }).elements ?? {})
    for (const el of elements) {
        if (el.type && !listed.has(el.type)) throw new Error(`${where}: uses "${el.type}" but the manifest doesn't list it`)
        for (const binding of Object.values(el.on ?? {})) {
            for (const b of Array.isArray(binding) ? binding : [binding]) {
                if (b?.action && !manifest.actions.includes(b.action)) throw new Error(`${where}: uses action "${b.action}" but the manifest doesn't list it`)
            }
        }
    }
    return { spec: template as unknown as Spec, manifest }
}

const TEMPLATES = new Map<string, Entry>()
for (const { template, manifest } of SOURCES) {
    try {
        const entry = checkTemplate(template, manifest)
        if (TEMPLATES.has(entry.manifest.name)) throw new Error(`[agent-ui-templates] duplicate template "${entry.manifest.name}"`)
        TEMPLATES.set(entry.manifest.name, entry)
    } catch (err) {
        // A broken template fails loudly in development; in production it's skipped and logged
        if (process.env.NODE_ENV !== 'production') throw err
        console.error((err as Error).message)
    }
}

export const AGENT_UI_TEMPLATE_NAMES = [...TEMPLATES.keys()]

// The template spec by name, or null if it's unknown or invalid
export function getAgentUiTemplate(name: string): Spec | null {
    return TEMPLATES.get(name)?.spec ?? null
}

// The template's manifest (components, actions, state fields), or null
export function getAgentUiManifest(name: string): AgentUiManifest | null {
    return TEMPLATES.get(name)?.manifest ?? null
}