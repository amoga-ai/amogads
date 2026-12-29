export type FileArtifact = { url: string; name: string }

// One agent card in a message (the data part's type, e.g. "data-pdf-to-doc", and its data)
export type AgentCardPart = { type: string; data: unknown }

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

export type WorkspaceLink = { tabId: string; title: string; kind: 'tool' | 'chart' | 'view' }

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
  cards?: AgentCardPart[]
  createdAt?: number
  id?: string
  links?: WorkspaceLink[]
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

// Message time: the stored metadata.createdAt if present, else the first time this page saw the message
const firstSeen = new Map<string, number>()
export function messageTime(id: string, metadata?: unknown): number {
  const stored = (metadata as { createdAt?: unknown } | undefined)?.createdAt
  if (typeof stored === 'number' || typeof stored === 'string') {
    const t = new Date(stored).getTime()
    if (!Number.isNaN(t)) return t
  }
  let t = firstSeen.get(id)
  if (t === undefined) {
    t = Date.now()
    firstSeen.set(id, t)
  }
  return t
}
