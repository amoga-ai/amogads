// Chat profile helpers: read-only lookups with safe columns; profile creation happens on the server at login
import { apiClient } from '../../shared/api/apiClient'
import { createQuery } from '../../shared/api/queryBuilder'
import { Profile } from '../types/chat.types'
import { autoSubscribeAdmin } from '@/services/db-alert.service'

/**
 * Profile columns the browser may read (must match the GRANT SELECT list in Supabase).
 * Private fields (password, user_otp, mobile, fcm_token) are never selected from the browser.
 */
export const PROFILE_PUBLIC_COLUMNS = 'id,name,email,avatar,company,designation,status,online,last_seen'

type ProfileRow = { id: string; name?: string | null; email?: string | null; avatar?: string | null }

function toProfile(row: ProfileRow, fallback?: { name?: string; email?: string; picture?: string }): Profile {
  const email = row.email || fallback?.email || ''
  return {
    id: row.id,
    name: row.name || fallback?.name || (email ? email.split('@')[0] : 'User'),
    email,
    avatar_url: row.avatar || fallback?.picture || undefined,
  }
}

async function getProfileById(id: string): Promise<ProfileRow | null> {
  const query = createQuery().select(PROFILE_PUBLIC_COLUMNS).eq('id', id).limit(1)
  const rows = await apiClient.get<ProfileRow[]>(`/rest/v1/profiles${query.toString()}`)
  return rows[0] || null
}

/**
 * Returns the logged-in user's profile. The server creates/links it at login,
 * so the browser only reads it (no id rewrites, no inserts).
 */
export async function ensureProfileExists(user: {
  accountNo: string
  email: string
  name?: string
  picture?: string
  mobile?: string
}): Promise<Profile | null> {
  try {
    const row = user.accountNo ? await getProfileById(user.accountNo) : null
    if (!row) {
      console.warn('[profiles.api] Profile not found for the session user; it is created at login on the server.')
      return null
    }
    const profile = toProfile(row, user)
    autoSubscribeAdmin(profile.id, profile.email).catch((err) =>
      console.error('[DB Alerts] Error checking admin auto-subscribe:', err)
    )
    return profile
  } catch (err) {
    console.error('[profiles.api] Failed in ensureProfileExists:', err)
    return null
  }
}

/**
 * Fetch profile by email (case-insensitive).
 */
export async function getProfileByEmail(email: string): Promise<Profile | null> {
  try {
    const query = createQuery().select(PROFILE_PUBLIC_COLUMNS).ilike('email', email.trim()).limit(1)
    const rows = await apiClient.get<ProfileRow[]>(`/rest/v1/profiles${query.toString()}`)
    return rows[0] ? toProfile(rows[0]) : null
  } catch (err) {
    console.error('[profiles.api] Failed to get profile by email:', err)
    return null
  }
}

/**
 * Fetch all profiles (safe columns only).
 */
export async function getAllProfiles(): Promise<Profile[]> {
  try {
    const query = createQuery().select(PROFILE_PUBLIC_COLUMNS).order('name', { ascending: true })
    const rows = await apiClient.get<ProfileRow[]>(`/rest/v1/profiles${query.toString()}`)
    return (rows || []).map((r) => toProfile(r))
  } catch (err) {
    console.error('[profiles.api] Failed to get all profiles:', err)
    return []
  }
}

/**
 * Returns the profile for a contact email if that person is registered.
 * Unregistered people get no placeholder from the browser (an invite flow on the server will handle them).
 */
export async function getOrCreateProfileForContact(email: string, _name: string): Promise<Profile | null> {
  return getProfileByEmail(email)
}

/**
 * Update the logged-in user's own profile (RLS allows only their own row).
 * Asks for no row back, since the full row includes private columns.
 */
export async function updateProfile(
  id: string,
  updates: {
    status?: 'online' | 'offline'
    online?: boolean
    offline?: boolean
    last_seen?: string
    updated_at?: string
    name?: string
    avatar?: string | null
    company?: string | null
    mobile?: string | null
    fcm_token?: string | null
  }
): Promise<boolean> {
  try {
    const query = createQuery().eq('id', id)
    await apiClient.patch(`/rest/v1/profiles${query.toString()}`, updates, {
      headers: { Prefer: 'return=minimal' },
    })
    return true
  } catch (err) {
    console.error('[profiles.api] Failed to update profile:', err)
    return false
  }
}