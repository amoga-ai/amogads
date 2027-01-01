// Shared route helpers (session user, JSON errors) and the view/download handler for private MinIO files.
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { StorageError, streamFile, userSegment, listFiles, createUploadUrl, deleteFile } from './storage'
import { mintSupabaseUserToken } from '@/lib/supabase-token'
import { apiClient } from '@/features/chattemplate/shared/api/apiClient'

export async function getUserId() {
    try {
        const session = await getServerSession(authOptions)
        return session?.user?.email ?? null
    } catch (err) {
        console.error('[auth] session lookup failed:', err)
        return null
    }
}

export const jsonError = (status: number, error: string) => Response.json({ error }, { status })

export function storageErrorResponse(err: unknown) {
    if (err instanceof StorageError) {
        return jsonError(err.status, err.status >= 500 ? 'File storage is unavailable. Please try again.' : err.message)
    }
    console.error('[files] unexpected error:', err)
    return jsonError(500, 'Something went wrong. Please try again.')
}

// A chat file can also be opened by anyone who owns a chat message that links to it (checked as that user, so RLS applies)
async function canOpenChatFile(key: string): Promise<boolean> {
    if (key.split('/')[0] !== 'chat') return false
    try {
        const session = await getServerSession(authOptions)
        const u = session?.user as { id?: string; email?: string | null } | undefined
        if (!u?.id) return false
        const { access_token } = mintSupabaseUserToken({ profileId: u.id, email: u.email })
        const viewUrl = `/api/files?key=${encodeURIComponent(key)}`
        const rows = await apiClient.get<unknown[]>(
            `/rest/v1/chat_messages?select=id&file_url=eq.${encodeURIComponent(viewUrl)}&limit=1`,
            { headers: { Authorization: `Bearer ${access_token}` } },
        )
        return Array.isArray(rows) && rows.length > 0
    } catch (err) {
        console.error('[files] chat access check failed:', err instanceof Error ? err.message : err)
        return false
    }
}

