'use client'
// AgentAiChat: one agent's own chat page (/<agent>), inside the app layout, without the agent selector.
// Kept separate from the general AI Chat on purpose (AI Chat stays for experiments); reuses its display components.
import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { useChat } from '@ai-sdk/react'
import { toast } from 'sonner'
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithApprovalResponses, type UIMessage } from 'ai'
import { WorkflowChatTransport } from '@ai-sdk/workflow/client'
import { MoreHorizontal, Pencil, Share2, Trash2 } from 'lucide-react'
import { Button } from '@/design-system/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/design-system/components/ui/dropdown-menu'
import { SidebarTrigger } from '@/design-system/components/ui/sidebar'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/design-system/components/ui/resizable'
import { Main } from '@/components/layout/main'
import { FileUploadProgress } from '@/features/Message/components/chat/file-upload-progress'
import { AGENT_CARDS } from '@/agents/cards'
import type { ChatAgent } from '@/agents/chat-agents'
import { AgentModelPicker, useModelChoice } from '@/features/ai-chat/components/AgentModelPicker'
import { welcomeText } from '@/agents/chat-agents'
import { useSession } from 'next-auth/react'
import { FollowUpButtons, useAgentViews } from '@/features/ai-chat/agent-views'
import { AGENT_CHANNEL_HEADER } from '@/agents/types'
import { MessageInput } from '@/features/ai-chat/components/MessageInput'
import { MessageList } from '@/features/ai-chat/components/MessageList'
import { ArtifactPanel, WorkspaceLinkProvider, routeToWorkspace, toolTitle, useWorkspace } from '@/features/ai-chat/components/ArtifactPanel'
import type {
    AgentApproval,
    AgentToolResult,
    FileArtifact,
    Message,
    SpeechRecognition,
    SpeechRecognitionEvent,
    SpeechRecognitionErrorEvent,
} from '@/features/ai-chat/types'
// Message time helper (a function, so not a type-only import)
import { messageTime } from '@/features/ai-chat/types'
import { clientClockHeaders } from '@/lib/utils'

// Adds the "link" channel header to every request this page makes to the agent (send, resume, upload)
const linkFetch: typeof fetch = (input, init) => {
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
    headers.set(AGENT_CHANNEL_HEADER, 'link')
    return fetch(input, { ...init, headers })
}

