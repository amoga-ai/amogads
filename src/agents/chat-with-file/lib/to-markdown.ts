// Turns a saved Docling document (JSON) into clean Markdown for the AI: headings, paragraphs, lists and tables in reading order,
// with [page N] markers. Page headers/footers are skipped, pictures become [Image]. Tolerates missing fields.
type Ref = { $ref?: string }
type Node = {
    label?: string
    text?: string
    level?: number
    children?: Ref[]
    prov?: { page_no?: number }[]
    data?: { grid?: Array<Array<{ text?: string } | null>> }
}
type Doc = { body?: Node } & Partial<Record<'texts' | 'tables' | 'groups' | 'pictures' | 'key_value_items' | 'form_items', Node[]>>

const SKIP = new Set(['page_header', 'page_footer'])
const MAX_DEPTH = 50

// Removes control, private-use and unknown characters (�), and squeezes whitespace
const clean = (s: string) =>
    s
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFD\uFFFE\uFFFF]/g, '')
        .replace(/[\uE000-\uF8FF]/g, '')
        .replace(/\s+/g, ' ')
        .trim()

// "#/texts/3" → doc.texts[3]
function resolve(doc: Doc, ref: string): Node | undefined {
    const m = /^#\/(texts|tables|groups|pictures|key_value_items|form_items)\/(\d+)$/.exec(ref)
    return m ? doc[m[1] as keyof Omit<Doc, 'body'>]?.[Number(m[2])] : undefined
}

// A Docling table grid as a Markdown table (first row as the header)
function tableToMarkdown(table: Node): string {
    const rows = (table.data?.grid ?? []).map((row) => row.map((cell) => clean(cell?.text ?? '').replace(/\|/g, '\\|')))
    const width = Math.max(0, ...rows.map((r) => r.length))
    if (!rows.length || !width) return ''
    const padded = rows.map((r) => [...r, ...Array<string>(width - r.length).fill('')])
    const line = (r: string[]) => `| ${r.join(' | ')} |`
    return [line(padded[0]), `|${' --- |'.repeat(width)}`, ...padded.slice(1).map(line)].join('\n')
}

export function doclingToMarkdown(input: unknown): { markdown: string; pages: number } {
    const doc = (input && typeof input === 'object' ? input : {}) as Doc
    const out: string[] = []
    const seen = new Set<string>()
    let lastPage = 0
    let maxPage = 0

    // Adds a [page N] marker when the page changes
    const markPage = (node: Node) => {
        const page = node.prov?.[0]?.page_no ?? 0
        if (page > maxPage) maxPage = page
        if (page && page !== lastPage) {
            lastPage = page
            out.push(`[page ${page}]`)
        }
    }

    // list: the kind of list we're inside; level: how deep (for indenting); captionsOnly: inside a picture, keep only captions
    const walk = (refs: Ref[] | undefined, depth: number, list?: 'ul' | 'ol', level = 0, captionsOnly = false) => {
        if (!refs || depth > MAX_DEPTH) return
        let number = 0
        for (const r of refs) {
            const ref = r?.$ref
            if (!ref || seen.has(ref)) continue // guards against loops
            seen.add(ref)
            const node = resolve(doc, ref)
            if (!node) continue

            if (ref.startsWith('#/groups/')) {
                const isList = node.label === 'list' || node.label === 'ordered_list'
                walk(node.children, depth + 1, node.label === 'ordered_list' ? 'ol' : node.label === 'list' ? 'ul' : list, isList ? level + 1 : level, captionsOnly)
                continue
            }
            const label = node.label ?? ''
            if (SKIP.has(label)) continue

            if (ref.startsWith('#/tables/')) {
                if (captionsOnly) continue
                markPage(node)
                const table = tableToMarkdown(node)
                if (table) out.push(table)
            } else if (ref.startsWith('#/pictures/')) {
                markPage(node)
                out.push('[Image]')
                walk(node.children, depth + 1, list, level, true) // only the picture's caption, not text read inside the image
                continue
            } else {
                const text = clean(node.text ?? '')
                if (text && (!captionsOnly || label === 'caption')) {
                    markPage(node)
                    const indent = '  '.repeat(Math.max(0, level - 1))
                    if (label === 'title') out.push(`# ${text}`)
                    else if (label === 'section_header') out.push(`${'#'.repeat(Math.min(6, (node.level ?? 1) + 1))} ${text}`)
                    else if (label === 'list_item') {
                        // Docling keeps "1" in the text of numbered items; show it as "1."
                        const numbered = /^(\d+)[.)]?\s+(.+)$/.exec(text)
                        if (numbered) out.push(`${indent}${numbered[1]}. ${numbered[2]}`)
                        else out.push(`${indent}${list === 'ol' ? `${++number}.` : '-'} ${text}`)
                    } else if (label === 'caption') out.push(`*${text}*`)
                    else if (label === 'code') out.push('```\n' + (node.text ?? '').trim() + '\n```')
                    else out.push(text)
                }
            }
            walk(node.children, depth + 1, list, level, captionsOnly) // e.g. nested lists
        }
    }

    walk(doc.body?.children, 0)
    // Blank line between blocks, but list items stay on consecutive lines
    const isListLine = (s: string) => /^\s*(-|\d+\.)\s/.test(s)
    const markdown = out
        .map((block, i) => (i > 0 && isListLine(block) && isListLine(out[i - 1]) ? '\n' : '\n\n') + block)
        .join('')
        .trim()
    return { markdown, pages: maxPage }
}