// GET /api/files?key=...&name=...&download=1 — streams one of the user's own files from the private bucket
export async function handleFileGet(req: Request) {
    const userId = await getUserId()
    if (!userId) return jsonError(401, 'Please sign in')

    const url = new URL(req.url)
    const key = url.searchParams.get('key') ?? ''
    // Paths are <flow>/<user>/...; anything else is reported as not found, so other users' files aren't revealed
    if (key.split('/')[1] !== userSegment(userId) && !(await canOpenChatFile(key))) return jsonError(404, 'File not found')

    const name = (url.searchParams.get('name') || key.split('/').pop() || 'file').replace(/["\\\r\n]/g, '').slice(0, 200)
    const asciiName = name.replace(/[^\x20-\x7E]/g, '_')
    const disposition = url.searchParams.get('download') === '1' ? 'attachment' : 'inline'

    try {
        const file = await streamFile(key)
        return new Response(file.stream, {
            headers: {
                'Content-Type': file.contentType,
                ...(file.size ? { 'Content-Length': String(file.size) } : {}),
                'Content-Disposition': `${disposition}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(name)}`,
                'Cache-Control': 'private, no-store',
                'X-Content-Type-Options': 'nosniff',
            },
        })
    } catch (err) {
        return storageErrorResponse(err)
    }
}

// ---- Upload / list / delete (settings-driven; every path is <area>/<user>/...) ----

// Areas users can upload to and list (add "ai-chat,agents" later without code changes)
const FILE_AREAS = new Set(
    (process.env.FILES_UPLOAD_AREAS || 'files,chat,email').split(',').map((s) => s.trim()).filter(Boolean),
)
const MAX_UPLOAD_BYTES = Math.max(1, Number(process.env.FILES_MAX_UPLOAD_MB) || 25) * 1024 * 1024
const MAX_LIST = Math.max(1, Number(process.env.FILES_MAX_LIST) || 1000)
// Types that could run as a web page on our domain, or are executables
const BLOCKED_EXT = /\.(html?|xhtml|svg|js|mjs|exe|msi|bat|cmd|sh|ps1|jar)$/i
const FOLDER_SEGMENT = /^[\w .()-]{1,80}$/
const TIMESTAMP_PREFIX = /^\d{13}-/

const safeFileName = (name: string) =>
    name.normalize('NFKC').replace(/[^\w.() -]/g, '_').replace(/\s+/g, ' ').trim().slice(0, 150) || 'file'

const isOwnKey = (key: string, userId: string) => key.split('/')[1] === userSegment(userId)

// POST /api/files  { area, folder, fileName, contentType, size } → short-lived upload link for the signed-in user's folder
export async function handleUploadUrl(req: Request) {
    const userId = await getUserId()
    if (!userId) return jsonError(401, 'Please sign in')

    const body = (await req.json().catch(() => null)) as
        | { area?: string; folder?: string; fileName?: string; contentType?: string; size?: number }
        | null
    if (!body) return jsonError(400, 'Invalid request')

    const area = body.area || 'files'
    if (!FILE_AREAS.has(area)) return jsonError(400, 'Unknown file area')

    const fileName = safeFileName(String(body.fileName ?? ''))
    if (BLOCKED_EXT.test(fileName)) return jsonError(400, 'This file type is not allowed')

    const size = Number(body.size)
    if (!Number.isFinite(size) || size <= 0) return jsonError(400, 'Invalid file size')
    if (size > MAX_UPLOAD_BYTES) return jsonError(413, `File is larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB`)

    const folders = String(body.folder ?? '').split('/').map((s) => s.trim()).filter(Boolean)
    if (folders.length > 4 || folders.some((f) => f === '.' || f === '..' || !FOLDER_SEGMENT.test(f))) {
        return jsonError(400, 'Invalid folder name')
    }

    const contentType = /^[\w.+-]+\/[\w.+-]+$/.test(body.contentType ?? '') ? body.contentType! : 'application/octet-stream'
    const key = [area, userSegment(userId), ...folders, `${Date.now()}-${fileName}`].join('/')

    try {
        const uploadUrl = await createUploadUrl(key, contentType)
        return Response.json(
            { key, uploadUrl, contentType, viewUrl: `/api/files?key=${encodeURIComponent(key)}` },
            { headers: { 'Cache-Control': 'no-store' } },
        )
    } catch (err) {
        return storageErrorResponse(err)
    }
}

// GET /api/files?list=1[&areas=files,chat] → the signed-in user's files, newest first
export async function handleFileList(req: Request) {
    const userId = await getUserId()
    if (!userId) return jsonError(401, 'Please sign in')

    const requested = new URL(req.url).searchParams.get('areas')
    const areas = (requested ? requested.split(',') : [...FILE_AREAS]).map((a) => a.trim()).filter((a) => FILE_AREAS.has(a))

    try {
        const lists = await Promise.all(areas.map((a) => listFiles(`${a}/${userSegment(userId)}/`, MAX_LIST)))
        const files = lists
            .flat()
            .map((o) => {
                const parts = o.key.split('/')
                const stored = parts[parts.length - 1]
                return {
                    key: o.key,
                    area: parts[0],
                    folder: parts.slice(2, -1).join('/'),
                    name: stored.replace(TIMESTAMP_PREFIX, ''),
                    size: o.size,
                    updatedAt: o.updatedAt,
                    url: `/api/files?key=${encodeURIComponent(o.key)}`,
                }
            })
            .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
        return Response.json({ files }, { headers: { 'Cache-Control': 'private, no-store' } })
    } catch (err) {
        return storageErrorResponse(err)
    }
}

// DELETE /api/files?key=... → deletes one of the signed-in user's own files
export async function handleFileDelete(req: Request) {
    const userId = await getUserId()
    if (!userId) return jsonError(401, 'Please sign in')

    const key = new URL(req.url).searchParams.get('key') ?? ''
    if (!isOwnKey(key, userId)) return jsonError(404, 'File not found')

    try {
        await deleteFile(key)
        return Response.json({ ok: true })
    } catch (err) {
        return storageErrorResponse(err)
    }
}