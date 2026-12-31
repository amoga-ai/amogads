// NextAuth config (server only): Google + email/password (user_catalog via PostgREST); the id helper lives in uuid.ts
import { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import CredentialsProvider from 'next-auth/providers/credentials'
import { z } from 'zod'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { stringToUuid } from '@/lib/uuid'
import { CatalogUser, displayName, findUserByEmail, UserCatalogError, verifyLogin } from '@/lib/user-catalog'

// Kept so server files that import stringToUuid from '@/lib/auth' still work
export { stringToUuid }

// user_catalog details carried into the session; user_uuid + email are the data scope filters
type CatalogInfo = Pick<CatalogUser, 'user_id' | 'user_uuid' | 'roles'>
type UserWithCatalog = { catalog?: CatalogInfo | null }

const toCatalogInfo = (u: CatalogUser): CatalogInfo => ({ user_id: u.user_id, user_uuid: u.user_uuid, roles: u.roles })

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
})

// Looks up a Google user's user_catalog row; login still works if this fails
async function catalogForEmail(email: string): Promise<CatalogInfo | null> {
  try {
    const found = await findUserByEmail(email)
    return found ? toCatalogInfo(found) : null
  } catch (err) {
    console.error('[NextAuth] user_catalog lookup failed:', err instanceof Error ? err.message : err)
    return null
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
      checks: ['none'],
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
          if (!user) return null // wrong email/password or blocked status (same message for all)
          return {
            id: user.user_uuid || String(user.user_id),
            email: user.user_email,
            name: displayName(user),
            image: null,
            catalog: toCatalogInfo(user),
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
    // Creates or updates the user's profile on the server (service role); login still works if this fails
    async signIn({ user }) {
      if (!user.email) return false
      const email = user.email.toLowerCase()
      const supabase = getSupabaseAdmin()
      if (!supabase) return true

      try {
        // Newest profile with this email (keeps the existing id if there is one)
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

        // Email login brings its catalog row; Google users are looked up by email
        const fromLogin = (user as UserWithCatalog).catalog
        const catalog = fromLogin ?? (user.email ? await catalogForEmail(user.email.toLowerCase()) : null)
        token.provider = account?.provider ?? null
        token.userId = catalog?.user_id ?? null
        token.userUuid = catalog?.user_uuid ?? null
        token.roles = catalog?.roles ?? null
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
        u.userId = token.userId ?? null
        u.userUuid = token.userUuid ?? null
        u.roles = token.roles ?? null
      }
      return session
    },
  },
  pages: {
    signIn: '/sign-in',
    error: '/sign-in',
  },
}