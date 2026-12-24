'use client'
// PdfToDocCard.tsx: The PDF to Doc chat card — source file, Convert button, progress, converted file, errors and "Start new chat".
import { useState } from 'react'
import { Download, FileText, Loader2, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/design-system/components/ui/button'
import { ChatFileCard, ChatFileCardAction } from '@/components/base-ui/chat-file-card'
import { formatFileSize } from '@/features/Message/components/chat/file-upload-progress'
import type { FileRef, PdfToDocData } from '@/agents/pdf-to-doc/lib/files'
import type { FileArtifact } from '@/features/ai-chat/types'

const fileUrl = (file: FileRef, download = false) =>
    `/api/files?key=${encodeURIComponent(file.key)}&name=${encodeURIComponent(file.name)}${download ? '&download=1' : ''}`

// One file row with View (opens the right panel) and Download
function FileRow({ file, label, onOpen }: { file: FileRef; label: string; onOpen: (f: FileArtifact) => void }) {
    return (
        <ChatFileCard
            title={file.name}
            subtitle={[label, file.size ? formatFileSize(file.size) : null].filter(Boolean).join(' · ')}
            actions={
                <>
                    <ChatFileCardAction label='View' icon='preview' onClick={() => onOpen({ url: fileUrl(file), name: file.name })} />
                    <Button asChild variant='ghost' size='icon' className='h-8 w-8 rounded-full'>
                        <a href={fileUrl(file, true)} download={file.name} aria-label='Download' title='Download'>
                            <Download className='h-4 w-4' />
                        </a>
                    </Button>
                </>
            }
        />
    )
}

export function PdfToDocCard({
    data,
    onOpenFile,
    onNewChat,
}: {
    data: PdfToDocData
    onOpenFile: (file: FileArtifact) => void
    onNewChat?: () => void
}) {
    const [requesting, setRequesting] = useState(false)
    const progress = Math.min(100, Math.max(0, data.progress ?? 0))

    // Tells the waiting workflow to start converting; the card then updates from the stream
    const convert = async () => {
        if (!data.runId || requesting) return
        setRequesting(true)
        try {
            const res = await fetch(`/api/agents/pdf-to-doc/runs/${encodeURIComponent(data.runId)}/actions`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'convert' }),
            })
            if (!res.ok) {
                const body = (await res.json().catch(() => ({}))) as { error?: string }
                throw new Error(body.error || 'Could not start the conversion. Please try again.')
            }
        } catch (err) {
            toast.error((err as Error).message)
            setRequesting(false)
        }
    }

    return (
        <div className='flex w-full max-w-xl flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-xs'>
            {/* A file that failed the checks was deleted, so it has no size and no View/Download */}
            {data.source.size > 0 && <FileRow file={data.source} label='PDF' onOpen={onOpenFile} />}

            {data.stage === 'uploaded' && (
                <Button onClick={convert} disabled={requesting} className='self-start'>
                    {requesting ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : <FileText className='mr-2 h-4 w-4' />}
                    Convert to Doc
                </Button>
            )}

            {data.stage === 'converting' && (
                <div className='flex flex-col gap-1.5' role='status' aria-live='polite'>
                    <div className='flex justify-between text-xs text-muted-foreground'>
                        <span>{data.message ?? 'Converting…'}</span>
                        <span>{Math.round(progress)}%</span>
                    </div>
                    <div className='h-1.5 w-full overflow-hidden rounded-full bg-muted'>
                        <div className='h-full rounded-full bg-primary transition-all duration-500' style={{ width: `${progress}%` }} />
                    </div>
                </div>
            )}

            {data.stage === 'done' && data.result && <FileRow file={data.result} label='Word' onOpen={onOpenFile} />}

            {data.stage === 'error' && (
                <p role='alert' className='text-sm text-destructive'>
                    {data.message ?? 'Conversion failed. Please try again.'}
                </p>
            )}

            {(data.stage === 'done' || data.stage === 'error') && onNewChat && (
                <Button variant='outline' size='sm' className='self-start' onClick={onNewChat}>
                    <RotateCcw className='mr-2 h-4 w-4' />
                    Start new chat
                </Button>
            )}
        </div>
    )
}