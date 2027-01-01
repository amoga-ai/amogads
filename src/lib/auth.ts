// NextAuth config (server only): Google + email/password on user_catalog, social mapping, session fields and scope helpers
import { NextAuthOptions, getServerSession, type Account, type Profile, type User } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import CredentialsProvider from 'next-auth/providers/credentials'
import { z } from 'zod'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { stringToUuid } from '@/lib/uuid'
import {
  CatalogFields, compactFields, displayName, findOrCreateSocialUser, findUserByEmail, getCatalogFields,
  UserCatalogError, verifyLogin, type SocialProfile,
} from '@/lib/user-catalog'
import { logUserEvent } from '@/lib/user-log'

// Kept so server files that import stringToUuid from '@/lib/auth' still work
export { stringToUuid }

type UserWithCatalog = {
  catalog?: CatalogFields | null
  socialCreated?: boolean
  social?: { provider: string; accountId: string; username: string | null } | null
}

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
})

// Google's state and PKCE checks protect against forged logins; switch off only if the mobile flow needs it
const GOOGLE_CHECKS_OFF = process.env.AUTH_GOOGLE_CHECKS_OFF === 'true'

// Loads the session fields for a user; login still works if this fails
async function sessionFieldsFor(userId: number | null | undefined): Promise<CatalogFields | null> {
  if (!userId) return null
  try {
    return compactFields(await getCatalogFields(userId))
  } catch (err) {
    console.error('[NextAuth] Session fields load failed:', err instanceof Error ? err.message : err)
    return null
  }
}

// Fallback for sessions without catalog fields: find the user_catalog row by email
async function catalogForEmail(email: string): Promise<CatalogFields | null> {
  try {
    const found = await findUserByEmail(email)
    return found ? sessionFieldsFor(found.user_id) : null
  } catch (err) {
    console.error('[NextAuth] user_catalog lookup failed:', err instanceof Error ? err.message : err)
    return null
  }
}

