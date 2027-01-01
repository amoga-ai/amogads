// Profile by id: GET safe fields (any logged-in user); PATCH/POST own presence and basic fields only (runs as the user under RLS)
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { apiClient } from '@/features/chattemplate/shared/api/apiClient'
import { createQuery } from '@/features/chattemplate/shared/api/queryBuilder'
import { PROFILE_PUBLIC_COLUMNS } from '@/features/chattemplate/chat/api/profiles.api'
import { mintSupabaseUserToken, SupabaseTokenError } from '@/lib/supabase-token'

export const dynamic = 'force-dynamic'
const NO_STORE = { 'Cache-Control': 'no-store' }
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Fields a user may change on their own profile, with a type check for each
const EDITABLE: Record<string, (v: unknown) => boolean> = {
  status: (v) => v === 'online' || v === 'offline',
  online: (v) => typeof v === 'boolean',
  offline: (v) => typeof v === 'boolean',
  last_seen: (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v)),
  updated_at: (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v)),
  name: (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 200,
  avatar: (v) => v === null || (typeof v === 'string' && v.length <= 2000),
  company: (v) => v === null || (typeof v === 'string' && v.length <= 200),
  mobile: (v) => v === null || (typeof v === 'string' && v.length <= 32),
  fcm_token: (v) => v === null || (typeof v === 'string' && v.length <= 4096),
}

type Ctx = { params: Promise<{ id: string }> }

// Signed-in user + a short-lived Supabase token so the call runs as them (RLS applies)
async function asUser() {
  const session = await getServerSession(authOptions)
  const u = session?.user as { id?: string; email?: string | null } | undefined
  if (!u?.id) return null
  const { access_token } = mintSupabaseUserToken({ profileId: u.id, email: u.email })
  return { userId: u.id, headers: { Authorization: `Bearer ${access_token}` } }
}

function fail(err: unknown, label: string) {
  const status = err instanceof SupabaseTokenError ? err.status : 500
  console.error(`[api/profiles/:id] ${label}:`, err instanceof Error ? err.message : err)
  return NextResponse.json({ error: `Failed to ${label}` }, { status, headers: NO_STORE })
}

export async function GET(_req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400, headers: NO_STORE })
    const user = await asUser()
    if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401, headers: NO_STORE })

    const query = createQuery().select(PROFILE_PUBLIC_COLUMNS).eq('id', id).limit(1)
    const rows = await apiClient.get<any[]>(`/rest/v1/profiles${query.toString()}`, { headers: user.headers })
    const profile = rows?.[0]
    if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404, headers: NO_STORE })
    return NextResponse.json(profile, { headers: NO_STORE })
  } catch (err) {
    return fail(err, 'fetch profile')
  }
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    const user = await asUser()
    if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401, headers: NO_STORE })
    if (id !== user.userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE })

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid body' }, { status: 400, headers: NO_STORE })
    }
    const updates = Object.fromEntries(
      Object.entries(body).filter(([k, v]) => EDITABLE[k]?.(v))
    )
    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No editable fields' }, { status: 400, headers: NO_STORE })
    }

    const query = createQuery().eq('id', id)
    await apiClient.patch(`/rest/v1/profiles${query.toString()}`, updates, {
      headers: { ...user.headers, Prefer: 'return=minimal' },
    })
    return NextResponse.json({ success: true, id }, { headers: NO_STORE })
  } catch (err) {
    return fail(err, 'update profile')
  }
}

// navigator.sendBeacon (tab close) always sends POST
export const POST = PATCH