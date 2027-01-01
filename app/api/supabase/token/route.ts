// Gives the logged-in NextAuth user a short-lived Supabase token (401 when not signed in)
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mintSupabaseUserToken, SupabaseTokenError } from '@/lib/supabase-token'

export const dynamic = 'force-dynamic'
const NO_STORE = { 'Cache-Control': 'no-store' }

export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        const u = session?.user as
            | { id?: string; email?: string | null; userId?: number | string; userUuid?: string }
            | undefined
        if (!u?.id) return NextResponse.json({ error: 'Not signed in' }, { status: 401, headers: NO_STORE })

        const token = mintSupabaseUserToken({
            profileId: u.id,
            email: u.email,
            userId: u.userId,
            userUuid: u.userUuid,
        })
        return NextResponse.json(token, { headers: NO_STORE })
    } catch (err) {
        const status = err instanceof SupabaseTokenError ? err.status : 500
        console.error('[supabase-token]', err instanceof Error ? err.message : err)
        return NextResponse.json({ error: 'Could not issue Supabase token' }, { status, headers: NO_STORE })
    }
}