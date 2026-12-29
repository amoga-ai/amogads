// MessageList.tsx: The chat's message list: prompt suggestions when empty, each message, and the "thinking" indicator.
import { Bot } from 'lucide-react'
import { Message, AgentToolResult, FileArtifact } from '../types'
import { ChatMessage } from './ChatMessage'
import { PromptSuggestions } from './PromptSuggestions'

interface MessageListProps {
  messages: Message[]
  loading: boolean
  tool: string
  onImageClick: (url: string) => void
  onSelectPrompt: (prompt: string, tool: string) => void
  onOpenPreview?: () => void
  onAnswer?: (requestId: string, optionId: string, label: string) => void
  onOpenArtifact?: (tool: AgentToolResult) => void
  onOpenFile?: (file: FileArtifact) => void
  onNewChat?: () => void
  messagesEndRef: React.RefObject<HTMLDivElement | null>
}

export function MessageList({
  messages,
  loading,
  tool,
  onImageClick,
  onSelectPrompt,
  onOpenPreview,
  onAnswer,
  onOpenArtifact,
  onOpenFile,
  onNewChat,
  messagesEndRef,
}: MessageListProps) {
  // Empty State - show Prompt Suggestions
  if (messages.length === 0) {
    return (
      <PromptSuggestions
        onSelect={onSelectPrompt}
        currentTool={tool}
      />
    )
  }

  // Find the index of the last assistant message that succeeded in rendering UI
  // which will have a specific text indicating success
  const lastUiMsgIndex = [...messages]
    .reverse()
    .findIndex(
      (msg) =>
        msg.role === 'assistant' &&
        msg.content.includes('UI generated successfully!')
    )

  // Convert back to absolute index in the original array
  const showPreviewBtnIndex = lastUiMsgIndex !== -1
    ? messages.length - 1 - lastUiMsgIndex
    : -1

  return (
    <div className='mx-auto max-w-4xl space-y-3.5 py-3'>
      {messages.map((message, index) => (
        <ChatMessage
          key={index}
          message={message}
          onImageClick={onImageClick}
          onOpenPreview={onOpenPreview}
          onAnswer={onAnswer}
          onOpenArtifact={onOpenArtifact}
          onOpenFile={onOpenFile}
          onNewChat={onNewChat}
          onSend={(text) => onSelectPrompt(text, 'chat')}
          showPreviewBtn={index === showPreviewBtnIndex}
        />
      ))}

      {/* Loading state: same header row as messages (avatar + name), thinking dots below */}
      {loading && (
        <div className='flex w-full flex-col gap-1.5' role='status' aria-live='polite'>
          <div className='flex w-full items-center gap-2'>
            <div className='flex-shrink-0 flex items-center justify-center w-7 h-7 rounded-full border border-indigo-100 dark:border-indigo-900/30 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 shadow-sm'>
              <Bot className='w-3.5 h-3.5' />
            </div>
            <span className='text-xs font-bold text-muted-foreground/80'>AI Assistant</span>
          </div>
          <div className='px-1 py-0.5 text-muted-foreground flex items-center gap-2'>
            <div className='flex gap-1.5 items-center' aria-hidden='true'>
              <span className='w-1.5 h-1.5 bg-primary/70 rounded-full animate-bounce motion-reduce:animate-none' style={{ animationDelay: '0ms' }}></span>
              <span className='w-1.5 h-1.5 bg-primary/70 rounded-full animate-bounce motion-reduce:animate-none' style={{ animationDelay: '150ms' }}></span>
              <span className='w-1.5 h-1.5 bg-primary/70 rounded-full animate-bounce motion-reduce:animate-none' style={{ animationDelay: '300ms' }}></span>
            </div>
            <span className='text-xs font-medium'>
              {tool === 'web-search'
                ? 'Searching the web...'
                : tool === 'ui-render'
                  ? 'Generating UI components...'
                  : 'Thinking...'}
            </span>
          </div>
        </div>
      )}

      <div ref={messagesEndRef} className='h-1' />
    </div>
  )
}