// Agent env: reads an env value for an agent by its envMap (agent.json).
// "app" = the shared value (NAME); "agent" = the agent's own value (AGENT_ID__NAME), falling back to the shared one.
import type { AgentSettings } from '../types'

// Env name of each AI provider's API key
const AI_KEY_ENV: Record<string, string> = { openrouter: 'OPENROUTER_API_KEY' }

// The agent's own env name for NAME, e.g. commerce-analyst + WOO_MCP_URL -> COMMERCE_ANALYST__WOO_MCP_URL
export function agentEnvName(agentId: string, name: string): string {
    return `${agentId.toUpperCase().replace(/-/g, '_')}__${name}`
}

// Which scope applies to an env name: AI key/model follow envMap.ai, an MCP's URL/token follow envMap["mcp.<name>"], others are app
export function envScopeOf(agent: AgentSettings, name: string): 'app' | 'agent' {
    if (agent.type !== 'internal') return 'app'
    const aiKey = agent.ai.provider ? AI_KEY_ENV[agent.ai.provider] : undefined
    if (name === aiKey || name === agent.ai.modelEnv) return agent.envMap.ai ?? 'app'
    for (const server of agent.mcp) {
        if (name === server.urlEnv || name === server.tokenEnv) return agent.envMap[`mcp.${server.name}`] ?? 'app'
    }
    return 'app'
}

// Reads one env value for the agent by its envMap; undefined when not set
export function readAgentEnv(agent: AgentSettings, name: string): string | undefined {
    const shared = process.env[name]?.trim() || undefined
    if (envScopeOf(agent, name) === 'app') return shared
    return process.env[agentEnvName(agent.id, name)]?.trim() || shared
}

// A clear "not set" message naming the env value(s) to set
export function envNotSetMessage(agent: AgentSettings, name: string): string {
    return envScopeOf(agent, name) === 'agent' ? `${agentEnvName(agent.id, name)} (or ${name}) is not set` : `${name} is not set`
}