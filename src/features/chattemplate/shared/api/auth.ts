// Chat auth helpers: use our per-user Supabase token and the profile id from the NextAuth session
import { createClient, getSupabaseUserToken } from '@/lib/supabase/client'
import { useAuthStore } from '@/stores/auth-store'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Returns the token for Supabase calls: our per-user token first (NextAuth login),
 * then a Supabase Auth session token (legacy phone login), else the public key (RLS then returns nothing).
 */
export async function getAccessToken(): Promise<string> {
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ''
  try {
    const userToken = await getSupabaseUserToken()
    if (userToken) return userToken

    const { data: { session } } = await createClient().auth.getSession()
    if (session?.access_token) return session.access_token
  } catch (error) {
    console.warn('[Auth Core] token lookup failed:', error instanceof Error ? error.message : error)
  }
  return publicKey
}

/**
 * Returns the current user's profile. The profile id comes from the NextAuth session
 * (resolved on the server at login), so no browser lookup and no made-up ids.
 */
export async function getCurrentUser() {
  try {
    const storeUser = useAuthStore.getState().auth.user
    if (storeUser?.id && UUID_RE.test(storeUser.id)) {
      return {
        id: storeUser.id,
        email: storeUser.email,
        user_metadata: { name: storeUser.name, avatar_url: storeUser.picture },
      }
    }

    // Legacy Supabase Auth login (phone/OTP)
    const { data: { user } } = await createClient().auth.getUser()
    return user ?? null
  } catch (error) {
    console.error('[Auth Core] Failed to get current user:', error)
    return null
  }
}