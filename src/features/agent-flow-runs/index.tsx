'use client'
// Agent Flow Runs: lists internal agent workflow runs (filter by agent and status) and opens a run's steps.
import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { AppHeader } from '@/components/layout/app-header'
import { Main } from '@/components/layout/main'
import { Button } from '@/design-system/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/design-system/components/ui/select'
import { Skeleton } from '@/design-system/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/components/ui/table'
import { RunDetailSheet } from './components/RunDetailSheet'
import { ChannelBadge, formatDate, formatDuration, StatusBadge, type RunSummary } from './shared'

const STATUSES = ['running', 'completed', 'failed', 'pending', 'cancelled'] as const
const PAGE_SIZE = 25

export function AgentFlowRuns() {
  const [agents, setAgents] = useState<Record<string, string>>({})
  const [runs, setRuns] = useState<RunSummary[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [workflow, setWorkflow] = useState('all')
  const [status, setStatus] = useState('all')
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null)
  const requestRef = useRef<AbortController | null>(null)

  // Loads the first page (or the next one when appending); a newer request cancels an older one
  const load = useCallback(
    async (next?: string | null) => {
      requestRef.current?.abort()
      const controller = new AbortController()
      requestRef.current = controller
      if (next) setLoadingMore(true)
      else setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams({ limit: String(PAGE_SIZE) })
        if (workflow !== 'all') params.set('workflow', workflow)
        if (status !== 'all') params.set('status', status)
        if (next) params.set('cursor', next)

        const res = await fetch(`/api/agent-flow-runs?${params}`, { signal: controller.signal, cache: 'no-store' })
        const body = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(body.error || 'Could not load runs.')

        setAgents(body.agents ?? {})
        setRuns((prev) => (next ? [...prev, ...(body.runs ?? [])] : body.runs ?? []))
        setCursor(body.cursor ?? null)
        setHasMore(Boolean(body.hasMore))
      } catch (err) {
        if ((err as Error).name !== 'AbortError') setError((err as Error).message)
      } finally {
        if (requestRef.current === controller) {
          setLoading(false)
          setLoadingMore(false)
        }
      }
    },
    [workflow, status]
  )

  useEffect(() => {
    void load()
    return () => requestRef.current?.abort()
  }, [load])

  return (
    <>
      <AppHeader title='Agent Flow Runs' />
      <Main>
        <div className='mx-auto flex w-full max-w-6xl flex-col gap-4'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div>
              <p className='text-sm text-muted-foreground'>Every run of the internal agent workflows, with its steps.</p>
            </div>
            <div className='flex flex-wrap items-center gap-2'>
              <Select value={workflow} onValueChange={setWorkflow}>
                <SelectTrigger className='w-48' aria-label='Filter by agent'>
                  <SelectValue placeholder='All agents' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All agents</SelectItem>
                  {Object.entries(agents).map(([name, label]) => (
                    <SelectItem key={name} value={name}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className='w-40' aria-label='Filter by status'>
                  <SelectValue placeholder='All statuses' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All statuses</SelectItem>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s} className='capitalize'>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant='outline' size='icon' onClick={() => void load()} disabled={loading} aria-label='Refresh' title='Refresh'>
                <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          {error ? (
            <div className='flex flex-col items-start gap-2 rounded-lg border border-border p-4'>
              <p role='alert' className='text-sm text-destructive'>{error}</p>
              <Button variant='outline' size='sm' onClick={() => void load()}>Retry</Button>
            </div>
          ) : (
            <div className='rounded-lg border border-border'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Agent</TableHead>
                    <TableHead className='hidden sm:table-cell'>Channel</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Started</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead className='hidden md:table-cell'>Run ID</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading &&
                    Array.from({ length: 6 }, (_, i) => (
                      <TableRow key={`s${i}`}>
                        <TableCell colSpan={6}><Skeleton className='h-6 w-full' /></TableCell>
                      </TableRow>
                    ))}

                  {!loading && runs.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className='py-10 text-center text-sm text-muted-foreground'>
                        No runs yet.
                      </TableCell>
                    </TableRow>
                  )}

                  {!loading &&
                    runs.map((run) => (
                      <TableRow
                        key={run.runId}
                        tabIndex={0}
                        className='cursor-pointer'
                        onClick={() => setSelectedRunId(run.runId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setSelectedRunId(run.runId)
                          }
                        }}
                      >
                        <TableCell className='font-medium'>{run.agent}</TableCell>
                        <TableCell className='hidden sm:table-cell'><ChannelBadge channel={run.channel} /></TableCell>
                        <TableCell>
                          <StatusBadge status={run.status} />
                          {run.error && <p className='mt-1 max-w-xs truncate text-xs text-destructive' title={run.error}>{run.error}</p>}
                        </TableCell>
                        <TableCell>{formatDate(run.createdAt)}</TableCell>
                        <TableCell>{formatDuration(run.startedAt ?? run.createdAt, run.completedAt)}</TableCell>
                        <TableCell className='hidden font-mono text-xs text-muted-foreground md:table-cell'>{run.runId}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          )}

          {hasMore && !loading && !error && (
            <Button variant='outline' className='self-center' onClick={() => void load(cursor)} disabled={loadingMore}>
              {loadingMore ? 'Loading…' : 'Load more'}
            </Button>
          )}
        </div>

        <RunDetailSheet runId={selectedRunId} onClose={() => setSelectedRunId(null)} />
      </Main>
    </>
  )
}