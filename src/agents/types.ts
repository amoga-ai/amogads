// Agent settings (agent.json): the shape, validation rules and TypeScript type used across the app.
// Every setting has a .describe() text: the settings reference (agent.schema.json + AGENT_SETTINGS.md) is generated from it,
// so keep the descriptions short and up to date when a setting changes (run: pnpm agents:settings).
import { z } from 'zod'
import { AGENT_UI_TEMPLATE_NAMES } from '@/design-system/agent-ui-templates'
import { AI_COMPONENT_NAMES } from '@/lib/render/ai-catalog'

const agentId = z.string().regex(/^[a-z0-9][a-z0-9-]{1,48}$/, 'Use lowercase letters, numbers and dashes')
const envName = z.string().regex(/^[A-Z][A-Z0-9_]*$/, 'Must be an environment variable name (e.g. MINIO_BUCKET)')

const channelsSchema = z
    .object({
        web: z.boolean().default(true).describe('Available in AI Chat (the app chat page with the agent selector).'),
        link: z.boolean().default(false).describe('Has its own page at /<agent id> (needed for showInSidebar).'),
        api: z.boolean().default(false).describe('Callable through the agent API.'),
        slack: z.boolean().default(false).describe('Available in Slack.'),
        telegram: z.boolean().default(false).describe('Available in Telegram.'),
    })
    .strict()

const chatSchema = z
    .object({
        welcome: z
            .string()
            .min(1)
            .max(500)
            .refine((s) => !/\{(?!agentName\}|userName\})[^}]*\}/.test(s), 'Only {agentName} and {userName} placeholders are allowed')
            .describe('First message in the chat. {agentName} = agent name, {userName} = logged-in user\'s first name.'),
        placeholder: z.string().max(120).optional().describe('Hint text in the message box.'),
        input: z.enum(['text', 'file']).default('text').describe('text = typed questions; file = the chat starts with a file upload.'),
        accept: z
            .array(z.string().regex(/^\.[a-z0-9]+$/, 'Use extensions like .pdf'))
            .default([])
            .describe('Allowed file types for input "file", e.g. [".pdf"].'),
        presets: z
            .array(
                z
                    .object({
                        label: z.string().min(1).max(40).describe('Button text.'),
                        message: z.string().min(1).max(500).describe('Message sent when the button is clicked.'),
                    })
                    .strict(),
            )
            .max(6)
            .default([])
            .describe('Fixed message buttons (up to 6).'),
        suggestions: z
            .object({
                enabled: z.boolean().default(false).describe('Show AI follow-up question buttons under the latest answer.'),
                count: z.number().int().min(1).max(5).default(3).describe('How many follow-up buttons.'),
            })
            .strict()
            .default({ enabled: false, count: 3 })
            .describe('AI follow-up suggestion buttons (internal AI agents only).'),
    })
    .strict()

const limitsSchema = z
    .object({
        maxRunMinutes: z.number().int().min(1).max(24 * 60).default(10).describe('Longest a single run may take, in minutes.'),
        waitForUserHours: z.number().int().min(1).max(24 * 30).default(24).describe('How long a run waits for a user reply/approval, in hours.'),
        maxFileMb: z.number().min(0).max(100).default(20).describe('Largest upload, in MB (0 = no uploads).'),
    })
    .strict()

// Chat motion defaults (design-system defaults; an agent can override them in agent.json ui.motion)
export const DEFAULT_UI_MOTION = { sectionGapMs: 200, fadeMs: 200, textPace: 'normal', autoScroll: 'follow' } as const

const motionSchema = z
    .object({
        sectionGapMs: z
            .number()
            .int()
            .min(0)
            .max(2000)
            .default(DEFAULT_UI_MOTION.sectionGapMs)
            .describe('Pause between sections appearing, in ms, so dashboards build up one by one even when the data is ready.'),
        fadeMs: z.number().int().min(0).max(1000).default(DEFAULT_UI_MOTION.fadeMs).describe('Fade/slide-in time for new cards and messages, in ms.'),
        textPace: z
            .enum(['off', 'fast', 'normal', 'slow'])
            .default(DEFAULT_UI_MOTION.textPace)
            .describe('Smoothing of streamed AI text: off = shown as it arrives; fast / normal / slow = steady word pace.'),
        autoScroll: z
            .enum(['follow', 'question-top', 'off'])
            .default(DEFAULT_UI_MOTION.autoScroll)
            .describe('follow = keep new content in view while the user is at the bottom; question-top = pin the new question to the top while the answer streams below; off = no auto-scroll.'),
    })
    .strict()
    .default(DEFAULT_UI_MOTION)
    .describe('Chat motion: how fast content appears and how the chat scrolls. Devices set to reduced motion skip the animations.')
