// Server-only access to user_catalog through the amogadsdevdb PostgREST API: login, signup, session fields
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
// How long on-demand field reads are cached per server instance
const FIELD_CACHE_MS = Number(process.env.AUTH_FIELD_CACHE_MS) || 60_000

// Columns used by login and signup (never the password)
const PUBLIC_COLUMNS = 'user_id,user_uuid,created_user_uuid,user_email,full_name,first_name,last_name,roles,status,user_status'

// Fields loaded into the login session; override with AUTH_SESSION_FIELDS (comma list of user_catalog columns)
const DEFAULT_SESSION_FIELDS = [
    'user_id', 'user_uuid', 'user_email', 'user_mobile', 'full_name', 'first_name', 'last_name',
    'business_id', 'business_uuid', 'business_number', 'business_name',
    'created_user_id', 'created_user_uuid', 'created_business_uuid', 'roles', 'status',
]

// Column names must look like real columns, and secrets can never be read, whatever is asked
const SAFE_COLUMN = /^[a-z_][a-z0-9_]{0,62}$/
const BLOCKED_COLUMN = /(password|secret|token|api_?key)/i

export function cleanFieldList(fields: string[]): string[] {
    return [...new Set(fields.map((f) => f.trim().toLowerCase()).filter((f) => SAFE_COLUMN.test(f) && !BLOCKED_COLUMN.test(f)))]
}

export const SESSION_FIELDS = cleanFieldList(
    (process.env.AUTH_SESSION_FIELDS || DEFAULT_SESSION_FIELDS.join(',')).split(','),
)

export type CatalogFields = Record<string, unknown>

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

export function displayName(user: { full_name?: unknown; first_name?: unknown; last_name?: unknown; user_email?: unknown }): string {
    const full = typeof user.full_name === 'string' ? user.full_name.trim() : ''
    const joined = [user.first_name, user.last_name].filter((v) => typeof v === 'string' && v).join(' ').trim()
    const email = typeof user.user_email === 'string' ? user.user_email : ''
    return full || joined || email.split('@')[0] || 'User'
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

// Reads any user_catalog fields for one user (by user_id), with a short cache; secrets are never returned
const fieldCache = new Map<string, { at: number; value: CatalogFields }>()

export async function getCatalogFields(userId: number, fields: string[] = SESSION_FIELDS): Promise<CatalogFields | null> {
    if (!Number.isSafeInteger(userId) || userId <= 0) return null
    const cols = cleanFieldList(fields)
    if (!cols.length) return {}

    const key = `${userId}:${cols.join(',')}`
    const hit = fieldCache.get(key)
    if (hit && Date.now() - hit.at < FIELD_CACHE_MS) return hit.value

    // An unknown column name makes PostgREST answer 400, surfaced as UserCatalogError
    const rows = await api<CatalogFields[]>(`/user_catalog?select=${cols.join(',')}&user_id=eq.${userId}&limit=1`)
    const value = rows?.[0] ?? null
    if (value) {
        fieldCache.set(key, { at: Date.now(), value })
        if (fieldCache.size > 1000) fieldCache.delete(fieldCache.keys().next().value as string)
    }
    return value
}

// Drops empty values so the session cookie stays small
export function compactFields(fields: CatalogFields | null): CatalogFields | null {
    if (!fields) return null
    return Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== null && v !== undefined && v !== ''))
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

// ---- Social login (Google now; other providers use the same shape) ----
export type SocialProfile = {
  provider: string            // e.g. 'google', later 'linkedin', 'facebook'
  providerAccountId: string   // the provider's own user id (stable even if the email changes)
  email: string
  emailVerified: boolean
  firstName?: string | null
  lastName?: string | null
  fullName?: string | null
  image?: string | null
  username?: string | null
}

type SocialAccount = { id: string; email: string; username: string | null; linked_at: string; last_login_at: string }
type SocialRow = CatalogUser & {
  social_accounts_json: Record<string, SocialAccount> | null
  social_login_provider: string | null
}
const SOCIAL_COLUMNS = `${PUBLIC_COLUMNS},social_accounts_json,social_login_provider`
const SAFE_PROVIDER = /^[a-z0-9_-]{1,32}$/

