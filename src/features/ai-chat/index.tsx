'use client'
import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithApprovalResponses, type UIMessage } from 'ai'
import { WorkflowChatTransport } from '@ai-sdk/workflow/client'
import { AppHeader } from '@/components/layout/app-header'
import { Main } from '@/components/layout/main'
import { MessageInput } from './components/MessageInput'
import { MessageList } from './components/MessageList'
import { ArtifactPanel } from './components/ArtifactPanel'
import {
  AgentApproval,
  AgentToolResult,
  Message,
  SpeechRecognition,
  SpeechRecognitionEvent,
  SpeechRecognitionErrorEvent,
} from './types'
import agents from '../../config/agents.json'

// Turns a useChat message into the Message shape the existing MessageList shows, with the agent's question and tool results.
function toMessage(m: UIMessage, answered: boolean): Message {
  const content = m.parts
    .filter((p) => p.type === 'text')
    .map((p) => (p as { text: string }).text)
    .join('')
  const approvalPart = m.parts.find((p) => p.type === 'data-approval') as { data: AgentApproval } | undefined
    const toolParts = m.parts
    .filter((p) => p.type === 'dynamic-tool' || p.type.startsWith('tool-'))
    .map((p) => p as { type: string; toolName?: string; toolCallId: string; state: string; input?: unknown; output?: unknown; errorText?: string; approval?: { id: string } })
    .map((p) => ({ ...p, toolName: p.toolName ?? p.type.slice(5) }))
    .filter((p) => !/^eve_/.test(p.toolName) && p.toolName !== 'render_ui')
  const tools: AgentToolResult[] = toolParts.map((p) => ({
    id: p.toolCallId,
    name: p.toolName,
    state: p.state === 'output-available' ? 'done' : p.state === 'output-error' || p.state === 'output-denied' ? 'error' : 'running',
    input: p.input,
    output: p.output,
    error: p.state === 'output-denied' ? 'Not approved' : p.errorText,
  }))
  // A workflow tool waiting for the user's approval (AI SDK needsApproval), shown with our Approve/Deny buttons.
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
    role: m.role === 'user' ? 'user' : 'assistant',
    content,
    approval: approvalPart ? { ...approvalPart.data, answered } : toolApproval,
    tools: tools.length ? tools : undefined,
  }
}

