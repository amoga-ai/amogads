'use client'
// ArtifactPanel.tsx: The agent workspace on the right: named tabs (tool results, files, dashboards, AI charts) with a Claude/v0-style tab bar,
// the routing that sends results to it (agent.json ui.workspace), and the link cards that open its tabs from the chat.
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ComponentType } from 'react'
import { BarChart3, ChevronRight, FileText, LayoutDashboard, Maximize2, Minimize2, PanelRightClose, Table2, X } from 'lucide-react'
import { Button } from '@/design-system/components/ui/button'
import { ZrimoViewerWrapper } from '@/components/DocumentViewer/ZrimoViewerWrapper'
import { PlaygroundRenderer } from '@/lib/render/renderer'
import { AGENT_CARDS } from '@/agents/cards'
import { DEFAULT_UI_WORKSPACE, type UiWorkspace } from '@/agents/types'
import { framelessSpec } from '@/lib/render/ai-ui-card'
import { toolResultSpec } from '../json-render/tool-result-spec'
import type { AgentCardPart, AgentToolResult, FileArtifact, Message, WorkspaceLink } from '../types'

// One workspace tab: a tool result, a file, or agent cards (a preset view's sections, or one AI chart)
export type WorkspaceTab =
  | { id: string; kind: 'tool'; title: string; tool: AgentToolResult }
  | { id: string; kind: 'file'; title: string; file: FileArtifact }
  | { id: string; kind: 'cards'; title: string; cards: AgentCardPart[] }

const VIEW_CARD = 'data-view-section'
const AI_CHART_CARD = 'data-ai-ui'

// Readable tool name, e.g. "woo__list_orders" -> "List orders"
export function toolTitle(name: string): string {
  const text = name.replace(/^[a-z0-9]+__/i, '').replace(/_/g, ' ').trim()
  return text ? text[0].toUpperCase() + text.slice(1) : 'Result'
}

// An AI chart's name: its root card title, else its first heading, else "Chart" (works on half-written specs too)
function chartTitle(data: unknown): string {
  const spec = (data as { spec?: { root?: unknown; elements?: Record<string, { type?: unknown; props?: Record<string, unknown> }> } } | null)?.spec
  const elements = spec?.elements ?? {}
  const rootTitle = typeof spec?.root === 'string' ? elements[spec.root]?.props?.title : undefined
  if (typeof rootTitle === 'string' && rootTitle.trim()) return rootTitle.trim()
  const heading = Object.values(elements).find((el) => el?.type === 'Heading' && typeof el.props?.text === 'string')
  const text = heading?.props?.text
  return typeof text === 'string' && text.trim() ? text.trim() : 'Chart'
}

// A preset view's name (its button label, e.g. "Order summary"), else "Dashboard"
function viewTitle(cards: AgentCardPart[]): string {
  const label = (cards[0]?.data as { viewLabel?: unknown } | undefined)?.viewLabel
  return typeof label === 'string' && label.trim() ? label.trim() : 'Dashboard'
}

// Sends results to the workspace by agent.json ui.workspace: those set to "panel" leave the chat message,
// get a link card there instead, and become tabs. Tab ids are stable per message so streaming updates reach the same tab.
export function routeToWorkspace(messages: Message[], settings?: UiWorkspace): { messages: Message[]; tabs: WorkspaceTab[] } {
  const s = settings ?? DEFAULT_UI_WORKSPACE
  if (s.views !== 'panel' && s.aiCharts !== 'panel' && s.toolResults !== 'panel') return { messages, tabs: [] }

  const tabs: WorkspaceTab[] = []
  const routed = messages.map((m, index) => {
    if (m.role !== 'assistant') return m
    const key = m.id ?? `m${index}`
    const links: WorkspaceLink[] = []

    // Finished tool results; running ones and errors stay in the chat
    let tools = m.tools
    if (s.toolResults === 'panel' && m.tools?.length) {
      tools = m.tools.filter((tool) => {
        if (tool.state !== 'done') return true
        const title = toolTitle(tool.name)
        tabs.push({ id: tool.id, kind: 'tool', title, tool })
        links.push({ tabId: tool.id, title, kind: 'tool' })
        return false
      })
    }

    // A view's sections become one dashboard tab; each AI chart its own tab
    let cards = m.cards
    if (m.cards?.length) {
      const viewParts = s.views === 'panel' ? m.cards.filter((c) => c.type === VIEW_CARD) : []
      const chartParts = s.aiCharts === 'panel' ? m.cards.filter((c) => c.type === AI_CHART_CARD) : []
      if (viewParts.length) {
        const id = `${key}-view`
        const title = viewTitle(viewParts)
        tabs.push({ id, kind: 'cards', title, cards: viewParts })
        links.push({ tabId: id, title, kind: 'view' })
      }
      chartParts.forEach((part, i) => {
        const id = `${key}-chart-${i}`
        const title = chartTitle(part.data)
        tabs.push({ id, kind: 'cards', title, cards: [part] })
        links.push({ tabId: id, title, kind: 'chart' })
      })
      if (viewParts.length || chartParts.length) cards = m.cards.filter((c) => !viewParts.includes(c) && !chartParts.includes(c))
    }

    if (!links.length) return m
    return { ...m, tools: tools?.length ? tools : undefined, cards: cards?.length ? cards : undefined, links }
  })
  return { messages: routed, tabs }
}

