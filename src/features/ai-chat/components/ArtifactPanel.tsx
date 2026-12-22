'use client'
// ArtifactPanel.tsx: The right-side artifact area. Shows one agent result as a read-only Notion-style document.
import { useMemo } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/design-system/components/ui/button'
import { NotionView } from '@/components/editor/notion-view'
import { toolResultSpec, specToPlateValue } from '../json-render/tool-result-spec'
import type { AgentToolResult } from '../types'

export function ArtifactPanel({ tool, onClose }: { tool: AgentToolResult; onClose: () => void }) {
  const title = tool.name.replace(/^[a-z0-9]+__/i, '').replace(/_/g, ' ')
  // Builds the document blocks once per opened result.
  const value = useMemo(() => {
    const spec = toolResultSpec(tool.name, tool.output)
    return spec ? specToPlateValue(spec) : null
  }, [tool])
  return (
    <div className='flex h-full flex-col'>
      <div className='flex items-center justify-between border-b border-border pb-3'>
        <span className='text-sm font-medium capitalize'>{title}</span>
        <Button variant='ghost' size='icon' onClick={onClose} aria-label='Close'>
          <X className='size-4' />
        </Button>
      </div>
      <div className='min-h-0 flex-1 overflow-y-auto pt-2'>
        {value ? <NotionView value={value} /> : <p className='text-sm text-muted-foreground'>Nothing to show.</p>}
      </div>
    </div>
  )
}