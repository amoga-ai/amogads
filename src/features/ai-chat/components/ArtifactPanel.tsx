'use client'
// ArtifactPanel.tsx: The right-side artifact area. Shows an agent result as a Notion-style document, or a PDF/Word file in the Zrimo viewer.
import { useMemo } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/design-system/components/ui/button'
import { NotionView } from '@/components/editor/notion-view'
import { ZrimoViewerWrapper } from '@/components/DocumentViewer/ZrimoViewerWrapper'
import { toolResultSpec, specToPlateValue } from '../json-render/tool-result-spec'
import type { AgentToolResult, FileArtifact } from '../types'

export function ArtifactPanel({ tool, file, onClose }: { tool?: AgentToolResult; file?: FileArtifact; onClose: () => void }) {
  const title = file ? file.name : (tool?.name ?? '').replace(/^[a-z0-9]+__/i, '').replace(/_/g, ' ')

  // Builds the document blocks once per opened result.
  const value = useMemo(() => {
    if (!tool) return null
    const spec = toolResultSpec(tool.name, tool.output)
    return spec ? specToPlateValue(spec) : null
  }, [tool])

  return (
    <div className='flex h-full flex-col'>
      <div className='flex items-center justify-between gap-2 border-b border-border pb-3'>
        <span className={`truncate text-sm font-medium ${file ? '' : 'capitalize'}`} title={title}>
          {title}
        </span>
        <Button variant='ghost' size='icon' onClick={onClose} aria-label='Close'>
          <X className='size-4' />
        </Button>
      </div>
      {file ? (
        <div className='flex min-h-0 flex-1 flex-col pt-2'>
          <ZrimoViewerWrapper key={file.url} fileUrl={file.url} fileName={file.name} />
        </div>
      ) : (
        <div className='min-h-0 flex-1 overflow-y-auto pt-2'>
          {value ? <NotionView value={value} /> : <p className='text-sm text-muted-foreground'>Nothing to show.</p>}
        </div>
      )}
    </div>
  )
}