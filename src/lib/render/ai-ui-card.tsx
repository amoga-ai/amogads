'use client'
// AiUiCard: draws a validated AI spec (from render_ui) with the shared renderer; display only, no actions
import { Component, type ReactNode } from 'react'
import type { Spec } from '@json-render/react'
import { PlaygroundRenderer } from './renderer'

export type AiUiData = { spec: Spec }

// Keeps a broken visual from breaking the whole chat
class UiErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false }
    static getDerivedStateFromError() {
        return { failed: true }
    }
    componentDidCatch(error: unknown) {
        console.error('[ai-ui] render failed', error)
    }
    render() {
        return this.state.failed ? <p className='text-xs text-muted-foreground'>This visual can&apos;t be shown.</p> : this.props.children
    }
}

export function AiUiCard({ data }: { data: AiUiData }) {
    if (!data?.spec) return null
    return (
        <div className='w-full max-w-2xl'>
            <UiErrorBoundary>
                <PlaygroundRenderer spec={data.spec} />
            </UiErrorBoundary>
        </div>
    )
}