export type UiMotion = z.infer<typeof motionSchema>

// Agent workspace defaults: where each kind of result shows; today's behaviour (all in chat, files in the panel)
export const DEFAULT_UI_WORKSPACE = { views: 'chat', aiCharts: 'chat', toolResults: 'chat', files: 'panel', autoOpen: true, maxTabs: 6 } as const

const placementSchema = z.enum(['chat', 'panel'])
const workspaceSchema = z
    .object({
        views: placementSchema
            .default(DEFAULT_UI_WORKSPACE.views)
            .describe('Preset views (start message, view buttons): chat = inside the message; panel = a workspace tab, with a link card in chat.'),
        aiCharts: placementSchema.default(DEFAULT_UI_WORKSPACE.aiCharts).describe('AI-built visuals (render_ui): chat or panel.'),
        toolResults: placementSchema.default(DEFAULT_UI_WORKSPACE.toolResults).describe('Tool result cards (e.g. Woo list orders): chat or panel.'),
        files: placementSchema.default(DEFAULT_UI_WORKSPACE.files).describe('Files (uploaded or produced, e.g. PDF, Word): chat or panel.'),
        autoOpen: z
            .boolean()
            .default(DEFAULT_UI_WORKSPACE.autoOpen)
            .describe('Open the newest panel tab automatically; on phones the Artifact tab is marked instead of switching away from the chat.'),
        maxTabs: z.number().int().min(1).max(12).default(DEFAULT_UI_WORKSPACE.maxTabs).describe('Most tabs kept open; the oldest closes first.'),
    })
    .strict()
    .default(DEFAULT_UI_WORKSPACE)
    .describe('Agent workspace: which results open as named tabs in the right-side panel instead of the chat.')
export type UiWorkspace = z.infer<typeof workspaceSchema>

// Fields every agent has, internal or external
const baseFields = {
    id: agentId.describe('Unique agent id (lowercase, dashes); also its page URL /<id>.'),
    name: z.string().min(1).max(80).describe('Display name.'),
    description: z.string().max(300).default('').describe('Short description shown in agent lists.'),
    version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Use semantic versions like 1.0.0').describe('Settings version, e.g. 1.0.0.'),
    status: z
        .enum(['enabled', 'disabled', 'maintenance'])
        .default('enabled')
        .describe('enabled = works; disabled = hidden and refused; maintenance = shown but refuses with a message.'),
    chat: chatSchema.describe('Chat texts, input type, preset and suggestion buttons.'),
    ui: z
        .object({
            mode: z
                .enum(['fixed', 'ai', 'both'])
                .default('fixed')
                .describe('fixed = design-system templates only; ai = AI builds charts/tables from aiComponents; both = templates + AI.'),
            templates: z
                .array(z.string().regex(/^[a-z][a-z0-9-]{1,40}$/))
                .max(20)
                .default([])
                .describe('Design-system templates the agent may show (agent-ui-templates names).'),
            aiComponents: z
                .array(z.string().regex(/^[A-Z][A-Za-z0-9]{1,40}$/))
                .max(20)
                .default([])
                .describe('Components the AI may use for visual answers, e.g. Table, BarChart, PieChart.'),
            motion: motionSchema,
            workspace: workspaceSchema,
        })
        .strict()
        .default({ mode: 'fixed', templates: [], aiComponents: [], motion: DEFAULT_UI_MOTION, workspace: DEFAULT_UI_WORKSPACE })
        .describe('How answers are drawn: fixed templates, AI-built visuals, or both.'),
    layout: z
        .object({
            showAgentSwitcher: z.boolean().default(false).describe('Show the agent switcher on the agent\'s own page.'),
            showInSidebar: z.boolean().default(false).describe('List the agent in the app\'s left menu (needs channels.link).'),
        })
        .strict()
        .default({ showAgentSwitcher: false, showInSidebar: false })
        .describe('Where the agent appears in the app.'),
    channels: channelsSchema
        .default({ web: true, link: false, api: false, slack: false, telegram: false })
        .describe('Where the agent can be used.'),
    limits: limitsSchema.default({ maxRunMinutes: 10, waitForUserHours: 24, maxFileMb: 20 }).describe('Time and size limits.'),
    env: z
        .array(envName)
        .default([])
        .describe('Env names the agent needs (names only, never values); requests are refused (503) while one is not set.'),
}

