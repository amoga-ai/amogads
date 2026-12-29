'use client'
// AiUiCard: draws the AI chart spec live while the AI writes it, then the checked spec; theme colours only
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Spec } from '@json-render/react'
import { Loader2 } from 'lucide-react'
import { PlaygroundRenderer } from './renderer'
import { registry } from './registry'

export type AiUiData = { spec: Spec; streaming?: boolean; fadeMs?: number; frameless?: boolean }

const PREVIEW_THROTTLE_MS = 100
const DEFAULT_FADE_MS = 200
const DROP_KEYS = new Set(['className', 'style'])
const COLOR_KEYS = new Set(['color', 'colors', 'fill', 'stroke', 'background', 'backgroundColor'])

// A colour is allowed only if it points at a theme variable, e.g. var(--chart-1)
const isThemeColor = (v: unknown) => typeof v === 'string' && v.trim().startsWith('var(--')

// Removes style props and non-theme colours at any depth (props, data rows, series)
function stripStyle(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(stripStyle)
    if (!value || typeof value !== 'object') return value
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
        if (DROP_KEYS.has(k)) continue
        if (COLOR_KEYS.has(k) && !isThemeColor(v)) continue
        out[k] = stripStyle(v)
    }
    return out
}

// Keeps only finished, known elements; drops links to elements not written yet. Null = nothing drawable yet
function cleanSpec(raw: unknown): Spec | null {
    const spec = raw as { root?: unknown; elements?: Record<string, any> } | null
    if (!spec || typeof spec.root !== 'string' || !spec.elements || typeof spec.elements !== 'object') return null
    const elements: Record<string, any> = {}
    for (const [id, el] of Object.entries(spec.elements)) {
        // skips half-written types like "PieCh" and anything not in our catalog
        if (!el || typeof el.type !== 'string' || !Object.prototype.hasOwnProperty.call(registry, el.type)) continue
        elements[id] = { ...el, props: stripStyle(el.props ?? {}) }
    }
    for (const el of Object.values(elements)) {
        if (Array.isArray(el.children)) el.children = el.children.filter((c: unknown) => typeof c === 'string' && c in elements)
    }
    if (!(spec.root in elements)) return null
    return { ...(spec as object), elements } as Spec
}

// Drops the root card's border and padding (used where something else is the frame, e.g. the workspace panel)
export function framelessSpec<T>(spec: T): T {
    const s = spec as { root?: unknown; elements?: Record<string, { type?: unknown; props?: Record<string, unknown> }> }
    if (typeof s?.root !== 'string' || !s.elements) return spec
    const root = s.elements[s.root]
    if (!root || root.type !== 'Card') return spec
    return { ...s, elements: { ...s.elements, [s.root]: { ...root, props: { ...root.props, bordered: false } } } } as T
}

// While streaming, redraws at most every `ms` so the chart doesn't flicker; passes through once done
function useThrottled<T>(value: T, ms: number, active: boolean): T {
    const [shown, setShown] = useState(value)
    const last = useRef(0)
    useEffect(() => {
        if (!active) return
        const wait = Math.max(0, ms - (Date.now() - last.current))
        const timer = setTimeout(() => {
            last.current = Date.now()
            setShown(value)
        }, wait)
        return () => clearTimeout(timer)
    }, [value, ms, active])
    return active ? shown : value
}

// Catches a render error; resets when the spec changes, so a half-written part recovers on the next update
class UiErrorBoundary extends Component<
    { children: ReactNode; resetKey: string; fallback: ReactNode },
    { failed: boolean; key: string }
> {
    state = { failed: false, key: this.props.resetKey }
    static getDerivedStateFromProps(props: { resetKey: string }, state: { key: string }) {
        return props.resetKey !== state.key ? { failed: false, key: props.resetKey } : null
    }
    static getDerivedStateFromError() {
        return { failed: true }
    }
    componentDidCatch(error: unknown) {
        console.error('[ai-ui] render failed', error)
    }
    render() {
        return this.state.failed ? this.props.fallback : this.props.children
    }
}

// Placeholder until the chart has something drawable: a small neutral spinner
function AiUiSkeleton() {
    return (
        <div className='flex h-40 w-full items-center justify-center' role='status' aria-busy='true' aria-label='Loading chart'>
            <Loader2 className='size-5 animate-spin text-muted-foreground motion-reduce:animate-none' aria-hidden='true' />
        </div>
    )
}

export function AiUiCard({ data }: { data: AiUiData }) {
    const streaming = Boolean(data?.streaming)
    const raw = useThrottled(data?.spec, PREVIEW_THROTTLE_MS, streaming)
    const spec = useMemo(() => {
        const cleaned = cleanSpec(raw)
        return cleaned && data?.frameless ? framelessSpec(cleaned) : cleaned
    }, [raw, data?.frameless])
    const resetKey = useMemo(() => (spec ? JSON.stringify(spec).length.toString() : '0'), [spec])

    if (!spec) return streaming ? <div className='w-full'><AiUiSkeleton /></div> : null

    const fallback = streaming ? <AiUiSkeleton /> : <p className='text-xs text-muted-foreground'>This visual can&apos;t be shown.</p>
    return (
        // mounts once when the first part is drawable, so the fade runs once
        <div
            className='w-full animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none'
            style={{ animationDuration: `${data.fadeMs ?? DEFAULT_FADE_MS}ms` }}
        >
            <UiErrorBoundary resetKey={resetKey} fallback={fallback}>
                <PlaygroundRenderer spec={spec} loading={streaming} />
            </UiErrorBoundary>
        </div>
    )
}