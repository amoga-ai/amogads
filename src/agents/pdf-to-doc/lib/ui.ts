// Maps PDF to Doc run data to the "file-card" template state; the design-system template draws it (no UI code here)
import type { FileRef, PdfToDocData } from './files'

const AGENT_ID = 'pdf-to-doc'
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

const fileRow = (file: FileRef, label: string) => ({
    name: file.name,
    subtitle: [label, formatSize(file.size)].filter(Boolean).join(' · '),
    viewUrl: fileUrl(file),
    downloadUrl: fileUrl(file, true),
})

export function fileCardState(runId: string, d: PdfToDocData) {
    const files = []
    // A file that failed the checks was deleted, so it has no size and no row
    if (d.source.size > 0) files.push(fileRow(d.source, 'PDF'))
    if (d.stage === 'done' && d.result) files.push(fileRow(d.result, 'Word'))

    const progress = Math.min(100, Math.max(0, d.progress ?? 0))
    return {
        agentId: AGENT_ID,
        runId,
        stage: d.stage,
        files,
        actions: d.stage === 'uploaded' ? [{ label: 'Convert to Doc', action: 'convert', variant: 'primary' }] : [],
        progress: { value: progress, message: `${d.message ?? 'Converting…'} · ${Math.round(progress)}%` },
        info: '',
        suggestions: [],
        error: d.stage === 'error' ? (d.message ?? 'Conversion failed. Please try again.') : '',
        canRestart: d.stage === 'done' || d.stage === 'error',
        inputHint: d.stage === 'uploaded' ? 'Click "Convert to Doc" to continue' : '',
        documentKey: '',
    }
}