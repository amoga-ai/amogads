// ChatMessage.tsx: One chat message: header row (avatar, name, time), tool result cards, AI charts, text, agent questions, agent cards and web sources.
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Bot, User, Sparkles } from 'lucide-react'
import { Message, AgentToolResult, FileArtifact } from '../types'
import { WebSearchUI } from './WebSearchUI'
import { AGENT_CARDS } from '@/agents/cards'
import { Button } from '@/design-system/components/ui/button'
import { PlaygroundRenderer } from '@/lib/render/renderer'
import { toolResultSpec } from '../json-render/tool-result-spec'
import { WorkspaceLinkCard } from './ArtifactPanel'

// Card type drawn above the answer text: AI charts appear first and the text fills in below them (no jump)
const ABOVE_TEXT_CARD = 'data-ai-ui'

// Header time: "2:14 AM" today, "Dec 28, 2:14 AM" on other days (user's locale)
function formatMessageTime(ms: number): string {
  const d = new Date(ms)
  const today = d.toDateString() === new Date().toDateString()
  return new Intl.DateTimeFormat(
    undefined,
    today ? { hour: 'numeric', minute: '2-digit' } : { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }
  ).format(d)
}

interface ChatMessageProps {
  message: Message
  onImageClick: (url: string) => void
  onOpenPreview?: () => void
  showPreviewBtn?: boolean
  onAnswer?: (requestId: string, optionId: string, label: string) => void
  onOpenArtifact?: (tool: AgentToolResult) => void
  onOpenFile?: (file: FileArtifact) => void
  onNewChat?: () => void
  onSend?: (text: string) => void
}

