// Shared types, date/duration formatters and the status badge for the Agent Flow Runs page.
import { Badge } from '@/design-system/components/ui/badge'
import { cn } from '@/lib/utils'

export type RunStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'

export type RunSummary = {
  runId: string
  agent: string
  agentId: string | null
  channel: string | null
  status: RunStatus
  createdAt: string | null
  startedAt: string | null
  completedAt: string | null
  error: string | null
}

export type StepSummary = {
  stepId: string
  name: string
  status: RunStatus
  attempt: number
  createdAt: string | null
  startedAt: string | null
  completedAt: string | null
  error: string | null
}

const STATUS_STYLE: Record<RunStatus, { dot: string; label: string }> = {
  pending: { dot: 'bg-muted-foreground', label: 'Pending' },
  running: { dot: 'bg-blue-500 animate-pulse', label: 'Running' },
  completed: { dot: 'bg-emerald-500', label: 'Completed' },
  failed: { dot: 'bg-destructive', label: 'Failed' },
  cancelled: { dot: 'bg-muted-foreground/60', label: 'Cancelled' },
}

export function StatusBadge({ status }: { status: RunStatus }) {
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.pending
  return (
    <Badge variant='outline' className='gap-1.5 font-medium'>
      <span className={cn('size-2 rounded-full', style.dot)} aria-hidden />
      {style.label}
    </Badge>
  )
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export const formatDate = (iso: string | null) => (iso ? dateFormat.format(new Date(iso)) : '—')

// "3m 53s"; something still running counts up to now
export function formatDuration(start: string | null, end: string | null) {
  if (!start) return '—'
  const ms = (end ? Date.parse(end) : Date.now()) - Date.parse(start)
  if (!Number.isFinite(ms) || ms < 0) return '—'
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ${s % 60}s`
  return `${Math.floor(m / 60)}h ${m % 60}m`
}

export function ChannelBadge({ channel }: { channel: string | null }) {
  if (!channel) return <span className='text-muted-foreground'>—</span>
  return <Badge variant='secondary' className='font-medium capitalize'>{channel}</Badge>
}