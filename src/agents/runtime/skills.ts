// Shared skills support for internal AI agents: lists the agent's skills in its prompt and loads one on demand (Agent Skills format, as in Eve).
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { tool, type ToolSet } from 'ai'
import { z } from 'zod'
import { FatalError } from 'workflow'
import { getAgent } from '../registry'

export type SkillSummary = { name: string; description: string }
type Skill = SkillSummary & { body: string }

const MAX_SKILL_CHARS = 20_000
const MAX_DESCRIPTION_CHARS = 1_024
const cache = new Map<string, Skill>() // one entry per agentId/skill, kept for the server process

// Splits a SKILL.md into its frontmatter fields and body (handles a BOM and Windows line endings)
function parseSkill(text: string): { fields: Record<string, string>; body: string } {
    const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
    const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(clean)
    if (!match) return { fields: {}, body: clean.trim() }
    const fields: Record<string, string> = {}
    for (const line of match[1].split('\n')) {
        const m = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line)
        if (m) fields[m[1]] = m[2].trim().replace(/^(['"])(.*)\1$/, '$2')
    }
    return { fields, body: match[2].trim() }
}

// Reads and checks one skill file. Problems here are setup errors, so they stop the run with a clear message.
async function readSkill(agentId: string, name: string): Promise<Skill> {
    const key = `${agentId}/${name}`
    const cached = cache.get(key)
    if (cached) return cached

    const agent = getAgent(agentId)
    if (!agent || agent.type !== 'internal' || !agent.skills.includes(name)) {
        throw new FatalError(`Skill "${name}" is not set up for "${agentId}"`)
    }
    const relative = `${agentId}/skills/${name}/SKILL.md`
    let text: string
    try {
        text = await readFile(path.join(process.cwd(), 'src', 'agents', agentId, 'skills', name, 'SKILL.md'), 'utf8')
    } catch {
        throw new FatalError(`Skill file not found: src/agents/${relative}`)
    }
    const { fields, body } = parseSkill(text)
    if (fields.name && fields.name !== name) throw new FatalError(`${relative}: name is "${fields.name}", expected "${name}"`)
    const description = fields.description ?? ''
    if (!description) throw new FatalError(`${relative}: a description is required`)
    if (description.length > MAX_DESCRIPTION_CHARS) throw new FatalError(`${relative}: the description is too long`)
    if (!body) throw new FatalError(`${relative}: the instructions are empty`)
    if (body.length > MAX_SKILL_CHARS) throw new FatalError(`${relative}: the instructions are too long`)

    const skill = { name, description, body }
    cache.set(key, skill)
    return skill
}

// Names and descriptions of the agent's skills, for its prompt
export async function readSkillSummaries(agentId: string): Promise<SkillSummary[]> {
    'use step'
    const agent = getAgent(agentId)
    const names = agent?.type === 'internal' ? agent.skills : []
    const skills = await Promise.all(names.map((name) => readSkill(agentId, name)))
    return skills.map(({ name, description }) => ({ name, description }))
}

// Returns one skill's instructions when the model asks for it (shows as a loadSkill step on Agent Flow Runs)
export async function loadSkill(agentId: string, name: string): Promise<{ name: string; instructions: string }> {
    'use step'
    const skill = await readSkill(agentId, name)
    return { name: skill.name, instructions: skill.body }
}

// The prompt section that lists the skills ('' when the agent has none)
export function skillsPrompt(skills: SkillSummary[]): string {
    if (!skills.length) return ''
    return [
        '## Skills',
        'When a request matches one of these skills, call load_skill with its name first, then follow its steps and answer format exactly.',
        ...skills.map((s) => `- ${s.name}: ${s.description}`),
    ].join('\n')
}

// The load_skill tool, limited to the agent's own skill names
export function skillTools(agentId: string, skills: SkillSummary[]): ToolSet {
    if (!skills.length) return {}
    const names = skills.map((s) => s.name) as [string, ...string[]]
    return {
        load_skill: tool({
            description: 'Load the instructions of one of your skills. Call it before answering a request that matches a skill.',
            inputSchema: z.object({ name: z.enum(names) }),
            execute: ({ name }) => loadSkill(agentId, name),
        }),
    }
}

// A skill's instructions for code that uses a skill directly (e.g. inside one workflow step), outside the load_skill tool
export async function getSkillInstructions(agentId: string, name: string): Promise<string> {
  return (await readSkill(agentId, name)).body
}