// Agent settings (agent.json): the shape, validation rules and TypeScript type used across the app.
import { z } from 'zod'
import { AGENT_UI_TEMPLATE_NAMES } from '@/design-system/agent-ui-templates'
import { AI_COMPONENT_NAMES } from '@/lib/render/ai-catalog'

const agentId = z.string().regex(/^[a-z0-9][a-z0-9-]{1,48}$/, 'Use lowercase letters, numbers and dashes')
const envName = z.string().regex(/^[A-Z][A-Z0-9_]*$/, 'Must be an environment variable name (e.g. MINIO_BUCKET)')

const channelsSchema = z
    .object({
        web: z.boolean().default(true),
        link: z.boolean().default(false),
        api: z.boolean().default(false),
        slack: z.boolean().default(false),
        telegram: z.boolean().default(false),
    })
    .strict()

const chatSchema = z
    .object({
        welcome: z
            .string()
            .min(1)
            .max(500)
            .refine((s) => !/\{(?!agentName\}|userName\})[^}]*\}/.test(s), 'Only {agentName} and {userName} placeholders are allowed'),
        placeholder: z.string().max(120).optional(),
        input: z.enum(['text', 'file']).default('text'),
        accept: z.array(z.string().regex(/^\.[a-z0-9]+$/, 'Use extensions like .pdf')).default([]),
        presets: z
            .array(z.object({ label: z.string().min(1).max(40), message: z.string().min(1).max(500) }).strict())
            .max(6)
            .default([]),
        // Follow-up suggestion buttons under the latest answer (internal AI agents only): on/off and how many
        suggestions: z
            .object({ enabled: z.boolean().default(false), count: z.number().int().min(1).max(5).default(3) })
            .strict()
            .default({ enabled: false, count: 3 }),
    })
    .strict()

const limitsSchema = z
    .object({
        maxRunMinutes: z.number().int().min(1).max(24 * 60).default(10),
        waitForUserHours: z.number().int().min(1).max(24 * 30).default(24),
        maxFileMb: z.number().min(0).max(100).default(20),
    })
    .strict()

// Fields every agent has, internal or external
const baseFields = {
    id: agentId,
    name: z.string().min(1).max(80),
    description: z.string().max(300).default(''),
    version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Use semantic versions like 1.0.0'),
    status: z.enum(['enabled', 'disabled', 'maintenance']).default('enabled'),
    chat: chatSchema,
    // UI settings: fixed = design-system templates only; ai = AI picks from aiComponents; both = templates + AI
    ui: z
        .object({
            mode: z.enum(['fixed', 'ai', 'both']).default('fixed'),
            templates: z.array(z.string().regex(/^[a-z][a-z0-9-]{1,40}$/)).max(20).default([]),
            aiComponents: z.array(z.string().regex(/^[A-Z][A-Za-z0-9]{1,40}$/)).max(20).default([]),
        })
        .strict()
        .default({ mode: 'fixed', templates: [], aiComponents: [] }),
    // showAgentSwitcher: on the agent's own page; showInSidebar: list the agent in the app's left menu (needs channels.link)
    layout: z
        .object({ showAgentSwitcher: z.boolean().default(false), showInSidebar: z.boolean().default(false) })
        .strict()
        .default({ showAgentSwitcher: false, showInSidebar: false }),
    channels: channelsSchema.default({ web: true, link: false, api: false, slack: false, telegram: false }),
    limits: limitsSchema.default({ maxRunMinutes: 10, waitForUserHours: 24, maxFileMb: 20 }),
    env: z.array(envName).default([]),
}

// AI settings: "none" for fixed-step agents; "model" for AI agents (model name from modelEnv, else defaultModel)
const aiSchema = z
    .object({
        mode: z.enum(['none', 'model']),
        provider: z.enum(['openrouter']).optional(),
        modelEnv: envName.optional(),
        defaultModel: z.string().min(1).max(120).optional(),
        prompt: z.string().regex(/^prompts\/[a-z0-9-]+\.md$/, 'Use a file in prompts/, e.g. prompts/system.md').optional(),
        parallelToolCalls: z.boolean().default(false),
        maxSteps: z.number().int().min(1).max(25).default(10),
        timeZone: z
            .string()
            .max(64)
            .refine((tz) => {
                try {
                    new Intl.DateTimeFormat('en-US', { timeZone: tz })
                    return true
                } catch {
                    return false
                }
            }, 'Use a time zone name like UTC or Asia/Kolkata')
            .default('UTC'),
    })
    .strict()

