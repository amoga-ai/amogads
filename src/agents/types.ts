// Agent settings (agent.json): the shape, validation rules and TypeScript type used across the app.
import { z } from 'zod'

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
        welcome: z.string().min(1),
        placeholder: z.string().max(120).optional(),
        input: z.enum(['text', 'file']).default('text'),
        accept: z.array(z.string().regex(/^\.[a-z0-9]+$/, 'Use extensions like .pdf')).default([]),
        presets: z
            .array(z.object({ label: z.string().min(1).max(40), message: z.string().min(1).max(500) }).strict())
            .max(6)
            .default([]),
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
    ui: z.object({ mode: z.enum(['fixed', 'ai']).default('fixed') }).strict().default({ mode: 'fixed' }),
    // showAgentSwitcher: on the agent's own page; showInSidebar: list the agent in the app's left menu (needs channels.link)
    layout: z
        .object({ showAgentSwitcher: z.boolean().default(false), showInSidebar: z.boolean().default(false) })
        .strict()
        .default({ showAgentSwitcher: false, showInSidebar: false }),
    channels: channelsSchema.default({ web: true, link: false, api: false, slack: false, telegram: false }),
    limits: limitsSchema.default({ maxRunMinutes: 10, waitForUserHours: 24, maxFileMb: 20 }),
    env: z.array(envName).default([]),
}

const internalAgentSchema = z
    .object({
        ...baseFields,
        type: z.literal('internal'),
        internal: z.object({ workflow: z.string().min(1) }).strict(),
        ai: z
            .object({
                mode: z.enum(['none', 'model']),
                provider: z.string().min(1).optional(),
                modelEnv: envName.optional(),
            })
            .strict()
            .default({ mode: 'none' }),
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
        if (agent.chat.input === 'file' && agent.chat.accept.length === 0) {
            ctx.addIssue({ code: 'custom', path: ['chat', 'accept'], message: 'File input needs at least one allowed file type' })
        }
        if (agent.type === 'internal' && agent.ai.mode === 'model' && !agent.ai.modelEnv) {
            ctx.addIssue({ code: 'custom', path: ['ai', 'modelEnv'], message: 'AI agents need the env name of their model' })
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