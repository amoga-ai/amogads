'use client'
// RunDetailSheet.tsx: Side panel with one run's summary, its steps in order, and the timeline tab.
import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { Button } from '@/design-system/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/design-system/components/ui/sheet'
import { Skeleton } from '@/design-system/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/design-system/components/ui/tabs'
import { ChannelBadge, formatDate, formatDuration, StatusBadge, type RunSummary, type StepSummary } from '../shared'

// The timeline (and the web-shared package) loads only when its tab is opened
const RunTimeline = dynamic(() => import('./RunTimeline').then((m) => m.RunTimeline), {
  ssr: false,
  loading: () => <Skeleton className='h-80 w-full' />,
})

type Detail = { run: RunSummary; steps: StepSummary[] }

export function RunDetailSheet({ runId, onClose }: { runId: string | null; onClose: () => void }) {
  const [data, setData] = useState<Detail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [tab, setTab] = useState('steps')

  // Loads the run when the panel opens; cancels if it closes or another run is opened
  useEffect(() => {
    if (!runId) return
    const controller = new AbortController()
    setData(null)
    setError(null)
    setTab('steps')
    fetch(`/api/agent-flow-runs/${encodeURIComponent(runId)}`, { signal: controller.signal, cache: 'no-store' })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(body.error || 'Could not load this run.')
        setData(body as Detail)
      })
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setError(err.message)
      })
    return () => controller.abort()
  }, [runId, reload])

  const run = data?.run

  return (
    <Sheet open={Boolean(runId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className={`w-full overflow-y-auto ${tab === 'timeline' ? 'sm:max-w-5xl' : 'sm:max-w-xl'}`}>
        <SheetHeader>
          <SheetTitle>{run?.agent ?? 'Run details'}</SheetTitle>
          <SheetDescription className='break-all font-mono text-xs'>{runId}</SheetDescription>
        </SheetHeader>

        <div className='flex flex-col gap-5 px-4 pb-6'>
          {error && (
            <div className='flex flex-col items-start gap-2'>
              <p role='alert' className='text-sm text-destructive'>{error}</p>
              <Button variant='outline' size='sm' onClick={() => setReload((n) => n + 1)}>
                Retry
              </Button>
            </div>
          )}

          {!error && !data && (
            <div className='flex flex-col gap-3'>
              <Skeleton className='h-16 w-full' />
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className='h-10 w-full' />
              ))}
            </div>
          )}

          {run && runId && (
            <>
              <dl className='grid grid-cols-2 gap-3 rounded-lg border border-border p-3 text-sm'>
                <div>
                  <dt className='text-xs text-muted-foreground'>Status</dt>
                  <dd className='mt-1'><StatusBadge status={run.status} /></dd>
                </div>
                <div>
                  <dt className='text-xs text-muted-foreground'>Duration</dt>
                  <dd className='mt-1'>{formatDuration(run.startedAt ?? run.createdAt, run.completedAt)}</dd>
                </div>
                <div>
                  <dt className='text-xs text-muted-foreground'>Started</dt>
                  <dd className='mt-1'>{formatDate(run.createdAt)}</dd>
                </div>
                <div>
                  <dt className='text-xs text-muted-foreground'>Steps</dt>
                  <dd className='mt-1'>{data.steps.length}</dd>
                </div>
                <div>
                  <dt className='text-xs text-muted-foreground'>Channel</dt>
                  <dd className='mt-1'><ChannelBadge channel={run.channel} /></dd>
                </div>
                <div>
                  <dt className='text-xs text-muted-foreground'>Agent ID</dt>
                  <dd className='mt-1 font-mono text-xs'>{run.agentId ?? '—'}</dd>
                </div>
                {run.error && (
                  <div className='col-span-2'>
                    <dt className='text-xs text-muted-foreground'>Error</dt>
                    <dd className='mt-1 text-destructive'>{run.error}</dd>
                  </div>
                )}
              </dl>

              <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                  <TabsTrigger value='steps'>Steps</TabsTrigger>
                  <TabsTrigger value='timeline'>Timeline</TabsTrigger>
                </TabsList>

                <TabsContent value='steps' className='mt-3'>
                  {data.steps.length === 0 ? (
                    <p className='text-sm text-muted-foreground'>No steps recorded yet.</p>
                  ) : (
                    <ol className='flex flex-col divide-y divide-border rounded-lg border border-border'>
                      {data.steps.map((step, i) => (
                        <li key={step.stepId} className='flex flex-col gap-1 p-3'>
                          <div className='flex items-center justify-between gap-2'>
                            <span className='truncate font-mono text-sm'>
                              <span className='mr-2 text-muted-foreground'>{i + 1}.</span>
                              {step.name}
                            </span>
                            <StatusBadge status={step.status} />
                          </div>
                          <div className='flex gap-3 text-xs text-muted-foreground'>
                            <span>{formatDuration(step.startedAt, step.completedAt)}</span>
                            {step.attempt > 1 && <span>{step.attempt} attempts</span>}
                          </div>
                          {step.error && <p className='text-xs text-destructive'>{step.error}</p>}
                        </li>
                      ))}
                    </ol>
                  )}
                </TabsContent>

                <TabsContent value='timeline' className='mt-3'>
                  <RunTimeline runId={runId} />
                </TabsContent>
              </Tabs>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}