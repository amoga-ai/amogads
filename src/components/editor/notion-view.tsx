'use client'
// notion-view.tsx: Read-only Notion-style document view (Plate static renderer) for headings, paragraphs, bold text and tables.
import { useMemo } from 'react'
import { BaseParagraphPlugin, type Value } from 'platejs'
import { createStaticEditor } from 'platejs/static'
import { BaseBoldPlugin, BaseH1Plugin, BaseH2Plugin, BaseH3Plugin } from '@platejs/basic-nodes'
import { BaseTablePlugin, BaseTableRowPlugin, BaseTableCellPlugin, BaseTableCellHeaderPlugin } from '@platejs/table'
import { EditorStatic } from './ui/editor-static'
import { ParagraphElementStatic } from './ui/paragraph-node-static'
import { H1ElementStatic, H2ElementStatic, H3ElementStatic } from './ui/heading-node-static'
import {
  TableElementStatic,
  TableRowElementStatic,
  TableCellElementStatic,
  TableCellHeaderElementStatic,
} from './ui/table-node-static'

// The blocks the view can show, each drawn with its Notion-style component.
const plugins = [
  BaseParagraphPlugin.withComponent(ParagraphElementStatic),
  BaseH1Plugin.withComponent(H1ElementStatic),
  BaseH2Plugin.withComponent(H2ElementStatic),
  BaseH3Plugin.withComponent(H3ElementStatic),
  BaseBoldPlugin,
  BaseTablePlugin.withComponent(TableElementStatic),
  BaseTableRowPlugin.withComponent(TableRowElementStatic),
  BaseTableCellPlugin.withComponent(TableCellElementStatic),
  BaseTableCellHeaderPlugin.withComponent(TableCellHeaderElementStatic),
]

export function NotionView({ value }: { value: Value }) {
  const editor = useMemo(() => createStaticEditor({ plugins, value }), [value])
  return <EditorStatic editor={editor} className='px-2' />
}