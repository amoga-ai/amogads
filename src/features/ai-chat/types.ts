import type { PdfToDocData } from '@/server/workflows/pdf-to-doc/files'

export type FileArtifact = { url: string; name: string }

export type AgentApproval = {
  requestId: string
  prompt: string
  purpose?: string
  options: { id: string; label: string }[]
  input?: string
  answered?: boolean
}

export type AgentToolResult = {
  id: string
  name: string
  state: 'running' | 'done' | 'error'
  input?: unknown
  output?: unknown
  error?: string
}

export type Message = {
  role: 'user' | 'assistant'
  content: string
  sources?: {
    title: string
    url: string
  }[]
  images?: string[]
  approval?: AgentApproval
  tools?: AgentToolResult[]
  pdfToDoc?: PdfToDocData
}

export interface SpeechRecognitionEvent {
  resultIndex: number
  results: SpeechRecognitionResultList
}

export interface SpeechRecognitionErrorEvent {
  error: string
}

export interface SpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition
    webkitSpeechRecognition: new () => SpeechRecognition
  }
}