// An MCP server the agent uses. Its tools reach the model as <name>_<tool>. URL and token are env names, never values.
const mcpServerSchema = z
    .object({
        name: z.string().regex(/^[a-z][a-z0-9]{1,20}$/, 'Use lowercase letters and numbers, e.g. woo'),
        urlEnv: envName,
        tokenEnv: envName.optional(),
        allow: z.array(z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)).min(1).max(50),
        timeoutMs: z.number().int().min(1_000).max(120_000).default(30_000),
        maxResultKb: z.number().int().min(4).max(500).default(40),
    })
    .strict()

// Scan (OCR) settings: which reader and how. "docling" = Docling's own OCR; other readers (e.g. an OCR API) are added here later
const scanSchema = z
    .object({
        provider: z.enum(['docling']),
        forceOcr: z.boolean().default(true),
        languages: z.array(z.string().regex(/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/, 'Use language tags like en or de-DE')).max(10).default(['en']),
        preset: z.string().regex(/^[\w.-]{1,64}$/).optional(),
    })
    .strict()

// Views: preset buttons that show design-system templates filled with MCP data, no AI (agent.json "views")
const viewId = z.string().regex(/^[a-z][a-z0-9-]{1,40}$/)
// Dot path into a tool result; "key=value" picks a list item, e.g. statuses.slug=pending.total
const fieldPath = z
    .string()
    .regex(/^[A-Za-z0-9_]+(=[A-Za-z0-9_-]+)?(\.[A-Za-z0-9_]+(=[A-Za-z0-9_-]+)?)*$/, 'Use a dot path like report.0.total_sales or statuses.slug=pending.total')
const valueFormat = z.enum(['text', 'number', 'money', 'percent', 'date', 'datetime'])
const viewSourceSchema = z
    .object({
        server: z.string().regex(/^[a-z][a-z0-9]{1,20}$/),
        tool: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
        args: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
    })
    .strict()
const sectionBase = { title: z.string().min(1).max(80), subtitle: z.string().max(160).optional() }
const kpiSectionSchema = z
    .object({
        ...sectionBase,
        kind: z.literal('kpi'),
        source: viewSourceSchema.optional(),
        cards: z
            .array(
                z
                    .object({
                        label: z.string().min(1).max(40),
                        description: z.string().max(80).optional(),
                        source: viewSourceSchema.optional(),
                        value: fieldPath,
                        format: valueFormat.default('number'),
                        prefix: z.string().max(5).optional(),
                        note: fieldPath.optional(),
                        noteFormat: valueFormat.default('number'),
                        noteLabel: z.string().max(30).optional(),
                    })
                    .strict(),
            )
            .min(1)
            .max(8),
    })
    .strict()
const tableSectionSchema = z
    .object({
        ...sectionBase,
        kind: z.literal('table'),
        source: viewSourceSchema,
        rows: fieldPath,
        limit: z.number().int().min(1).max(50).default(10),
        columns: z
            .array(z.object({ label: z.string().min(1).max(40), fields: z.array(fieldPath).min(1).max(3), format: valueFormat.default('text') }).strict())
            .min(1)
            .max(10),
        caption: z.string().max(160).optional(),
        emptyText: z.string().max(160).optional(),
    })
    .strict()
const chartSectionSchema = z
    .object({
        ...sectionBase,
        kind: z.literal('chart'),
        source: viewSourceSchema,
        rows: fieldPath,
        category: fieldPath,
        value: fieldPath,
        valueLabel: z.string().min(1).max(40),
        skipZero: z.boolean().default(true),
        limit: z.number().int().min(1).max(20).default(10),
        emptyText: z.string().max(160).optional(),
    })
    .strict()
const sectionSchema = z.discriminatedUnion('kind', [kpiSectionSchema, tableSectionSchema, chartSectionSchema])
// A follow-up button: either another view (no AI) or a prompt sent to the AI
const followUpSchema = z
    .object({ label: z.string().min(1).max(60), view: viewId.optional(), prompt: z.string().min(1).max(500).optional() })
    .strict()
    .refine((f) => Boolean(f.view) !== Boolean(f.prompt), 'Set either view or prompt')
const viewSchema = z
    .object({
        id: viewId,
        label: z.string().min(1).max(40),
        sections: z.array(sectionSchema).min(1).max(6),
        followUps: z.array(followUpSchema).max(4).default([]),
    })
    .strict()