export function ChatMessage({
  message,
  onImageClick,
  onOpenPreview,
  showPreviewBtn = false,
  onAnswer,
  onOpenArtifact,
  onOpenFile,
  onNewChat,
  onSend
}: ChatMessageProps) {
  const isUser = message.role === 'user'

  // Agent cards with stable keys; split so AI charts render above the text and all other cards below it
  const cards = !isUser && onOpenFile ? (message.cards ?? []).map((part, i) => ({ part, key: `${part.type}-${i}` })) : []
  const renderCards = (aboveText: boolean) =>
    cards
      .filter(({ part }) => (part.type === ABOVE_TEXT_CARD) === aboveText)
      .map(({ part, key }) => {
        // Each agent card comes from the card list; unknown types are skipped
        const Card = AGENT_CARDS[part.type]
        return Card ? <Card key={key} data={part.data} onOpenFile={onOpenFile!} onNewChat={onNewChat} onSend={onSend} /> : null
      })

  return (
    // Telegram style on all screens: header row (avatar + name left, time right), message blocks below at full width
    <div className='flex w-full flex-col gap-1.5'>
      {/* Header row */}
      <div className='flex w-full items-center gap-2'>
        <div
          className={`flex-shrink-0 flex items-center justify-center w-7 h-7 rounded-full border shadow-sm ${isUser
            ? 'bg-primary text-primary-foreground border-primary/20'
            : 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/30'
            }`}
        >
          {isUser ? <User className='w-3.5 h-3.5' /> : <Bot className='w-3.5 h-3.5' />}
        </div>
        <span className='text-xs font-bold text-muted-foreground/80'>{isUser ? 'You' : 'AI Assistant'}</span>
        {message.createdAt !== undefined && (
          <time
            className='ml-auto text-[11px] text-muted-foreground tabular-nums'
            dateTime={new Date(message.createdAt).toISOString()}
          >
            {formatMessageTime(message.createdAt)}
          </time>
        )}
      </div>

      {/* Message blocks: full width; min-w-0 lets wide tables scroll inside */}
      <div className='flex flex-col w-full min-w-0 gap-1 items-start'>
        {/* Agent tool results as design-system cards (tables, number tiles) */}
        {!isUser &&
          message.tools?.map((tool) => {
            if (tool.state === 'running') {
              const inputSpec = message.approval ? toolResultSpec(tool.name, tool.input) : null
              return inputSpec ? (
                <div key={tool.id} className='w-full max-w-full'>
                  <PlaygroundRenderer spec={inputSpec as any} />
                </div>
              ) : (
                <p key={tool.id} className='px-1 text-xs text-muted-foreground'>
                  Running {tool.name.replace(/^[a-z0-9]+__/i, '')}…
                </p>
              )
            }
            if (tool.state === 'error') {
              return (
                <p key={tool.id} className='px-1 text-xs text-destructive'>
                  {tool.name.replace(/^[a-z0-9]+__/i, '')} failed: {tool.error}
                </p>
              )
            }
            const spec = toolResultSpec(tool.name, tool.output)
            return spec ? (
              <div key={tool.id} className='w-full max-w-full'>
                <div>
                  <PlaygroundRenderer spec={spec as any} />
                </div>
                {onOpenArtifact && (
                  <Button variant='outline' size='sm' className='mt-2' onClick={() => onOpenArtifact(tool)}>
                    Open
                  </Button>
                )}
              </div>
            ) : null
          })}

        {/* Results shown in the workspace panel: a link card each */}
        {!isUser && message.links?.filter((link) => link.kind !== 'view').map((link) => <WorkspaceLinkCard key={link.tabId} link={link} />)}

        {/* AI charts: above the answer text */}
        {renderCards(true)}

        {/* Text/Markdown Content - No background same as chats */}
        <div className='w-full py-0.5 text-sm sm:text-base text-foreground'>
          {isUser ? (
            <div className='whitespace-pre-wrap leading-relaxed'>{message.content}</div>
          ) : (
            <div className='prose prose-sm dark:prose-invert max-w-none leading-relaxed break-words prose-p:leading-relaxed prose-pre:bg-muted/80 prose-pre:border prose-pre:border-border/50 prose-pre:rounded-xl prose-code:text-primary dark:prose-code:text-indigo-400 prose-code:font-mono prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none'>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>
          )}

          {/* Quick Generative UI Open Action Button */}
          {!isUser && showPreviewBtn && onOpenPreview && (
            <div className='mt-3 flex justify-start'>
              <button
                onClick={onOpenPreview}
                className='flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-950/20 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:shadow-sm transition-all duration-200 cursor-pointer'
              >
                <Sparkles className='h-3.5 w-3.5' />
                <span>Open Preview Panel</span>
              </button>
            </div>
          )}
          {/* Agent question: answer buttons, or a hint to type the answer */}
          {!isUser && message.approval && (
            <div className='mt-2 flex flex-col gap-2'>
              {message.approval.prompt && (
                <p className='text-sm text-foreground'>{message.approval.prompt}</p>
              )}
              {message.approval.options.length > 0 ? (
                <div className='flex flex-wrap gap-2'>
                  {message.approval.options.map((option) => (
                    <Button
                      key={option.id}
                      size='sm'
                      variant='outline'
                      disabled={message.approval?.answered || !onAnswer}
                      onClick={() => onAnswer?.(message.approval!.requestId, option.id, option.label)}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              ) : (
                !message.approval.answered && (
                  <p className='text-xs text-muted-foreground'>Type your answer in the message box below.</p>
                )
              )}
            </div>
          )}
        </div>

        {/* Other agent cards (PDF card, start views…): below the text, as before */}
        {renderCards(false)}
        {!isUser && message.links?.filter((link) => link.kind === 'view').map((link) => <WorkspaceLinkCard key={link.tabId} link={link} />)}

        {/* Resources attached to assistant message */}
        {!isUser && Boolean(message.sources?.length || message.images?.length) && (
          <WebSearchUI
            sources={message.sources || []}
            images={message.images || []}
            onImageClick={onImageClick}
          />
        )}
      </div>
    </div>
  )
}