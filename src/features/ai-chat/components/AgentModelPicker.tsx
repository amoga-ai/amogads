'use client'
// Provider -> model picker under the message box, from the agent's ai.models (agent.json).
// One model per chat: it can be changed only before the first message; "New chat" unlocks it.
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Lock } from 'lucide-react'
import type { ChatAgentModel } from '@/agents/chat-agents'

// The chosen model for the current chat: starts at the agent's default and resets on each new chat (chatKey) or agent.
// The ref lets the chat transport read the latest choice when it sends a request.
export function useModelChoice(agent: { id: string; models?: ChatAgentModel[]; defaultModelId?: string }, chatKey: number) {
    const [choice, setChoice] = useState<string | null>(agent.defaultModelId ?? null)
    const ref = useRef<string | null>(choice)
    useEffect(() => {
        setChoice(agent.defaultModelId ?? null)
    }, [agent.id, agent.defaultModelId, chatKey])
    useEffect(() => {
        ref.current = choice
    }, [choice])
    return { choice, setChoice, ref }
}

type Props = {
    models: ChatAgentModel[]
    value: string | null
    onChange: (id: string) => void
    /** True once the chat has a message: the choice is fixed for this chat */
    locked: boolean
}

const PILL =
    'flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-0.5 rounded-lg border border-border/80 transition-colors text-[10px] sm:text-xs text-foreground'
const LOCKED_TITLE = 'The model is fixed for this chat. Start a new chat to change it.'

export function AgentModelPicker({ models, value, onChange, locked }: Props) {
    const [open, setOpen] = useState<'provider' | 'model' | null>(null)
    const boxRef = useRef<HTMLDivElement>(null)

    // Close the dropdown on a click outside, and when the picker gets locked
    useEffect(() => {
        if (!open) return
        const close = (e: MouseEvent) => {
            if (!boxRef.current?.contains(e.target as Node)) setOpen(null)
        }
        document.addEventListener('mousedown', close)
        return () => document.removeEventListener('mousedown', close)
    }, [open])
    useEffect(() => {
        if (locked) setOpen(null)
    }, [locked])

    if (models.length === 0) return null
    const current = models.find((m) => m.id === value) ?? models[0]
    const providers = [...new Map(models.map((m) => [m.provider, m.providerName])).entries()]
    const providerModels = models.filter((m) => m.provider === current.provider)

    // A new provider selects its default model, else its first one
    const pickProvider = (provider: string) => {
        const list = models.filter((m) => m.provider === provider)
        const next = list.find((m) => m.isDefault) ?? list[0]
        if (next) onChange(next.id)
        setOpen(null)
    }

    const pill = (kind: 'provider' | 'model', label: string, text: string) => (
        <button
            type='button'
            disabled={locked}
            title={locked ? LOCKED_TITLE : `Choose the ${kind}`}
            aria-haspopup='listbox'
            aria-expanded={open === kind}
            onClick={(e) => {
                e.stopPropagation()
                setOpen(open === kind ? null : kind)
            }}
            className={`${PILL} ${locked ? 'opacity-60 cursor-not-allowed' : 'hover:border-border hover:bg-muted cursor-pointer'}`}
        >
            <span className='text-muted-foreground hidden xs:inline'>{label}:</span>
            <span className='font-medium truncate max-w-[90px] sm:max-w-[160px] text-foreground'>{text}</span>
            {locked ? (
                <Lock className='w-3 h-3 text-muted-foreground flex-shrink-0' aria-hidden='true' />
            ) : (
                <ChevronDown className={`w-3 h-3 text-muted-foreground transition-transform flex-shrink-0 ${open === kind ? 'rotate-180' : ''}`} />
            )}
        </button>
    )

    const menu = (items: { id: string; label: string; selected: boolean; onPick: () => void }[]) => (
        <div role='listbox' className='absolute left-0 bottom-full mb-1 w-52 sm:w-56 max-h-[60vh] overflow-y-auto rounded-lg border border-border bg-background shadow-lg z-20 text-foreground'>
            <div className='p-1'>
                {items.map((item) => (
                    <button
                        key={item.id}
                        type='button'
                        role='option'
                        aria-selected={item.selected}
                        onClick={(e) => {
                            e.stopPropagation()
                            item.onPick()
                        }}
                        className={`w-full text-left px-2 sm:px-3 py-1.5 sm:py-2 rounded text-[11px] sm:text-sm transition-colors ${item.selected ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-foreground'}`}
                    >
                        <span className='truncate block'>{item.label}</span>
                    </button>
                ))}
            </div>
        </div>
    )

    return (
        <div ref={boxRef} className='flex items-center gap-1'>
            <div className='relative'>
                {pill('provider', 'Provider', current.providerName)}
                {open === 'provider' &&
                    menu(providers.map(([id, name]) => ({ id, label: name, selected: id === current.provider, onPick: () => pickProvider(id) })))}
            </div>
            <div className='relative'>
                {pill('model', 'Model', current.label)}
                {open === 'model' &&
                    menu(
                        providerModels.map((m) => ({
                            id: m.id,
                            label: m.label,
                            selected: m.id === current.id,
                            onPick: () => {
                                onChange(m.id)
                                setOpen(null)
                            },
                        })),
                    )}
            </div>
        </div>
    )
}