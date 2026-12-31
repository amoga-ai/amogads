// Server-only access to user_catalog through the amogadsdevdb PostgREST API, plus password hashing and checking
import 'server-only'
import bcrypt from 'bcryptjs'
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto'

// ---- Settings (env, server-only) ----
const API_URL = (process.env.AMOGADS_API_URL || '').replace(/\/+$/, '')
const API_TOKEN = process.env.AMOGADS_API_TOKEN || ''
const API_TIMEOUT_MS = Number(process.env.AMOGADS_API_TIMEOUT_MS) || 8000
const BCRYPT_ROUNDS = Number(process.env.AUTH_BCRYPT_ROUNDS) || 12
// Accept an old plain-text password once, then re-save it as bcrypt (off by default)
const LEGACY_PASSWORD_LOGIN = process.env.AUTH_LEGACY_PASSWORD_LOGIN === 'true'
// Users whose status is set to something not in this list cannot log in (empty status is allowed)
const ALLOWED_STATUSES = (process.env.AUTH_ALLOWED_STATUSES || 'active')
    .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)

// Columns safe to return to the app (never the password); user_uuid + user_email are the data scope filters
const PUBLIC_COLUMNS = 'user_id,user_uuid,created_user_uuid,user_email,full_name,first_name,last_name,roles,status,user_status'

export type CatalogUser = {
    user_id: number
    user_uuid: string | null
    created_user_uuid: string | null
    user_email: string
    full_name: string | null
    first_name: string | null
    last_name: string | null
    roles: string | null
    status: string | null
    user_status: string | null
}

export type NewCatalogUser = {
    email: string
    password: string
    firstName?: string
    lastName?: string
}

export class UserCatalogError extends Error {
    constructor(message: string, public code: 'not_configured' | 'duplicate_email' | 'api_error') {
        super(message)
        this.name = 'UserCatalogError'
    }
}

// ---- PostgREST helper ----
async function api<T>(path: string, init: RequestInit = {}): Promise<T | null> {
    if (!API_URL || !API_TOKEN) throw new UserCatalogError('User catalog API is not configured', 'not_configured')

    let res: Response
    try {
        res = await fetch(`${API_URL}${path}`, {
            ...init,
            cache: 'no-store',
            signal: AbortSignal.timeout(API_TIMEOUT_MS),
            headers: {
                Authorization: `Bearer ${API_TOKEN}`,
                Accept: 'application/json',
                'Content-Type': 'application/json',
                ...init.headers,
            },
        })
    } catch (err) {
        throw new UserCatalogError(`User catalog API unreachable: ${err instanceof Error ? err.message : 'unknown'}`, 'api_error')
    }

    if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { code?: string; message?: string } | null
        if (res.status === 409 && body?.code === '23505') throw new UserCatalogError('Email already registered', 'duplicate_email')
        // Only the status and PostgREST message are logged, never row values
        throw new UserCatalogError(`User catalog API ${res.status}: ${body?.message ?? res.statusText}`, 'api_error')
    }
    if (res.status === 204) return null
    return (await res.json()) as T
}

// ---- Helpers ----
export const normalizeEmail = (email: string) => email.trim().toLowerCase()

// Case-insensitive exact match; "_" is a wildcard in ilike, so it is escaped
const emailFilter = (email: string) =>
    `user_email=ilike.${encodeURIComponent(normalizeEmail(email).replace(/[\\_%]/g, '\\$&'))}`

export function displayName(user: CatalogUser): string {
    const joined = [user.first_name, user.last_name].filter(Boolean).join(' ').trim()
    return user.full_name?.trim() || joined || user.user_email.split('@')[0]
}

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_ROUNDS)

// Compares two strings in constant time (for old plain-text passwords)
function safeEqual(a: string, b: string): boolean {
    const ha = createHash('sha256').update(a).digest()
    const hb = createHash('sha256').update(b).digest()
    return timingSafeEqual(ha, hb)
}

// A fixed hash used when the email is unknown, so wrong-email and wrong-password take the same time
let dummyHash: Promise<string> | null = null
const getDummyHash = () => (dummyHash ??= bcrypt.hash('not-a-real-password', BCRYPT_ROUNDS))

// ---- Queries ----
export async function findUserByEmail(email: string): Promise<CatalogUser | null> {
    const rows = await api<CatalogUser[]>(`/user_catalog?select=${PUBLIC_COLUMNS}&${emailFilter(email)}&limit=1`)
    return rows?.[0] ?? null
}

export async function createUser(input: NewCatalogUser): Promise<CatalogUser> {
    const email = normalizeEmail(input.email)
    // Pre-check catches different letter case; the DB unique rule catches the rest
    if (await findUserByEmail(email)) throw new UserCatalogError('Email already registered', 'duplicate_email')

    // Same pattern as earlier apps: user_id auto-increments, one uuid saved as user_uuid and created_user_uuid
    const userUuid = randomUUID()
    const firstName = input.firstName?.trim() || null
    const lastName = input.lastName?.trim() || null

    const rows = await api<CatalogUser[]>(`/user_catalog?select=${PUBLIC_COLUMNS}`, {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
            user_uuid: userUuid,
            created_user_uuid: userUuid,
            user_email: email,
            password: await hashPassword(input.password),
            first_name: firstName,
            last_name: lastName,
            full_name: [firstName, lastName].filter(Boolean).join(' ') || null,
            status: 'active',
        }),
    })
    const user = rows?.[0]
    if (!user) throw new UserCatalogError('User was not returned after create', 'api_error')
    return user
}

async function updatePasswordHash(userId: number, hash: string): Promise<void> {
    await api(`/user_catalog?user_id=eq.${userId}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ password: hash }),
    })
}

// Returns the user if email + password are right and the account may log in, otherwise null
export async function verifyLogin(email: string, password: string): Promise<CatalogUser | null> {
    const rows = await api<(CatalogUser & { password: string | null })[]>(
        `/user_catalog?select=${PUBLIC_COLUMNS},password&${emailFilter(email)}&limit=1`,
    )
    const row = rows?.[0]

    if (!row?.password) {
        await bcrypt.compare(password, await getDummyHash())
        return null
    }

    let ok = false
    if (row.password.startsWith('$2')) {
        ok = await bcrypt.compare(password, row.password)
    } else if (LEGACY_PASSWORD_LOGIN) {
        ok = safeEqual(password, row.password)
        if (ok) {
            // Upgrade to bcrypt; login still succeeds if this save fails
            try {
                await updatePasswordHash(row.user_id, await hashPassword(password))
            } catch (err) {
                console.error('[user-catalog] Password upgrade failed:', err instanceof Error ? err.message : err)
            }
        }
    }
    if (!ok) return null

    const status = (row.status || '').toLowerCase()
    if (status && !ALLOWED_STATUSES.includes(status)) return null

    const { password: _omit, ...user } = row
    return user
}