// AI settings: "none" for fixed-step agents; "model" for AI agents (model name from modelEnv, else defaultModel)
const aiSchema = z
    .object({
        mode: z.enum(['none', 'model']).describe('none = fixed steps, no AI; model = an AI model answers.'),
        provider: z.enum(['openrouter']).optional().describe('AI provider (needs its API key in env, e.g. OPENROUTER_API_KEY).'),
        modelEnv: envName.optional().describe('Env name holding the model name (overrides defaultModel when set).'),
        defaultModel: z.string().min(1).max(120).optional().describe('Model used when modelEnv is not set, e.g. qwen/qwen3.6-flash.'),
        prompt: z
            .string()
            .regex(/^prompts\/[a-z0-9-]+\.md$/, 'Use a file in prompts/, e.g. prompts/system.md')
            .optional()
            .describe('System prompt file in the agent folder, e.g. prompts/system.md.'),
        parallelToolCalls: z.boolean().default(false).describe('Let the model call several tools at once.'),
        maxSteps: z.number().int().min(1).max(25).default(10).describe('Most model steps (tool calls + answer) per question.'),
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
            .default('UTC')
            .describe('Time zone for "today" in the AI\'s instructions; match the store\'s data (e.g. UTC).'),
        models: z
            .array(
                z
                    .object({
                        provider: z.enum(['openrouter']).describe('Provider of this model.'),
                        model: z.string().min(1).max(120).describe('Model id at the provider, e.g. google/gemma-4-31b-it.'),
                        label: z.string().min(1).max(60).describe('Name shown in the chat model picker, e.g. Gemma 4 31B.'),
                        default: z.boolean().default(false).describe('Selected when a new chat opens (one model at most).'),
                    })
                    .strict(),
            )
            .max(20)
            .default([])
            .describe('Models the user can pick under the message box (provider, then model); fixed after the first message of a chat. Empty = no picker.'),
    })
    .strict()

// An MCP server the agent uses. Its tools reach the model as <name>_<tool>. URL and token are env names, never values.
const mcpServerSchema = z
    .object({
        name: z
            .string()
            .regex(/^[a-z][a-z0-9]{1,20}$/, 'Use lowercase letters and numbers, e.g. woo')
            .describe('Short server name; tools reach the AI as <name>_<tool>, e.g. woo_list_orders.'),
        urlEnv: envName.describe('Env name holding the MCP URL.'),
        tokenEnv: envName.optional().describe('Env name holding the MCP bearer token.'),
        allow: z
            .array(z.string().regex(/^[A-Za-z0-9_-]{1,64}$/))
            .min(1)
            .max(50)
            .describe('MCP tools this agent may use (others are hidden from the AI and refused).'),
        timeoutMs: z.number().int().min(1_000).max(120_000).default(30_000).describe('Timeout per MCP call, in ms.'),
        maxResultKb: z
            .number()
            .int()
            .min(4)
            .max(500)
            .default(40)
            .describe('Largest tool result sent to the AI, in KB; bigger lists are trimmed with a note to ask for less.'),
    })
    .strict()

