// Server-only Supabase client with the service role key (bypasses RLS); never import this in browser code
import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let admin: SupabaseClient | null = null

// Returns the admin client, or null if the env isn't set (callers must handle null)
export function getSupabaseAdmin(): SupabaseClient | null {
    if (admin) return admin
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) {
        console.error('[supabase-admin] NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set')
        return null
    }
    admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    return admin
}