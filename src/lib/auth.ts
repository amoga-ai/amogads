// NextAuth config (server only); the id helper now lives in uuid.ts so browser code doesn't pull in this file
import { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { stringToUuid } from '@/lib/uuid'

// Kept so server files that import stringToUuid from '@/lib/auth' still work
export { stringToUuid }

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
  ],
  secret: process.env.NEXTAUTH_SECRET || 'secret_next_auth_shadcn_admin_key_2026_super_secure',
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
          console.log('📱 [NextAuth Redirect Callback] Mobile auth detected. Redirecting to /auth/callback?is_mobile=true')
          return `${effectiveBaseUrl}/auth/callback?is_mobile=true&next=/`
        }
      } catch (err) {
        console.error('❌ [NextAuth Redirect Callback] Error inspecting cookies:', err)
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
    async jwt({ token, user }) {
      if (user) {
        token.id = stringToUuid(user.id || user.email!)
        token.email = user.email
        token.name = user.name
        token.picture = user.image
      } else if (token.sub && !stringToUuid(token.sub)) {
        token.id = stringToUuid(token.sub)
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        const canonicalId = stringToUuid((token.id || token.sub || session.user.email) as string)
          ; (session.user as any).id = canonicalId
          ; (session.user as any).picture = token.picture || token.image
      }
      return session
    },
  },
  pages: {
    signIn: '/sign-in',
    error: '/sign-in',
  },
}
