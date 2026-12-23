// Turns Docling's JSON document into a Word (.docx) file: headings, paragraphs, lists and tables, in reading order.
import {
    AlignmentType,
    Document,
    HeadingLevel,
    LevelFormat,
    Packer,
    Paragraph,
    Table,
    TableCell,
    TableRow,
    TextRun,
    WidthType,
} from 'docx'
import { FatalError } from 'workflow'
import type { DoclingDocument, DoclingNode, DoclingTable, DoclingTableCell, DoclingText } from './docling'

type Block = Paragraph | Table
type Cell = DoclingTableCell & {
    row_span?: number
    col_span?: number
    start_row_offset_idx?: number
    start_col_offset_idx?: number
}
type ListCtx = { level: number; instance: number } | null

const SKIP_LABELS = new Set(['page_header', 'page_footer'])
const HEADINGS = [
    HeadingLevel.HEADING_1,
    HeadingLevel.HEADING_2,
    HeadingLevel.HEADING_3,
    HeadingLevel.HEADING_4,
    HeadingLevel.HEADING_5,
    HeadingLevel.HEADING_6,
]
const MAX_DEPTH = 50

// Removes characters that are invalid in Word's XML, and icon-font glyphs (Unicode private use area) that show as boxes
const clean = (s: string | undefined) =>
  (s ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/[\uE000-\uF8FF]/g, '')
    .trim()

function resolve(doc: DoclingDocument, ref: string): DoclingNode | undefined {
    const m = /^#\/(texts|tables|groups|pictures)\/(\d+)$/.exec(ref)
    if (!m) return undefined
    const list = doc[m[1] as 'texts' | 'tables' | 'groups' | 'pictures'] as DoclingNode[] | undefined
    return list?.[Number(m[2])]
}

function runs(t: DoclingText, text: string) {
    return [
        new TextRun({
            text,
            bold: t.formatting?.bold || undefined,
            italics: t.formatting?.italic || undefined,
            underline: t.formatting?.underline ? {} : undefined,
        }),
    ]
}

function textBlock(t: DoclingText, list: ListCtx): Paragraph | null {
    const text = clean(t.text)
    if (!text) return null

    switch (t.label) {
        case 'title':
            return new Paragraph({ heading: HeadingLevel.TITLE, children: runs(t, text) })
        case 'section_header': {
            const level = Math.min(Math.max(t.level ?? 1, 1), 6)
            return new Paragraph({ heading: HEADINGS[level - 1], children: runs(t, text) })
        }
        case 'list_item':
            return new Paragraph({
                children: runs(t, text),
                numbering: {
                    reference: t.enumerated ? 'numbered' : 'bullets',
                    level: Math.min(list?.level ?? 0, 8),
                    instance: list?.instance ?? 0,
                },
            })
        case 'caption':
            return new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text, italics: true })] })
        case 'footnote':
            return new Paragraph({ children: [new TextRun({ text, size: 18 })] })
        case 'code':
            return new Paragraph({ children: [new TextRun({ text, font: 'Consolas' })] })
        default:
            return new Paragraph({ children: runs(t, text) })
    }
}

function tableBlock(t: DoclingTable): Table | null {
    const grid = (t.data?.grid ?? []) as Cell[][]
    const rows: TableRow[] = []

    grid.forEach((row, r) => {
        const cells: TableCell[] = []
        row.forEach((cell, c) => {
            // A merged cell repeats across the grid; only add it once, at its top-left position
            if ((cell.start_row_offset_idx ?? r) !== r || (cell.start_col_offset_idx ?? c) !== c) return
            const header = Boolean(cell.column_header || cell.row_header)
            cells.push(
                new TableCell({
                    columnSpan: (cell.col_span ?? 1) > 1 ? cell.col_span : undefined,
                    rowSpan: (cell.row_span ?? 1) > 1 ? cell.row_span : undefined,
                    children: [new Paragraph({ children: [new TextRun({ text: clean(cell.text), bold: header || undefined })] })],
                }),
            )
        })
        if (cells.length) {
            rows.push(new TableRow({ children: cells, tableHeader: r === 0 && row.some((cell) => cell.column_header) }))
        }
    })

    return rows.length ? new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } }) : null
}

function walk(
    doc: DoclingDocument,
    node: DoclingNode,
    out: Block[],
    seen: Set<string>,
    counter: { lists: number },
    list: ListCtx,
    depth = 0,
) {
    if (depth > MAX_DEPTH) return

    for (const child of node.children ?? []) {
        const ref = child?.$ref
        if (!ref || seen.has(ref)) continue
        seen.add(ref)

        const item = resolve(doc, ref)
        if (!item || SKIP_LABELS.has(item.label)) continue

        if (ref.startsWith('#/texts/')) {
            const block = textBlock(item as DoclingText, list)
            if (block) out.push(block)
            walk(doc, item, out, seen, counter, list, depth + 1) // e.g. nested list under a list item
        } else if (ref.startsWith('#/tables/')) {
            const table = tableBlock(item as DoclingTable)
            if (table) out.push(table, new Paragraph({}))
        } else if (ref.startsWith('#/pictures/')) {
            out.push(new Paragraph({ children: [new TextRun({ text: '[Image]', italics: true, color: '888888' })] }))
        } else {
            const isList = item.label === 'list' || item.label === 'ordered_list'
            const next: ListCtx = isList ? { level: list ? list.level + 1 : 0, instance: ++counter.lists } : list
            walk(doc, item, out, seen, counter, next, depth + 1)
        }
    }
}

const listLevels = (format: (typeof LevelFormat)[keyof typeof LevelFormat], text: (i: number) => string) =>
    Array.from({ length: 9 }, (_, i) => ({
        level: i,
        format,
        text: text(i),
        alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720 * (i + 1), hanging: 360 } } },
    }))

// Builds the .docx and returns its bytes, ready to save to MinIO
export async function doclingToDocx(doc: DoclingDocument, title?: string): Promise<Uint8Array<ArrayBuffer>> {
    if (!doc?.body) throw new FatalError('Converter returned an invalid document')

    const blocks: Block[] = []
    walk(doc, doc.body, blocks, new Set(), { lists: 0 }, null)
    if (!blocks.length) throw new FatalError('No readable content was found in this PDF')

    const file = new Document({
        title: title || doc.name || 'Converted document',
        creator: 'Amoga PDF to Doc',
        numbering: {
            config: [
                { reference: 'bullets', levels: listLevels(LevelFormat.BULLET, (i) => ['•', '◦', '▪'][i % 3]) },
                { reference: 'numbered', levels: listLevels(LevelFormat.DECIMAL, (i) => `%${i + 1}.`) },
            ],
        },
        sections: [{ children: blocks }],
    })

    const buffer = await Packer.toBuffer(file)
    return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength) as Uint8Array<ArrayBuffer>
}