export type AgentView = z.infer<typeof viewSchema>
export type AgentViewSection = z.infer<typeof sectionSchema>

const internalAgentSchema = z
    .object({
        ...baseFields,
        type: z.literal('internal'),
        internal: z.object({ workflow: z.string().min(1) }).strict(),
        ai: aiSchema.default({ mode: 'none', parallelToolCalls: false, maxSteps: 10, timeZone: 'UTC' }),
        mcp: z.array(mcpServerSchema).max(5).default([]),
        // Skill folders under skills/<name>/SKILL.md (Agent Skills format)
        skills: z.array(z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/, 'Use the skill folder name, e.g. weekly-sales-report')).max(30).default([]),
        scan: scanSchema.optional(),
        views: z.array(viewSchema).max(6).default([]),
        // The view shown automatically when a chat opens (the "start message"); must be one of views
        startView: viewId.optional(),
        // Where each key comes from: "app" = shared env (e.g. WOO_MCP_URL), "agent" = the agent's own (e.g. COMMERCE_ANALYST__WOO_MCP_URL, else the shared one)
        // Keys: "ai" (AI API key and model env) and "mcp.<server name>" (that MCP's URL and token). Missing = "app".
        envMap: z.record(z.string().regex(/^(ai|mcp\.[a-z][a-z0-9]{1,20})$/, 'Use "ai" or "mcp.<server name>"'), z.enum(['app', 'agent'])).default({}),
    })
    .strict()

const externalAgentSchema = z
    .object({
        ...baseFields,
        type: z.literal('external'),
        external: z
            .object({
                protocol: z.literal('agui'),
                urlEnv: envName,
                auth: z
                    .object({
                        type: z.enum(['none', 'basic', 'bearer']),
                        userEnv: envName.optional(),
                        passwordEnv: envName.optional(),
                        tokenEnv: envName.optional(),
                    })
                    .strict()
                    .default({ type: 'none' }),
            })
            .strict(),
    })
    .strict()

