// GET /<agent>/login: the agent's login link. Logged in → the agent's page; not logged in → the app's Google sign-in, then back to the agent.
import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { getAgent, hasAgentPage } from '@/agents/registry'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ agent: string }> }

export async function GET(req: Request, { params }: Params) {
    const { agent: id } = await params
    const agent = typeof id === 'string' ? getAgent(id) : null
    if (!agent || !hasAgentPage(agent)) return new NextResponse('Not found', { status: 404 })

    const target = `/${agent.id}`
    // A failed session check counts as logged out: sign-in sends logged-in users straight on to the target
    const session = await getServerSession(authOptions).catch((err) => {
        console.error('[agent-login] session check failed:', err instanceof Error ? err.message : err)
        return null
    })
    const url = new URL(session ? target : `/sign-in?redirect=${encodeURIComponent(target)}`, req.url)
    return NextResponse.redirect(url, { headers: { 'Cache-Control': 'no-store' } })
}