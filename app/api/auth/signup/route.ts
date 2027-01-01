// Signup API: validates the form, blocks duplicate emails and creates the user in user_catalog (bcrypt password)
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createUser, UserCatalogError } from '@/lib/user-catalog'
import { logUserEvent } from '@/lib/user-log'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Settings (server-only)
const SIGNUP_ENABLED = process.env.AUTH_SIGNUP_ENABLED !== 'false'
const MIN_PASSWORD = Number(process.env.AUTH_PASSWORD_MIN_LENGTH) || 8

const signupSchema = z
    .object({
        email: z.string().trim().email('Enter a valid email').max(254),
        password: z
            .string()
            .min(MIN_PASSWORD, `Password must be at least ${MIN_PASSWORD} characters`)
            // bcrypt only uses the first 72 bytes, so longer passwords are refused
            .refine((p) => Buffer.byteLength(p, 'utf8') <= 72, 'Password is too long'),
        confirmPassword: z.string(),
        firstName: z.string().trim().max(100).optional(),
        lastName: z.string().trim().max(100).optional(),
    })
    .refine((d) => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })

export async function POST(req: Request) {
    if (!SIGNUP_ENABLED) {
        return NextResponse.json({ ok: false, error: 'Sign up is turned off' }, { status: 403 })
    }

    let body: unknown
    try {
        body = await req.json()
    } catch {
        return NextResponse.json({ ok: false, error: 'Invalid request' }, { status: 400 })
    }

    const parsed = signupSchema.safeParse(body)
    if (!parsed.success) {
        const fieldErrors = parsed.error.flatten().fieldErrors
        return NextResponse.json({ ok: false, error: 'Please fix the form', fieldErrors }, { status: 400 })
    }

    try {
        const { email, password, firstName, lastName } = parsed.data
        const user = await createUser({ email, password, firstName, lastName })
        await logUserEvent('Register_success', { userId: user.user_id })
        return NextResponse.json({ ok: true }, { status: 201 })
    } catch (err) {
        if (err instanceof UserCatalogError && err.code === 'duplicate_email') {
            return NextResponse.json(
                { ok: false, error: 'This email is already registered', fieldErrors: { email: ['This email is already registered'] } },
                { status: 409 },
            )
        }
        const message = err instanceof UserCatalogError ? `${err.code}: ${err.message}` : err instanceof Error ? err.message : err
        console.error('[signup] Failed:', message)
        return NextResponse.json({ ok: false, error: 'Sign up is not available right now' }, { status: 503 })
    }
}