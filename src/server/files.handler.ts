// Shared route helpers (session user, JSON errors) and the view/download handler for private MinIO files.
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { StorageError, streamFile, userSegment } from './storage'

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

// GET /api/files?key=...&name=...&download=1 — streams one of the user's own files from the private bucket
export async function handleFileGet(req: Request) {
    const userId = await getUserId()
    if (!userId) return jsonError(401, 'Please sign in')

    const url = new URL(req.url)
    const key = url.searchParams.get('key') ?? ''
    // Paths are <flow>/<user>/...; anything else is reported as not found, so other users' files aren't revealed
    if (key.split('/')[1] !== userSegment(userId)) return jsonError(404, 'File not found')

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