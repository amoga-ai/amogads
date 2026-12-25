// Docling (docling-serve) client: start an async PDF→JSON conversion, check its status and fetch the result.
import { FatalError } from 'workflow'

type Ref = { $ref: string }

export interface DoclingNode {
    self_ref: string
    label: string
    children?: Ref[]
}

export interface DoclingText extends DoclingNode {
    text: string
    level?: number
    enumerated?: boolean
    marker?: string
    formatting?: { bold?: boolean; italic?: boolean; underline?: boolean } | null
}

export interface DoclingTableCell {
    text: string
    column_header?: boolean
    row_header?: boolean
}

export interface DoclingTable extends DoclingNode {
    data: { num_rows: number; num_cols: number; grid: DoclingTableCell[][] }
}

export interface DoclingDocument {
    name?: string
    body: DoclingNode
    groups: DoclingNode[]
    texts: DoclingText[]
    tables: DoclingTable[]
    pictures: DoclingNode[]
}

export type DoclingStatus = 'pending' | 'started' | 'success' | 'failure'

function config() {
    const url = process.env.DOCLING_API_URL?.replace(/\/+$/, '')
    const key = process.env.DOCLING_API_KEY
    if (!url || !key) throw new FatalError('Converter is not configured (missing DOCLING_API_URL or DOCLING_API_KEY)')
    return { url, key }
}

// One request with a timeout. Temporary failures throw Error (retried); permanent ones throw FatalError.
async function call(path: string, init: RequestInit = {}, timeoutMs = 30_000) {
    const { url, key } = config()
    let res: Response
    try {
        res = await fetch(`${url}${path}`, {
            ...init,
            headers: { 'X-Api-Key': key, ...init.headers },
            signal: AbortSignal.timeout(timeoutMs),
        })
    } catch (err) {
        throw new Error(`Converter unreachable: ${(err as Error).message}`)
    }
    if (res.ok) return res

    const detail = (await res.text().catch(() => '')).slice(0, 300)
    if (res.status === 429 || res.status >= 500) throw new Error(`Converter busy or down (${res.status}): ${detail}`)
    if (res.status === 401 || res.status === 403) throw new FatalError('Converter rejected the API key')
    throw new FatalError(`Converter refused the file (${res.status}): ${detail}`)
}

// OCR settings for one conversion. When not given, nothing extra is sent and Docling's defaults apply.
export type OcrOptions = { force: boolean; languages?: string[]; preset?: string }

// Uploads the PDF and starts the conversion; returns Docling's task id. `ocr` is only used by the scan flow.
export async function startConversion(pdf: Uint8Array<ArrayBuffer>, fileName: string, ocr?: OcrOptions) {
    const form = new FormData()
    form.append('files', new Blob([pdf], { type: 'application/pdf' }), fileName)
    form.append('to_formats', 'json')
    form.append('image_export_mode', 'placeholder')
    if (ocr) {
        form.append('do_ocr', 'true')
        form.append('force_ocr', String(ocr.force))
        for (const lang of ocr.languages ?? []) form.append('ocr_lang', lang)
        if (ocr.preset) form.append('ocr_preset', ocr.preset)
    }

    const res = await call('/v1/convert/file/async', { method: 'POST', body: form }, 120_000)
    const body = (await res.json()) as { task_id?: string }
    if (!body.task_id) throw new Error('Converter did not return a task id')
    return body.task_id
}

// Waits up to `waitSeconds` on Docling's side, then returns the current status
export async function getStatus(taskId: string, waitSeconds = 10) {
    const res = await call(
        `/v1/status/poll/${encodeURIComponent(taskId)}?wait=${waitSeconds}`,
        {},
        (waitSeconds + 20) * 1000,
    )
    const body = (await res.json()) as { task_status?: DoclingStatus; error_message?: string | null }
    if (!body.task_status) throw new Error('Converter returned no status')
    return { status: body.task_status, error: body.error_message ?? undefined }
}

// Fetches the finished document as Docling JSON
export async function getResult(taskId: string) {
    const res = await call(`/v1/result/${encodeURIComponent(taskId)}`, {}, 120_000)
    const body = (await res.json()) as {
        status?: string
        errors?: { error_message?: string }[]
        document?: { json_content?: DoclingDocument | null }
    }
    if (body.status !== 'success' && body.status !== 'partial_success') {
        const reason = body.errors?.map((e) => e.error_message).filter(Boolean).join('; ')
        throw new FatalError(`Conversion failed${reason ? `: ${reason}` : ''}`)
    }
    if (!body.document?.json_content) throw new FatalError('Converter returned an empty document')
    return body.document.json_content
}