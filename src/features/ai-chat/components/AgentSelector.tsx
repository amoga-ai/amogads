import { ChevronDown } from 'lucide-react'
import { CHAT_AGENTS as agents } from '@/agents/chat-agents'

interface AgentSelectorProps {
    agentId: string
    setAgentId: (id: string) => void
    showDropdown: boolean
    setShowDropdown: (show: boolean) => void
    setShowModelDropdown: (show: boolean) => void
}

export function AgentSelector({
    agentId,
    setAgentId,
    showDropdown,
    setShowDropdown,
    setShowModelDropdown,
}: AgentSelectorProps) {
    const currentAgent = agents.find((a) => a.id === agentId)

    return (
        <div className='relative'>
            <button
                onClick={(e) => {
                    e.stopPropagation()
                    setShowDropdown(!showDropdown)
                    setShowModelDropdown(false)
                }}
                className='flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-0.5 rounded-lg border border-border/80 hover:border-border hover:bg-muted transition-colors text-[10px] sm:text-xs min-w-[70px] sm:min-w-[100px] text-foreground'
            >
                <span className='text-muted-foreground hidden sm:inline'>Agent:</span>
                <span className='font-medium whitespace-nowrap text-foreground'>
                    {currentAgent?.name ?? 'Select agent'}
                </span>
                <ChevronDown className={`w-3 h-3 text-muted-foreground transition-transform flex-shrink-0 ${showDropdown ? 'rotate-180' : ''}`} />
            </button>

            {showDropdown && (
                <div className='absolute left-0 bottom-full mb-1 w-56 sm:w-64 rounded-lg border border-border bg-background shadow-lg z-20 text-foreground'>
                    <div className='p-1'>
                        {agents.map((a) => (
                            <button
                                key={a.id}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    setAgentId(a.id)
                                    setShowDropdown(false)
                                }}
                                className={`w-full text-left px-2 sm:px-3 py-1.5 sm:py-2 rounded text-[11px] sm:text-sm transition-colors flex items-start gap-1.5 sm:gap-2 text-foreground ${agentId === a.id
                                    ? 'bg-primary text-primary-foreground'
                                    : 'hover:bg-muted'
                                    }`}
                            >
                                <span className='flex flex-col'>
                                    <span>{a.name}</span>
                                    <span className={`text-[10px] sm:text-xs ${agentId === a.id ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                                        {a.description}
                                    </span>
                                </span>
                                {agentId === a.id && (
                                    <span className='ml-auto text-xs'>✓</span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}