// Scan (OCR) settings: which reader and how. "docling" = Docling's own OCR; other readers (e.g. an OCR API) are added here later
const scanSchema = z
    .object({
        provider: z.enum(['docling']).describe('OCR reader.'),
        forceOcr: z.boolean().default(true).describe('OCR every page, even pages with a text layer.'),
        languages: z
            .array(z.string().regex(/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/, 'Use language tags like en or de-DE'))
            .max(10)
            .default(['en'])
            .describe('Document languages, e.g. ["en"].'),
        preset: z.string().regex(/^[\w.-]{1,64}$/).optional().describe('Reader preset name, if the reader has presets.'),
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
        server: z.string().regex(/^[a-z][a-z0-9]{1,20}$/).describe('MCP server name (one of mcp[].name).'),
        tool: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/).describe('Tool to call (must be in that server\'s allow list).'),
        args: z
            .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
            .default({})
            .describe('Tool arguments, e.g. { "sort": "total", "limit": 10 }.'),
    })
    .strict()
const sectionBase = {
    title: z.string().min(1).max(80).describe('Section title.'),
    subtitle: z.string().max(160).optional().describe('Line under the title.'),
}
const kpiSectionSchema = z
    .object({
        ...sectionBase,
        kind: z.literal('kpi').describe('Metric cards (template kpi-cards).'),
        source: viewSourceSchema.optional().describe('Data source shared by the cards (a card can set its own).'),
        cards: z
            .array(
                z
                    .object({
                        label: z.string().min(1).max(40).describe('Card label, e.g. Pending.'),
                        description: z.string().max(80).optional().describe('Short text under the number, e.g. Awaiting payment.'),
                        source: viewSourceSchema.optional().describe('This card\'s own data source (else the section\'s).'),
                        value: fieldPath.describe('Path to the number, e.g. statuses.slug=pending.total.'),
                        format: valueFormat.default('number').describe('How to show the value.'),
                        prefix: z.string().max(5).optional().describe('Text before the value, e.g. $.'),
                        note: fieldPath.optional().describe('Path to an extra value shown after the description, e.g. a percent.'),
                        noteFormat: valueFormat.default('number').describe('How to show the note value.'),
                        noteLabel: z.string().max(30).optional().describe('Text after the note value, e.g. " of total".'),
                    })
                    .strict(),
            )
            .min(1)
            .max(8)
            .describe('The cards (1-8).'),
    })
    .strict()
const tableSectionSchema = z
    .object({
        ...sectionBase,
        kind: z.literal('table').describe('A table (template data-table).'),
        source: viewSourceSchema.describe('Data source.'),
        rows: fieldPath.describe('Path to the list in the result, e.g. items.'),
        limit: z.number().int().min(1).max(50).default(10).describe('Most rows shown.'),
        columns: z
            .array(
                z
                    .object({
                        label: z.string().min(1).max(40).describe('Column header.'),
                        fields: z.array(fieldPath).min(1).max(3).describe('Field path(s) per row; several are joined with a space (e.g. first + last name).'),
                        format: valueFormat.default('text').describe('How to show the value.'),
                    })
                    .strict(),
            )
            .min(1)
            .max(10)
            .describe('The columns (1-10).'),
        caption: z.string().max(160).optional().describe('Note under the table; {path} is filled from the result, e.g. "From {ordersRead} paid orders".'),
        emptyText: z.string().max(160).optional().describe('Shown when there are no rows.'),
    })
    .strict()
const chartSectionSchema = z
    .object({
        ...sectionBase,
        kind: z.literal('chart').describe('A bar chart (template bar-chart).'),
        source: viewSourceSchema.describe('Data source.'),
        rows: fieldPath.describe('Path to the list in the result, e.g. statuses.'),
        category: fieldPath.describe('Field holding each bar\'s name.'),
        value: fieldPath.describe('Field holding each bar\'s number.'),
        valueLabel: z.string().min(1).max(40).describe('Name of the value, e.g. Orders.'),
        skipZero: z.boolean().default(true).describe('Leave out bars with value 0.'),
        limit: z.number().int().min(1).max(20).default(10).describe('Most bars shown.'),
        emptyText: z.string().max(160).optional().describe('Shown when there is no data.'),
    })
    .strict()
const sectionSchema = z.discriminatedUnion('kind', [kpiSectionSchema, tableSectionSchema, chartSectionSchema])
// A follow-up button: either another view (no AI) or a prompt sent to the AI
const followUpSchema = z
    .object({
        label: z.string().min(1).max(60).describe('Button text.'),
        view: viewId.optional().describe('View to show (API data + template, no AI). Set view or prompt.'),
        prompt: z.string().min(1).max(500).optional().describe('Question sent to the AI. Set view or prompt.'),
    })
    .strict()
    .refine((f) => Boolean(f.view) !== Boolean(f.prompt), 'Set either view or prompt')
