// Maps Chat with File run data to the "file-card" template state; the design-system template draws it (no UI code here)
import type { ChatWithFileData, FileRef } from './files'

const AGENT_ID = 'chat-with-file'
export const CARD_TEMPLATE = 'file-card'

const fileUrl = (file: FileRef, download = false) =>
    `/api/files?key=${encodeURIComponent(file.key)}&name=${encodeURIComponent(file.name)}${download ? '&download=1' : ''}`

// "23 KB", "1.4 MB"; null for unknown sizes
function formatSize(bytes: number | undefined) {
    if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return null
    const units = ['B', 'KB', 'MB', 'GB']
    let value = bytes
    let unit = 0
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024
        unit++
    }
    return `${value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`
}

// 2068 → "2,068" (no locale APIs, so the workflow stays deterministic)
const withCommas = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

const fileRow = (file: FileRef, label: string) => ({
    name: file.name,
    subtitle: [label, formatSize(file.size)].filter(Boolean).join(' · '),
    viewUrl: fileUrl(file),
    downloadUrl: fileUrl(file, true),
})

export function fileCardState(runId: string, d: ChatWithFileData) {
    const files = []
    // A file that failed the checks was deleted, so it has no size and no row
    if (d.source.size > 0) files.push(fileRow(d.source, 'PDF'))
    if (d.stage === 'done' && d.result) files.push(fileRow(d.result, 'Word'))
    if (d.scanned) files.push(fileRow(d.scanned, 'Scanned Word'))

    const actions =
        d.stage === 'uploaded'
            ? [
                { label: 'Chat with file', action: 'chat', variant: 'primary' },
                { label: 'Convert to Doc', action: 'convert', variant: 'outline' },
                { label: 'Scan PDF', action: 'scan', variant: 'outline' },
            ]
            : d.stage === 'scanned'
                ? [{ label: 'Chat with file', action: 'chat', variant: 'primary' }]
                : []

    const progress = Math.min(100, Math.max(0, d.progress ?? 0))
    const chatReady = d.stage === 'chat-ready'
    const info =
        chatReady && d.document
            ? ['Ready to chat', d.document.pages ? `${d.document.pages} pages` : null, `${withCommas(d.document.chars)} characters`]
                .filter(Boolean)
                .join(' · ')
            : ''

    return {
        agentId: AGENT_ID,
        runId,
        stage: d.stage,
        files,
        actions,
        progress: { value: progress, message: `${d.message ?? 'Working…'} · ${Math.round(progress)}%` },
        info,
        suggestions: chatReady ? (d.suggestions ?? []).map((text) => ({ text })) : [],
        error: d.stage === 'error' ? (d.message ?? 'Something went wrong. Please try again.') : '',
        canRestart: d.stage === 'done' || d.stage === 'scanned' || chatReady || d.stage === 'error',
        // Read by the chat: the input hint while waiting, and which file questions go to
        inputHint: d.inputHint ?? '',
        documentKey: chatReady ? d.source.key : '',
    }
}