// Maps each social provider's profile to one shape; add a case here for a new provider
function toSocialProfile(account: Account, profile: Profile | undefined, user: User): SocialProfile | null {
  const p = (profile ?? {}) as Record<string, unknown>
  const s = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
  switch (account.provider) {
    case 'google':
      return {
        provider: 'google',
        providerAccountId: s(p.sub) ?? account.providerAccountId,
        email: s(p.email) ?? user.email ?? '',
        emailVerified: p.email_verified === true,
        firstName: s(p.given_name),
        lastName: s(p.family_name),
        fullName: s(p.name) ?? user.name ?? null,
        image: s(p.picture) ?? user.image ?? null,
        username: null,
      }
    default:
      // Other providers: accept only when they state the email is verified
      return {
        provider: account.provider,
        providerAccountId: account.providerAccountId,
        email: s(p.email) ?? user.email ?? '',
        emailVerified: p.email_verified === true || p.verified_email === true,
        fullName: s(p.name) ?? user.name ?? null,
        image: user.image ?? null,
        username: s(p.login) ?? s(p.username) ?? null,
      }
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || process.env.NEXT_PUBLIC_GOOGLE_SECRET_ID || '',
      authorization: {
        params: {
          prompt: 'select_account',
          access_type: 'offline',
          response_type: 'code',
        },
      },
      checks: GOOGLE_CHECKS_OFF ? ['none'] : ['pkce', 'state'],
    }),
    // Email + password checked against user_catalog
    CredentialsProvider({
      id: 'credentials',
      name: 'Email',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) return null

        try {
          const user = await verifyLogin(parsed.data.email, parsed.data.password)
          if (!user) {
            await logUserEvent('Login_failed', { email: parsed.data.email })
            return null // wrong email/password or blocked status (same message for all)
          }
          const catalog = (await sessionFieldsFor(user.user_id)) ?? { user_id: user.user_id, user_uuid: user.user_uuid, user_email: user.user_email }
          return {
            id: user.user_uuid || String(user.user_id),
            email: user.user_email,
            name: displayName(user),
            image: null,
            catalog,
          }
        } catch (err) {
          const message = err instanceof UserCatalogError ? `${err.code}: ${err.message}` : err instanceof Error ? err.message : err
          console.error('[NextAuth] Email login failed:', message)
          throw new Error('LoginUnavailable')
        }
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async redirect({ url, baseUrl }) {
      let effectiveBaseUrl = baseUrl
      try {
        const { headers } = await import('next/headers')
        const headerList = await headers()
        const host = headerList.get('x-forwarded-host') || headerList.get('host')
        const proto = headerList.get('x-forwarded-proto') || 'https'
        if (host) {
          effectiveBaseUrl = `${proto}://${host}`
        }
      } catch {
        // Fallback to baseUrl
      }

      try {
        const { cookies } = await import('next/headers')
        const cookieStore = await cookies()
        const isMobileAuth = cookieStore.get('mobile_auth')?.value === 'true' || url.includes('is_mobile=true')
        if (isMobileAuth) {
          console.log('[NextAuth Redirect Callback] Mobile auth detected. Redirecting to /auth/callback?is_mobile=true')
          return `${effectiveBaseUrl}/auth/callback?is_mobile=true&next=/`
        }
      } catch (err) {
        console.error('[NextAuth Redirect Callback] Error inspecting cookies:', err)
      }

      if (url.includes('/auth/callback')) return url
      if (url.startsWith('/')) return `${effectiveBaseUrl}${url}`
      else if (new URL(url).origin === effectiveBaseUrl || new URL(url).origin === baseUrl) return url
      return effectiveBaseUrl
    },
    async signIn({ user, account, profile }) {
      if (!user.email) return false
      const email = user.email.toLowerCase()

      // Social login: find or create the user_catalog row (verified email only), then load its session fields
      if (account && account.provider !== 'credentials') {
        const social = toSocialProfile(account, profile, user)
        if (!social?.email || !social.emailVerified) {
          console.warn(`[NextAuth] ${account.provider} login refused: email missing or not verified`)
          return '/sign-in?error=SocialEmailUnverified'
        }
        try {
          const { user: row, created, allowed } = await findOrCreateSocialUser(social)
          if (!allowed) return '/sign-in?error=AccessDenied'
          const u = user as User & UserWithCatalog
          u.catalog = (await sessionFieldsFor(row.user_id)) ?? { user_id: row.user_id, user_uuid: row.user_uuid, user_email: row.user_email }
          u.socialCreated = created
          u.social = { provider: social.provider, accountId: social.providerAccountId, username: social.username ?? null }
        } catch (err) {
          const message = err instanceof UserCatalogError ? `${err.code}: ${err.message}` : err instanceof Error ? err.message : err
          console.error(`[NextAuth] ${account.provider} user mapping failed:`, message)
          return '/sign-in?error=LoginUnavailable'
        }
      }

      // Creates or updates the user's Supabase profile (existing flows still read it); login still works if this fails
      const supabase = getSupabaseAdmin()
      if (!supabase) return true
      try {
        const { data: found, error: findError } = await supabase
          .from('profiles')
          .select('id')
          .eq('email', email)
          .order('updated_at', { ascending: false, nullsFirst: false })
          .limit(1)
        if (findError) throw findError

        const existingId = found?.[0]?.id as string | undefined
        const profileId = existingId ?? stringToUuid(user.id || email)
        const now = new Date().toISOString()
        const name = user.name || email.split('@')[0]
        const avatar = user.image || null

        const { error: saveError } = existingId
          ? await supabase.from('profiles').update({ name, avatar, email, updated_at: now }).eq('id', existingId)
          : await supabase.from('profiles').insert({ id: profileId, auth_user_id: profileId, name, avatar, email, updated_at: now })
        if (saveError) throw saveError

        user.id = profileId
      } catch (err) {
        console.error('[NextAuth] Profile sync failed:', err instanceof Error ? err.message : err)
      }
      return true
    },
    async jwt({ token, user, account }) {
      if (user) {
        token.id = stringToUuid(user.id || user.email!)
        token.email = user.email
        token.name = user.name
        token.picture = user.image

        // Logins bring their catalog fields; older paths fall back to a lookup by email
        const fromLogin = (user as UserWithCatalog).catalog
        const catalog = fromLogin ?? (user.email ? await catalogForEmail(user.email.toLowerCase()) : null)
        token.provider = account?.provider ?? null
        token.social = (user as UserWithCatalog).social ?? null
        token.catalog = catalog ?? null
        // Kept for existing code that reads these names
        token.userId = (catalog?.user_id as number | undefined) ?? null
        token.userUuid = (catalog?.user_uuid as string | undefined) ?? null
        token.roles = (catalog?.roles as string | undefined) ?? null
      } else if (token.sub && !stringToUuid(token.sub)) {
        token.id = stringToUuid(token.sub)
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        const canonicalId = stringToUuid((token.id || token.sub || session.user.email) as string)
        const u = session.user as any
        u.id = canonicalId
        u.picture = token.picture || token.image
        u.provider = token.provider ?? null
        u.catalog = token.catalog ?? null
        u.userId = token.userId ?? null
        u.userUuid = token.userUuid ?? null
        u.roles = token.roles ?? null
      }
      return session
    },
  },
  // Login and logout history in user_log (email and social logins)
  events: {
    async signIn({ user, account }) {
      const u = user as User & UserWithCatalog
      let userId = Number(u.catalog?.user_id) || null
      if (!userId && user.email) {
        try {
          userId = (await findUserByEmail(user.email))?.user_id ?? null
        } catch {
          userId = null
        }
      }
      const social = account && account.provider !== 'credentials' ? u.social ?? { provider: account.provider } : null
      if (u.socialCreated) await logUserEvent('Register_success', { userId, email: user.email, social })
      await logUserEvent('login_success', { userId, email: user.email, social })
    },
    async signOut({ token }) {
      const catalog = (token?.catalog ?? null) as CatalogFields | null
      const email = (token?.email as string) ?? null
      let userId = Number(catalog?.user_id) || null
      // Older sessions may not carry the catalog fields: find the user by email instead
      if (!userId && email) {
        try {
          userId = (await findUserByEmail(email))?.user_id ?? null
        } catch {
          userId = null
        }
      }
      const provider = (token?.provider as string | null) ?? null
      const social = provider && provider !== 'credentials'
        ? ((token?.social as UserLogSocial | null) ?? { provider })
        : null
      await logUserEvent('logout_success', { userId, email, social })
    },
  },
  pages: {
    signIn: '/sign-in',
    error: '/sign-in',
  },
}