export function AiChat() {
  const [agentId, setAgentId] = useState(agents[0].id)
  const [chatKey, setChatKey] = useState(() => Date.now())
  const [input, setInput] = useState('')
  const [showModelDropdown, setShowModelDropdown] = useState(false)
  const [showToolsDropdown, setShowToolsDropdown] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [isSpeechSupported, setIsSpeechSupported] = useState(true)
  const [artifact, setArtifact] = useState<AgentToolResult | null>(null)
  const [activeMobileTab, setActiveMobileTab] = useState<'chat' | 'artifact'>('chat')
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const accumulatedTranscriptRef = useRef<string>('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesScrollRef = useRef<HTMLDivElement>(null)

  const agent = agents.find((a) => a.id === agentId) ?? agents[0]

  // A new chat id (and so a new agent session) for each agent and each "New chat".
  const chatId = `${agentId}-${chatKey}`
  const transport = useMemo(
    () =>
      agent.type === 'workflow' && agent.api
        ? new WorkflowChatTransport({ api: agent.api, maxConsecutiveErrors: 5 })
        : new DefaultChatTransport({ api: `/api/agents/${agentId}/agui` }),
    [agentId, agent]
  )
  const { messages, sendMessage, addToolApprovalResponse, status, error } = useChat({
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

  // Welcome line first, then the conversation; a question counts as answered once a later user message exists.
  const shownMessages = useMemo<Message[]>(() => {
    const lastUserIndex = messages.map((m) => m.role).lastIndexOf('user')
    const list: Message[] = [
      { role: 'assistant', content: agent.welcome },
      ...messages.map((m, i) => toMessage(m, i < lastUserIndex)),
    ]
    if (error) list.push({ role: 'assistant', content: `⚠️ ${error.message}` })
    return list
  }, [messages, agent.welcome, error])

  // Auto-scroll only the chat message pane.
  useEffect(() => {
    const messagePane = messagesScrollRef.current
    if (!messagePane) return
    requestAnimationFrame(() => {
      messagePane.scrollTo({ top: messagePane.scrollHeight, behavior: 'smooth' })
    })
  }, [shownMessages])

  // Close dropdowns when clicking outside.
  useEffect(() => {
    const handleClickOutside = () => {
      if (showModelDropdown) setShowModelDropdown(false)
      if (showToolsDropdown) setShowToolsDropdown(false)
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [showModelDropdown, showToolsDropdown])

  // Sends the typed text; if the agent asked a typed question, it goes as the answer.
  const send = useCallback(
    (text?: string) => {
      const toSend = (text ?? input).trim()
      if (!toSend || busy) return
      sendMessage(
        { text: toSend },
        pendingTextQuestion ? { body: { approval: { requestId: pendingTextQuestion, text: toSend } } } : undefined
      )
      setInput('')
    },
    [input, busy, sendMessage, pendingTextQuestion]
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

  // Opens an agent result in the artifact panel (and its tab on mobile).
  const openArtifact = useCallback((tool: AgentToolResult) => {
    setArtifact(tool)
    setActiveMobileTab('artifact')
  }, [])

  // Starts a new chat session and closes the artifact panel.
  const resetChat = () => {
    setChatKey(Date.now())
    setArtifact(null)
    setActiveMobileTab('chat')
  }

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

  return (
    <>
      <AppHeader title='AI Chat' />
      <Main fixed className='p-0'>
        <div className='flex min-h-0 flex-1 w-full overflow-hidden flex-col lg:flex-row'>
          {/* Mobile tabs: switch between the chat and the artifact */}
          {artifact && (
            <div className='flex lg:hidden border-b border-border bg-background justify-around p-1.5 shrink-0 z-10'>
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
                </button>
              ))}
            </div>
          )}

          {/* Left panel: chat messages and input */}
          <div
            className={`flex-col min-h-0 flex-1 lg:h-full transition-all duration-300 ${artifact ? 'w-full lg:w-1/2 lg:flex-none border-r border-border' : 'w-full max-w-3xl mx-auto'
              } ${artifact && activeMobileTab !== 'chat' ? 'hidden lg:flex' : 'flex'}`}>
            <div ref={messagesScrollRef} className='flex-1 min-h-0 overflow-y-auto px-4 py-4'>
              <MessageList
                messages={shownMessages}
                loading={status === 'submitted'}
                tool='chat'
                onImageClick={() => { }}
                onSelectPrompt={(prompt) => send(prompt)}
                onAnswer={answer}
                onOpenArtifact={openArtifact}
                messagesEndRef={messagesEndRef}
              />
            </div>

            <div className='p-4 border-t border-border bg-background'>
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
                onClearSources={() => { }}
                onNewChat={resetChat}
                inputRef={inputRef}
                agentId={agentId}
                setAgentId={(id) => {
                  setAgentId(id)
                  resetChat()
                }}
                placeholder={busy ? 'Thinking...' : pendingTextQuestion ? 'Type your answer...' : `Message ${agent.name}...`}
              />
            </div>
          </div>

          {/* Right panel: the artifact area */}
          {artifact && (
            <div
              className={`w-full lg:w-1/2 min-h-0 flex-1 lg:flex-none lg:h-full bg-muted/10 p-4 lg:p-6 border-t lg:border-t-0 border-border flex-col ${activeMobileTab !== 'artifact' ? 'hidden lg:flex' : 'flex'
                }`}
            >
              <ArtifactPanel
                tool={artifact}
                onClose={() => {
                  setArtifact(null)
                  setActiveMobileTab('chat')
                }}
              />
            </div>
          )}
        </div>
      </Main>
    </>
  )
}