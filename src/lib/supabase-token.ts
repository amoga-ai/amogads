// Server-only: signs short-lived per-user Supabase tokens (HS256) so browser reads go through RLS as that user
import { createHmac } from 'crypto'

const SECRET = process.env.SUPABASE_JWT_SECRET || ''
const ROLE = process.env.SUPABASE_USER_TOKEN_ROLE || 'authenticated'
const TTL_SEC = toInt(process.env.SUPABASE_USER_TOKEN_TTL_SEC, 3600, 60, 86400)
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function toInt(v: string | undefined, def: number, min: number, max: number) {
    const n = Number.parseInt(v ?? '', 10)
    return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : def
}

const b64url = (s: string) => Buffer.from(s).toString('base64url')

export type SupabaseTokenInput = {
    profileId: string // profiles.id (uuid); becomes auth.uid() in RLS policies
    email?: string | null
    userId?: number | string | null // user_catalog.user_id
    userUuid?: string | null // user_catalog.user_uuid
}

export type SupabaseToken = { access_token: string; expires_at: number; expires_in: number }

export class SupabaseTokenError extends Error {
    constructor(message: string, public status: number) {
        super(message)
    }
}

export function mintSupabaseUserToken(input: SupabaseTokenInput): SupabaseToken {
    if (!SECRET) throw new SupabaseTokenError('SUPABASE_JWT_SECRET is not set', 500)
    if (!input.profileId || !UUID_RE.test(input.profileId)) {
        throw new SupabaseTokenError('Profile is not linked for this user', 409)
    }

    const now = Math.floor(Date.now() / 1000)
    const exp = now + TTL_SEC
    const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    const payload = b64url(
        JSON.stringify({
            sub: input.profileId,
            role: ROLE,
            aud: 'authenticated',
            iat: now,
            exp,
            email: input.email ?? undefined,
            app_metadata: {
                provider: 'nextauth',
                user_id: input.userId ?? null,
                user_uuid: input.userUuid ?? null,
            },
        }),
    )
    const signature = createHmac('sha256', SECRET).update(`${header}.${payload}`).digest('base64url')

    return { access_token: `${header}.${payload}.${signature}`, expires_at: exp, expires_in: TTL_SEC }
}