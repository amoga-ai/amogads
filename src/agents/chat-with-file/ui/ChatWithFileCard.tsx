'use client'
// ChatWithFileCard.tsx: The Chat with File card — source file, buttons, progress, converted file, errors and "Start new chat".
import { useEffect, useState } from 'react'
import { Download, FileText, Loader2, MessageSquare, RotateCcw, ScanLine } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/design-system/components/ui/button'
import { ChatFileCard, ChatFileCardAction } from '@/components/base-ui/chat-file-card'
import { formatFileSize } from '@/features/Message/components/chat/file-upload-progress'
import type { FileRef, ChatWithFileData } from '@/agents/chat-with-file/lib/files'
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

export function ChatWithFileCard({
    data,
    onOpenFile,
    onNewChat,
    onSend
}: {
    data: ChatWithFileData
    onOpenFile: (file: FileArtifact) => void
    onNewChat?: () => void
    onSend?: (text: string) => void
}) {
    const [requesting, setRequesting] = useState<'convert' | 'chat' | 'scan' | null>(null)
    const progress = Math.min(100, Math.max(0, data.progress ?? 0))

    useEffect(() => setRequesting(null), [data.stage])

    // Tells the waiting workflow which button was clicked; the card then updates from the stream
    const startAction = async (action: 'convert' | 'chat' | 'scan') => {
        if (!data.runId || requesting) return
        setRequesting(action)
        try {
            const res = await fetch(`/api/agents/chat-with-file/runs/${encodeURIComponent(data.runId)}/actions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action }),
            })
            if (!res.ok) {
                const body = (await res.json().catch(() => ({}))) as { error?: string }
                throw new Error(body.error || 'Could not start. Please try again.')
            }
        } catch (err) {
            toast.error((err as Error).message)
            setRequesting(null)
        }
    }

    return (
        <div className='flex w-full max-w-xl flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-xs'>
            {/* A file that failed the checks was deleted, so it has no size and no View/Download */}
            {data.source.size > 0 && <FileRow file={data.source} label='PDF' onOpen={onOpenFile} />}

            {data.stage === 'uploaded' && (
                <div className='flex flex-wrap gap-2'>
                    <Button onClick={() => startAction('chat')} disabled={requesting !== null}>
                        {requesting === 'chat' ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : <MessageSquare className='mr-2 h-4 w-4' />}
                        Chat with file
                    </Button>
                    <Button variant='outline' onClick={() => startAction('convert')} disabled={requesting !== null}>
                        {requesting === 'convert' ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : <FileText className='mr-2 h-4 w-4' />}
                        Convert to Doc
                    </Button>
                    <Button variant='outline' onClick={() => startAction('scan')} disabled={requesting !== null}>
                        {requesting === 'scan' ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : <ScanLine className='mr-2 h-4 w-4' />}
                        Scan PDF
                    </Button>
                </div>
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

            {data.scanned && <FileRow file={data.scanned} label='Scanned Word' onOpen={onOpenFile} />}

            {data.stage === 'scanned' && (
                <Button onClick={() => startAction('chat')} disabled={requesting !== null} className='self-start'>
                    {requesting === 'chat' ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : <MessageSquare className='mr-2 h-4 w-4' />}
                    Chat with file
                </Button>
            )}

            {data.stage === 'chat-ready' && data.document && (
                <p className='text-xs text-muted-foreground'>
                    Ready to chat{data.document.pages ? ` · ${data.document.pages} pages` : ''} · {data.document.chars.toLocaleString()} characters
                </p>
            )}

            {data.stage === 'chat-ready' && onSend && (data.suggestions?.length ?? 0) > 0 && (
                <div className='flex flex-col gap-1.5'>
                    <span className='text-xs text-muted-foreground'>Suggested questions</span>
                    <div className='flex flex-wrap gap-2'>
                        {data.suggestions!.map((question) => (
                            <Button key={question} variant='outline' size='sm' className='h-auto whitespace-normal py-1.5 text-left' onClick={() => onSend(question)}>
                                {question}
                            </Button>
                        ))}
                    </div>
                </div>
            )}

            {data.stage === 'error' && (
                <p role='alert' className='text-sm text-destructive'>
                    {data.message ?? 'Conversion failed. Please try again.'}
                </p>
            )}

            {(data.stage === 'done' || data.stage === 'scanned' || data.stage === 'chat-ready' || data.stage === 'error') && onNewChat && (
                <Button variant='outline' size='sm' className='self-start' onClick={onNewChat}>
                    <RotateCcw className='mr-2 h-4 w-4' />
                    Start new chat
                </Button>
            )}
        </div>
    )
}