// The transport's default resume URL is <api>/<runId>/stream; agents from src/agents resume at /api/agents/:id/runs/:runId/stream.
// The transport adds ?startIndex=N itself, so it is not added here.
function toRunStreamUrl(url: string) {
    const match = /^(.*)\/chat\/([^/?#]+)\/stream$/.exec(url)
    return match ? `${match[1]}/runs/${match[2]}/stream` : url
}

// The file's extension in lower case, e.g. ".pdf" ('' if none)
function extensionOf(name: string) {
    const dot = name.lastIndexOf('.')
    return dot > 0 ? name.slice(dot).toLowerCase() : ''
}

// Size limit for messages, e.g. "20 MB"
function formatMb(bytes: number) {
    return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} MB`
}

// A spec-shaped object: { root: string, elements: object }
function isSpec(value: unknown): value is { root: string; elements: Record<string, unknown> } {
    if (!value || typeof value !== 'object') return false
    const v = value as { root?: unknown; elements?: unknown }
    return typeof v.root === 'string' && !!v.elements && typeof v.elements === 'object'
}

// Desktop widths (lg, 1024px+): chat and workspace side by side with a resize bar; below that, one at a time
const DESKTOP_QUERY = '(min-width: 1024px)'
function useIsDesktop() {
    const [desktop, setDesktop] = useState(false)
    useEffect(() => {
        const media = window.matchMedia(DESKTOP_QUERY)
        const update = () => setDesktop(media.matches)
        update()
        media.addEventListener('change', update)
        return () => media.removeEventListener('change', update)
    }, [])
    return desktop
}

// The workspace's width in % (desktop), remembered in this browser; each side keeps at least 30%
const WORKSPACE_SIZE_KEY = 'amoga.chat.workspaceSize'
const MIN_PANE_PERCENT = 30
function readWorkspaceSize(): number {
    try {
        const saved = Number(window.localStorage.getItem(WORKSPACE_SIZE_KEY))
        return saved >= MIN_PANE_PERCENT && saved <= 100 - MIN_PANE_PERCENT ? saved : 50
    } catch {
        return 50
    }
}

// Chat top bar (same height as the workspace tab bar, so both sit in one row): the sidebar menu button on phones,
// the agent's name, and the chat's ⋯ menu. Share, Rename and Delete are UI only for now.
function ChatTopBar({ title, className = '' }: { title: string; className?: string }) {
    const soon = (action: string) => () => toast.info(`${action} is coming soon.`)
    return (
        <div className={`h-11 shrink-0 items-center gap-2 border-b border-border bg-background px-3 sm:px-4 ${className}`}>
            <SidebarTrigger className='-ml-1 size-8 md:hidden' />
            <h1 className='min-w-0 flex-1 truncate text-sm font-semibold sm:text-base'>{title}</h1>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant='ghost' size='icon' className='size-8' aria-label='Chat options' title='Chat options'>
                        <MoreHorizontal className='size-4' />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-40'>
                    <DropdownMenuItem onSelect={soon('Share')}>
                        <Share2 className='size-4' />
                        Share
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={soon('Rename')}>
                        <Pencil className='size-4' />
                        Rename
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={soon('Delete')} className='text-destructive focus:text-destructive'>
                        <Trash2 className='size-4' />
                        Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    )
}

// Turns a useChat message into the Message shape MessageList shows, with the agent's question, tool results and PDF card.
function toMessage(m: UIMessage, answered: boolean): Message {
    const content = m.parts
        .filter((p) => p.type === 'text')
        .map((p) => (p as { text: string }).text)
        .join('\n\n')
        // Some models leak their thinking tags into the answer; never show them
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/<\/?think>/gi, '')
        // Some models write HTML line breaks; show them as real line breaks
        .replace(/<br\s*\/?>/gi, '\n')
        .trim()
    const approvalPart = m.parts.find((p) => p.type === 'data-approval') as { data: AgentApproval } | undefined
    // Agent cards (e.g. the PDF to Doc card); the workflow updates each card part as its flow moves on
    const cards = m.parts
        .filter((p) => p.type in AGENT_CARDS)
        .map((p) => ({ type: p.type, data: (p as { data: unknown }).data }))
    // render_ui cards: live preview while the AI writes the chart, then the server-checked spec; failed checks are hidden
    const aiUiCards = m.parts
        .filter((p) => p.type === 'tool-render_ui' || (p.type === 'dynamic-tool' && (p as { toolName?: string }).toolName === 'render_ui'))
        .map((p) => p as { state: string; input?: { spec?: unknown }; output?: { ok?: unknown; spec?: unknown } })
        .flatMap((p): { type: string; data: unknown }[] => {
            if (p.state === 'output-available') {
                return p.output?.ok === true && isSpec(p.output.spec) ? [{ type: 'data-ai-ui', data: { spec: p.output.spec } }] : []
            }
            // still being written or checked: partial spec (skeleton until something is drawable)
            if (p.state === 'input-streaming' || p.state === 'input-available') {
                return [{ type: 'data-ai-ui', data: { spec: p.input?.spec, streaming: true } }]
            }
            return []
        })
    const allCards = [...cards, ...aiUiCards]
    const toolParts = m.parts
        .filter((p) => p.type === 'dynamic-tool' || p.type.startsWith('tool-'))
        .map((p) => p as { type: string; toolName?: string; toolCallId: string; state: string; input?: unknown; output?: unknown; errorText?: string; approval?: { id: string } })
        .map((p) => ({ ...p, toolName: p.toolName ?? p.type.slice(5) }))
        .filter((p) => !/^eve_/.test(p.toolName) && p.toolName !== 'render_ui' && p.toolName !== 'load_skill' && p.toolName !== 'suggest_followups')
    const tools: AgentToolResult[] = toolParts.map((p) => ({
        id: p.toolCallId,
        name: p.toolName,
        state: p.state === 'output-available' ? 'done' : p.state === 'output-error' || p.state === 'output-denied' ? 'error' : 'running',
        input: p.input,
        output: p.output,
        error: p.state === 'output-denied' ? 'Not approved' : p.errorText,
    }))
    const pending = toolParts.find((p) => p.state === 'approval-requested' && p.approval)
    const toolApproval: AgentApproval | undefined = pending
        ? {
            requestId: pending.approval!.id,
            prompt: `Approve ${pending.toolName.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()}?`,
            options: [
                { id: 'approve', label: 'Approve' },
                { id: 'deny', label: 'Deny' },
            ],
            answered: false,
        }
        : undefined
    return {
        id: m.id,
        role: m.role === 'user' ? 'user' : 'assistant',
        content,
        approval: approvalPart ? { ...approvalPart.data, answered } : toolApproval,
        tools: tools.length ? tools : undefined,
        cards: allCards.length ? allCards : undefined,
        createdAt: messageTime(m.id, m.metadata),
    }
}

export function AgentAiChat({ agent }: { agent: ChatAgent }) {
    const [chatKey, setChatKey] = useState(() => Date.now())
    const [input, setInput] = useState('')
    const [showModelDropdown, setShowModelDropdown] = useState(false)
    const [showToolsDropdown, setShowToolsDropdown] = useState(false)
    const [showHistory, setShowHistory] = useState(false)
    const [isListening, setIsListening] = useState(false)
    const [isSpeechSupported, setIsSpeechSupported] = useState(true)
    // Workspace tabs on the right (agent.json ui.workspace.maxTabs)
    const workspace = useWorkspace(agent.workspace?.maxTabs)
    const { open: openTab, closeAll: closeTabs, sync: syncTabs } = workspace
    const [activeMobileTab, setActiveMobileTab] = useState<'chat' | 'artifact'>('chat')
    // A new workspace tab opened while a phone shows the chat: dot on the Artifact tab until it is opened
    const [workspaceHasNew, setWorkspaceHasNew] = useState(false)
    const [upload, setUpload] = useState<{ name: string; size: number; progress: number } | null>(null)
    const uploadRef = useRef<XMLHttpRequest | null>(null)
    const recognitionRef = useRef<SpeechRecognition | null>(null)
    const inputRef = useRef<HTMLTextAreaElement>(null)
    const accumulatedTranscriptRef = useRef<string>('')
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const messagesScrollRef = useRef<HTMLDivElement>(null)

    // Changes whenever the message pane is mounted again (layout switch, expand/restore), so measuring and scrolling restart
    const [paneKey, setPaneKey] = useState(0)
    // Width of the message pane's scrollbar (0 on phones), so the input area's right edge lines up with the cards
    const [scrollbarWidth, setScrollbarWidth] = useState(0)
    useEffect(() => {
        const pane = messagesScrollRef.current
        if (!pane || typeof ResizeObserver === 'undefined') return
        const update = () => setScrollbarWidth(pane.offsetWidth - pane.clientWidth)
        update()
        const observer = new ResizeObserver(update)
        observer.observe(pane)
        return () => observer.disconnect()
    }, [paneKey])

    // Desktop layout; the workspace width is saved after each resize (and read once each time the workspace opens)
    const isDesktop = useIsDesktop()
    const saveWorkspaceSize = useCallback((layout: Record<string, number>) => {
        const size = layout.workspace
        if (typeof size !== 'number' || layout.chat === undefined) return
        try {
            window.localStorage.setItem(WORKSPACE_SIZE_KEY, String(Math.round(size)))
        } catch {
            // storage unavailable (private mode): the width just isn't remembered
        }
    }, [])

    const takesFile = agent.input === 'file'
    const hasArtifact = workspace.tabs.length > 0

    // Marks the Artifact tab (phones) when the workspace focuses a new tab while the chat is showing
    const lastActiveTab = useRef<string | null>(null)
    useEffect(() => {
        const id = workspace.active?.id ?? null
        if (activeMobileTab === 'artifact') setWorkspaceHasNew(false)
        else if (id && id !== lastActiveTab.current) setWorkspaceHasNew(true)
        if (!id) setWorkspaceHasNew(false)
        lastActiveTab.current = id
    }, [workspace.active?.id, activeMobileTab])

    // A new chat id (and so a new agent session) for each "New chat".
    const chatId = `${agent.id}-${chatKey}`
    // The model for this chat (agent.json ai.models); sent with every request, fixed after the first message
    const modelChoice = useModelChoice(agent, chatKey)
    const transport = useMemo(
        () =>
            agent.type === 'workflow' && agent.api
                ? new WorkflowChatTransport({
                    api: agent.api,
                    fetch: linkFetch,
                    maxConsecutiveErrors: 5,
                    prepareReconnectToStreamRequest: agent.internal ? ({ api }) => ({ api: toRunStreamUrl(api) }) : undefined,
                    // Every request carries this chat's model choice (the server accepts only the agent's models) and the device clock
                    prepareSendMessagesRequest: ({ messages, body, headers }) => ({
                        body: { messages, ...body, model: modelChoice.ref.current ?? undefined },
                        headers: { ...Object.fromEntries(new Headers(headers as HeadersInit | undefined)), ...clientClockHeaders() },
                    }),
                })
                : new DefaultChatTransport({ api: `/api/agents/${agent.id}/agui`, fetch: linkFetch, headers: clientClockHeaders }),
        [agent, modelChoice.ref]
    )
    const { messages, sendMessage, setMessages, addToolApprovalResponse, status, error } = useChat({
        id: chatId,
        transport,
        sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
    })
    const busy = status === 'submitted' || status === 'streaming'

    // The agent's latest open question that expects a typed answer (no buttons).
    const pendingTextQuestion = useMemo(() => {
        const last = messages[messages.length - 1]
        if (last?.role !== 'assistant') return undefined
        const part = last.parts.find((p) => p.type === 'data-approval') as { data: AgentApproval } | undefined
        return part && !part.data.options?.length ? part.data.requestId : undefined
    }, [messages])

    // A card waiting for a button click can say what the input box should show meanwhile
    const inputHint = useMemo(() => {
        const last = messages[messages.length - 1]
        if (last?.role !== 'assistant') return null
        const cards = last.parts.filter((p) => p.type in AGENT_CARDS)
        const hint = (cards[cards.length - 1] as { data?: { state?: { inputHint?: unknown } } } | undefined)?.data?.state?.inputHint
        return typeof hint === 'string' && hint ? hint : null
    }, [messages])

    // The file this chat is about: only the latest card counts, and only once it says "Ready to chat"
    const chatDocument = useMemo(() => {
        for (let i = messages.length - 1; i >= 0; i--) {
            const cards = messages[i].parts.filter((p) => p.type in AGENT_CARDS)
            if (!cards.length) continue
            const state = (cards[cards.length - 1] as { data?: { state?: { stage?: string; documentKey?: string } } }).data?.state
            return state?.stage === 'chat-ready' && state.documentKey ? { key: state.documentKey } : null
        }
        return null
    }, [messages])

    // Close dropdowns when clicking outside.
    useEffect(() => {
        const handleClickOutside = () => {
            if (showModelDropdown) setShowModelDropdown(false)
            if (showToolsDropdown) setShowToolsDropdown(false)
        }
        document.addEventListener('click', handleClickOutside)
        return () => document.removeEventListener('click', handleClickOutside)
    }, [showModelDropdown, showToolsDropdown])

    // Cancels an unfinished upload if the user leaves the page.
    useEffect(() => () => uploadRef.current?.abort(), [])

    // Sends the typed text; if the agent asked a typed question, it goes as the answer. File agents only take files.
    const send = useCallback(
        (text?: string) => {
            if (takesFile && !chatDocument) return void toast.info(agent.placeholder ?? 'Attach a file with the paperclip to start.')
            const toSend = (text ?? input).trim()
            if (!toSend || busy) return
            sendMessage(
                { text: toSend },
                chatDocument
                    ? { body: { document: chatDocument } }
                    : pendingTextQuestion
                        ? { body: { approval: { requestId: pendingTextQuestion, text: toSend } } }
                        : undefined
            )
            setInput('')
        },
        [takesFile, chatDocument, agent, input, busy, sendMessage, pendingTextQuestion]
    )

    // Start message and follow-up buttons (views: MCP data in design-system templates, no AI; prompts: AI)
    const views = useAgentViews({
        agentId: agent.id,
        startView: agent.startView,
        chatKey,
        messages,
        setMessages,
        busy,
        send,
        fetchImpl: linkFetch,
        motion: agent.motion,
    })

    // The logged-in user's name, for the welcome line (falls back to the email's first part)
    const { data: session } = useSession()
    const userName = session?.user?.name ?? session?.user?.email?.split('@')[0] ?? null

    // Welcome line (with the start view's cards) first, then the conversation; a question counts as answered once a later user message exists.
    const shownMessages = useMemo<Message[]>(() => {
        const lastUserIndex = messages.map((m) => m.role).lastIndexOf('user')
        const list: Message[] = [
            { id: 'welcome', role: 'assistant', content: welcomeText(agent, userName), cards: views.startCards ?? undefined, createdAt: chatKey },
            ...messages.map((m, i) => toMessage(m, i < lastUserIndex)),
        ]
        if (error) list.push({ role: 'assistant', content: `⚠️ ${error.message}` })
        return list
    }, [messages, agent, userName, views.startCards, error, chatKey])

    // Results this agent sends to the workspace (agent.json ui.workspace): link cards in chat, tabs on the right
    const routed = useMemo(() => routeToWorkspace(shownMessages, agent.workspace), [shownMessages, agent.workspace])
    const autoOpen = agent.workspace?.autoOpen ?? true
    // New and updated results reach their tabs (new ones open only with autoOpen; tabs the user closed stay closed);
    // while the AI is answering, a rejected chart's tab waits for its retry instead of closing
    useEffect(() => {
        syncTabs(routed.tabs, autoOpen, busy)
    }, [routed.tabs, autoOpen, busy, syncTabs])

    // Auto-scroll only the chat message pane.
    useEffect(() => {
        const messagePane = messagesScrollRef.current
        if (!messagePane) return
        requestAnimationFrame(() => {
            messagePane.scrollTo({ top: messagePane.scrollHeight, behavior: 'smooth' })
        })
    }, [shownMessages, paneKey])

    // Uploads a file straight to storage with a signed link from the agent's server, then starts the agent's run.
    // Type and size are checked here only for quick feedback; the server checks them again.
    const uploadFile = useCallback(
        async (file: File) => {
            if (busy || uploadRef.current) return
            const accept = agent.accept ?? []
            const maxBytes = agent.maxFileBytes ?? 0
            if (!accept.includes(extensionOf(file.name))) return void toast.error(`Please upload a ${accept.join(' or ')} file.`)
            if (file.size === 0 || file.size > maxBytes) return void toast.error(`The file must be smaller than ${formatMb(maxBytes)}.`)

            setUpload({ name: file.name, size: file.size, progress: 0 })
            try {
                const res = await linkFetch(`/api/agents/${encodeURIComponent(agent.id)}/uploads`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ fileName: file.name, size: file.size, contentType: file.type || undefined }),
                })
                const data = (await res.json().catch(() => ({}))) as { key?: string; uploadUrl?: string; contentType?: string; error?: string }
                if (!res.ok || !data.key || !data.uploadUrl || !data.contentType) throw new Error(data.error || 'Could not prepare the upload.')
                const contentType = data.contentType

                await new Promise<void>((resolve, reject) => {
                    const xhr = new XMLHttpRequest()
                    uploadRef.current = xhr
                    xhr.open('PUT', data.uploadUrl!)
                    xhr.setRequestHeader('Content-Type', contentType)
                    xhr.timeout = 5 * 60_000
                    xhr.upload.onprogress = (e) => {
                        if (e.lengthComputable) setUpload((u) => u && { ...u, progress: (e.loaded / e.total) * 100 })
                    }
                    xhr.onload = () =>
                        xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status}). Please try again.`))
                    xhr.onerror = () => reject(new Error('Upload failed. Check your connection and try again.'))
                    xhr.ontimeout = () => reject(new Error('Upload timed out. Please try again.'))
                    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'))
                    xhr.send(file)
                })

                setUpload((u) => u && { ...u, progress: 100 })
                const url = `/api/files?key=${encodeURIComponent(data.key)}&name=${encodeURIComponent(file.name)}`
                // Shows the uploaded file as a workspace tab while the agent works (agent.json ui.workspace.files + autoOpen);
                // on phones the chat stays in view and the Artifact tab gets a dot
                if ((agent.workspace?.files ?? 'panel') === 'panel' && (agent.workspace?.autoOpen ?? true)) {
                    const fileUrl = new URL(url, window.location.origin).toString()
                    const uploaded: FileArtifact = { name: file.name, url: fileUrl }
                    openTab({ id: fileUrl, kind: 'file', title: file.name, file: uploaded })
                }
                void sendMessage({
                    text: `Uploaded ${file.name}`,
                    files: [{ type: 'file', mediaType: contentType, filename: file.name, url }],
                })
            } catch (err) {
                if ((err as Error).name !== 'AbortError') toast.error((err as Error).message || 'Upload failed. Please try again.')
            } finally {
                uploadRef.current = null
                setUpload(null)
            }
        },
        [busy, agent, sendMessage, openTab]
    )

    // Answers an agent question with one of its buttons.
    const answer = useCallback(
        (requestId: string, optionId: string, label: string) => {
            if (busy) return
            if (agent.type === 'workflow') {
                addToolApprovalResponse({ id: requestId, approved: optionId === 'approve' })
                return
            }
            sendMessage({ text: label }, { body: { approval: { requestId, optionId } } })
        },
        [busy, agent, addToolApprovalResponse, sendMessage]
    )

    // Opens a tool result as a workspace tab (and the Artifact tab on mobile)
    const openArtifact = useCallback(
        (tool: AgentToolResult) => {
            openTab({ id: tool.id, kind: 'tool', title: toolTitle(tool.name), tool })
            setActiveMobileTab('artifact')
        },
        [openTab]
    )

    // Opens a PDF or Word file as a workspace tab; an absolute URL so the viewer fetches it with the login cookie
    const openFile = useCallback(
        (file: FileArtifact) => {
            const url = new URL(file.url, window.location.origin).toString()
            openTab({ id: url, kind: 'file', title: file.name, file: { ...file, url } })
            setActiveMobileTab('artifact')
        },
        [openTab]
    )

    // A link card in chat: opens (or reopens) its tab, and the Artifact tab on mobile
    const openLinkedTab = useCallback(
        (tabId: string) => {
            const tab = routed.tabs.find((t) => t.id === tabId)
            if (!tab) return
            openTab(tab)
            setActiveMobileTab('artifact')
        },
        [routed.tabs, openTab]
    )

    // Closes the whole workspace and returns to the chat
    const closeArtifact = useCallback(() => {
        closeTabs()
        setActiveMobileTab('chat')
    }, [closeTabs])

    // Starts a new chat session, stops any upload and closes the workspace.
    const resetChat = useCallback(() => {
        uploadRef.current?.abort()
        setChatKey(Date.now())
        closeArtifact()
    }, [closeArtifact])

    // Initialize speech recognition safely.
    useEffect(() => {
        try {
            const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition
            if (!SpeechRecognitionCtor) {
                setIsSpeechSupported(false)
                return
            }
            const recognition = new SpeechRecognitionCtor()
            recognition.continuous = true
            recognition.interimResults = true
            recognition.lang = 'en-US'
            recognition.onresult = (event: SpeechRecognitionEvent) => {
                let interimTranscript = ''
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const transcript = event.results[i][0].transcript
                    if (event.results[i].isFinal) accumulatedTranscriptRef.current += transcript + ' '
                    else interimTranscript += transcript
                }
                const displayText = (accumulatedTranscriptRef.current + interimTranscript).trim()
                if (displayText) setInput(displayText)
            }
            recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
                console.error('Speech recognition error:', event.error)
                setIsListening(false)
                if (event.error === 'not-allowed') alert('Please allow microphone access to use voice input')
            }
            recognition.onend = () => setIsListening(false)
            recognitionRef.current = recognition
        } catch (err) {
            console.error('Failed to initialize speech recognition:', err)
            setIsSpeechSupported(false)
        }
        return () => {
            if (recognitionRef.current) recognitionRef.current.abort()
        }
    }, [])

    const toggleVoiceInput = () => {
        if (!isSpeechSupported) {
            alert('Speech recognition is not supported in your browser.')
            return
        }
        if (isListening) {
            recognitionRef.current?.stop()
            accumulatedTranscriptRef.current = ''
            setIsListening(false)
            setTimeout(() => inputRef.current?.focus(), 100)
        } else {
            try {
                accumulatedTranscriptRef.current = ''
                setInput('')
                recognitionRef.current?.start()
                setIsListening(true)
            } catch (err) {
                console.error('Failed to start speech recognition:', err)
                alert('Failed to start voice input. Please try again.')
            }
        }
    }

    // The workspace's starting width: read once when it opens and kept fixed while open (a changing default would loop the layout)
    const workspaceDefaultSize = useMemo(() => `${hasArtifact ? readWorkspaceSize() : 50}%`, [hasArtifact])

    // Desktop: the chat is hidden only while the workspace is expanded; phones show the chat or the workspace
    const showChat = isDesktop ? !(hasArtifact && workspace.expanded) : !hasArtifact || activeMobileTab === 'chat'

    // A new pane mount (desktop/phone switch, expand/restore) restarts scrollbar measuring and auto-scroll
    useEffect(() => {
        if (showChat) setPaneKey((k) => k + 1)
    }, [isDesktop, showChat])

    // The chat column: its own top bar on desktop, the messages, then the input
    const chatColumn = (
        <div className={`flex h-full min-h-0 flex-col ${hasArtifact ? 'w-full' : 'mx-auto w-full max-w-3xl'}`}>
            {/* Desktop: the chat column's own top bar, level with the workspace tab bar */}
            {isDesktop && <ChatTopBar title={agent.name} className='flex' />}
            <div ref={messagesScrollRef} className='flex-1 min-h-0 overflow-y-auto px-3 py-4 sm:px-4'>
                {/* Link cards inside messages open their workspace tab */}
                <WorkspaceLinkProvider value={openLinkedTab}>
                    <MessageList
                        messages={routed.messages}
                        loading={status === 'submitted' || views.loading}
                        tool='chat'
                        onImageClick={() => { }}
                        onSelectPrompt={(prompt) => send(prompt)}
                        onAnswer={answer}
                        onOpenArtifact={openArtifact}
                        onOpenFile={openFile}
                        onNewChat={resetChat}
                        messagesEndRef={messagesEndRef}
                    />
                </WorkspaceLinkProvider>
                {/* Follow-up buttons under the latest answer */}
                <FollowUpButtons items={views.followUps} disabled={views.viewBusy} onPick={(f) => void views.runFollowUp(f)} />
            </div>

            {/* Input area: no divider line, same side margin as the messages */}
            <div className='px-3 pb-3 pt-1 sm:px-4 sm:pb-4 bg-background' style={{ marginRight: scrollbarWidth }}>
                {upload && (
                    <div className='mx-auto w-full max-w-4xl px-3 pb-2 sm:px-4'>
                        <FileUploadProgress
                            fileName={upload.name}
                            fileSize={upload.size}
                            progress={upload.progress}
                            status={upload.progress >= 100 ? 'completed' : 'uploading'}
                            onCancel={() => uploadRef.current?.abort()}
                        />
                    </div>
                )}
                {/* No setAgentId: MessageInput hides the agent selector on agent pages */}
                <MessageInput
                    input={input}
                    setInput={setInput}
                    loading={busy}
                    model=''
                    setModel={() => { }}
                    api='openrouter'
                    setApi={() => { }}
                    tool='chat'
                    setTool={() => { }}
                    isListening={isListening}
                    isSpeechSupported={isSpeechSupported}
                    showModelDropdown={showModelDropdown}
                    setShowModelDropdown={setShowModelDropdown}
                    showToolsDropdown={showToolsDropdown}
                    setShowToolsDropdown={setShowToolsDropdown}
                    showHistory={showHistory}
                    setShowHistory={setShowHistory}
                    onSend={() => send()}
                    onVoiceToggle={toggleVoiceInput}
                    onHistorySelect={() => setShowHistory(false)}
                    onFileSelect={takesFile ? uploadFile : undefined}
                    accept={takesFile ? agent.accept?.join(',') : undefined}
                    onClearSources={() => { }}
                    onNewChat={resetChat}
                    inputRef={inputRef}
                    agentId={agent.id}
                    hideSelectors
                    leftControls={
                        <AgentModelPicker
                            models={agent.models ?? []}
                            value={modelChoice.choice}
                            onChange={modelChoice.setChoice}
                            locked={messages.length > 0}
                        />
                    }
                    placeholder={
                        busy
                            ? inputHint ?? (takesFile ? 'Working on your file…' : 'Thinking...')
                            : chatDocument
                                ? 'Ask a question about the file…'
                                : pendingTextQuestion
                                    ? 'Type your answer...'
                                    : agent.placeholder ?? (takesFile ? 'Attach a file with the paperclip' : `Message ${agent.name}...`)
                    }
                />
            </div>
        </div>
    )

    const workspacePanel = <ArtifactPanel workspace={workspace} onOpenFile={openFile} onClose={closeArtifact} />

    return (
        <>
            {/* No page-wide header: the chat and the workspace each have their own top bar, in one row */}
            <Main fixed className='p-0'>
                {isDesktop ? (
                    // Desktop: chat and workspace side by side; drag the bar (or use the arrow keys) to resize, double-click to reset
                    <ResizablePanelGroup direction='horizontal' className='min-h-0 flex-1' onLayoutChanged={saveWorkspaceSize}>
                        {showChat && (
                            <ResizablePanel id='chat' minSize={`${MIN_PANE_PERCENT}%`} className='flex min-h-0 flex-col'>
                                {chatColumn}
                            </ResizablePanel>
                        )}
                        {showChat && hasArtifact && <ResizableHandle withHandle aria-label='Resize chat and workspace' />}
                        {hasArtifact && (
                            <ResizablePanel
                                id='workspace'
                                defaultSize={workspaceDefaultSize}
                                minSize={`${MIN_PANE_PERCENT}%`}
                                className='flex min-h-0 flex-col'
                            >
                                {workspacePanel}
                            </ResizablePanel>
                        )}
                    </ResizablePanelGroup>
                ) : (
                    // Phones and tablets: one top bar, Chat | Artifact tabs, then one side at a time
                    <div className='flex min-h-0 flex-1 w-full flex-col overflow-hidden'>
                        <ChatTopBar title={agent.name} className='flex' />
                        {hasArtifact && (
                            <div className='flex border-b border-border bg-background justify-around p-1.5 shrink-0 z-10'>
                                {(['chat', 'artifact'] as const).map((tab) => (
                                    <button
                                        key={tab}
                                        onClick={() => setActiveMobileTab(tab)}
                                        className={`flex-1 py-2 text-center text-xs font-bold rounded-xl transition-all duration-200 capitalize ${activeMobileTab === tab
                                            ? 'bg-muted text-primary shadow-sm border border-border'
                                            : 'text-muted-foreground hover:text-foreground'
                                            }`}
                                    >
                                        {tab}
                                        {tab === 'artifact' && workspaceHasNew && (
                                            <span className='ml-1.5 inline-block size-1.5 rounded-full bg-primary align-middle' aria-label='New result' />
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}
                        <div className={`min-h-0 flex-1 ${showChat ? 'flex flex-col' : 'hidden'}`}>{chatColumn}</div>
                        {hasArtifact && (
                            <div className={`min-h-0 flex-1 flex-col ${activeMobileTab === 'artifact' ? 'flex' : 'hidden'}`}>{workspacePanel}</div>
                        )}
                    </div>
                )}
            </Main>
        </>
    )
}