export const AgentSettingsSchema = z
    .discriminatedUnion('type', [internalAgentSchema, externalAgentSchema])
    .superRefine((agent, ctx) => {
        // UI templates must exist in the design-system template library; no duplicates
        const { ui } = agent
        for (const name of ui.templates) {
            if (!AGENT_UI_TEMPLATE_NAMES.includes(name)) {
                ctx.addIssue({ code: 'custom', path: ['ui', 'templates'], message: `Unknown UI template "${name}"` })
            }
        }
        for (const name of ui.aiComponents) {
            if (!(AI_COMPONENT_NAMES as readonly string[]).includes(name)) {
                ctx.addIssue({ code: 'custom', path: ['ui', 'aiComponents'], message: `"${name}" is not an AI component` })
            }
        }
        if (new Set(ui.templates).size !== ui.templates.length) {
            ctx.addIssue({ code: 'custom', path: ['ui', 'templates'], message: 'Duplicate UI templates' })
        }
        if (ui.mode !== 'fixed' && ui.aiComponents.length === 0) {
            ctx.addIssue({ code: 'custom', path: ['ui', 'aiComponents'], message: 'AI UI needs at least one aiComponent' })
        }
        if (agent.chat.input === 'file' && agent.chat.accept.length === 0) {
            ctx.addIssue({ code: 'custom', path: ['chat', 'accept'], message: 'File input needs at least one allowed file type' })
        }
        // Suggestion buttons come from the model, so only internal AI agents can turn them on
        if (agent.chat.suggestions.enabled && (agent.type !== 'internal' || agent.ai.mode !== 'model')) {
            ctx.addIssue({ code: 'custom', path: ['chat', 'suggestions'], message: 'Suggestions need an internal AI agent (ai.mode "model")' })
        }

        // AI and MCP settings of internal agents
        if (agent.type === 'internal') {
            const { ai, mcp, env } = agent
            if (agent.ui.mode !== 'fixed' && ai.mode !== 'model') {
                ctx.addIssue({ code: 'custom', path: ['ui', 'mode'], message: 'AI UI needs an AI agent (ai.mode "model")' })
            }
            if (ai.mode === 'model') {
                if (!ai.provider) ctx.addIssue({ code: 'custom', path: ['ai', 'provider'], message: 'AI agents need a provider' })
                if (!ai.prompt) ctx.addIssue({ code: 'custom', path: ['ai', 'prompt'], message: 'AI agents need a prompt file' })
                if (!ai.modelEnv && !ai.defaultModel) {
                    ctx.addIssue({ code: 'custom', path: ['ai'], message: 'AI agents need modelEnv or defaultModel' })
                }
                if (ai.provider === 'openrouter' && !env.includes('OPENROUTER_API_KEY')) {
                    ctx.addIssue({ code: 'custom', path: ['env'], message: 'OpenRouter agents must list OPENROUTER_API_KEY in env' })
                }
            }
            if (mcp.length && ai.mode !== 'model') {
                ctx.addIssue({ code: 'custom', path: ['mcp'], message: 'MCP servers need an AI agent (ai.mode "model")' })
            }
            const names = new Set<string>()
            mcp.forEach((server, i) => {
                if (names.has(server.name)) ctx.addIssue({ code: 'custom', path: ['mcp', i, 'name'], message: `Duplicate MCP server "${server.name}"` })
                names.add(server.name)
                // Listing them in env makes the door refuse requests (503) when they are not set
                for (const key of ['urlEnv', 'tokenEnv'] as const) {
                    const name = server[key]
                    if (name && !env.includes(name)) {
                        ctx.addIssue({ code: 'custom', path: ['mcp', i, key], message: `${name} must also be listed in env` })
                    }
                }
            })

            // envMap entries for MCP servers must name a server this agent has
            for (const key of Object.keys(agent.envMap)) {
                if (key.startsWith('mcp.') && !mcp.some((s) => `mcp.${s.name}` === key)) {
                    ctx.addIssue({ code: 'custom', path: ['envMap', key], message: `No MCP server named "${key.slice(4)}"` })
                }
            }

            // Views: unique ids, a valid start view, sources on this agent's MCP allow list, follow-ups to existing views
            const viewIds = new Set(agent.views.map((v) => v.id))
            if (viewIds.size !== agent.views.length) ctx.addIssue({ code: 'custom', path: ['views'], message: 'Each view id must be unique' })
            if (agent.startView && !viewIds.has(agent.startView)) {
                ctx.addIssue({ code: 'custom', path: ['startView'], message: `Unknown view "${agent.startView}"` })
            }
            agent.views.forEach((view, i) => {
                view.sections.forEach((section, j) => {
                    const sources = section.kind === 'kpi' ? section.cards.map((c) => c.source ?? section.source) : [section.source]
                    for (const source of sources) {
                        const path = ['views', i, 'sections', j]
                        if (!source) {
                            ctx.addIssue({ code: 'custom', path, message: `View "${view.id}": each card needs a source (on the card or the section)` })
                            continue
                        }
                        const server = mcp.find((s) => s.name === source.server)
                        if (!server) ctx.addIssue({ code: 'custom', path, message: `View "${view.id}" uses unknown MCP server "${source.server}"` })
                        else if (!server.allow.includes(source.tool)) {
                            ctx.addIssue({ code: 'custom', path, message: `View "${view.id}": "${source.tool}" is not in the "${server.name}" allow list` })
                        }
                    }
                })
                view.followUps.forEach((f, k) => {
                    if (f.view && !viewIds.has(f.view)) ctx.addIssue({ code: 'custom', path: ['views', i, 'followUps', k], message: `Unknown view "${f.view}"` })
                })
            })

            if (agent.skills.length && ai.mode !== 'model') {
                ctx.addIssue({ code: 'custom', path: ['skills'], message: 'Skills need an AI agent (ai.mode "model")' })
            }
            if (new Set(agent.skills).size !== agent.skills.length) {
                ctx.addIssue({ code: 'custom', path: ['skills'], message: 'Each skill can be listed only once' })
            }
        }
        if (agent.type === 'external' && agent.external.auth.type === 'basic' && !(agent.external.auth.userEnv && agent.external.auth.passwordEnv)) {
            ctx.addIssue({ code: 'custom', path: ['external', 'auth'], message: 'Basic auth needs userEnv and passwordEnv' })
        }
        if (agent.type === 'external' && agent.external.auth.type === 'bearer' && !agent.external.auth.tokenEnv) {
            ctx.addIssue({ code: 'custom', path: ['external', 'auth'], message: 'Bearer auth needs tokenEnv' })
        }
    })

export type AgentSettings = z.infer<typeof AgentSettingsSchema>
export const AGENT_CHANNEL_HEADER = 'x-agent-channel'