// After a chat PDF is sent: the sender triggers text extraction; it runs in the background and saves the text on every copy of the message
import { NextRequest, NextResponse, after } from 'next/server'
import { getServerSession } from 'next-auth'
import PDFParser from 'pdf2json'
import { authOptions } from '@/lib/auth'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { getFileBytes, userSegment } from '@/server/storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_PDF_BYTES = Math.max(1, Number(process.env.PDF_PROCESS_MAX_MB) || 25) * 1024 * 1024
const MAX_TEXT_CHARS = Math.max(1000, Number(process.env.PDF_PROCESS_MAX_TEXT_CHARS) || 500_000)
const TIMEOUT_MS = Math.max(5000, Number(process.env.PDF_PROCESS_TIMEOUT_MS) || 60_000)
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type PageText = { page: number; text: string }

// Our chat files are stored as /api/files?key=<MinIO key>
function keyFromFileUrl(fileUrl: string | null): string | null {
  if (!fileUrl) return null
  try {
    const u = new URL(fileUrl, 'http://local')
    return u.pathname === '/api/files' ? u.searchParams.get('key') : null
  } catch {
    return null
  }
}

const safeDecode = (s: string) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

// Reads the PDF and returns its text page by page (stops after the timeout)
function parsePdf(bytes: Uint8Array): Promise<PageText[]> {
  return new Promise((resolve, reject) => {
    const parser = new PDFParser()
    const timer = setTimeout(() => reject(new Error('PDF parsing timed out')), TIMEOUT_MS)
    parser.on('pdfParser_dataError', (e: any) => {
      clearTimeout(timer)
      reject(e?.parserError ?? e)
    })
    parser.on('pdfParser_dataReady', (data: any) => {
      clearTimeout(timer)
      const pages: PageText[] = (data?.Pages ?? []).map((p: any, i: number) => ({
        page: i + 1,
        text: (p.Texts ?? [])
          .flatMap((t: any) => (t.R ?? []).map((r: any) => safeDecode(r.T ?? '')))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim(),
      }))
      resolve(pages)
    })
    parser.parseBuffer(Buffer.from(bytes))
  })
}

async function processInBackground(rootId: string, key: string) {
  const db = getSupabaseAdmin()
  if (!db) return
  const copies = `id.eq.${rootId},sender_message_id.eq.${rootId}`
  try {
    await db.from('chat_messages').update({ processing_status: 'processing' }).or(copies)

    const bytes = await getFileBytes(key)
    if (bytes.byteLength > MAX_PDF_BYTES) throw new Error('PDF is too large to process')

    const pages = await parsePdf(bytes)
    const text = pages.map((p) => p.text).join('\n').slice(0, MAX_TEXT_CHARS)

    const { error } = await db
      .from('chat_messages')
      .update({
        file_content_text: text,
        file_content_json: { pages, page_count: pages.length, truncated: text.length >= MAX_TEXT_CHARS },
        processing_status: 'completed',
      })
      .or(copies)
    if (error) throw error
    console.log(`[process-pdf] ${rootId}: ${pages.length} pages, ${text.length} chars`)
  } catch (err) {
    console.error(`[process-pdf] ${rootId} failed:`, err instanceof Error ? err.message : err)
    await db.from('chat_messages').update({ processing_status: 'failed' }).or(copies)
  }
}

// POST { messageId } → 202; only the sender of that message may start processing
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const user = session?.user as { id?: string; email?: string | null } | undefined
    if (!user?.id || !user.email) return NextResponse.json({ error: 'Please sign in' }, { status: 401 })

    const { messageId } = ((await req.json().catch(() => ({}))) ?? {}) as { messageId?: string }
    if (!messageId || !UUID_RE.test(messageId)) return NextResponse.json({ error: 'Invalid messageId' }, { status: 400 })

    const db = getSupabaseAdmin()
    if (!db) return NextResponse.json({ error: 'Server not configured' }, { status: 500 })

    const { data: msg, error } = await db
      .from('chat_messages')
      .select('id, sender_message_id, sender_user_id, owner_user_id, file_url, file_name, mime_type, processing_status')
      .eq('id', messageId)
      .maybeSingle()
    if (error) throw error

    // Hide messages that aren't the caller's own sent copy
    if (!msg || msg.sender_user_id !== user.id || msg.owner_user_id !== user.id) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 })
    }
    if (msg.processing_status === 'processing' || msg.processing_status === 'completed') {
      return NextResponse.json({ status: msg.processing_status })
    }

    const isPdf = msg.mime_type === 'application/pdf' || msg.file_name?.toLowerCase().endsWith('.pdf')
    const key = keyFromFileUrl(msg.file_url)
    // Must be a PDF in the sender's own chat folder
    if (!isPdf || !key || key.split('/')[0] !== 'chat' || key.split('/')[1] !== userSegment(user.email)) {
      return NextResponse.json({ error: 'Not a processable PDF' }, { status: 400 })
    }

    after(() => processInBackground(msg.sender_message_id || msg.id, key))
    return NextResponse.json({ status: 'queued' }, { status: 202 })
  } catch (err) {
    console.error('[process-pdf] request failed:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Could not start PDF processing' }, { status: 500 })
  }
}