// Returning user: match the provider's id first, then the email
async function findSocialRow(provider: string, accountId: string, email: string): Promise<SocialRow | null> {
  const byId = await api<SocialRow[]>(
    `/user_catalog?select=${SOCIAL_COLUMNS}&social_accounts_json->${provider}->>id=eq.${encodeURIComponent(accountId)}&limit=1`,
  )
  if (byId?.[0]) return byId[0]
  const byEmail = await api<SocialRow[]>(`/user_catalog?select=${SOCIAL_COLUMNS}&${emailFilter(email)}&limit=1`)
  return byEmail?.[0] ?? null
}

// Finds or creates the user_catalog row for a social login and records the provider details
export async function findOrCreateSocialUser(
  p: SocialProfile,
  attempt = 0,
): Promise<{ user: CatalogUser; created: boolean; allowed: boolean }> {
  const provider = p.provider.trim().toLowerCase()
  if (!SAFE_PROVIDER.test(provider)) throw new UserCatalogError('Unsupported social provider', 'api_error')
  if (!p.email || !p.emailVerified) throw new UserCatalogError('Social email missing or not verified', 'api_error')

  const email = normalizeEmail(p.email)
  const now = new Date().toISOString()
  const accountId = String(p.providerAccountId).slice(0, 255)
  const firstName = p.firstName?.trim() || null
  const lastName = p.lastName?.trim() || null
  const fullName = p.fullName?.trim() || [firstName, lastName].filter(Boolean).join(' ') || null
  const image = p.image ? p.image.slice(0, 2000) : null
  const username = p.username?.trim() || null

  const existing = await findSocialRow(provider, accountId, email)

  if (existing) {
    const accounts: Record<string, SocialAccount> = { ...(existing.social_accounts_json ?? {}) }
    accounts[provider] = {
      id: accountId,
      email,
      username,
      linked_at: accounts[provider]?.linked_at ?? now,
      last_login_at: now,
    }
    const patch: Record<string, unknown> = {
      social_accounts_json: accounts,
      social_login_used: provider,
      social_login_provider: existing.social_login_provider || provider,
      emailverify: true,
    }
    if (username) patch.social_login_username = username
    if (image) patch.avatar_url = image
    // Fill names only where empty; never overwrite what the user set
    if (!existing.first_name && firstName) patch.first_name = firstName
    if (!existing.last_name && lastName) patch.last_name = lastName
    if (!existing.full_name && fullName) patch.full_name = fullName

    await api(`/user_catalog?user_id=eq.${existing.user_id}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(patch),
    })

    const status = (existing.status || '').toLowerCase()
    const { social_accounts_json: _a, social_login_provider: _b, ...user } = existing
    return { user, created: false, allowed: !status || ALLOWED_STATUSES.includes(status) }
  }

  // First social login: create the row (no password; the provider proves who they are)
  const userUuid = randomUUID()
  try {
    const rows = await api<CatalogUser[]>(`/user_catalog?select=${PUBLIC_COLUMNS}`, {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        user_uuid: userUuid,
        created_user_uuid: userUuid,
        user_email: email,
        first_name: firstName,
        last_name: lastName,
        full_name: fullName,
        avatar_url: image,
        status: 'active',
        emailverify: true,
        signup_social_login: provider,
        social_login_provider: provider,
        social_login_used: provider,
        social_login_username: username,
        social_accounts_json: { [provider]: { id: accountId, email, username, linked_at: now, last_login_at: now } },
      }),
    })
    const user = rows?.[0]
    if (!user) throw new UserCatalogError('User was not returned after create', 'api_error')
    return { user, created: true, allowed: true }
  } catch (err) {
    // Another request created this email a moment ago: use that row instead
    if (err instanceof UserCatalogError && err.code === 'duplicate_email' && attempt === 0) {
      return findOrCreateSocialUser(p, 1)
    }
    throw err
  }
}   

// Shared PostgREST helper for other server modules (e.g. user-log)
export { api as amogadsApi }