const viewSchema = z
    .object({
        id: viewId.describe('Unique view id, e.g. top-orders.'),
        label: z.string().min(1).max(40).describe('Button text that opens this view (also shown as the user\'s message).'),
        sections: z.array(sectionSchema).min(1).max(6).describe('What the view shows, in order: kpi, table or chart sections (1-6).'),
        followUps: z.array(followUpSchema).max(4).default([]).describe('Buttons shown under the view (up to 4).'),
    })
    .strict()
export type AgentView = z.infer<typeof viewSchema>
export type AgentViewSection = z.infer<typeof sectionSchema>

const internalAgentSchema = z
    .object({
        ...baseFields,
        type: z.literal('internal').describe('internal = code in src/agents/<id>; external = a remote AG-UI agent.'),
        internal: z
            .object({ workflow: z.string().min(1).describe('Server code registered for this agent (its workflow name).') })
            .strict()
            .describe('Which server code runs the agent.'),
        ai: aiSchema
            .default({ mode: 'none', parallelToolCalls: false, maxSteps: 10, timeZone: 'UTC', models: [] })
            .describe('AI model settings.'),
        mcp: z.array(mcpServerSchema).max(5).default([]).describe('MCP servers (external APIs) the agent uses, with allowed tools.'),
        skills: z
            .array(z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/, 'Use the skill folder name, e.g. weekly-sales-report'))
            .max(30)
            .default([])
            .describe('Skill folders under skills/<name>/SKILL.md (Agent Skills format).'),
        scan: scanSchema.optional().describe('OCR settings for file agents that scan documents.'),
        views: z
            .array(viewSchema)
            .max(6)
            .default([])
            .describe('Preset buttons that show API data in design-system templates, no AI.'),
        startView: viewId.optional().describe('View shown automatically when a chat opens (the start message); one of views[].id.'),
        envMap: z
            .record(z.string().regex(/^(ai|mcp\.[a-z][a-z0-9]{1,20})$/, 'Use "ai" or "mcp.<server name>"'), z.enum(['app', 'agent']))
            .default({})
            .describe(
                'Where keys come from, per item ("ai" = AI key and model env; "mcp.<name>" = that MCP\'s URL and token): app = shared env (e.g. WOO_MCP_URL); agent = the agent\'s own (e.g. COMMERCE_ANALYST__WOO_MCP_URL, else the shared one). Missing = app.',
            ),
    })
    .strict()

const externalAgentSchema = z
    .object({
        ...baseFields,
        type: z.literal('external').describe('internal = code in src/agents/<id>; external = a remote AG-UI agent.'),
        external: z
            .object({
                protocol: z.literal('agui').describe('Protocol of the remote agent.'),
                urlEnv: envName.describe('Env name holding the remote agent URL.'),
                auth: z
                    .object({
                        type: z.enum(['none', 'basic', 'bearer']).describe('How to sign in to the remote agent.'),
                        userEnv: envName.optional().describe('Env name of the user (basic auth).'),
                        passwordEnv: envName.optional().describe('Env name of the password (basic auth).'),
                        tokenEnv: envName.optional().describe('Env name of the token (bearer auth).'),
                    })
                    .strict()
                    .default({ type: 'none' })
                    .describe('Sign-in to the remote agent.'),
            })
            .strict()
            .describe('Remote agent connection.'),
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
                // Model picker list: no duplicates, at most one default
                const modelKeys = ai.models.map((m) => `${m.provider}:${m.model}`)
                if (new Set(modelKeys).size !== modelKeys.length) ctx.addIssue({ code: 'custom', path: ['ai', 'models'], message: 'Each model can be listed once' })
                if (ai.models.filter((m) => m.default).length > 1) ctx.addIssue({ code: 'custom', path: ['ai', 'models'], message: 'Only one model can be the default' })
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

// Id of a picker model, e.g. "openrouter:google/gemma-4-31b-it" (sent by the chat, checked by the server)
export const modelKey = (m: { provider: string; model: string }) => `${m.provider}:${m.model}`