// Tab and link icon by what it holds
function iconFor(kind: WorkspaceTab['kind'] | WorkspaceLink['kind'], cards?: AgentCardPart[]): ComponentType<{ className?: string }> {
  if (kind === 'file') return FileText
  if (kind === 'tool') return Table2
  if (kind === 'chart') return BarChart3
  if (kind === 'view') return LayoutDashboard
  return cards?.some((c) => c.type === AI_CHART_CARD) ? BarChart3 : LayoutDashboard
}

// Workspace state: open tabs, the active one, and full-width mode; the oldest tab closes once maxTabs is reached
export function useWorkspace(maxTabs = 6) {
  const [tabs, setTabs] = useState<WorkspaceTab[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  // Latest tabs for sync (kept in a ref so sync stays stable and can't loop)
  const tabsRef = useRef(tabs)
  tabsRef.current = tabs
  // Tabs the user closed: routing won't reopen them by itself (a link card still can)
  const dismissed = useRef(new Set<string>())
  // Tabs that came from routing; one whose result disappears (e.g. an AI chart that failed its check) is closed
  const routedIds = useRef(new Set<string>())

  // Opens a tab, or refreshes and focuses it if it is already open (user action: link card, Open button, file View)
  const open = useCallback(
    (tab: WorkspaceTab) => {
      dismissed.current.delete(tab.id)
      setTabs((list) => {
        const index = list.findIndex((t) => t.id === tab.id)
        if (index >= 0) return list.map((t, i) => (i === index ? tab : t))
        const next = [...list, tab]
        return next.length > maxTabs ? next.slice(next.length - maxTabs) : next
      })
      setActiveId(tab.id)
    },
    [maxTabs]
  )

  // Routed results: refreshes open tabs (e.g. streaming), closes routed tabs whose result is gone,
  // and adds new ones when autoOpen is on (the newest gets focus).
  // While the AI is still answering (busy), a tab whose result disappeared is kept: a rejected chart is usually
  // retried at once under the same tab id, so the tab stays put instead of closing and reopening.
  const sync = useCallback(
    (incoming: WorkspaceTab[], autoOpen: boolean, busy = false) => {
      incoming.forEach((t) => routedIds.current.add(t.id))
      const incomingIds = new Set(incoming.map((t) => t.id))
      let changed = false
      let added: string | null = null
      const next: WorkspaceTab[] = []
      for (const t of tabsRef.current) {
        if (routedIds.current.has(t.id) && !incomingIds.has(t.id)) {
          if (busy) {
            next.push(t)
            continue
          }
          changed = true
          continue
        }
        const fresh = incoming.find((n) => n.id === t.id)
        if (fresh && fresh !== t) changed = true
        next.push(fresh ?? t)
      }
      if (autoOpen) {
        for (const tab of incoming) {
          if (next.some((t) => t.id === tab.id) || dismissed.current.has(tab.id)) continue
          next.push(tab)
          added = tab.id
          changed = true
        }
      }
      if (!changed) return
      const kept = next.length > maxTabs ? next.slice(next.length - maxTabs) : next
      setTabs(kept)
      if (added) setActiveId(added)
      else if (!kept.length) setExpanded(false)
    },
    [maxTabs]
  )

  // Closes one tab and focuses its neighbour
  const close = useCallback(
    (id: string) => {
      const index = tabs.findIndex((t) => t.id === id)
      if (index < 0) return
      dismissed.current.add(id)
      const next = tabs.filter((t) => t.id !== id)
      setTabs(next)
      if (activeId === id) setActiveId((next[index] ?? next[index - 1])?.id ?? null)
      if (!next.length) setExpanded(false)
    },
    [tabs, activeId]
  )

  // Closes the whole workspace (its tabs stay closed until opened again from a link card)
  const closeAll = useCallback(() => {
    tabsRef.current.forEach((t) => dismissed.current.add(t.id))
    setTabs([])
    setActiveId(null)
    setExpanded(false)
  }, [])

  const active = tabs.find((t) => t.id === activeId) ?? tabs[tabs.length - 1] ?? null
  return { tabs, active, open, sync, close, closeAll, select: setActiveId, expanded, setExpanded }
}

export type Workspace = ReturnType<typeof useWorkspace>

// Lets link cards in the chat open their tab without passing a handler through every message component
const WorkspaceLinkContext = createContext<((tabId: string) => void) | null>(null)
export const WorkspaceLinkProvider = WorkspaceLinkContext.Provider

const LINK_KIND_LABEL: Record<WorkspaceLink['kind'], string> = { tool: 'Table', chart: 'Chart', view: 'Dashboard' }

// A small card in the chat for a result shown in the workspace; clicking it opens that tab
export function WorkspaceLinkCard({ link }: { link: WorkspaceLink }) {
  const openTab = useContext(WorkspaceLinkContext)
  const Icon = iconFor(link.kind)
  return (
    <button
      type='button'
      onClick={() => openTab?.(link.tabId)}
      disabled={!openTab}
      className='flex w-full max-w-sm items-center gap-3 rounded-xl border border-border bg-card px-3 py-2 text-left text-card-foreground shadow-sm transition-colors hover:bg-muted disabled:opacity-60'
    >
      <span className='flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground'>
        <Icon className='size-4' />
      </span>
      <span className='min-w-0 flex-1'>
        <span className='block truncate text-sm font-medium'>{link.title}</span>
        <span className='block text-xs text-muted-foreground'>{LINK_KIND_LABEL[link.kind]}</span>
      </span>
      <ChevronRight className='size-4 shrink-0 text-muted-foreground' />
    </button>
  )
}

// The active tab's content
function TabContent({ tab, onOpenFile }: { tab: WorkspaceTab; onOpenFile: (file: FileArtifact) => void }) {
  // The panel is the frame, so the result's own card drops its border and padding (like sections in chat)
  const spec = useMemo(() => {
    if (tab.kind !== 'tool') return null
    const built = toolResultSpec(tab.tool.name, tab.tool.output)
    return built ? framelessSpec(built) : null
  }, [tab])

  if (tab.kind === 'file') {
    return (
      <div className='flex h-full min-h-0 flex-col p-2'>
        <ZrimoViewerWrapper key={tab.file.url} fileUrl={tab.file.url} fileName={tab.file.name} />
      </div>
    )
  }
  // The inner wrapper has no fixed height, so cards keep their natural height instead of stretching to the panel (no empty gaps)
  if (tab.kind === 'cards') {
    return (
      <div className='h-full overflow-y-auto p-4'>
        <div className='space-y-2'>
          {tab.cards.map((part, i) => {
            const Card = AGENT_CARDS[part.type]
            // AI charts drop their own card frame in the panel
            const data = part.type === AI_CHART_CARD ? { ...(part.data as object), frameless: true } : part.data
            return Card ? <Card key={`${part.type}-${i}`} data={data} onOpenFile={onOpenFile} /> : null
          })}
        </div>
      </div>
    )
  }
  return (
    <div className='h-full overflow-y-auto p-4'>
      <div>{spec ? <PlaygroundRenderer spec={spec as any} /> : <p className='text-sm text-muted-foreground'>Nothing to show.</p>}</div>
    </div>
  )
}

export function ArtifactPanel({
  workspace,
  onOpenFile,
  onClose,
}: {
  workspace: Workspace
  onOpenFile: (file: FileArtifact) => void
  onClose: () => void
}) {
  const { tabs, active, expanded } = workspace

  return (
    <div className='flex h-full min-h-0 flex-col bg-background'>
      {/* Tab bar: one tab per result, then expand and close */}
      <div className='flex h-11 shrink-0 items-center gap-1 border-b border-border px-2'>
        <div role='tablist' aria-label='Workspace' className='flex min-w-0 flex-1 items-center gap-1 overflow-x-auto'>
          {tabs.map((tab) => {
            const Icon = iconFor(tab.kind, tab.kind === 'cards' ? tab.cards : undefined)
            const selected = tab.id === active?.id
            return (
              <div
                key={tab.id}
                className={`flex shrink-0 items-center rounded-md border text-xs transition-colors ${selected
                  ? 'border-border bg-muted text-foreground'
                  : 'border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                  }`}
              >
                <button
                  type='button'
                  role='tab'
                  aria-selected={selected}
                  title={tab.title}
                  onClick={() => workspace.select(tab.id)}
                  className='flex max-w-[180px] items-center gap-1.5 py-1 pl-2 pr-1'
                >
                  <Icon className='size-3.5 shrink-0' />
                  <span className='truncate'>{tab.title}</span>
                </button>
                <button
                  type='button'
                  aria-label={`Close ${tab.title}`}
                  onClick={() => workspace.close(tab.id)}
                  className='mr-1 rounded p-0.5 opacity-60 hover:bg-background hover:opacity-100'
                >
                  <X className='size-3' />
                </button>
              </div>
            )
          })}
        </div>
        <Button
          variant='ghost'
          size='icon'
          className='hidden size-8 lg:inline-flex'
          onClick={() => workspace.setExpanded(!expanded)}
          aria-label={expanded ? 'Show chat' : 'Expand workspace'}
          title={expanded ? 'Show chat' : 'Expand'}
        >
          {expanded ? <Minimize2 className='size-4' /> : <Maximize2 className='size-4' />}
        </Button>
        <Button variant='ghost' size='icon' className='size-8' onClick={onClose} aria-label='Close workspace' title='Close'>
          <PanelRightClose className='size-4' />
        </Button>
      </div>

      {/* Active tab */}
      <div className='min-h-0 flex-1'>{active ? <TabContent tab={active} onOpenFile={onOpenFile} /> : null}</div>
    </div>
  )
}