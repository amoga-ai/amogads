// Server-only: writes signup, login and logout events to user_log, with the same fields and values as the earlier app
import 'server-only'
import { UAParser } from 'ua-parser-js'
import { amogadsApi, displayName, getCatalogFields, type CatalogFields } from '@/lib/user-catalog'

// ---- Settings (env, server-only) ----
const ENABLED = process.env.USER_LOG_ENABLED !== 'false'
const APP_NAME = process.env.USER_LOG_APP_NAME || 'amogads'
// Logging never holds up a login for longer than this
const LOG_TIMEOUT_MS = Number(process.env.USER_LOG_TIMEOUT_MS) || 2500

// Event names kept exactly as the earlier app wrote them, so old and new rows match
export type UserLogEvent = 'Register_success' | 'login_success' | 'Login_failed' | 'logout_success'

const EVENTS: Record<UserLogEvent, { status: 'success' | 'failed'; description: string }> = {
    Register_success: { status: 'success', description: 'Registration successful' },
    login_success: { status: 'success', description: 'Login successful' },
    Login_failed: { status: 'failed', description: 'Invalid Credentials' },
    logout_success: { status: 'success', description: 'Logout successful' },
}

// Who the event is about; social is set for social logins (provider name, its user id, username)
export type UserLogWho = {
  userId?: number | null
  email?: string | null
  social?: { provider: string; accountId?: string | null; username?: string | null } | null
}

// user_catalog fields copied into each log row (a snapshot of the user at that moment)
const LOG_USER_FIELDS = [
    'user_id', 'user_uuid', 'user_email', 'user_name', 'full_name', 'first_name', 'last_name', 'user_mobile', 'roles',
    'business_id', 'business_uuid', 'business_name', 'business_number',
]

const str = (v: unknown, max = 500) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)
const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null)
const decode = (v: string | null) => {
    if (!v) return null
    try {
        return decodeURIComponent(v)
    } catch {
        return v
    }
}

// Browser, device, network and location from the current request (location headers are added by Vercel)
async function requestInfo() {
    try {
        const { headers } = await import('next/headers')
        const h = await headers()
        const ua = h.get('user-agent') || ''
        const parsed = new UAParser(ua).getResult()
        const osName = parsed.os.name === 'Mac OS' ? 'macOS' : parsed.os.name // match the earlier app's naming
        const deviceType = parsed.device.type === 'mobile' || parsed.device.type === 'tablet' ? 'mobile' : 'desktop'
        const ip = (h.get('x-forwarded-for') || '').split(',')[0]?.trim() || h.get('x-real-ip') || null

        const geo = {
            city: decode(h.get('x-vercel-ip-city')),
            region: h.get('x-vercel-ip-country-region'),
            country: h.get('x-vercel-ip-country'),
            postal: h.get('x-vercel-ip-postal-code'),
            latitude: h.get('x-vercel-ip-latitude'),
            longitude: h.get('x-vercel-ip-longitude'),
            timezone: h.get('x-vercel-ip-timezone'),
            isp: null as string | null,
        }
        return {
            userAgent: ua.slice(0, 1000) || null,
            browser: parsed.browser.name ?? null,
            operatingSystem: osName ?? null,
            device: deviceType,
            ip,
            host: h.get('host'),
            geo,
        }
    } catch {
        return null // not inside a request
    }
}

async function writeLog(event: UserLogEvent, who: UserLogWho): Promise<void> {
    const info = EVENTS[event]
    const [req, user] = await Promise.all([
        requestInfo(),
        who.userId ? getCatalogFields(who.userId, LOG_USER_FIELDS).catch(() => null) : Promise.resolve(null),
    ])
    const u: CatalogFields = user ?? {}
    const email = str(u.user_email) ?? str(who.email?.toLowerCase(), 254)
    const userName = str(u.user_name) ?? (email ? email.split('@')[0] : null)
    const fullName = user ? displayName(u) : null
    const userUuid = str(u.user_uuid)
    const businessUuid = str(u.business_uuid)
    const geo = req?.geo
    const hasGeo = geo && Object.values(geo).some((v) => v)

    const row: Record<string, unknown> = {
        event_type: event,
        status: info.status,
        description: info.description,
        role: info.status === 'failed' ? 'Unknown' : (str(u.roles) ?? 'All'),
        app_name: APP_NAME,
        social_login_used: who.social?.provider ?? 'email',
        social_meta: who.social ? JSON.stringify({ provider: who.social.provider, account_id: who.social.accountId ?? null, username: who.social.username ?? null }) : null,
        user_id: u.user_id != null ? String(u.user_id) : null,
        user_uuid: userUuid,
        user_email: email,
        user_name: userName,
        full_name: fullName,
        user_mobile: str(u.user_mobile),
        business_id: num(u.business_id),
        business_uuid: businessUuid,
        business_name: str(u.business_name),
        business_number: str(u.business_number),
        // the user is the actor of their own signup, login and logout
        created_user: userName,
        created_user_id: num(u.user_id),
        created_user_name: fullName,
        created_user_uuid: userUuid,
        created_business_uuid: businessUuid,
        updated_business_uuid: businessUuid,
        // device, network and place
        user_agent: req?.userAgent ?? null,
        browser: req?.browser ?? null,
        device: req?.device ?? null,
        operating_system: req?.operatingSystem ?? null,
        user_ip_address: req?.ip ?? null,
        host_header: req?.host ?? null,
        city: geo?.city ?? null,
        state: geo?.region ?? null,
        country: geo?.country ?? null,
        zip_code: geo?.postal ?? null,
        geo_location: geo?.latitude && geo?.longitude ? `${geo.latitude},${geo.longitude}` : null,
        geo_meta: hasGeo ? JSON.stringify(geo) : null,
        created_date: new Date().toISOString(),
    }

    // Leave out empty values so the table's defaults apply
    const body = Object.fromEntries(Object.entries(row).filter(([, v]) => v !== null && v !== undefined))
    await amogadsApi('/user_log', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(body) })
}

// Records a user event; never throws and never holds up the caller for long
export async function logUserEvent(event: UserLogEvent, who: UserLogWho = {}): Promise<void> {
    if (!ENABLED) return
    try {
        await Promise.race([
            writeLog(event, who),
            new Promise<void>((_, reject) => setTimeout(() => reject(new Error('timed out')), LOG_TIMEOUT_MS)),
        ])
    } catch (err) {
        console.error(`[user-log] ${event} not saved:`, err instanceof Error ? err.message : err)
    }
}