type UserLogSocial = { provider: string; accountId?: string | null; username?: string | null }

// ---- Session helpers for server code (route handlers, server actions) ----

// The user_catalog fields loaded at login, or null when not logged in
export async function getSessionCatalog(): Promise<CatalogFields | null> {
  const session = await getServerSession(authOptions)
  return ((session?.user as any)?.catalog as CatalogFields | undefined) ?? null
}

// Any user_catalog fields for the logged-in user, read on demand (cached briefly); secrets are never returned
export async function getSessionUser(fields: string[]): Promise<CatalogFields | null> {
  const catalog = await getSessionCatalog()
  const userId = Number(catalog?.user_id)
  if (!userId) return null
  return getCatalogFields(userId, fields)
}

export type SessionScope = {
  user_id: number | null
  user_uuid: string
  user_email: string | null
  user_mobile: string | null
  full_name: string
  business_id: number | null
  business_uuid: string | null
  business_number: string | null
  business_name: string | null
  created_user_id: number | null
  created_user_uuid: string
  created_business_uuid: string | null
  server_time: string
  client_time: string | null
  client_timezone: string | null
}

const str = (v: unknown) => (typeof v === 'string' && v ? v : null)
const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null)

// Device time and timezone sent by the browser (headers x-client-time, x-client-timezone); info only, validated
async function clientClock(): Promise<{ time: string | null; timezone: string | null }> {
  try {
    const { headers } = await import('next/headers')
    const h = await headers()
    const rawTime = h.get('x-client-time')?.slice(0, 40) ?? null
    const rawTz = h.get('x-client-timezone')?.slice(0, 64) ?? null
    const time = rawTime && Number.isFinite(Date.parse(rawTime)) ? rawTime : null
    let timezone: string | null = null
    if (rawTz) {
      try {
        new Intl.DateTimeFormat('en', { timeZone: rawTz })
        timezone = rawTz
      } catch {
        timezone = null
      }
    }
    return { time, timezone }
  } catch {
    return { time: null, timezone: null } // not in a request (e.g. a background job)
  }
}

// The standard fields for any backend save, from the logged-in session (never from the browser or the AI)
export async function getSessionScope(): Promise<SessionScope | null> {
  const c = await getSessionCatalog()
  const userUuid = str(c?.user_uuid)
  if (!c || !userUuid) return null

  const clock = await clientClock()
  return {
    user_id: num(c.user_id),
    user_uuid: userUuid,
    user_email: str(c.user_email),
    user_mobile: str(c.user_mobile),
    full_name: displayName(c),
    business_id: num(c.business_id),
    business_uuid: str(c.business_uuid),
    business_number: str(c.business_number),
    business_name: str(c.business_name),
    created_user_id: num(c.user_id),
    created_user_uuid: userUuid,
    created_business_uuid: str(c.business_uuid),
    server_time: new Date().toISOString(),
    client_time: clock.time,
    client_timezone: clock.timezone,
  }
}