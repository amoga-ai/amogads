'use client'

/**
 * Message Component Gallery Ã¢â‚¬â€ Registry
 *
 * Central registry of all Message Page components and full section layout views.
 * 100% mock data, zero Supabase calls, zero production modifications.
 */

import React from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { FileExplorer } from '@/components/base-ui/file-explorer'
import { OrderRecords } from '@/components/order-custom-components/order-table'
import { OrderApprovedRecords } from '@/components/order-custom-components/order-table/approved'
import { OrderPanel } from '@/components/order-custom-components/order-panel'
import { mockApprovedOrderPanelRecords, mockOrderPanelRecords } from '@/features/MessageComponentGallery/mocks/order-panel.mock'
import { mockOrderRecords } from '@/features/MessageComponentGallery/mocks/order-table.mock'
import {
  OrderCardPreview,
  OrderFileUploadPreview,
  OrderPdfViewPreview,
  OrderStatusBadgePreview,
  OrderTableCardsPreview,
  OrderTablePreview,
  OrderTableRowMenuPreview,
  OrderTableSearchPreview,
  OrderTableToolbarPreview,
  OrderTableTopBarPreview,
  OrderViewPreview,
} from '@/components/order-custom-components/order-table/gallery-previews'
import MockZrimoViewer from '@/components/zrimo-viewer/MockZrimoViewer'
import {
  QuestionnaireAnswerShortcuts,
  QuestionnaireAnimatedItems,
  QuestionnaireBasic,
  QuestionnaireCard,
  QuestionnaireConditionalItems,
  QuestionnaireControlledNavigation,
  QuestionnaireCustomProgress,
  QuestionnaireCustomValidation,
  QuestionnaireDialog,
  QuestionnaireExplicitSkip,
  QuestionnaireFreeformAnswer,
  QuestionnaireMultipleSelection,
  QuestionnaireNavigationState,
  QuestionnaireResume,
} from '@/design-system/components/builders/questionnaire'
import {
  AiChainOfThoughtPreview as AiChainOfThought,
  AiChatPreview as AiChat,
  AiCheckpointPreview as AiCheckpoint,
  AiConfirmationPreview as AiConfirmation,
  AiContextPreview as AiContext,
  AiFileTreePreview as AiFileTree,
  AiInlineCitationPreview as AiInlineCitation,
  AiMessagePreview as AiMessage,
  AiModelSelectorPreview as AiModelSelector,
  AiPlanPreview as AiPlan,
  AiPromptInputPreview as AiPromptInput,
  AiQueuePreview as AiQueue,
  AiReasoningPreview as AiReasoning,
  AiSourcesPreview as AiSources,
  AiStackTracePreview as AiStackTrace,
  AiSubagentPreview as AiSubagent,
  AiSuggestionPreview as AiSuggestion,
  AiTaskPreview as AiTask,
  AiTerminalPreview as AiTerminal,
  AiTestResultsPreview as AiTestResults,
  AiToolPreview as AiTool,
} from '@/features/MessageComponentGallery/previews/ai-elements'
import { BaseComponentPreview, baseComponents } from '@/features/basecomponents/BaseComponentsGallery'
import {
  X,
  Volume2,
  ThumbsUp,
  ThumbsDown,
  Copy,
  Share2,
  MoreHorizontal,
  Phone,
  Video,
} from 'lucide-react'
import {
  ChatSidebar as DsChatSidebar,
  ChatCardItem as DsChatCardItem,
  ChatMessageList as DsChatMessageList,
  ChatHeader as DsChatHeader,
  ChatBubble as DsChatBubble,
  ChatInput as DsChatInput,
  TypingIndicator as DsTypingIndicator,
  ChatEmptyState as DsChatEmptyState,
  ContactManager as DsContactManager,
  GroupManager as DsGroupManager,
  AiChatInput as DsAiChatInput,
  AiMessageBubble as DsAiMessageBubble,
  AiMessageList as DsAiMessageList,
  AiModelSelector as DsAiModelSelector,
  AiToolSelector as DsAiToolSelector,
  AiPromptSuggestions as DsAiPromptSuggestions,
  AiChatHeader as DsAiChatHeader,
  UserFileCardsView as DsUserFileCardsView,
  FileCardItem as DsFileCardItem,
  FolderTreeItem as DsFolderTreeItem,
  FileUploadForm as DsFileUploadForm,
  Button as DsButton,
} from '@/design-system'

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Existing Message Page Components (unchanged) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
import { ChatView } from '@/features/Message/components/chat/chat-view'
import { MessageBubble } from '@/features/Message/components/chat/message-bubble'
import { MessageInput } from '@/features/Message/components/chat/message-input'
import { FileUploadProgress } from '@/features/Message/components/chat/file-upload-progress'
import { HeaderActions } from '@/features/Message/components/chat/header-actions'
import { ThreeDotMenu } from '@/features/Message/components/chat/three-dot-menu'
import { AttachmentCardUploader } from '@/features/Message/components/shared/attachment-card-uploader'
import { EmailCardItem } from '@/features/Message/components/sidebar/email-card-item'
import { EmailListSkeleton } from '@/features/Message/components/sidebar/email-list-skeleton'
import { AiCardItem } from '@/features/Message/components/sidebar/ai-card-item'
import { TaskCardItem } from '@/features/Message/components/sidebar/task-card-item'
import { NotificationCardItem } from '@/features/Message/components/sidebar/notification-card-item'
import { SidebarHeader } from '@/features/Message/components/sidebar/sidebar-header'
import { CategoryToolbar } from '@/features/Message/components/sidebar/category-toolbar'
import { SubTabsBar } from '@/features/Message/components/sidebar/sub-tabs-bar'
import { SidebarSearchBar } from '@/features/Message/components/sidebar/sidebar-search-bar'
import { SidebarPagination } from '@/features/Message/components/sidebar/sidebar-pagination'

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Rich Full-View Section Previews Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
import {
  CompleteTaskPagePreview,
  CompleteMailPagePreview,
  CompleteNotificationPagePreview,
  CompleteFilesPagePreview,
  CompleteChatPagePreview,
  CompleteAiPagePreview,
  MailViewPreview,
  EmailEditorPreview,
  NewEmailPreview,
  AiChatWindowPreview,
  EmailDetailPreview,
  QuestionnaireWizardPreview,
  ProgressLinearPreview,
  ProgressStepIndicatorPreview,
  ProgressCircularPreview,
  FileUploaderAndViewerPreview,
  FileUploadFormPreview,
  CompleteKanbanBoardPreview,
  CompleteVouchersPagePreview,
  AnalyticsPreview,
  StatsPreview,
  FinancialCardPreview,
  AreaChartPreview,
  BarChartPreview,
  LineChartPreview,
  PieChartPreview,
  RadarChartPreview,
  RadialChartPreview,
  TooltipChartPreview,
  MapPreview,
  DataCardsPreview,
  IntegrationCardPreview,
  CreditCardPreview,
  EcommerceProductCardPreview,
  AssignTaskCardPreview,
  AppointmentCardPreview,
  StatisticsCardPreview,
  NewVouncherScan,
  RichEditorPreview,
  NewVouncher,
  AppThemesPreview,
  LucideIconsPreview,
} from '../previews'

import {
  DatePickerSimplePreview,
  DatePickerRangePreview,
  DatePickerPresetsPreview,
  DatePickerFormPreview,
  CalendarSinglePreview,
  CalendarRangePreview,
  CalendarEventsPreview,
} from '../previews/DatePickerAndCalendarPreviews'
import {
  CustomUiPreview,
  type CustomUiComponentName,
} from '../previews/CustomUiPreviews'

import {
  AreaChart,
  AreaChartAxes,
  AreaChartCondensed,
  AreaChartGradient,
  BarChart,
  BarChartMixed,
  BarChartCondensed,
  BarChartMultiple,
  GanttTaskChart,
  GaugeChartLiveUpdates,
  GaugeChartTwentyLevels,
  LineChart,
  LineChartCondensed,
  LineChartDotsColors,
  LineChartLabel,
  PieChart,
  PieChartDonut,
  PieChartDonutActive,
  RadarChart,
  RadialChart,
  RadialChartStacked,
  RadialChartText,
  ScatterChart,
  StatsUsageDashboard,
  StatswithAreaChart,
  StatswithBarChart,
  StatswithLineChart,
  StatswithPieChart,
} from '@/components/base-charts'

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Mock Data Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
import {
  mockChatEmails,
  mockChatMessages,
  mockChatMessageWithDoc,
  mockChatMessageReply,
  mockCurrentUser,
  mockEmails,
  mockNotifications,
  mockFolders,
  mockAiMessages,
  mockStorageFiles,
} from '../mocks'

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Types Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
export type GalleryCategory =
  | 'All'
  | 'Wizards'
  | 'Questions UI'
  | 'Vouchers'
  | 'Kanban Board'
  | 'Data Cards'
  | 'Analytics'
  | 'Stats'
  | 'Charts'
  | 'Maps'
  | 'Task'
  | 'Mail'
  | 'Notifications'
  | 'Files'
  | 'Chat'
  | 'AI Category'
  | 'AI'
  | 'Shared'
  | 'Date Picker'
  | 'Calendar'
  | 'Rich Editor'
  | 'Theme'
  | 'Order Custom UI'
  | 'Zrimo Viewer'
  | 'Base Components'
  | 'Custom UI'

export interface ComponentState {
  label: string
  description?: string
}

export interface GalleryEntry {
  id: string
  name: string
  category: GalleryCategory
  badge?: string
  description: string
  filePath: string
  states: ComponentState[]
  renderPreview: (stateIndex: number, options?: { viewport?: string; isMobileView?: boolean }) => React.ReactNode
  usageCode: (stateIndex: number) => string
}

const baseComponentGalleryEntries: GalleryEntry[] = baseComponents.map(([name, file]) => ({
  id: `base-component-${file.replace(/\.tsx$/, '')}`,
  name,
  category: 'Base Components',
  badge: 'Base UI',
  description: `${name} component imported from src/components/ui/${file}.`,
  filePath: `src/components/ui/${file}`,
  states: [{ label: name, description: `Imported ${name} preview` }],
  renderPreview: () => <BaseComponentPreview name={name} />,
  usageCode: () => `import { ${name.replace(/\s+/g, '')} } from '@/components/ui/${file.replace(/\.tsx$/, '')}'`,
}))

const customUiComponents: Array<{
  name: CustomUiComponentName
  exportName: string
  file: string
}> = [
  { name: 'AlertDialogBlock', exportName: 'AlertDialogBlock', file: 'alert-dialog-block.tsx' },
  { name: 'Buttons', exportName: 'Buttons', file: 'buttons.tsx' },
  { name: 'CalendarBlock', exportName: 'CalendarBlock', file: 'calendar-block.tsx' },
  { name: 'CheckBoxGroup', exportName: 'CheckBoxGroup', file: 'checkbox-group.tsx' },
  { name: 'CardHeader', exportName: 'CardHeader', file: 'card-header.tsx' },
  { name: 'ChatFileCard', exportName: 'ChatFileCard', file: 'chat-file-card.tsx' },
  { name: 'CodeBlock', exportName: 'CodeBlock', file: 'code-block.tsx' },
  { name: 'DialogBlock', exportName: 'DialogBlock', file: 'dialog-block.tsx' },
  { name: 'DownloadViewCard', exportName: 'DownloadViewCard', file: 'download-view-card.tsx' },
  { name: 'DrawerBlock', exportName: 'DrawerBlock', file: 'drawer-block.tsx' },
  { name: 'FollowUpBlock', exportName: 'FollowUpBlock', file: 'follow-up-block.tsx' },
  { name: 'FormControl', exportName: 'FormControl', file: 'form-control.tsx' },
  { name: 'HorizontalAlternateTimeline', exportName: 'HorizontalAlternateTimeline', file: 'HorizontalAlternateTimeline.tsx' },
  { name: 'Image', exportName: 'Image', file: 'image.tsx' },
  { name: 'MarkDownRenderer', exportName: 'MarkDownRenderer', file: 'markdown-renderer.tsx' },
  { name: 'PaginationBlock', exportName: 'PaginationBlock', file: 'pagination-block.tsx' },
  { name: 'ProductCard', exportName: 'ProductCard', file: 'product-card.tsx' },
  { name: 'StatswithBadges', exportName: 'StatswithBadges', file: 'StatswithBadges.tsx' },
  { name: 'StatswithBorders', exportName: 'StatswithBorders', file: 'StatswithBorders.tsx' },
  { name: 'StatswithCardLayout', exportName: 'StatswithCardLayout', file: 'StatswithCardLayout.tsx' },
  { name: 'StatswithCircularProgress', exportName: 'StatswithCircularProgress', file: 'StatswithCircularProgress.tsx' },
  { name: 'StatswithLinks', exportName: 'StatswithLinks', file: 'StatswithLinks.tsx' },
  { name: 'StatswithMap', exportName: 'StatswithMap', file: 'StatswithMap.tsx' },
  { name: 'StatswithStatus', exportName: 'StatswithStatus', file: 'StatswithStatus.tsx' },
  { name: 'StatswithTrending', exportName: 'StatswithTrending', file: 'StatswithTrending.tsx' },
  { name: 'SwitchGroup', exportName: 'SwitchGroup', file: 'switch-group.tsx' },
  { name: 'TablewithAccordion', exportName: 'TablewithAccordion', file: 'TablewithAccordion.tsx' },
  { name: 'TagBlock', exportName: 'TagBlock', file: 'tag.tsx' },
  { name: 'TextContent', exportName: 'TextContent', file: 'text-content.tsx' },
  { name: 'Typography', exportName: 'Heading', file: 'typography.tsx' },
  { name: 'VerticalTimeline', exportName: 'VerticalTimeline', file: 'verticleTimeline.tsx' },
]

const customUiGalleryEntries: GalleryEntry[] = customUiComponents.map(({ name, exportName, file }) => ({
  id: `custom-ui-${file.replace(/\.tsx$/, '').toLowerCase()}`,
  name,
  category: 'Custom UI',
  badge: 'Custom UI',
  description: `${name} from the individual src/components/base-ui/${file} component file.`,
  filePath: `src/components/base-ui/${file}`,
  states: [{ label: name, description: `Interactive ${name} preview` }],
  renderPreview: () => <CustomUiPreview component={name} />,
  usageCode: () => `import { ${exportName} } from '@/components/base-ui/${file.replace(/\.tsx$/, '')}'`,
}))

const aiElementSpecs: Array<{
  id: string
  name: string
  file: string
  description: string
  component: React.ComponentType
}> = [
  { id: 'ai-chain-of-thought', name: 'Chain of Thought', file: 'chain-of-thought', description: 'Expandable summary of the steps an agent took.', component: AiChainOfThought },
  { id: 'ai-chat', name: 'Chat', file: 'chat', description: 'Threaded conversation with user and assistant turns.', component: AiChat },
  { id: 'ai-checkpoint', name: 'Checkpoint', file: 'checkpoint', description: 'A saved point in a conversation that can be restored.', component: AiCheckpoint },
  { id: 'ai-confirmation', name: 'Confirmation', file: 'confirmation', description: 'Approve or deny a tool call before it runs.', component: AiConfirmation },
  { id: 'ai-context', name: 'Context', file: 'context', description: 'Context window usage with a progress indicator.', component: AiContext },
  { id: 'ai-file-tree', name: 'File Tree', file: 'file-tree', description: 'Compact tree of files changed by the agent.', component: AiFileTree },
  { id: 'ai-inline-citation', name: 'Inline Citation', file: 'inline-citation', description: 'A source marker that opens its reference inline.', component: AiInlineCitation },
  { id: 'ai-message', name: 'Message', file: 'message', description: 'One user turn and one assistant response with actions.', component: AiMessage },
  { id: 'ai-model-selector', name: 'Model Selector', file: 'model-selector', description: 'Picker for the model used by the agent.', component: AiModelSelector },
  { id: 'ai-plan', name: 'Plan', file: 'plan', description: 'Agent plan with progress and step statuses.', component: AiPlan },
  { id: 'ai-prompt-input', name: 'Prompt Input', file: 'prompt-input', description: 'Composer with attachments, voice, and send actions.', component: AiPromptInput },
  { id: 'ai-queue', name: 'Queue', file: 'queue', description: 'Queued, active, and removable agent tasks.', component: AiQueue },
  { id: 'ai-reasoning', name: 'Reasoning', file: 'reasoning', description: 'Expandable reasoning summary for a streaming response.', component: AiReasoning },
  { id: 'ai-sources', name: 'Sources', file: 'sources', description: 'Referenced sources displayed as compact cards.', component: AiSources },
  { id: 'ai-stack-trace', name: 'Stack Trace', file: 'stack-trace', description: 'Tool failure with expandable stack frames.', component: AiStackTrace },
  { id: 'ai-subagent', name: 'Subagent', file: 'subagent', description: 'Nested agent run with status and result.', component: AiSubagent },
  { id: 'ai-suggestion', name: 'Suggestion', file: 'suggestion', description: 'One-click prompts for common agent actions.', component: AiSuggestion },
  { id: 'ai-task', name: 'Task', file: 'task', description: 'Live timeline of the work an agent is doing.', component: AiTask },
  { id: 'ai-terminal', name: 'Terminal', file: 'terminal', description: 'Streaming terminal command and output panel.', component: AiTerminal },
  { id: 'ai-test-results', name: 'Test Results', file: 'test-results', description: 'Test suite summary with pass and failure states.', component: AiTestResults },
  { id: 'ai-tool', name: 'Tool', file: 'tool', description: 'Tool call with input, output, and execution status.', component: AiTool },
]

const aiElementGalleryEntries: GalleryEntry[] = aiElementSpecs.map((spec) => ({
  id: `ai-element-${spec.file}`,
  name: `AI Element - ${spec.name}`,
  category: 'AI Category',
  badge: 'AI Element',
  description: spec.description,
  filePath: `src/components/ai-category/${spec.file}.tsx`,
  states: [{ label: spec.name, description: spec.description }],
  renderPreview: () => (
    <div className='flex w-full items-center justify-center p-4 sm:p-8'>
      <spec.component />
    </div>
  ),
  usageCode: () => {
    const name = `Ai${spec.file.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join('')}`
    const props: Record<string, string> = {
      context: 'usage={usage}',
      'file-tree': 'files={files} selected={selectedPath} onSelect={setSelectedPath}',
      'inline-citation': 'paragraphs={paragraphs}',
      message: 'prompt={prompt} reply={reply}',
      'model-selector': 'providers={providers} efforts={efforts} onSend={handleSend}',
      'prompt-input': 'providers={providers} efforts={efforts} onSend={handleSend}',
      suggestion: 'suggestions={suggestions} turn={turn} onSend={handleSend}',
      chat: 'messages={messages} status={status} onSend={handleSend}',
      confirmation: 'messages={messages} status={status} onApprovalResponse={handleApproval}',
      checkpoint: 'messages={messages} status={status} onRestore={handleRestore}',
    }
    return `import { ${name} } from '@/components/ai-category/${spec.file}'\n\n<${name} ${props[spec.file] ?? 'messages={messages} status={status}'} />`
  },
}))

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Shared no-op helpers Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const noop = () => { }

function FloatingChatToolbarPill({ isCardClicked }: { isCardClicked?: boolean }) {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false)

  const isVisible = isMenuOpen || isCardClicked

  return (
    <div
      className={cn(
        'absolute bottom-2 right-2 transition-all duration-200 transform z-10',
        isVisible
          ? 'opacity-100 pointer-events-auto translate-y-0'
          : 'opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto translate-y-1 group-hover:translate-y-0'
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <div className='flex items-center gap-1 rounded-full border border-border/80 bg-background/95 px-2.5 py-1 shadow-lg text-muted-foreground text-xs backdrop-blur-xs'>
        <button
          type='button'
          onClick={(e) => {
            e.stopPropagation()
            toast.info('Playing audio...')
          }}
          className='p-1 rounded-full hover:bg-muted hover:text-foreground transition-colors cursor-pointer'
          title='Audio'
        >
          <Volume2 className='h-3.5 w-3.5' />
        </button>
        <button
          type='button'
          onClick={(e) => {
            e.stopPropagation()
            toast.success('Liked')
          }}
          className='p-1 rounded-full hover:bg-muted hover:text-foreground transition-colors cursor-pointer'
          title='Like'
        >
          <ThumbsUp className='h-3.5 w-3.5' />
        </button>
        <button
          type='button'
          onClick={(e) => {
            e.stopPropagation()
            toast.info('Disliked')
          }}
          className='p-1 rounded-full hover:bg-muted hover:text-foreground transition-colors cursor-pointer'
          title='Dislike'
        >
          <ThumbsDown className='h-3.5 w-3.5' />
        </button>
        <button
          type='button'
          onClick={(e) => {
            e.stopPropagation()
            toast.success('Copied text')
          }}
          className='p-1 rounded-full hover:bg-muted hover:text-foreground transition-colors cursor-pointer'
          title='Copy'
        >
          <Copy className='h-3.5 w-3.5' />
        </button>
        <button
          type='button'
          onClick={(e) => {
            e.stopPropagation()
            toast.info('Shared link')
          }}
          className='p-1 rounded-full hover:bg-muted hover:text-foreground transition-colors cursor-pointer'
          title='Share'
        >
          <Share2 className='h-3.5 w-3.5' />
        </button>
        <ThreeDotMenu onOpenChange={setIsMenuOpen} />
      </div>
    </div>
  )
}

function SideListCardPreview({ stateIndex }: { stateIndex: number }) {
  const [isClicked, setIsClicked] = React.useState(false)

  return (
    <div className='flex min-h-48 w-full items-center justify-center p-4 sm:p-8 select-none font-sans'>
      <div
        onClick={() => setIsClicked((prev) => !prev)}
        className={cn(
          'group relative flex w-full max-w-2xl cursor-pointer flex-col gap-1.5 rounded-xl border p-4 transition-all duration-200',
          stateIndex === 1
            ? 'border-purple-300 dark:border-purple-700 bg-purple-500/15 shadow-sm'
            : 'border-purple-200/60 dark:border-purple-900/40 bg-purple-500/10 hover:bg-purple-500/15'
        )}
      >
        {/* Left accent bar */}
        <div className='absolute top-0 bottom-0 left-0 w-1 bg-purple-600 rounded-l-xl' />

        {/* Top Row: Sender Name & Clean Aligned Timestamp */}
        <div className='flex items-start justify-between gap-3 pl-1 pr-1'>
          <span className='font-bold text-sm text-foreground truncate'>
            Jordan Lee
          </span>
          <div className='text-right text-xs text-muted-foreground shrink-0 font-medium leading-tight'>
            <div>18 aug 26 14.41</div>
            <div className='text-[10px] text-muted-foreground/70 font-normal'>about 2 hours ago</div>
          </div>
        </div>

        {/* Subject & Body */}
        <div className='pl-1 pr-1 space-y-0.5 pb-2'>
          <p className='text-xs font-semibold text-foreground/90 line-clamp-1'>
            test to check auto sync aug 18 2.40
          </p>
          <p className='text-xs text-muted-foreground/80 line-clamp-1'>
            test to check auto sync aug 18 2.40
          </p>
        </div>

        {/* Mouse Hover / Mobile Click Floating Chat Icon Bar at Bottom */}
        <FloatingChatToolbarPill isCardClicked={isClicked} />
      </div>
    </div>
  )
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Registry Definition Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const galleryChartData = [
  { month: 'Jan', desktop: 186, mobile: 120, revenue: 4200 },
  { month: 'Feb', desktop: 238, mobile: 158, revenue: 5100 },
  { month: 'Mar', desktop: 214, mobile: 176, revenue: 4800 },
  { month: 'Apr', desktop: 292, mobile: 204, revenue: 6300 },
  { month: 'May', desktop: 326, mobile: 248, revenue: 7200 },
]

const galleryPieData = [
  { name: 'Desktop', value: 58 },
  { name: 'Mobile', value: 32 },
  { name: 'Tablet', value: 10 },
]

const galleryStatsSummary = [
  { name: 'Revenue', tickerSymbol: 'REV', value: '$24.8k', percentageChange: '+12.4%', labels: ['Jan', 'Feb', 'Mar', 'Apr'], values: [18, 22, 20, 28] },
  { name: 'Orders', tickerSymbol: 'ORD', value: '1,284', percentageChange: '+8.1%', labels: ['Jan', 'Feb', 'Mar', 'Apr'], values: [42, 48, 45, 61] },
  { name: 'Conversion', tickerSymbol: 'CVR', value: '6.8%', percentageChange: '-1.2%', changeType: 'negative' as const, labels: ['Jan', 'Feb', 'Mar', 'Apr'], values: [8, 7, 7.5, 6.8] },
]

const galleryGanttTasks = [
  { id: 'research', name: 'Research', start: '2026-01-01', end: '2026-01-12' },
  { id: 'design', name: 'Design system', start: '2026-01-08', end: '2026-01-24' },
  { id: 'build', name: 'Implementation', start: '2026-01-20', end: '2026-02-14' },
]

type BaseChartGallerySpec = {
  name: string
  fileName: string
  exportName: string
  description: string
  component: React.ComponentType<any>
  props: Record<string, unknown>
  usageProps: string
  namedImport?: boolean
}

const baseChartGallerySpecs: BaseChartGallerySpec[] = [
  { name: 'Area Chart', fileName: 'area-chart', exportName: 'AreaChart', description: 'Reusable responsive area chart with optional grid and legend.', component: AreaChart, props: { data: galleryChartData, categoryKey: 'month', series: [{ dataKey: 'desktop', label: 'Desktop' }, { dataKey: 'mobile', label: 'Mobile' }], showLegend: true }, usageProps: 'data={data} categoryKey="month" series={series} showLegend' },
  { name: 'Area Chart Axes', fileName: 'area-chart-axes', exportName: 'AreaChartAxes', description: 'Area chart variant for dashboards that need visible axes.', component: AreaChartAxes, props: { data: galleryChartData, categoryKey: 'month', series: [{ dataKey: 'revenue', label: 'Revenue' }] }, usageProps: 'data={data} categoryKey="month"' },
  { name: 'Area Chart Condensed', fileName: 'area-chart-condensed', exportName: 'AreaChartCondensed', description: 'Compact area chart variant for smaller dashboard spaces.', component: AreaChartCondensed, props: { data: galleryChartData, categoryKey: 'month', series: [{ dataKey: 'revenue', label: 'Revenue' }], height: 220 }, usageProps: 'data={data} categoryKey="month" height={220}' },
  { name: 'Area Chart Gradient', fileName: 'area-chart-gradient', exportName: 'AreaChartGradient', description: 'Gradient-filled area chart for trend visualization.', component: AreaChartGradient, props: { data: galleryChartData, categoryKey: 'month', series: [{ dataKey: 'mobile', label: 'Mobile' }] }, usageProps: 'data={data} categoryKey="month"' },
  { name: 'Bar Chart', fileName: 'bar-chart', exportName: 'BarChart', description: 'Reusable bar chart with one or more data series.', component: BarChart, props: { data: galleryChartData, categoryKey: 'month', series: [{ dataKey: 'desktop', label: 'Desktop' }, { dataKey: 'mobile', label: 'Mobile' }], showLegend: true }, usageProps: 'data={data} categoryKey="month" series={series} showLegend' },
  { name: 'Bar Chart Condensed', fileName: 'bar-chart-condensed', exportName: 'BarChartCondensed', description: 'Compact bar chart variant for cards and summaries.', component: BarChartCondensed, props: { data: galleryChartData, categoryKey: 'month', series: [{ dataKey: 'revenue', label: 'Revenue' }], height: 220 }, usageProps: 'data={data} categoryKey="month" height={220}' },
  { name: 'Bar Chart Mixed', fileName: 'bar-chart-mixed', exportName: 'BarChartMixed', description: 'Combined bar and line chart for comparing related metrics.', component: BarChartMixed, props: { data: galleryChartData, categoryKey: 'month', series: [{ dataKey: 'desktop', label: 'Desktop' }, { dataKey: 'revenue', label: 'Revenue' }], showLegend: true }, usageProps: 'data={data} categoryKey="month" series={series} showLegend' },
  { name: 'Bar Chart Multiple', fileName: 'bar-chart-multiple', exportName: 'BarChartMultiple', description: 'Multiple-series bar chart for side-by-side comparison.', component: BarChartMultiple, props: { data: galleryChartData, categoryKey: 'month', series: [{ dataKey: 'desktop', label: 'Desktop' }, { dataKey: 'mobile', label: 'Mobile' }] }, usageProps: 'data={data} categoryKey="month" series={series}' },
  { name: 'Line Chart', fileName: 'line-chart', exportName: 'LineChart', description: 'Reusable line chart for time-series trends.', component: LineChart, props: { data: galleryChartData, categoryKey: 'month', series: [{ dataKey: 'desktop', label: 'Desktop' }, { dataKey: 'mobile', label: 'Mobile' }], showLegend: true }, usageProps: 'data={data} categoryKey="month" series={series} showLegend' },
  { name: 'Line Chart Condensed', fileName: 'line-chart-condensed', exportName: 'LineChartCondensed', description: 'Compact line chart variant for metric cards.', component: LineChartCondensed, props: { data: galleryChartData, categoryKey: 'month', series: [{ dataKey: 'revenue', label: 'Revenue' }], height: 220 }, usageProps: 'data={data} categoryKey="month" height={220}' },
  { name: 'Line Chart Dots Colors', fileName: 'line-chart-dots-colors', exportName: 'LineChartDotsColors', description: 'Line chart variant for color-coded data series.', component: LineChartDotsColors, props: { data: galleryChartData, categoryKey: 'month', series: [{ dataKey: 'desktop', label: 'Desktop' }, { dataKey: 'mobile', label: 'Mobile' }] }, usageProps: 'data={data} categoryKey="month" series={series}' },
  { name: 'Line Chart Label', fileName: 'line-chart-label', exportName: 'LineChartLabel', description: 'Line chart variant with labeled series support.', component: LineChartLabel, props: { data: galleryChartData, categoryKey: 'month', series: [{ dataKey: 'revenue', label: 'Revenue' }] }, usageProps: 'data={data} categoryKey="month" series={series}' },
  { name: 'Pie Chart', fileName: 'pie-chart', exportName: 'PieChart', description: 'Reusable pie chart for category distributions.', component: PieChart, props: { data: galleryPieData }, usageProps: 'data={slices}' },
  { name: 'Pie Chart Donut', fileName: 'pie-chart-donut', exportName: 'PieChartDonut', description: 'Donut chart variant with an inner radius.', component: PieChartDonut, props: { data: galleryPieData }, usageProps: 'data={slices}' },
  { name: 'Pie Chart Donut Active', fileName: 'pie-chart-donut-active', exportName: 'PieChartDonutActive', description: 'Active donut chart variant for interactive category emphasis.', component: PieChartDonutActive, props: { data: galleryPieData }, usageProps: 'data={slices}' },
  { name: 'Radar Chart', fileName: 'radar-chart', exportName: 'RadarChart', description: 'Radar chart for comparing multiple dimensions.', component: RadarChart, props: { data: [{ metric: 'Speed', score: 82 }, { metric: 'Quality', score: 94 }, { metric: 'Support', score: 76 }, { metric: 'Value', score: 88 }], categoryKey: 'metric', series: [{ dataKey: 'score', label: 'Score' }] }, usageProps: 'data={metrics} categoryKey="metric" series={[{ dataKey: "score", label: "Score" }]}' },
  { name: 'Radial Chart', fileName: 'radial-chart', exportName: 'RadialChart', description: 'Radial distribution chart with an optional center label.', component: RadialChart, props: { data: galleryPieData, centerLabel: '58%' }, usageProps: 'data={slices} centerLabel="58%"' },
  { name: 'Radial Chart Stacked', fileName: 'radial-chart-stacked', exportName: 'RadialChartStacked', description: 'Stacked radial chart variant for progress summaries.', component: RadialChartStacked, props: { data: galleryPieData, centerLabel: '100%' }, usageProps: 'data={slices} centerLabel="100%"' },
  { name: 'Radial Chart Text', fileName: 'radial-chart-text', exportName: 'RadialChartText', description: 'Radial chart variant with centered text.', component: RadialChartText, props: { data: galleryPieData, centerLabel: '58%' }, usageProps: 'data={slices} centerLabel="58%"' },
  { name: 'Scatter Chart', fileName: 'scatter-chart', exportName: 'ScatterChart', description: 'Scatter plot for numeric correlation and distribution data.', component: ScatterChart, props: { data: [{ x: 12, y: 28 }, { x: 22, y: 41 }, { x: 34, y: 36 }, { x: 46, y: 62 }, { x: 58, y: 76 }] }, usageProps: 'data={points}' },
  { name: 'Gauge Chart Live Updates', fileName: 'gauge-chart-live-updates', exportName: 'GaugeChartLiveUpdates', description: 'Theme-aware gauge chart for live completion percentages.', component: GaugeChartLiveUpdates, props: { percent: 72, label: 'Completion' }, usageProps: 'percent={72} label="Completion"' },
  { name: 'Gauge Chart Twenty Levels', fileName: 'gauge-chart-twenty-levels', exportName: 'GaugeChartTwentyLevels', description: 'Gauge chart variant for level-based progress indicators.', component: GaugeChartTwentyLevels, props: { percent: 84, label: 'Health score' }, usageProps: 'percent={84} label="Health score"' },
  { name: 'Gantt Task Chart', fileName: 'gantt-task-chart', exportName: 'GanttTaskChart', description: 'Reusable task timeline chart for project schedules.', component: GanttTaskChart, props: { tasks: galleryGanttTasks, title: 'Project delivery timeline' }, usageProps: 'tasks={tasks} title="Project delivery timeline"', namedImport: true },
  { name: 'Stats Usage Dashboard', fileName: 'stats-usage-dashboard', exportName: 'StatsUsageDashboard', description: 'Metric cards with compact usage pie charts.', component: StatsUsageDashboard, props: { summary: galleryStatsSummary }, usageProps: 'summary={summary}' },
  { name: 'Stats with Area Chart', fileName: 'stats-with-area-chart', exportName: 'StatswithAreaChart', description: 'Metric cards with compact area chart trends.', component: StatswithAreaChart, props: { summary: galleryStatsSummary }, usageProps: 'summary={summary}' },
  { name: 'Stats with Bar Chart', fileName: 'stats-with-bar-chart', exportName: 'StatswithBarChart', description: 'Metric cards with compact bar chart trends.', component: StatswithBarChart, props: { summary: galleryStatsSummary }, usageProps: 'summary={summary}' },
  { name: 'Stats with Line Chart', fileName: 'stats-with-line-chart', exportName: 'StatswithLineChart', description: 'Metric cards with compact line chart trends.', component: StatswithLineChart, props: { summary: galleryStatsSummary }, usageProps: 'summary={summary}' },
  { name: 'Stats with Pie Chart', fileName: 'stats-with-pie-chart', exportName: 'StatswithPieChart', description: 'Metric cards with compact pie chart breakdowns.', component: StatswithPieChart, props: { summary: galleryStatsSummary }, usageProps: 'summary={summary}' },
]

const baseChartGalleryEntries: GalleryEntry[] = baseChartGallerySpecs.map((spec) => {
  const importStatement = spec.namedImport
    ? `import { ${spec.exportName} } from '@/components/base-charts/${spec.fileName}'`
    : `import ${spec.exportName} from '@/components/base-charts/${spec.fileName}'`

  return {
    id: `base-chart-${spec.fileName}`,
    name: spec.name,
    category: 'Charts',
    badge: 'Base Chart',
    description: spec.description,
    filePath: `src/components/base-charts/${spec.fileName}.tsx`,
    states: [{ label: spec.name, description: spec.description }],
    renderPreview: () => (
      <div className='flex w-full max-w-4xl items-center justify-center p-4 sm:p-8'>
        <spec.component {...spec.props} />
      </div>
    ),
    usageCode: () => `${importStatement}\n\nexport default function ChartExample() {\n  return <${spec.exportName} ${spec.usageProps} />\n}`,
  }
})

const registeredGalleryEntries: GalleryEntry[] = [
  ...customUiGalleryEntries,
  ...aiElementGalleryEntries,
  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ TASK SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'complete-task-page',
    name: 'Complete Task Page (Sprint Board & Kanban)',
    category: 'Task',
    badge: 'Task Page',
    description: 'Exact full-view dual pane layout matching the Task section: Left sidebar with active Task card + Right main Sprint Board with draggable Kanban columns (To Do, In Progress, Under Review, Completed), priority badges, avatars, and task actions.',
    filePath: 'src/features/kanbantemplate/index.tsx',
    states: [
      { label: 'Live Sprint Board Layout', description: 'Full responsive dual-pane layout with interactive Kanban board' },
    ],
    renderPreview: (_si, opts) => <CompleteTaskPagePreview isMobileView={opts?.isMobileView} />,
    usageCode: (_si) => `<div className="flex h-full w-full">
  {/* Left Sidebar */}
  <div className="w-80 border-r">
    <SidebarHeader />
    <CategoryToolbar categoryFilter="tasks" />
    <SidebarSearchBar categoryFilter="tasks" />
    <div className="px-4 py-1 text-xs font-bold uppercase">Tasks</div>
    <TaskCardItem isSelected={true} onSelect={() => {}} />
  </div>

  {/* Right Main Stage */}
  <div className="flex-1 overflow-y-auto">
    <KanbanTemplate embedded={true} />
  </div>
</div>`,
  },

  {
    id: 'task-card-item',
    name: 'Task Card Item',
    category: 'Task',
    badge: 'Task Card',
    description: 'Sidebar card representing the Tasks / Kanban Board section. Shows project title, date range badge, and Kanban label.',
    filePath: 'src/features/Message/components/sidebar/task-card-item.tsx',
    states: [
      { label: 'Selected (Active)', description: 'Active selected state with purple indicator' },
      { label: 'Default', description: 'Normal unselected state' },
    ],
    renderPreview: (si) => (
      <div className='w-full flex flex-col items-start justify-start'>
        <TaskCardItem isSelected={si === 0} onSelect={noop} />
      </div>
    ),
    usageCode: (si) => `<TaskCardItem
  isSelected={${si === 0}}
  onSelect={() => setSelectedView('tasks')}
/>`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ NOTIFICATIONS SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'complete-notification-page',
    name: 'Complete Notifications Page (Layout)',
    category: 'Notifications',
    badge: 'Notifications',
    description: 'Full-view layout for Notifications: Left sidebar showing notification cards with unread badges + Right panel displaying detailed notification context, sender info, action triggers, and quick response options.',
    filePath: 'src/features/Message/components/panels/notification-detail-panel.tsx',
    states: [
      { label: 'Interactive Notifications View', description: 'Dual-pane notification management experience' },
    ],
    renderPreview: (_si, opts) => <CompleteNotificationPagePreview isMobileView={opts?.isMobileView} />,
    usageCode: (_si) => `<div className="flex h-full w-full">
  <div className="w-80 border-r">
    <SidebarHeader isNotificationSelected={true} />
    <CategoryToolbar />
    <SidebarSearchBar />
    {notifications.map(n => (
      <NotificationCardItem key={n.id} notification={n} isSelected={selectedId === n.id} onSelect={setSelected} />
    ))}
  </div>

  <div className="flex-1">
    <NotificationDetailPanel notification={selected} messageDetail={detail} isLoadingMessage={false} onClose={handleClose} />
  </div>
</div>`,
  },

  {
    id: 'notification-card-item',
    name: 'Notification Card Item',
    category: 'Notifications',
    badge: 'Notice Card',
    description: 'Sidebar notification item card. Shows sender name, message text, unread dot, timestamp, and Notification badge.',
    filePath: 'src/features/Message/components/sidebar/notification-card-item.tsx',
    states: [
      { label: 'Unread', description: 'Unread notification with bold styling' },
      { label: 'Read', description: 'Read notification, lighter styling' },
      { label: 'Selected', description: 'Active / selected state' },
    ],
    renderPreview: (si) => (
      <div className='w-full flex flex-col items-start justify-start'>
        <NotificationCardItem
          notification={si === 1 ? mockNotifications[2] : mockNotifications[0]}
          isSelected={si === 2}
          onSelect={noop}
        />
      </div>
    ),
    usageCode: (si) => `<NotificationCardItem
  notification={mockNotification}
  isSelected={${si === 2}}
  onSelect={(notification) => openNotificationPanel(notification)}
/>`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ FILES SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ FILES & DOCUMENTS SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'file-manager-view',
    name: 'File Manager View',
    category: 'Files',
    badge: 'File Explorer',
    description: 'Complete cloud storage explorer and file manager featuring folder headers, stats badges, search filtering, category pills (All, PDFs, Docs, Spreadsheets, Images, Videos, Archives), sorting, Grid/Table view switch, multi-select bulk actions, and pagination.',
    filePath: 'src/design-system/components/files/user-file-cards-view.tsx',
    states: [
      { label: 'Grid View Mode', description: 'Responsive file cards grid with media thumbnails and category tags' },
      { label: 'Table View Mode', description: 'Compact list view with sortable columns, file size, and timestamps' },
      { label: 'Empty Folder State', description: 'Folder empty fallback state with upload call to action' },
    ],
    renderPreview: (si) => (
      <div className='mx-auto my-auto w-full max-w-4xl h-[600px] min-w-0 flex flex-col rounded-2xl overflow-hidden border border-border/80 bg-background shadow-md'>
        <DsUserFileCardsView
          folder={
            si === 2
              ? { id: 'empty-folder', name: 'Archived Documents', path: 'Files/user/Archived', fileCount: 0, level: 2 }
              : { id: 'finance-folder', name: 'Finance & Invoices', path: 'Files/user/Finance', fileCount: (mockStorageFiles || []).length, level: 1 }
          }
          files={si === 2 ? [] : ((mockStorageFiles || []) as any)}
          onSelectFileForPreview={(file) => { toast.info(`Previewing ${file.fileName}`) }}
          onDownloadFile={(file) => { toast.success(`Downloading ${file.fileName}`) }}
          onDeleteFile={(file) => { toast.error(`Deleted ${file.fileName}`) }}
          onCopyLink={(file) => { toast.info(`Copied link for ${file.fileName}`) }}
          onUploadClick={() => { toast.info('Open upload modal') }}
        />
      </div>
    ),
    usageCode: (si) => `import { UserFileCardsView } from '@amogads/ui'

export default function FileManagerDemo() {
  return (
    <UserFileCardsView
      folder={{ id: 'finance', name: 'Finance & Invoices', path: 'Files/user/Finance', fileCount: 12, level: 1 }}
      files={storageFiles}
      onSelectFileForPreview={(file) => handlePreview(file)}
      onDownloadFile={(file) => handleDownload(file)}
      onDeleteFile={(file) => handleDelete(file)}
      onUploadClick={() => setUploadOpen(true)}
    />
  )
}`,
  },

  {
    id: 'file-card-item',
    name: 'File Card Item',
    category: 'Files',
    badge: 'File Card',
    description: 'Individual file card component with category-tailored themes (PDF red, Doc blue, XLS emerald, Image amber, Video purple, Zip orange), rich media/icon preview, size & date meta, quick preview/download, and 3-dot dropdown actions.',
    filePath: 'src/design-system/components/files/file-card-item.tsx',
    states: [
      { label: 'PDF Document Card', description: 'PDF file card with red theme and document icon' },
      { label: 'Image Preview Card', description: 'Image file card with visual thumbnail preview' },
      { label: 'Spreadsheet / CSV Card', description: 'Excel / CSV file card with emerald green theme' },
      { label: 'Video Media Card', description: 'Video file card with purple theme' },
      { label: 'Table Row View', description: 'Clean tabular row format for dense file listings' },
    ],
    renderPreview: (si) => {
      const sampleFiles = [
        {
          id: 'pdf-sample',
          fileName: 'Quarterly_Financial_Report_2026.pdf',
          fileUrl: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=600&auto=format&fit=crop&q=60',
          fileSize: 2450000,
          updatedAt: new Date().toISOString(),
          category: 'Pdf',
          section: 'Finance',
          folderPath: 'Finance/PDF',
        },
        {
          id: 'img-sample',
          fileName: 'Product_Hero_Mockup.png',
          fileUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=60',
          fileSize: 4850000,
          updatedAt: new Date().toISOString(),
          category: 'Images',
          section: 'Design',
          folderPath: 'Design/Assets',
        },
        {
          id: 'xls-sample',
          fileName: 'Monthly_Payroll_Accounts.xlsx',
          fileUrl: '',
          fileSize: 850000,
          updatedAt: new Date().toISOString(),
          category: 'Xls',
          section: 'HR',
          folderPath: 'HR/Spreadsheets',
        },
        {
          id: 'video-sample',
          fileName: 'Product_Demo_Walkthrough.mp4',
          fileUrl: '',
          fileSize: 38500000,
          updatedAt: new Date().toISOString(),
          category: 'Videos',
          section: 'Marketing',
          folderPath: 'Marketing/Videos',
        },
      ]

      const activeFile = sampleFiles[Math.min(si, 3)]

      if (si === 4) {
        return (
          <div className='mx-auto my-auto w-full max-w-2xl min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card p-2 shadow-sm'>
            <table className='w-full text-left text-xs border-collapse'>
              <tbody>
                {sampleFiles.map((f) => (
                  <DsFileCardItem
                    key={f.id}
                    file={f as any}
                    viewMode='table'
                    onPreview={(file) => { toast.info(`Preview: ${file.fileName}`) }}
                    onDownload={(file) => { toast.success(`Download: ${file.fileName}`) }}
                    onDelete={(file) => { toast.error(`Delete: ${file.fileName}`) }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )
      }

      return (
        <div className='mx-auto my-auto w-72 max-w-full'>
          <DsFileCardItem
            file={activeFile as any}
            viewMode='grid'
            onPreview={(file) => { toast.info(`Preview: ${file.fileName}`) }}
            onDownload={(file) => { toast.success(`Download: ${file.fileName}`) }}
            onDelete={(file) => { toast.error(`Delete: ${file.fileName}`) }}
            onCopyLink={(file) => { toast.info(`Copied link for ${file.fileName}`) }}
          />
        </div>
      )
    },
    usageCode: (si) => `import { FileCardItem } from '@amogads/ui'

export default function FileCardDemo() {
  return (
    <FileCardItem
      file={{
        id: 'file-1',
        fileName: 'Quarterly_Report.pdf',
        fileUrl: '/docs/report.pdf',
        fileSize: 2450000,
        category: 'Pdf',
        folderPath: 'Finance/Reports'
      }}
      viewMode="${si === 4 ? 'table' : 'grid'}"
      onPreview={(file) => console.log('Preview', file)}
      onDownload={(file) => console.log('Download', file)}
    />
  )
}`,
  },

  {
    id: 'file-upload-form',
    name: 'File Upload & Document Composer',
    category: 'Files',
    badge: 'Upload Composer',
    description: 'Document composer and uploader with template selector, subject/title input, destination space dropdowns, rich text formatting toolbar, multi-file dropzone, live upload progress bars, and remarks.',
    filePath: 'src/features/Message/components/files/file-upload-form.tsx',
    states: [
      { label: 'File Upload Form', description: 'Interactive upload form directly from the Message page file section' },
    ],
    renderPreview: (si) => (
      <div className='mx-auto my-auto w-full max-w-4xl h-[650px] min-w-0 flex flex-col rounded-2xl overflow-hidden border border-border/80 bg-background shadow-md'>
        <FileUploadFormPreview stateIndex={si} />
      </div>
    ),
    usageCode: () => `import { FileUploadForm } from '@/features/Message/components/files/file-upload-form'

export default function UploadDemo() {
  return (
    <FileUploadForm
      userEmail="user@amoga.app"
      onClose={() => console.log('Close')}
      onUploadSuccess={(files) => console.log('Uploaded files:', files)}
      onPreviewAttachment={(att) => console.log('Preview attachment:', att)}
    />
  )
}`,
  },

  {
    id: 'folder-tree-item',
    name: 'Folder Tree Navigation',
    category: 'Files',
    badge: 'Folder Tree',
    description: 'Hierarchical collapsible folder tree node for file navigation sidebar with 3-level nesting (root, user workspace, category subfolder), file count badge, and active selection indicator.',
    filePath: 'src/design-system/components/files/folder-tree-item.tsx',
    states: [
      { label: 'Root Folder (L0)', description: 'Root directory folder with top level styling' },
      { label: 'User Space Folder (L1)', description: 'User workspace folder (expanded)' },
      { label: 'Category Subfolder (L2)', description: 'Nested category subfolder (Pdf, Images, etc.)' },
      { label: 'Active Selected State', description: 'Highlighted active folder node with left bar indicator' },
    ],
    renderPreview: (si) => {
      const sampleFolders = [
        { id: 'Chat', name: 'Chat Storage', path: 'Chat', section: 'Chat', fileCount: 48, level: 0 },
        { id: 'user-email', name: 'mohammed@amoga.app', path: 'Chat/mohammed', section: 'Chat', fileCount: 32, level: 1 },
        { id: 'pdf-sub', name: 'PDF Documents', path: 'Chat/mohammed/Pdf', section: 'Chat', fileCount: 14, level: 2 },
        { id: 'active-folder', name: 'Financial Reports', path: 'Chat/mohammed/Finance', section: 'Chat', fileCount: 8, level: 1 },
      ]
      const folder = sampleFolders[Math.min(si, 3)]
      return (
        <div className='mx-auto my-auto w-80 max-w-full p-3 bg-muted/10 rounded-2xl border border-border/80 shadow-xs'>
          <DsFolderTreeItem
            folder={folder}
            isFolderActive={si === 3}
            isExpanded={si === 1}
            onToggleExpand={(id) => { toast.info(`Toggle folder: ${id}`) }}
            onSelectFolder={(f) => { toast.info(`Selected folder: ${f.name}`) }}
          />
        </div>
      )
    },
    usageCode: (si) => `import { FolderTreeItem } from '@amogads/ui'

export default function FolderTreeDemo() {
  return (
    <FolderTreeItem
      folder={{ id: '1', name: 'Finance', path: 'Files/Finance', fileCount: 12, level: ${Math.min(si, 2)} }}
      isFolderActive={${si === 3}}
      isExpanded={${si === 1}}
      onToggleExpand={(id) => toggle(id)}
      onSelectFolder={(f) => select(f)}
    />
  )
}`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ KANBAN BOARD SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'file-explorer',
    name: 'File Explorer',
    category: 'Files',
    badge: 'Custom File Explorer',
    description: 'Compact nested file explorer matching the Message page file category, with expandable folders, file counts, search state, and active-folder highlighting.',
    filePath: 'src/components/base-ui/file-explorer.tsx',
    states: [
      { label: 'Expanded Folder Tree', description: 'Three-level Chat, user workspace, and category folder navigation' },
      { label: 'Active Folder', description: 'Selected folder with indigo highlight and left accent bar' },
      { label: 'Search Empty State', description: 'No matching folders message for filtered results' },
      { label: 'Video Folder Selected', description: 'Selected Videos category matching the supplied reference design' },
    ],
    renderPreview: (si) => {
      const sampleFolders = [
        { id: 'Chat', name: 'Chat', fileCount: 7, level: 0 },
        { id: 'user-email', name: 'n.rajukrishna@gmail.com', fileCount: 7, parentId: 'Chat', level: 1 },
        { id: 'Images', name: 'Images', fileCount: 0, parentId: 'user-email', level: 2 },
        { id: 'Pdf', name: 'Pdf', fileCount: 0, parentId: 'user-email', level: 2 },
        { id: 'Doc', name: 'Doc', fileCount: 0, parentId: 'user-email', level: 2 },
        { id: 'Xls', name: 'Xls', fileCount: 0, parentId: 'user-email', level: 2 },
        { id: 'Videos', name: 'Videos', fileCount: 0, parentId: 'user-email', level: 2 },
      ]

      return (
        <div className='mx-auto my-auto w-full max-w-sm rounded-2xl border border-border/80 bg-background p-2 shadow-md'>
          <FileExplorer
            folders={sampleFolders}
            selectedFolderId={si === 3 ? 'Videos' : si === 1 ? 'Pdf' : null}
            defaultExpandedFolderIds={['Chat', 'user-email']}
            isSearching={si === 2}
            searchQuery='Invoices'
            onToggleExpand={(id) => { toast.info(`Toggle folder: ${id}`) }}
            onSelectFolder={(folder) => { toast.info(`Selected folder: ${folder.name}`) }}
          />
        </div>
      )
    },
    usageCode: () => `import { FileExplorer } from '@/components/base-ui/file-explorer'

<FileExplorer
  folders={folders}
  selectedFolderId={selectedFolderId}
  expandedFolderIds={expandedFolderIds}
  onToggleExpand={(folderId) => toggleFolder(folderId)}
  onSelectFolder={(folder) => selectFolder(folder)}
/>`,
  },

  {
    id: 'complete-kanban-board',
    name: 'Complete Kanban Board Template',
    category: 'Kanban Board',
    badge: 'Kanban Board',
    description: 'Full interactive Kanban Board template featuring draggable task columns (To Do, In Progress, Under Review, Completed), priority badges, assignee avatars, progress tracking, column actions, and task modals.',
    filePath: 'src/features/kanbantemplate/index.tsx',
    states: [
      { label: 'Kanban Board Template', description: 'Full responsive draggable Kanban Board template ready to reuse' },
    ],
    renderPreview: (si) => <CompleteKanbanBoardPreview stateIndex={si} />,
    usageCode: () => `// Complete Kanban Board Component
import KanbanTemplate from '@/features/kanbantemplate'

export default function KanbanPage() {
  return <KanbanTemplate embedded={true} />
}`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ VOUCHERS SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'complete-vouchers-page',
    name: 'Voucher Form (AI OCR & Print)',
    category: 'Vouchers',
    badge: 'Voucher Form',
    description: 'Complete interactive 3-step Voucher creation form (Upload Document, Edit Fields, Voucher Preview) featuring OCR document parser (PDF, PNG, JPG, DOCX), structured field editor (ReviewPanel), and document print preview.',
    filePath: 'src/features/vouchers/components/invoice-maker.tsx',
    states: [
      { label: 'Voucher Creation Form', description: 'Interactive 3-step voucher wizard with AI OCR document parser and review panel' },
    ],
    renderPreview: (si) => <CompleteVouchersPagePreview stateIndex={si} />,
    usageCode: () => `// Standalone Voucher Creation Form Component
import { InvoiceMaker } from '@/features/vouchers/components/invoice-maker'

export default function NewVoucherPage() {
  return <InvoiceMaker />
}`,
  },

  //----new vouncher scan 
  {
    id: 'new-voucher-scan',
    name: 'New Voucher Scan',
    category: 'Vouchers',
    badge: 'Voucher Scan',
    description: 'Voucher document processing workflow featuring the file metadata upload form on Step 1 with auto OCR extraction.',
    filePath: 'src/features/MessageComponentGallery/previews/NewVouncherScan.tsx',
    states: [
      { label: 'Step 1: File Upload Form', description: 'Document upload with metadata fields' },
      { label: 'Step 2: Edit Fields', description: 'Review auto-parsed voucher fields' },
      { label: 'Step 3: Voucher Preview', description: 'Voucher preview and print' },
    ],
    renderPreview: (stateIndex) => <NewVouncherScan stateIndex={stateIndex} />,
    usageCode: () => `import { NewVouncher } from '@/features/MessageComponentGallery/previews'\n\nexport default function Page() {\n  return <NewVouncher />\n}`,
  },

  //----New Vounhcer 

  {
    id: 'new-vouncher',
    name: 'New Voucher ',
    category: 'Vouchers',
    badge: 'New Voucher',
    description: 'Voucher document processing workflow featuring the file metadata upload form on Step 1 with auto OCR extraction.',
    filePath: 'src/features/MessageComponentGallery/previews/NewVouncher.tsx',
    states: [
      { label: 'Step 1: File Upload Form', description: 'Document upload with metadata fields' },
      { label: 'Step 2: Edit Fields', description: 'Review auto-parsed voucher fields' },
      { label: 'Step 3: Voucher Preview', description: 'Voucher preview and print' },
    ],
    renderPreview: (stateIndex) => <NewVouncher stateIndex={stateIndex} />,
    usageCode: () => `import { NewVouncher } from '@/features/MessageComponentGallery/previews'\n\nexport default function Page() {\n  return <NewVouncher />\n}`,
  },

  {
    id: 'order-panel',
    name: 'Order Panel',
    category: 'Order Custom UI',
    badge: 'Order Panel',
    description: 'Reusable Purchase Order and Approved panel with sticky controls and independently scrolling cards.',
    filePath: 'src/components/order-custom-components/order-panel/index.tsx',
    states: [{ label: 'Order Card Panel', description: 'Sticky tabs, search, New action, filters, and mock financial-year cards' }],
    renderPreview: () => <div className='mx-auto h-[620px] w-full max-w-md overflow-hidden rounded-xl border'><OrderPanel records={mockOrderPanelRecords} approvedRecords={mockApprovedOrderPanelRecords} tabs={[{ value: 'purchase-order', label: 'Purchase Order' }, { value: 'approved', label: 'Approved' }]} labels={{ searchPlaceholder: 'Search PurchaseOrder...', newAction: 'Purchase Order' }} /></div>,
    usageCode: () => `import { OrderPanel } from '@/components/order-custom-components/order-panel'
import { mockOrderPanelRecords, mockApprovedOrderPanelRecords } from '@/features/MessageComponentGallery/mocks/order-panel.mock'

export default function OrderPanelExample() {
  return <div className='h-[620px]'><OrderPanel records={mockOrderPanelRecords} approvedRecords={mockApprovedOrderPanelRecords} tabs={[{ value: 'purchase-order', label: 'Purchase Order' }, { value: 'approved', label: 'Approved' }]} labels={{ searchPlaceholder: 'Search PurchaseOrder...', newAction: 'Purchase Order' }} /></div>
}`,
  },

  {
    id: 'order-table',
    name: 'Order Table',
    category: 'Order Custom UI',
    badge: 'Order Table',
    description: 'Order records table with search, status, date filters, columns, cards, and row actions.',
    filePath: 'src/components/order-custom-components/order-table/index.tsx',
    states: [
      { label: 'Purchase Order Records', description: 'Mock Purchase Order records with table and card views' },
    ],
    renderPreview: () => <OrderRecords records={mockOrderRecords.filter((record) => record.status !== 'approved')} />,
    usageCode: () => `import { OrderRecords } from '@/components/order-custom-components/order-table'
import { mockOrderRecords } from '@/features/MessageComponentGallery/mocks/order-table.mock'

export default function OrderTable() {
  return <OrderRecords records={mockOrderRecords} />
}`,
  },

  {
    id: 'order-approved',
    name: 'Order Approved',
    category: 'Order Custom UI',
    badge: 'Order Approved',
    description: 'Approved order records table with search and filters.',
    filePath: 'src/components/order-custom-components/order-table/approved.tsx',
    states: [{ label: 'Approved Orders', description: 'Approved order records without internal tabs' }],
    renderPreview: () => <OrderApprovedRecords records={mockOrderRecords.filter((record) => record.status === 'approved')} />,
    usageCode: () => `import { OrderApprovedRecords } from '@/components/order-custom-components/order-table/approved'
import { mockOrderRecords } from '@/features/MessageComponentGallery/mocks/order-table.mock'

export default function OrderApproved() {
  return <OrderApprovedRecords records={mockOrderRecords.filter((record) => record.status === 'approved')} />
    }`,
  },

  {
    id: 'order-table-top-bar',
    name: 'Order Top Bar',
    category: 'Order Custom UI',
    badge: 'Order Table',
    description: 'Reusable order title and description bar.',
    filePath: 'src/components/order-custom-components/order-table/top-bar.tsx',
    states: [{ label: 'Order Header', description: 'Title and supporting description' }],
    renderPreview: () => <OrderTableTopBarPreview />,
    usageCode: () => `import { OrderTableTopBar } from '@/components/order-custom-components/order-table/top-bar'

<OrderTableTopBar title='Order' description='View and filter order records.' />`,
  },

  {
    id: 'order-table-search',
    name: 'Order Search',
    category: 'Order Custom UI',
    badge: 'Order Table',
    description: 'Search input used by the order records view.',
    filePath: 'src/components/order-custom-components/order-table/search.tsx',
    states: [{ label: 'Search Orders', description: 'Controlled order search field' }],
    renderPreview: () => <OrderTableSearchPreview />,
    usageCode: () => `import { OrderTableSearch } from '@/components/order-custom-components/order-table/search'

<OrderTableSearch value={query} onChange={setQuery} />`,
  },

  {
    id: 'order-table-toolbar',
    name: 'Order Toolbar',
    category: 'Order Custom UI',
    badge: 'Order Table',
    description: 'Order status, date, column, and table/card view controls.',
    filePath: 'src/components/order-custom-components/order-table/toolbar.tsx',
    states: [{ label: 'Table Controls', description: 'Search, filters, columns, and view switcher' }],
    renderPreview: () => <OrderTableToolbarPreview />,
    usageCode: () => `import { OrderTableToolbar } from '@/components/order-custom-components/order-table/toolbar'

<OrderTableToolbar {...toolbarProps} />`,
  },

  {
    id: 'order-table-grid',
    name: 'Order Table Grid',
    category: 'Order Custom UI',
    badge: 'Order Table',
    description: 'Shadcn table component for purchase order records.',
    filePath: 'src/components/order-custom-components/order-table/table.tsx',
    states: [{ label: 'Records Grid', description: 'Checkboxes, columns, status badges, and row actions' }],
    renderPreview: () => <OrderTablePreview />,
    usageCode: () => `import { OrderTable } from '@/components/order-custom-components/order-table/table'

<OrderTable records={records} visibleColumns={visibleColumns} />`,
  },

  {
    id: 'order-table-cards',
    name: 'Order Table Cards',
    category: 'Order Custom UI',
    badge: 'Order Table',
    description: 'Responsive card layout for order records.',
    filePath: 'src/components/order-custom-components/order-table/cards.tsx',
    states: [{ label: 'Card Records', description: 'Responsive order card collection' }],
    renderPreview: () => <OrderTableCardsPreview />,
    usageCode: () => `import { OrderTableCards } from '@/components/order-custom-components/order-table/cards'

<OrderTableCards records={records} />`,
  },

  {
    id: 'order-card',
    name: 'Order Card',
    category: 'Order Custom UI',
    badge: 'Order Table',
    description: 'Single purchase order card with metadata and actions.',
    filePath: 'src/components/order-custom-components/order-table/card.tsx',
    states: [{ label: 'Single Order Card', description: 'Responsive record card' }],
    renderPreview: () => <OrderCardPreview />,
    usageCode: () => `import { OrderCard } from '@/components/order-custom-components/order-table/card'

<OrderCard record={record} />`,
  },

  {
    id: 'order-table-row-menu',
    name: 'Order Row Menu',
    category: 'Order Custom UI',
    badge: 'Order Table',
    description: 'Three-dot menu for order row and card actions.',
    filePath: 'src/components/order-custom-components/order-table/row-menu.tsx',
    states: [{ label: 'Three Dot Menu', description: 'Open, duplicate, and archive actions' }],
    renderPreview: () => <OrderTableRowMenuPreview />,
    usageCode: () => `import { OrderTableRowMenu } from '@/components/order-custom-components/order-table/row-menu'

<OrderTableRowMenu record={record} />`,
  },

  {
    id: 'order-status-badge',
    name: 'Order Status Badge',
    category: 'Order Custom UI',
    badge: 'Order Table',
    description: 'Reusable status badge for order records.',
    filePath: 'src/components/order-custom-components/order-table/status-badge.tsx',
    states: [{ label: 'Order Statuses', description: 'Draft, active, posted, and approved' }],
    renderPreview: () => <OrderStatusBadgePreview />,
    usageCode: () => `import { OrderStatusBadge } from '@/components/order-custom-components/order-table/status-badge'

<OrderStatusBadge status='active' />`,
  },

  {
    id: 'order-file-upload',
    name: 'Order File Upload',
    category: 'Order Custom UI',
    badge: 'New Order',
    description: 'Reusable file upload and attachment list for the Order form.',
    filePath: 'src/components/order-custom-components/order-file-upload.tsx',
    states: [{ label: 'Attachment Upload', description: 'Upload, view, download, and remove files' }],
    renderPreview: () => <OrderFileUploadPreview />,
    usageCode: () => `import { OrderFileUpload } from '@/components/order-custom-components/order-file-upload'

<OrderFileUpload attachments={attachments} onAddAttachments={handleUpload} onRemoveAttachment={handleRemove} />`,
  },

  {
    id: 'zrimo-viewer-mock',
    name: 'Zrimo Viewer',
    category: 'Zrimo Viewer',
    badge: 'Zrimo Viewer',
    description: 'Reusable Zrimo document viewer with one mock Order PDF.',
    filePath: 'src/components/zrimo-viewer/MockZrimoViewer.tsx',
    states: [
      { label: 'Mock PDF Viewer', description: 'One mock PDF rendered through Zrimo Viewer' },
    ],
    renderPreview: () => <MockZrimoViewer />,
    usageCode: () => `import MockZrimoViewer from '@/components/zrimo-viewer/MockZrimoViewer'

export default function ViewerPage() {
  return <MockZrimoViewer />
}`,
  },

  ...baseComponentGalleryEntries,




  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ ANALYTICS SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'complete-analytics-dashboard',
    name: 'Analytics Dashboard',
    category: 'Analytics',
    badge: 'Analytics',
    description: 'Complete analytics dashboard component featuring weekly traffic overview line chart, click metric cards (+12.4%), unique visitors, bounce rate, average session duration, top referrers, and device distribution lists.',
    filePath: 'src/features/dashboard/components/analytics.tsx',
    states: [
      { label: 'Analytics Dashboard', description: 'Full responsive analytics overview with charts, metrics, and referrer lists' },
    ],
    renderPreview: (si) => <AnalyticsPreview stateIndex={si} />,
    usageCode: () => `// Analytics Dashboard Component
import { Analytics } from '@/features/dashboard/components/analytics'

export default function AnalyticsPage() {
  return <Analytics />
}`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ STATS SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'complete-stats-blocks',
    name: 'Stats Blocks Collection',
    category: 'Stats',
    badge: 'Stats Blocks',
    description: 'Complete collection of 15 beautifully styled metric & stats blocks: Trending indicators, border cards, badges, status indicators, circular progress rings, area sparklines, and usage breakdown bars.',
    filePath: 'src/features/dashboard/components/stats.tsx',
    states: [
      { label: 'All Stats Blocks (15)', description: 'Complete collection of 15 metric & stats cards' },
    ],
    renderPreview: () => <StatsPreview />,
    usageCode: () => `// Stats Component
import { Stats } from '@/features/dashboard/components/stats'

export default function StatsPage() {
  return <Stats />
}`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ DATA CARDS SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'card-19-integration',
    name: 'Card 19 - Integration Card',
    category: 'Data Cards',
    badge: 'Integration',
    description: 'App integration card featuring Slack integration status, toggle switch, connection badge, description, and settings link.',
    filePath: 'src/features/MessageComponentGallery/previews/DataCardsPreview.tsx',
    states: [
      { label: 'Integration Card', description: 'App integration card with toggle switch and status badge' },
    ],
    renderPreview: () => <IntegrationCardPreview />,
    usageCode: () => `import { IntegrationCardPreview } from '@/features/MessageComponentGallery/previews'\n\nexport default function CardPage() {\n  return <IntegrationCardPreview />\n}`,
  },

  {
    id: 'card-18-credit-card',
    name: 'Card 18 - Credit Card',
    category: 'Data Cards',
    badge: 'Credit Card',
    description: 'Sleek credit card component featuring EMV chip, contactless wave icon, card number, cardholder name, expiration date, and Visa logo.',
    filePath: 'src/features/MessageComponentGallery/previews/DataCardsPreview.tsx',
    states: [
      { label: 'Credit Card', description: 'Dark gradient credit card with EMV chip and details' },
    ],
    renderPreview: () => <CreditCardPreview />,
    usageCode: () => `import { CreditCardPreview } from '@/features/MessageComponentGallery/previews'\n\nexport default function CardPage() {\n  return <CreditCardPreview />\n}`,
  },

  {
    id: 'card-17-ecommerce-variant',
    name: 'Card 17 - Ecommerce Product Variant Card',
    category: 'Data Cards',
    badge: 'Ecommerce',
    description: 'Product card featuring product image, rating stars, price discount tag, interactive color swatches, size selector buttons, and Add to Cart button.',
    filePath: 'src/features/MessageComponentGallery/previews/DataCardsPreview.tsx',
    states: [
      { label: 'Ecommerce Variant Card', description: 'Product variant card with color & size selectors' },
    ],
    renderPreview: () => <EcommerceProductCardPreview />,
    usageCode: () => `import { EcommerceProductCardPreview } from '@/features/MessageComponentGallery/previews'\n\nexport default function CardPage() {\n  return <EcommerceProductCardPreview />\n}`,
  },

  {
    id: 'card-11-assign-task',
    name: 'Card 11 - Assign Task Card',
    category: 'Data Cards',
    badge: 'Assign Task',
    description: 'Task assignment card featuring priority badge, task description, assignee selector avatar, due date indicator, and Assign Task confirm button.',
    filePath: 'src/features/MessageComponentGallery/previews/DataCardsPreview.tsx',
    states: [
      { label: 'Assign Task Card', description: 'Task assignment card with priority badge and assignee selector' },
    ],
    renderPreview: () => <AssignTaskCardPreview />,
    usageCode: () => `import { AssignTaskCardPreview } from '@/features/MessageComponentGallery/previews'\n\nexport default function CardPage() {\n  return <AssignTaskCardPreview />\n}`,
  },

  {
    id: 'card-10-appointment',
    name: 'Card 10 - Appointment Card',
    category: 'Data Cards',
    badge: 'Appointment',
    description: 'Medical & Meeting appointment card featuring practitioner avatar, confirmation status badge, scheduled date & time, location room, and reschedule/join actions.',
    filePath: 'src/features/MessageComponentGallery/previews/DataCardsPreview.tsx',
    states: [
      { label: 'Appointment Card', description: 'Appointment card with date, time, location, and action buttons' },
    ],
    renderPreview: () => <AppointmentCardPreview />,
    usageCode: () => `import { AppointmentCardPreview } from '@/features/MessageComponentGallery/previews'\n\nexport default function CardPage() {\n  return <AppointmentCardPreview />\n}`,
  },

  {
    id: 'card-06-statistics',
    name: 'Card 06 - Statistics Card',
    category: 'Data Cards',
    badge: 'Statistics',
    description: 'Revenue & Metric statistics card featuring primary metric value ($128,450.00), growth percentage badge (+18.4%), mini sparkline visualization, and target achievement ratio.',
    filePath: 'src/features/MessageComponentGallery/previews/DataCardsPreview.tsx',
    states: [
      { label: 'Statistics Card', description: 'Metric stat card with percent growth badge and sparkline' },
    ],
    renderPreview: () => <StatisticsCardPreview />,
    usageCode: () => `import { StatisticsCardPreview } from '@/features/MessageComponentGallery/previews'\n\nexport default function CardPage() {\n  return <StatisticsCardPreview />\n}`,
  },

  {
    id: 'card-07-financial-metrics',
    name: 'Card 07 - Financial Metrics Card',
    category: 'Data Cards',
    badge: 'Financial',
    description: 'Financial metrics card featuring key performance indicators, revenue projections, and budget variance visualization.',
    filePath: 'src/features/MessageComponentGallery/previews/DataCardsPreview.tsx',
    states: [
      { label: 'Financial Metrics Card', description: 'Financial metric card with performance indicators' },
    ],
    renderPreview: () =>  <FinancialCardPreview/>,
    usageCode: () => `import { FinancialCardPreview } from '@/features/MessageComponentGallery/previews'\n\nexport default function CardPage() {\n  return <FinancialCardPreview />\n}`,
  },
  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ CHARTS SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'area-chart-card',
    name: 'Area Chart Card',
    category: 'Charts',
    badge: 'Area Chart',
    description: 'Responsive Area Chart component featuring dual gradient filled paths, time range selectors (30d / 7d), interactive tooltip tooltips, and total desktop/mobile visitor metrics.',
    filePath: 'src/features/charttemplate/components/AreaChartCard.tsx',
    states: [
      { label: 'Area Chart', description: 'Gradient area chart with time range selector' },
    ],
    renderPreview: () => <AreaChartPreview />,
    usageCode: () => `import { AreaChartCard } from '@/features/charttemplate/components/AreaChartCard'\n\nexport default function ChartPage() {\n  return <AreaChartCard />\n}`,
  },

  {
    id: 'bar-chart-card',
    name: 'Bar Chart Card',
    category: 'Charts',
    badge: 'Bar Chart',
    description: 'Stacked Bar Chart component displaying multi-series data bars (Desktop vs Mobile) with date axis formatting, legend indicators, and responsive card wrapper.',
    filePath: 'src/features/charttemplate/components/BarChartCard.tsx',
    states: [
      { label: 'Bar Chart', description: 'Stacked bar chart with dual series breakdown' },
    ],
    renderPreview: () => <BarChartPreview />,
    usageCode: () => `import { BarChartCard } from '@/features/charttemplate/components/BarChartCard'\n\nexport default function ChartPage() {\n  return <BarChartCard />\n}`,
  },

  {
    id: 'line-chart-card',
    name: 'Line Chart Card',
    category: 'Charts',
    badge: 'Line Chart',
    description: 'Smooth curved Line Chart component featuring multi-line metrics, active dot highlights, custom tooltip content, and responsive container scaling.',
    filePath: 'src/features/charttemplate/components/LineChartCard.tsx',
    states: [
      { label: 'Line Chart', description: 'Curved multi-line trend chart' },
    ],
    renderPreview: () => <LineChartPreview />,
    usageCode: () => `import { LineChartCard } from '@/features/charttemplate/components/LineChartCard'\n\nexport default function ChartPage() {\n  return <LineChartCard />\n}`,
  },

  {
    id: 'pie-chart-card',
    name: 'Pie & Donut Chart Card',
    category: 'Charts',
    badge: 'Pie Chart',
    description: 'Donut Pie Chart component displaying category distributions, central summary label, colored segment keys, and total percentage breakdown.',
    filePath: 'src/features/charttemplate/components/PieChartCard.tsx',
    states: [
      { label: 'Pie & Donut Chart', description: 'Donut chart with category legend keys' },
    ],
    renderPreview: () => <PieChartPreview />,
    usageCode: () => `import { PieChartCard } from '@/features/charttemplate/components/PieChartCard'\n\nexport default function ChartPage() {\n  return <PieChartCard />\n}`,
  },

  {
    id: 'radar-chart-card',
    name: 'Radar Chart Card',
    category: 'Charts',
    badge: 'Radar Chart',
    description: 'Polygonal Radar Chart component comparing multi-axis performance metrics across desktop and mobile platforms with custom grid colors.',
    filePath: 'src/features/charttemplate/components/RadarChartCard.tsx',
    states: [
      { label: 'Radar Chart', description: 'Multi-axis radar polygon chart' },
    ],
    renderPreview: () => <RadarChartPreview />,
    usageCode: () => `import { RadarChartCard } from '@/features/charttemplate/components/RadarChartCard'\n\nexport default function ChartPage() {\n  return <RadarChartCard />\n}`,
  },

  {
    id: 'radial-chart-card',
    name: 'Radial Bar Chart Card',
    category: 'Charts',
    badge: 'Radial Chart',
    description: 'Concentric Radial Bar Chart displaying percentage completion rings with central metric text and subtle background tracks.',
    filePath: 'src/features/charttemplate/components/RadialChartCard.tsx',
    states: [
      { label: 'Radial Chart', description: 'Circular radial progress rings' },
    ],
    renderPreview: () => <RadialChartPreview />,
    usageCode: () => `import { RadialChartCard } from '@/features/charttemplate/components/RadialChartCard'\n\nexport default function ChartPage() {\n  return <RadialChartCard />\n}`,
  },

  {
    id: 'tooltip-chart-card',
    name: 'Tooltip & Formatted Chart Card',
    category: 'Charts',
    badge: 'Tooltip Chart',
    description: 'Advanced Interactive Chart featuring custom popover tooltips, currency formatters, date range toggles, and detail data inspection.',
    filePath: 'src/features/charttemplate/components/TooltipChartCard.tsx',
    states: [
      { label: 'Tooltip Chart', description: 'Interactive chart with popover detail inspector' },
    ],
    renderPreview: () => <TooltipChartPreview />,
    usageCode: () => `import { TooltipChartCard } from '@/features/charttemplate/components/TooltipChartCard'\n\nexport default function ChartPage() {\n  return <TooltipChartCard />\n}`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ MAPS SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  ...baseChartGalleryEntries,

  {
    id: 'complete-map-template',
    name: 'Interactive Map Template',
    category: 'Maps',
    badge: 'Map View',
    description: 'Full interactive Leaflet/MapLibre map component with location search bar (`MapSearchBar`), custom pin markers, popup detail cards (`MapPopup`), explore location panels, and zoom controls.',
    filePath: 'src/features/map/index.tsx',
    states: [
      { label: 'Interactive Map', description: 'Full responsive map view with search bar and location markers' },
    ],
    renderPreview: (si) => <MapPreview stateIndex={si} />,
    usageCode: () => `// Complete Map Template Component
import MapPage from '@/features/map'

export default function MapScreen() {
  return <MapPage />
}`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ MAIL SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'complete-mail-page',
    name: 'Complete Mail Page (Layout)',
    category: 'Mail',
    badge: 'Mail Page',
    description: 'Full split-screen Mail Page layout showing the interactive left sidebar (Inbox/Sent tabs, search bar, email cards, pagination) combined with the active email reader and composer.',
    filePath: 'src/features/Message/index.tsx',
    states: [
      { label: 'Interactive Live Mail Page', description: 'Full responsive dual-pane layout with email switching and compose mode' },
    ],
    renderPreview: (_si, opts) => <CompleteMailPagePreview isMobileView={opts?.isMobileView} />,
    usageCode: (_si) => `<div className="flex h-full w-full">
  <div className="w-80 border-r">
    <SidebarHeader unreadCount={unreadCount} />
    <CategoryToolbar categoryFilter="mail" />
    <SubTabsBar categoryFilter="mail" activeTab={activeTab} onTabChange={setActiveTab} />
    <SidebarSearchBar searchQuery={query} setSearchQuery={setQuery} categoryFilter="mail" />
    <div className="overflow-y-auto">
      {emails.map(email => (
        <EmailCardItem key={email.id} email={email} isSelected={selectedId === email.id} onSelect={setSelectedEmail} />
      ))}
    </div>
    <SidebarPagination page={page} limit={20} total={total} />
  </div>

  <div className="flex-1">
    {isComposing ? (
      <NewEmail onCancel={() => setIsComposing(false)} onSend={handleSend} onSaveDraft={handleDraft} />
    ) : selectedEmail ? (
      <EmailView email={selectedEmail} onBack={handleBack} onDelete={handleDelete} />
    ) : null}
  </div>
</div>`,
  },

  {
    id: 'email-view',
    name: 'Email View (Full Reader)',
    category: 'Mail',
    badge: 'Email Reader',
    description: 'Complete email viewing screen with sender information, recipient badges, CC/BCC display, sanitized HTML body, download buttons, attachments grid, and reply composer.',
    filePath: 'src/features/Message/components/emails/email-view.tsx',
    states: [
      { label: 'Default', description: 'Full email reader with attachments' },
    ],
    renderPreview: (_si) => <MailViewPreview />,
    usageCode: (_si) => `<EmailView
  email={mockEmail}
  onBack={() => navigateBack()}
  onDelete={(id) => deleteEmail(id)}
  onStartChat={() => startChatWithSender()}
  onPreviewAttachment={(attachment) => previewDocument(attachment)}
/>`,
  },

  {
    id: 'new-email',
    name: 'New Email (Composer Modal)',
    category: 'Mail',
    badge: 'New Email',
    description: 'Full-featured email composer with To/CC/BCC recipient fields, Subject input, Template dropdown, Priority flags, Attachment picker with upload progress, and Rich text editor.',
    filePath: 'src/features/Message/components/emails/new-email.tsx',
    states: [
      { label: 'Default Composer', description: 'Full new email creation screen' },
    ],
    renderPreview: (_si) => <NewEmailPreview />,
    usageCode: (_si) => `<NewEmail
  onCancel={() => setIsComposing(false)}
  onSend={(emailData) => handleSendEmail(emailData)}
  onSaveDraft={(emailData) => handleSaveDraft(emailData)}
  onPreviewAttachment={(attachment) => handlePreviewAttachment(attachment)}
/>`,
  },

  {
    id: 'email-editor',
    name: 'Email Editor (Inline Reply)',
    category: 'Mail',
    badge: 'Inline Reply',
    description: 'Inline quick reply editor with rich text toolbar (Bold, Italic, Strikethrough, Code, H1-H6 headings, Lists, Links, Undo/Redo), Cmd+J AI autocomplete tip, and send button.',
    filePath: 'src/features/Message/components/emails/email-editor.tsx',
    states: [
      { label: 'Default Reply Editor', description: 'Inline reply box with toolbar' },
    ],
    renderPreview: (_si) => <EmailEditorPreview />,
    usageCode: (_si) => `<EmailEditor
  recipientName="Jordan Lee"
  recipientEmail="jordan@demo.com"
  onSend={(content) => handleSendReply(content)}
/>`,
  },

  {
    id: 'email-detail',
    name: 'Email Detail View',
    category: 'Mail',
    badge: 'Email Detail',
    description: 'Structured email reader displaying sender avatar, timestamp, sanitized HTML email body or newsletter deal mockup, action icons, and reply composer.',
    filePath: 'src/features/Message/components/emails/email-detail.tsx',
    states: [
      { label: 'Email 1', description: 'Project update email' },
      { label: 'Email 2', description: 'Meeting notes' },
    ],
    renderPreview: (_si) => <EmailDetailPreview />,
    usageCode: (_si) => `<EmailDetail
  email={mockEmail}
  onSendReply={(content) => handleSendReply(content)}
  onDelete={(id) => handleDelete(id)}
  onArchive={(id) => handleArchive(id)}
/>`,
  },

  {
    id: 'email-card-item',
    name: 'Email Card Item',
    category: 'Mail',
    badge: 'Email Card',
    description: 'Email list item card. Shows sender avatar, name, subject, preview snippet, labels, unread dot, timestamp, and 10-action dropdown menu.',
    filePath: 'src/features/Message/components/sidebar/email-card-item.tsx',
    states: [
      { label: 'Unread', description: 'Unread email with bold styling' },
      { label: 'Read', description: 'Read email, lighter styling' },
      { label: 'Selected', description: 'Active / selected state' },
      { label: 'With Attachment', description: 'Email with file attachment' },
    ],
    renderPreview: (si) => {
      const email = si === 3 ? mockEmails[0] : si === 1 ? mockEmails[1] : si === 2 ? { ...mockEmails[0], read: false } : mockEmails[2]
      return (
        <div className='w-full flex flex-col items-start justify-start'>
          <EmailCardItem
            email={email}
            isSelected={si === 2}
            isCollapsed={false}
            onSelect={noop}
          />
        </div>
      )
    },
    usageCode: (si) => `<EmailCardItem
  email={mockEmail}
  isSelected={${si === 2}}
  isCollapsed={false}
  onSelect={(email) => setSelectedEmail(email)}
/>`,
  },

  {
    id: 'email-list-skeleton',
    name: 'Email List Skeleton',
    category: 'Mail',
    badge: 'Skeleton',
    description: 'Animated loading skeleton displayed in the sidebar while emails are being fetched.',
    filePath: 'src/features/Message/components/sidebar/email-list-skeleton.tsx',
    states: [
      { label: 'Default', description: 'Loading placeholder' },
    ],
    renderPreview: (_si) => (
      <div className='w-full flex flex-col items-start justify-start'>
        <EmailListSkeleton />
      </div>
    ),
    usageCode: (_si) => `// Show during email fetch
{isEmailsLoading && <EmailListSkeleton />}`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ CHAT SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'chat-sidebar',
    name: 'Chat Sidebar',
    category: 'Chat',
    badge: 'Chat Sidebar',
    description: 'Master sidebar container with subtabs (Chats, Contact, Groups, Folder), search bar, category divider line with count, and a scrollable conversation list.',
    filePath: 'src/design-system/components/chat/chat-sidebar.tsx',
    states: [
      { label: 'Interactive Sidebar', description: 'Chats list with subtabs and search' },
      { label: 'Groups Tab', description: 'Filtered to groups' },
    ],
    renderPreview: (si) => (
      <div className='w-full max-w-[340px] h-[520px] rounded-2xl overflow-hidden border border-border/80 bg-background shadow-md'>
        <DsChatSidebar
          tabs={[
            { id: 'chats', label: 'Chats' },
            { id: 'contact', label: 'Contact' },
            { id: 'groups', label: 'Groups' },
            { id: 'folder', label: 'Folder' },
          ]}
          activeTab={si === 1 ? 'groups' : 'chats'}
          onTabChange={(t) => toast.info(`Tab: ${t}`)}
          sectionLabel="CHATS"
          sectionCount={2}
          onSearchChange={() => { }}
        >
          <DsChatCardItem
            id="1"
            title="Aman"
            badgeLabel="Chat"
            time="about 3 hours ago"
            membersCount={2}
            onlineCount={0}
            lastMessage="images (1).jpg"
            isActive={true}
            onClick={() => toast.info('Selected Aman')}
          />
          <DsChatCardItem
            id="2"
            title="DB Alerts"
            badgeLabel="Chat"
            time="10 days ago"
            membersCount={3}
            onlineCount={0}
            lastMessage="Contact Created Ã°Å¸Å¸Â¢ Contact Added By: Bhanuprasad..."
            isActive={false}
            onClick={() => toast.info('Selected DB Alerts')}
          />
        </DsChatSidebar>
      </div>
    ),
    usageCode: () => `<ChatSidebar
  tabs={[
    { id: 'chats', label: 'Chats' },
    { id: 'contact', label: 'Contact' },
    { id: 'groups', label: 'Groups' },
    { id: 'folder', label: 'Folder' },
  ]}
  activeTab={activeTab}
  onTabChange={setActiveTab}
  sectionLabel="CHATS"
  sectionCount={2}
>
  <ChatCardItem
    title="Aman"
    badgeLabel="Chat"
    time="about 3 hours ago"
    membersCount={2}
    onlineCount={0}
    lastMessage="images (1).jpg"
    isActive={true}
  />
  <ChatCardItem
    title="DB Alerts"
    badgeLabel="Chat"
    time="10 days ago"
    membersCount={3}
    onlineCount={0}
    lastMessage="Contact Created..."
  />
</ChatSidebar>`,
  },

  {
    id: 'chat-card-item',
    name: 'Chat Card Item',
    category: 'Chat',
    badge: 'Chat Card',
    description: 'Conversation preview card for sidebar list. Displays contact name, pill badge (Ã°Å¸â€™Â¬ Chat), timestamp, member & online counter, and last message snippet with active left accent stripe.',
    filePath: 'src/design-system/components/chat/chat-card-item.tsx',
    states: [
      { label: 'Active / Selected', description: 'With purple left stripe and tinted background' },
      { label: 'Default / Unselected', description: 'Clean hoverable conversation item' },
      { label: 'Group with Attachment', description: 'Showing file attachment name' },
    ],
    renderPreview: (si) => (
      <div className='w-full max-w-[340px] flex flex-col gap-2 p-2 bg-background border border-border/60 rounded-2xl'>
        <DsChatCardItem
          id="c1"
          title={si === 2 ? 'DB Alerts' : 'Aman'}
          badgeLabel="Chat"
          time={si === 1 ? 'about 3 hours ago' : si === 2 ? '10 days ago' : 'about 3 hours ago'}
          membersCount={si === 2 ? 3 : 2}
          onlineCount={0}
          lastMessage={si === 2 ? 'Contact Created Ã°Å¸Å¸Â¢ Contact Added By: Bhanuprasad...' : 'images (1).jpg'}
          isActive={si === 0}
          onClick={() => toast.info('Conversation clicked')}
        />
      </div>
    ),
    usageCode: (si) => `<ChatCardItem
  title="${si === 2 ? 'DB Alerts' : 'Aman'}"
  badgeLabel="Chat"
  time="${si === 2 ? '10 days ago' : 'about 3 hours ago'}"
  membersCount={${si === 2 ? 3 : 2}}
  onlineCount={0}
  lastMessage="${si === 2 ? 'Contact Created...' : 'images (1).jpg'}"
  isActive={${si === 0}}
  onClick={() => {}}
/>`,
  },

  {
    id: 'chat-input',
    name: 'Chat Input (Composer)',
    category: 'Chat',
    badge: 'Chat Input',
    description: 'Modern messaging pill input container with emoji picker, attachment clip, camera trigger, and circular emerald green microphone/send button.',
    filePath: 'src/design-system/components/chat/chat-input.tsx',
    states: [
      { label: 'Standard Pill Input', description: 'Clean rounded bar with emerald voice action' },
      { label: 'With Typed Text', description: 'Switches action to Send button' },
      { label: 'Replying to Message', description: 'With quote reply header banner' },
    ],
    renderPreview: (si) => (
      <div className='w-full max-w-2xl p-4 bg-background border border-border rounded-2xl shadow-xs'>
        <DsChatInput
          value={si === 1 ? 'Sounds great! Will review the changes.' : ''}
          onChange={() => { }}
          onSend={() => toast.info('Message sent')}
          placeholder="Message"
          showAttachments={true}
          showEmoji={true}
          showCamera={true}
          showVoice={true}
          replyMessage={
            si === 2
              ? {
                senderName: 'Aman',
                content: 'images (1).jpg',
                onClear: () => toast.info('Cleared reply'),
              }
              : undefined
          }
          onAttachmentClick={() => toast.info('Attachment picker opened')}
          onEmojiClick={() => toast.info('Emoji picker opened')}
          onCameraClick={() => toast.info('Camera opened')}
          onVoiceClick={() => toast.info('Recording voice message...')}
        />
      </div>
    ),
    usageCode: (si) => `<ChatInput
  value={text}
  onChange={setText}
  onSend={handleSend}
  placeholder="Message"
  showEmoji={true}
  showAttachments={true}
  showCamera={true}
  showVoice={true}
  ${si === 2 ? `replyMessage={{ senderName: 'Aman', content: 'images (1).jpg' }}` : ''}
/>`,
  },

  {
    id: 'chat-header',
    name: 'Chat Header',
    category: 'Chat',
    badge: 'Chat Header',
    description: 'Conversation header bar with user avatar, status/presence, and exact HeaderActions (Act on this bell, Quick Flag, and 3-dot dropdown menu).',
    filePath: 'src/design-system/components/chat/chat-header.tsx',
    states: [
      { label: 'Direct Chat Header', description: 'User avatar, name, status, and exact HeaderActions' },
      { label: 'Group Channel Header', description: 'Group header with member count and HeaderActions' },
    ],
    renderPreview: (si) => (
      <div className='w-full max-w-lg rounded-xl overflow-hidden border border-border bg-background shadow-xs'>
        <DsChatHeader
          title={si === 1 ? 'Design System Core Team' : 'Mohammed Aman'}
          subtitle={si === 1 ? '8 members' : 'Last seen today at 04:58 PM'}
          status='online'
          isGroup={si === 1}
          memberCount={si === 1 ? 8 : undefined}
          onNotificationClick={() => toast.info('Act on this clicked')}
          onFlagClick={() => toast.info('Flagged message')}
          onReply={() => toast.info('Reply clicked')}
          onForward={() => toast.info('Forward clicked')}
          onPin={() => toast.info('Pinned message')}
          onStar={() => toast.info('Starred message')}
          onFavorite={() => toast.info('Added to favorites')}
          onArchive={() => toast.info('Archived conversation')}
          onActionThis={() => toast.info('Action this task')}
          onDelete={() => toast.error('Delete clicked')}
        />
      </div>
    ),
    usageCode: (si) => `<ChatHeader
  title="${si === 1 ? 'Design System Core Team' : 'Mohammed Aman'}"
  subtitle="${si === 1 ? '8 members' : 'Last seen today at 04:58 PM'}"
  status="online"
  isGroup={${si === 1}}
  memberCount={${si === 1 ? 8 : 'undefined'}}
  onNotificationClick={() => handleActionThis()}
  onFlagClick={() => handleFlag()}
  onReply={() => handleReply()}
  onForward={() => handleForward()}
  onPin={() => handlePin()}
  onStar={() => handleStar()}
  onFavorite={() => handleFavorite()}
  onArchive={() => handleArchive()}
  onDelete={() => handleDelete()}
/>`,
  },

  {
    id: 'chat-message-list',
    name: 'Chat Message List',
    category: 'Chat',
    badge: 'Message List',
    description: 'Scrollable message viewport container with automatic auto-scroll to bottom, infinite scroll top loader for history, and rich bubble rendering for text, live location cards, and media attachments.',
    filePath: 'src/design-system/components/chat/chat-message-list.tsx',
    states: [
      { label: 'Active Message Feed', description: 'Feed with location card and image attachment' },
      { label: 'Empty State', description: 'Zero message fallback' },
      { label: 'Loading History', description: 'Infinite scroll spinner' },
    ],
    renderPreview: (si) => (
      <div className='w-full max-w-xl h-[540px] flex flex-col rounded-2xl overflow-hidden border border-border/80 bg-background shadow-md'>
        <DsChatMessageList
          isLoadingMore={si === 2}
          emptyState={
            <DsChatEmptyState
              title="No messages yet"
              description="Send a message to start this conversation."
            />
          }
        >
          {si === 1 ? null : (
            <div className="space-y-4 p-4">
              {/* Message 1: Document attachment */}
              <DsChatBubble
                senderName="Mohammed Aman"
                time="01:05 PM"
                status="read"
                attachments={[
                  {
                    id: 'doc1',
                    name: 'Dev_ops resume.pdf',
                    size: 507904,
                    type: 'pdf',
                    statusText: 'Parsed',
                  },
                ]}
                onAttachmentPreview={(att) => toast.info(`Previewing ${att.name}`)}
                onAttachmentClick={(att) => toast.info(`Downloading ${att.name}`)}
              />

              {/* Message 2: hy */}
              <DsChatBubble
                senderName="Mohammed Aman"
                content="hy"
                time="09:06 AM"
                status="read"
              />

              {/* Message 3: heello */}
              <DsChatBubble
                senderName="Aman"
                content="heello"
                time="09:07 AM"
              />

              {/* Message 4: hyy */}
              <DsChatBubble
                senderName="Aman"
                content="hyy"
                time="09:52 AM"
              />

              {/* Message 5: checking from amogds */}
              <DsChatBubble
                senderName="Mohammed Aman"
                content="checking from amogds"
                time="09:52 AM"
                status="read"
              />
            </div>
          )}
        </DsChatMessageList>
      </div>
    ),
    usageCode: () => `<ChatMessageList autoScrollToBottom={true}>
  {/* Document Message */}
  <ChatBubble
    senderName="Mohammed Aman"
    time="01:05 PM"
    status="read"
    attachments={[
      { name: 'Dev_ops resume.pdf', size: 507904, type: 'pdf', statusText: 'Parsed' }
    ]}
  />

  {/* Text Message */}
  <ChatBubble
    senderName="Mohammed Aman"
    content="hy"
    time="09:06 AM"
    status="read"
  />

  {/* Incoming Text Message */}
  <ChatBubble
    senderName="Aman"
    content="heello"
    time="09:07 AM"
  />

  <ChatBubble
    senderName="Aman"
    content="hyy"
    time="09:52 AM"
  />

  <ChatBubble
    senderName="Mohammed Aman"
    content="checking from amogds"
    time="09:52 AM"
    status="read"
  />
</ChatMessageList>`,
  },

  {
    id: 'message-bubble',
    name: 'Message Bubble',
    category: 'Chat',
    badge: 'Chat Bubble',
    description: 'Pure, customizable message bubble. Supports text, file/PDF attachments, location cards, status delivery receipts (sent, delivered, read), and interactive reactions.',
    filePath: 'src/design-system/components/chat/chat-bubble.tsx',
    states: [
      { label: 'Location Card', description: 'Map preview with address' },
      { label: 'Image Attachment', description: 'Rich rounded media card' },
      { label: 'Text with Reactions', description: 'Text message and reaction badges' },
    ],
    renderPreview: (si) => (
      <div className='w-full max-w-md p-4 bg-muted/20 border border-border/60 rounded-2xl space-y-3'>
        {si === 0 && (
          <DsChatBubble
            content="Location shared"
            isOwn={false}
            senderName="Aman"
            time="09:53 AM"
            status="read"
            location={{
              title: 'Current Location',
              address: 'Jothwara, Jaipur',
              latitude: 26.9389,
              longitude: 75.7659,
            }}
          />
        )}
        {si === 1 && (
          <DsChatBubble
            isOwn={false}
            senderName="Aman"
            time="09:53 AM"
            status="read"
            attachments={[
              {
                id: 'img1',
                name: 'images (1).jpg',
                url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80',
                size: 145000,
                type: 'image',
              },
            ]}
          />
        )}
        {si === 2 && (
          <DsChatBubble
            content="Got it! Looks super clean and matches the designs."
            isOwn={true}
            senderName="You"
            time="09:55 AM"
            status="read"
            reactions={[
              { emoji: 'Ã°Å¸â€˜Â', count: 2 },
              { emoji: 'Ã°Å¸Å¡â‚¬', count: 1 },
            ]}
          />
        )}
      </div>
    ),
    usageCode: (si) => `<ChatBubble
  isOwn={${si === 2}}
  senderName="${si === 2 ? 'You' : 'Aman'}"
  time="09:53 AM"
  status="read"
  ${si === 0 ? `location={{ title: 'Current Location', address: 'Jothwara, Jaipur', latitude: 26.9389, longitude: 75.7659 }}` : ''}
  ${si === 1 ? `attachments={[{ name: 'images (1).jpg', url: '...', type: 'image' }]}` : ''}
/>`,
  },

  {
    id: 'typing-indicator',
    name: 'Typing Indicator',
    category: 'Chat',
    badge: 'Typing',
    description: 'Smooth 3-dot pulse animation indicating live incoming message activity.',
    filePath: 'src/design-system/components/chat/typing-indicator.tsx',
    states: [
      { label: 'With User Name', description: 'Shows specific user typing' },
      { label: 'Generic', description: 'Simple typing animation' },
    ],
    renderPreview: (si) => (
      <div className='w-full max-w-sm p-3 bg-background border border-border/60 rounded-xl'>
        <DsTypingIndicator
          label={si === 0 ? 'Aman is typing...' : 'Typing...'}
        />
      </div>
    ),
    usageCode: (si) => `<TypingIndicator
  label="${si === 0 ? 'Aman is typing...' : 'Typing...'}"
/>`,
  },

  {
    id: 'chat-empty-state',
    name: 'Chat Empty State',
    category: 'Chat',
    badge: 'Empty State',
    description: 'Clean placeholder screen displayed when no conversation is selected or a message thread is empty.',
    filePath: 'src/design-system/components/chat/chat-empty-state.tsx',
    states: [
      { label: 'Default', description: 'Standard empty conversation placeholder' },
    ],
    renderPreview: () => (
      <div className='w-full max-w-md h-64 flex items-center justify-center rounded-xl border border-border bg-background shadow-xs'>
        <DsChatEmptyState
          title="No conversation selected"
          description="Choose a chat from the sidebar or start a new conversation to begin messaging."
        />
      </div>
    ),
    usageCode: () => `<ChatEmptyState
  title="No conversation selected"
  description="Choose a chat from the sidebar to begin."
/>`,
  },

  {
    id: 'contact-manager',
    name: 'Contact Manager',
    category: 'Chat',
    badge: 'Contacts',
    description: 'Standalone contact management interface. Displays saved contacts with avatar initials, email, status toggle switch, and direct actions for Chat, Edit, and Delete.',
    filePath: 'src/design-system/components/chat/contact-manager.tsx',
    states: [
      { label: 'Saved Contacts List', description: 'Interactive contact manager with action buttons' },
      { label: 'Empty Contacts', description: 'Zero state fallback' },
    ],
    renderPreview: (si) => (
      <div className='w-full max-w-xl p-2'>
        <DsContactManager
          contacts={
            si === 1
              ? []
              : [
                {
                  id: '1',
                  name: 'Aman',
                  email: 'amanmicropay@gmail.com',
                  initials: 'AM',
                  isEnabled: true,
                },
              ]
          }
          onChatClick={(c) => toast.info(`Starting chat with ${c.name}`)}
          onEditClick={(c) => toast.info(`Editing ${c.name}`)}
          onDeleteClick={(c) => toast.info(`Deleted ${c.name}`)}
          onToggleStatus={(c, checked) => toast.info(`${c.name} is now ${checked ? 'enabled' : 'disabled'}`)}
          onAddContact={(newC) => toast.success(`Added ${newC.name} (${newC.email})`)}
        />
      </div>
    ),
    usageCode: () => `<ContactManager
  contacts={[
    { id: '1', name: 'Aman', email: 'amanmicropay@gmail.com', isEnabled: true }
  ]}
  onChatClick={(contact) => openDirectChat(contact.id)}
  onAddContact={(newContact) => saveContact(newContact)}
  onDeleteClick={(contact) => removeContact(contact.id)}
/>`,
  },

  {
    id: 'group-manager',
    name: 'Groups Manager',
    category: 'Chat',
    badge: 'Groups',
    description: 'Group channel manager for creating, searching, and managing team chat groups with member counts and instant chat triggers.',
    filePath: 'src/design-system/components/chat/group-manager.tsx',
    states: [
      { label: 'Active Group Channels', description: 'Interactive group manager with channel cards' },
      { label: 'Empty Groups', description: 'Zero state fallback' },
    ],
    renderPreview: (si) => (
      <div className='w-full max-w-xl p-2'>
        <DsGroupManager
          groups={
            si === 1
              ? []
              : [
                {
                  id: 'g1',
                  name: 'jj',
                  membersCount: 3,
                  ownerEmail: 'itsaman00786@gmail.com',
                  isEnabled: true,
                },
                {
                  id: 'g2',
                  name: 'demo',
                  membersCount: 3,
                  ownerEmail: 'itsaman00786@gmail.com',
                  isEnabled: true,
                },
              ]
          }
          onChatClick={(g) => toast.info(`Opening group ${g.name}`)}
          onEditClick={(g) => toast.info(`Editing group ${g.name}`)}
          onDeleteClick={(g) => toast.info(`Deleted group ${g.name}`)}
          onToggleStatus={(g, checked) => toast.info(`${g.name} is now ${checked ? 'enabled' : 'disabled'}`)}
          onAddGroup={(newG) => toast.success(`Created group ${newG.name}`)}
        />
      </div>
    ),
    usageCode: () => `<GroupManager
  groups={[
    { id: '1', name: 'jj', membersCount: 3, ownerEmail: 'itsaman00786@gmail.com' },
    { id: '2', name: 'demo', membersCount: 3, ownerEmail: 'itsaman00786@gmail.com' }
  ]}
  onChatClick={(group) => openGroupChat(group.id)}
  onAddGroup={(newGroup) => createGroup(newGroup)}
  onDeleteClick={(group) => deleteGroup(group.id)}
/>`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ AI ASSISTANT SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'ai-chat-input',
    name: 'AI Chat Input (Composer)',
    category: 'AI',
    badge: 'AI Input',
    description: 'Pill-shaped multi-model AI chat input. Features prompt textarea, voice microphone trigger, circular send button, and bottom toolbar with AI Model & Tool dropdown selectors.',
    filePath: 'src/design-system/components/ai-chat/ai-chat-input.tsx',
    states: [
      { label: 'Standard Composer', description: 'Clean rounded pill with model & tool toolbar' },
      { label: 'With Prompt Input', description: 'Active send button state' },
      { label: 'Voice Listening', description: 'Voice listening mode active' },
    ],
    renderPreview: (si) => (
      <div className='w-full max-w-2xl p-4 bg-background border border-border/80 rounded-3xl shadow-sm'>
        <DsAiChatInput
          value={si === 1 ? 'Explain the new features of React 19.' : ''}
          onChange={() => { }}
          onSend={() => toast.info('Prompt submitted')}
          placeholder="Ask a question about your data..."
          model="google/gemini-2.5-flash"
          tool="chat"
          isListening={si === 2}
          onVoiceToggle={() => toast.info('Voice toggle')}
          onModelChange={(m) => toast.info(`Selected Model: ${m}`)}
          onToolChange={(t) => toast.info(`Selected Tool: ${t}`)}
          onHistoryClick={() => toast.info('Prompt History opened')}
          onNewChatClick={() => toast.info('Started New AI Chat')}
        />
      </div>
    ),
    usageCode: (si) => `<AiChatInput
  value={prompt}
  onChange={setPrompt}
  onSend={handleSendPrompt}
  placeholder="Ask a question about your data..."
  model="google/gemini-2.5-flash"
  tool="chat"
  onModelChange={setModel}
  onToolChange={setTool}
  onVoiceToggle={handleVoiceToggle}
  onHistoryClick={openHistory}
  onNewChatClick={startNewChat}
/>`,
  },

  {
    id: 'ai-message-list',
    name: 'AI Message List',
    category: 'AI',
    badge: 'Message List',
    description: 'Conversation stream for AI chat with auto-scroll and initial prompt suggestion cards fallback.',
    filePath: 'src/design-system/components/ai-chat/ai-message-list.tsx',
    states: [
      { label: 'Active Conversation Feed', description: 'User question and assistant answer stream' },
      { label: 'Initial Prompt Suggestions', description: 'Zero state prompt cards' },
    ],
    renderPreview: (si) => (
      <div className='w-full max-w-2xl h-[420px] flex flex-col rounded-3xl overflow-hidden border border-border/80 bg-background shadow-md'>
        <DsAiMessageList isEmpty={si === 1} onSelectPrompt={(p) => toast.info(`Selected prompt: ${p}`)}>
          <div className="space-y-3 p-2">
            {/* User Message: hy */}
            <DsAiMessageBubble
              role="user"
              content="hy"
            />

            {/* Assistant Message: Hello! How can I help you today? */}
            <DsAiMessageBubble
              role="assistant"
              content="Hello! How can I help you today?"
              modelName="Gemini 2.5 Flash"
            />
          </div>
        </DsAiMessageList>
      </div>
    ),
    usageCode: (si) => `<AiMessageList isEmpty={${si === 1}} onSelectPrompt={(prompt) => handleSend(prompt)}>
  <AiMessageBubble
    role="user"
    content="hy"
  />
  <AiMessageBubble
    role="assistant"
    content="Hello! How can I help you today?"
    modelName="Gemini 2.5 Flash"
  />
</AiMessageList>`,
  },

  {
    id: 'ai-message-bubble',
    name: 'AI Message Bubble',
    category: 'AI',
    badge: 'AI Bubble',
    description: 'Clean message bubble for AI interactions. Renders user prompts with dark circle avatar, and assistant answers with markdown formatting, syntax highlighting, and citations.',
    filePath: 'src/design-system/components/ai-chat/ai-message-bubble.tsx',
    states: [
      { label: 'Assistant Response with Sources', description: 'Formatted markdown with citations list' },
      { label: 'User Prompt', description: 'Clean user question' },
      { label: 'Thinking / Streaming', description: 'Loading animated dots' },
    ],
    renderPreview: (si) => (
      <div className='w-full max-w-xl p-4 bg-background border border-border/70 rounded-2xl space-y-3'>
        {si === 0 && (
          <DsAiMessageBubble
            role="assistant"
            modelName="Gemini 2.5 Flash"
            content="Hello! How can I help you today? You can ask me to explain code, search documentation, or generate UI components."
            sources={[
              { title: 'AmogDS Documentation', url: 'https://amoga.io' },
              { title: 'Component API Reference', url: 'https://amoga.io/docs' },
            ]}
          />
        )}
        {si === 1 && (
          <DsAiMessageBubble
            role="user"
            content="hy"
          />
        )}
        {si === 2 && (
          <DsAiMessageBubble
            role="assistant"
            content=""
            isLoading={true}
          />
        )}
      </div>
    ),
    usageCode: (si) => `<AiMessageBubble
  role="${si === 1 ? 'user' : 'assistant'}"
  content="${si === 1 ? 'hy' : 'Hello! How can I help you today?'}"
  ${si === 0 ? `modelName="Gemini 2.5 Flash" sources={[{ title: 'Docs', url: '...' }]}` : ''}
  ${si === 2 ? 'isLoading={true}' : ''}
/>`,
  },

  {
    id: 'ai-model-selector',
    name: 'AI Model Selector',
    category: 'AI',
    badge: 'Model Picker',
    description: 'Standalone model picker dropdown button supporting Gemini 2.5, GPT-4o, Claude 3.5, DeepSeek, and Llama 3.3.',
    filePath: 'src/design-system/components/ai-chat/ai-model-selector.tsx',
    states: [
      { label: 'Default Selector', description: 'Interactive model dropdown' },
    ],
    renderPreview: () => (
      <div className='p-6 bg-background border border-border/80 rounded-2xl flex items-center justify-center'>
        <DsAiModelSelector
          model="google/gemini-2.5-flash"
          onModelChange={(m) => toast.info(`Switched to ${m}`)}
        />
      </div>
    ),
    usageCode: () => `<AiModelSelector
  model="google/gemini-2.5-flash"
  onModelChange={(modelId) => setModel(modelId)}
/>`,
  },

  {
    id: 'ai-tool-selector',
    name: 'AI Tool Selector',
    category: 'AI',
    badge: 'Tool Picker',
    description: 'Standalone tool switcher dropdown button for switching between AI Chat, Web Search, and UI Render.',
    filePath: 'src/design-system/components/ai-chat/ai-tool-selector.tsx',
    states: [
      { label: 'Default Selector', description: 'Interactive tool dropdown' },
    ],
    renderPreview: () => (
      <div className='p-6 bg-background border border-border/80 rounded-2xl flex items-center justify-center'>
        <DsAiToolSelector
          tool="chat"
          onToolChange={(t) => toast.info(`Switched to ${t}`)}
        />
      </div>
    ),
    usageCode: () => `<AiToolSelector
  tool="chat"
  onToolChange={(toolId) => setTool(toolId)}
/>`,
  },

  {
    id: 'ai-prompt-suggestions',
    name: 'AI Prompt Suggestions',
    category: 'AI',
    badge: 'Suggestions',
    description: 'Interactive prompt recommendation cards for zero-state onboarding.',
    filePath: 'src/design-system/components/ai-chat/ai-prompt-suggestions.tsx',
    states: [
      { label: 'Default Grid', description: '4-card suggestion grid' },
    ],
    renderPreview: () => (
      <div className='w-full max-w-2xl bg-background border border-border/80 rounded-3xl overflow-hidden'>
        <DsAiPromptSuggestions
          onSelectPrompt={(p) => toast.info(`Clicked prompt: ${p}`)}
        />
      </div>
    ),
    usageCode: () => `<AiPromptSuggestions
  onSelectPrompt={(prompt, tool) => handlePrompt(prompt, tool)}
/>`,
  },

  {
    id: 'ai-chat-header',
    name: 'AI Chat Header',
    category: 'AI',
    badge: 'AI Header',
    description: 'Top header bar for AI Assistant conversations with title, sparkle icon, powered by AI subtitle, and exact HeaderActions (Bell, Flag, and 3-dot dropdown menu).',
    filePath: 'src/design-system/components/ai-chat/ai-chat-header.tsx',
    states: [
      { label: 'AI Assistant Header', description: 'With Bot avatar, sparkles, subtitle, and HeaderActions' },
    ],
    renderPreview: () => (
      <div className='w-full max-w-xl bg-background border border-border/80 rounded-2xl overflow-hidden shadow-xs'>
        <DsAiChatHeader
          title="AI Assistant"
          subtitle="Powered by AI Ã‚Â· Ask anything"
          onNotificationClick={() => toast.info('Act on this clicked')}
          onFlagClick={() => toast.info('Flagged message')}
          onReply={() => toast.info('Reply clicked')}
          onForward={() => toast.info('Forward clicked')}
          onPin={() => toast.info('Pinned message')}
          onStar={() => toast.info('Starred message')}
          onFavorite={() => toast.info('Added to favorites')}
          onArchive={() => toast.info('Archived conversation')}
          onActionThis={() => toast.info('Action this task')}
          onDelete={() => toast.error('Delete clicked')}
        />
      </div>
    ),
    usageCode: () => `<AiChatHeader
  title="AI Assistant"
  subtitle="Powered by AI Ã‚Â· Ask anything"
  onNotificationClick={() => handleActionThis()}
  onFlagClick={() => handleFlag()}
  onReply={() => handleReply()}
  onForward={() => handleForward()}
  onPin={() => handlePin()}
  onStar={() => handleStar()}
  onFavorite={() => handleFavorite()}
  onArchive={() => handleArchive()}
  onDelete={() => handleDelete()}
/>`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ SHARED / TOOLBARS SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  {
    id: 'sidebar-header',
    name: 'Sidebar Header',
    category: 'Shared',
    badge: 'Sidebar Header',
    description: 'Desktop-only sidebar top bar with "Messages" title, email settings icon, and notification bell with unread badge.',
    filePath: 'src/features/Message/components/sidebar/sidebar-header.tsx',
    states: [
      { label: 'Default', description: 'No notifications' },
      { label: 'With Notifications', description: '3 unread notifications' },
      { label: 'Settings Active', description: 'Settings icon highlighted' },
    ],
    renderPreview: (si) => (
      <div className='flex min-h-48 w-full items-center justify-center p-4 sm:p-8'>
        <div className='w-full max-w-2xl rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6'>
        <SidebarHeader
          unreadCount={si === 1 ? 3 : 0}
          isEmailSettingsSelected={si === 2}
          isNotificationSelected={false}
          onSelectEmailSettings={() => toast.info('Settings (preview only)')}
          onSelectNotification={() => toast.info('Notifications (preview only)')}
        />
        </div>
      </div>
    ),
    usageCode: (si) => `<SidebarHeader
  unreadCount={${si === 1 ? 3 : 0}}
  isEmailSettingsSelected={${si === 2}}
  isNotificationSelected={false}
  onSelectEmailSettings={() => setView('settings')}
  onSelectNotification={() => setView('notifications')}
/>`,
  },

  {
    id: 'category-toolbar',
    name: 'Category Toolbar',
    category: 'Shared',
    badge: 'Toolbar',
    description: 'Horizontal icon toolbar with 6 category buttons: Tasks, Mail, Chat, AI Chat, AI Assistant, Files/Vouchers.',
    filePath: 'src/features/Message/components/sidebar/category-toolbar.tsx',
    states: [
      { label: 'Tasks Active', description: 'Tasks / Kanban icon selected (purple)' },
      { label: 'Mail Active', description: 'Mail category selected' },
      { label: 'Chat Active', description: 'Chat category selected' },
      { label: 'AI Active', description: 'AI Chat selected' },
    ],
    renderPreview: (si) => {
      const filters = ['tasks', 'mail', 'chat', 'ai'] as const
      return (
        <div className='flex min-h-48 w-full items-center justify-center p-4 sm:p-8'>
          <div className='w-full max-w-2xl rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6'>
            <CategoryToolbar
            categoryFilter={filters[si]}
            onSelectTasks={() => toast.info('Tasks (preview only)')}
            onSelectMail={() => toast.info('Mail (preview only)')}
            onSelectChat={() => toast.info('Chat (preview only)')}
            onSelectAi={() => toast.info('AI Chat (preview only)')}
            onSelectAiAssistant={() => toast.info('AI Assistant (preview only)')}
            onSelectVouchers={() => toast.info('Files (preview only)')}
            />
          </div>
        </div>
      )
    },
    usageCode: (si) => {
      const filters = ['tasks', 'mail', 'chat', 'ai']
      return `<CategoryToolbar
  categoryFilter="${filters[si]}"
  onSelectTasks={() => {}}
  onSelectMail={() => {}}
  onSelectChat={() => {}}
  onSelectAi={() => {}}
  onSelectAiAssistant={() => {}}
  onSelectVouchers={() => {}}
/>`
    },
  },

  {
    id: 'sub-tabs-bar',
    name: 'Sub Tabs Bar',
    category: 'Shared',
    badge: 'Subtabs',
    description: 'Dynamic tab bar below the category toolbar. Shows context-specific tabs: Inbox/Sent/Folder for mail, Chats/Contact/Groups for chat, etc.',
    filePath: 'src/features/Message/components/sidebar/sub-tabs-bar.tsx',
    states: [
      { label: 'Mail Tabs', description: 'Inbox, Sent, Folder, Contact, Groups' },
      { label: 'Chat Tabs', description: 'Chats, Contact, Groups, Folder' },
      { label: 'AI Tabs', description: 'AI Chat, Recent, Prompts' },
      { label: 'File Tabs', description: 'File, Recent' },
    ],
    renderPreview: (si) => {
      const filters = ['mail', 'chat', 'ai', 'vouchers'] as const
      const tabs = ['inbox', 'chats', 'ai-chat', 'file'] as const
      return (
        <div className='flex min-h-48 w-full items-center justify-center p-4 sm:p-8'>
          <div className='w-full max-w-2xl rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6'>
            <SubTabsBar
            categoryFilter={filters[si]}
            activeTab={tabs[si]}
            total={si === 0 ? 48 : 0}
            page={1}
            limit={20}
            hasMore={si === 0}
            onTabChange={(tab) => toast.info(`Tab: ${tab} (preview only)`)}
            />
          </div>
        </div>
      )
    },
    usageCode: (si) => {
      const filters = ['mail', 'chat', 'ai', 'vouchers']
      return `<SubTabsBar
  categoryFilter="${filters[si]}"
  activeTab="inbox"
  total={48}
  page={1}
  limit={20}
  hasMore={true}
  onTabChange={(tab) => setActiveTab(tab)}
  onModeChange={(mode) => setMode(mode)}
/>`
    },
  },

  {
    id: 'sidebar-search-bar',
    name: 'Sidebar Search Bar',
    category: 'Shared',
    badge: 'Search Bar',
    description: 'Search input with clear button. Shows a "New Email" compose button for mail mode or "Upload" button for file mode.',
    filePath: 'src/features/Message/components/sidebar/sidebar-search-bar.tsx',
    states: [
      { label: 'Mail Mode', description: 'With compose button' },
      { label: 'File Mode', description: 'With upload button' },
      { label: 'Chat Mode', description: 'Search only' },
    ],
    renderPreview: (si) => {
      const cats = ['mail', 'vouchers', 'chat'] as const
      const modes = ['mail', 'mail', 'chat'] as const
      return (
        <div className='flex min-h-48 w-full items-center justify-center p-4 sm:p-8'>
          <div className='w-full max-w-2xl rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6'>
            <SidebarSearchBar
              searchQuery=''
              setSearchQuery={noop}
              categoryFilter={cats[si]}
              sectionMode={modes[si]}
              onComposeChange={() => toast.info('Compose (preview only)')}
              onUploadFileClick={() => toast.info('Upload (preview only)')}
            />
          </div>
        </div>
      )
    },
    usageCode: (si) => {
      const cats = ['mail', 'vouchers', 'chat']
      return `<SidebarSearchBar
  searchQuery={searchQuery}
  setSearchQuery={setSearchQuery}
  categoryFilter="${cats[si]}"
  sectionMode="mail"
  onComposeChange={(composing) => setIsComposing(composing)}
  onUploadFileClick={() => openFileUpload()}
/>`
    },
  },

  {
    id: 'sidebar-pagination',
    name: 'Sidebar Pagination',
    category: 'Shared',
    badge: 'Pagination',
    description: 'Compact pagination controls showing "1Ã¢â‚¬â€œ20 of 48" with prev/next buttons. Used in the mail sidebar.',
    filePath: 'src/features/Message/components/sidebar/sidebar-pagination.tsx',
    states: [
      { label: 'Page 1', description: 'First page, prev disabled' },
      { label: 'Page 2', description: 'Middle page, both enabled' },
      { label: 'Last Page', description: 'Next disabled' },
    ],
    renderPreview: (si) => (
      <div className='flex min-h-48 w-full items-center justify-center p-4 sm:p-8'>
        <div className='w-full max-w-xl rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5'>
          <SidebarPagination
          page={si + 1}
          limit={20}
          total={48}
          hasMore={si < 2}
          onPrevPage={() => toast.info('Prev page (preview only)')}
          onNextPage={() => toast.info('Next page (preview only)')}
          />
        </div>
      </div>
    ),
    usageCode: (si) => `<SidebarPagination
  page={${si + 1}}
  limit={20}
  total={48}
  hasMore={${si < 2}}
  onPrevPage={() => setPage(p => p - 1)}
  onNextPage={() => setPage(p => p + 1)}
/>`,
  },

  {
    id: 'header-actions',
    name: 'Header Actions Dropdown',
    category: 'Shared',
    badge: 'Header Menu',
    description: 'Header action button group featuring "Act on this" button (Bell icon left of Flag), Quick Flag button, and a 3-dot "More" dropdown menu with exact items: Reply, Forward, Pin Message, Star, Favorite, Flag, Archive, Action This >, and Delete >.',
    filePath: 'src/features/Message/components/chat/header-actions.tsx',
    states: [
      { label: 'Default Header Actions', description: 'Act on this + Quick Flag action + 3-Dot More options dropdown menu' },
    ],
    renderPreview: (_si) => (
      <div className='flex min-h-48 w-full items-center justify-center p-4 sm:p-8'>
        <div className='flex w-full max-w-xl items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5'>
          <span className='text-sm font-semibold text-muted-foreground mr-auto'>Header Actions Ã¢â€ â€™</span>
          <HeaderActions
            onDelete={() => toast.info('Delete clicked (preview only)')}
            onReply={() => toast.info('Reply clicked')}
            onForward={() => toast.info('Forward clicked')}
          />
        </div>
      </div>
    ),
    usageCode: (_si) => `<HeaderActions
  onActionThis={() => handleActionThis()}
  onReply={() => handleReply()}
  onForward={() => handleForward()}
  onPin={() => handlePin()}
  onStar={() => handleStar()}
  onFavorite={() => handleFavorite()}
  onArchive={() => handleArchive()}
  onDelete={() => handleDelete()}
/>`,
  },

  {
    id: 'email-header',
    name: 'Email View Header',
    category: 'Shared',
    badge: 'Email Header',
    description: 'Complete top bar for the Email View component. Displays sender avatar, "From: Name", email address, HeaderActions (with exact 9 dropdown options: Reply, Forward, Pin Message, Star, Favorite, Flag, Archive, Action This >, Delete >), and close button without the Back button.',
    filePath: 'src/features/Message/components/emails/email-view.tsx',
    states: [
      { label: 'Default Header', description: 'Clean email header with sender info, exact 3-dot menu items, and close trigger' },
    ],
    renderPreview: (_si) => (
      <div className='flex min-h-48 w-full items-center justify-center p-4 sm:p-8'>
        <div className='w-full max-w-3xl rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5'>
          <div className='flex w-full items-center justify-between gap-3 border-b border-border pb-3'>
          <div className='flex items-center gap-3 flex-1 min-w-0'>
            <div className='w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold border border-border shrink-0 bg-pink-200 text-pink-800 dark:bg-pink-900/40 dark:text-pink-200'>
              JL
            </div>
            <div className='flex flex-col min-w-0'>
              <span className='text-sm font-bold text-foreground truncate'>
                From: Jordan Lee
              </span>
              <span className='text-xs text-muted-foreground truncate'>
                jordan@demo.com
              </span>
            </div>
          </div>
          <div className='flex items-center gap-1 sm:gap-2 shrink-0'>
            <HeaderActions
              onDelete={() => toast.info('Delete email (preview only)')}
              onReply={() => toast.info('Reply email (preview only)')}
            />
            <button
              type='button'
              onClick={() => toast.info('Close email (preview only)')}
              className='flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
              title='Close'
            >
              <X className='h-5 w-5' />
            </button>
          </div>
          </div>
        </div>
      </div>
    ),
    usageCode: (_si) => `<div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border">
  <div className="flex items-center gap-3 min-w-0">
    <Avatar className="w-9 h-9">
      <AvatarFallback>JL</AvatarFallback>
    </Avatar>
    <div className="flex flex-col min-w-0">
      <span className="text-sm font-bold truncate">From: Jordan Lee</span>
      <span className="text-xs text-muted-foreground truncate">jordan@demo.com</span>
    </div>
  </div>

  <div className="flex items-center gap-2 shrink-0">
    <HeaderActions onDelete={handleDelete} onReply={handleReply} />
    <Button variant="ghost" size="icon" onClick={handleClose}>
      <X className="h-5 w-5" />
    </Button>
  </div>
</div>`,
  },
  {
    id: 'chat-icon-bar',
    name: 'Chat Icon Bar',
    category: 'Shared',
    badge: 'Icon Bar',
    description: 'Floating action toolbar pill for chat & AI responses. Displays Audio icon (Volume2 on the left), ThumbsUp, ThumbsDown, Copy, Share, and 3-Dot More menu trigger.',
    filePath: 'src/features/Message/components/chat/chat-icon-bar.tsx',
    states: [
      { label: 'Default Toolbar Pill', description: 'Rounded floating pill with audio trigger & message actions' },
    ],
    renderPreview: (_si) => (
      <div className='flex min-h-48 w-full items-center justify-center p-4 sm:p-8'>
        <div className='flex items-center gap-1 rounded-full border border-border/80 bg-background/95 px-3 py-1.5 shadow-md text-muted-foreground select-none backdrop-blur-xs'>
          <button
            type='button'
            onClick={() => toast.info('Playing audio...')}
            className='p-1.5 rounded-full hover:bg-muted hover:text-foreground transition-colors cursor-pointer'
            title='Listen Audio'
          >
            <Volume2 className='h-4 w-4' />
          </button>
          <button
            type='button'
            onClick={() => toast.success('Liked response')}
            className='p-1.5 rounded-full hover:bg-muted hover:text-foreground transition-colors cursor-pointer'
            title='Good response'
          >
            <ThumbsUp className='h-4 w-4' />
          </button>
          <button
            type='button'
            onClick={() => toast.info('Disliked response')}
            className='p-1.5 rounded-full hover:bg-muted hover:text-foreground transition-colors cursor-pointer'
            title='Bad response'
          >
            <ThumbsDown className='h-4 w-4' />
          </button>
          <button
            type='button'
            onClick={() => toast.success('Copied text to clipboard')}
            className='p-1.5 rounded-full hover:bg-muted hover:text-foreground transition-colors cursor-pointer'
            title='Copy text'
          >
            <Copy className='h-4 w-4' />
          </button>
          <button
            type='button'
            onClick={() => toast.info('Share link copied')}
            className='p-1.5 rounded-full hover:bg-muted hover:text-foreground transition-colors cursor-pointer'
            title='Share response'
          >
            <Share2 className='h-4 w-4' />
          </button>
          <ThreeDotMenu />
        </div>
      </div>
    ),
    usageCode: (_si) => `<div className="flex items-center gap-1 rounded-full border border-border bg-background/95 px-3 py-1.5 shadow-md">
  <button title="Audio"><Volume2 className="h-4 w-4" /></button>
  <button title="Like"><ThumbsUp className="h-4 w-4" /></button>
  <button title="Dislike"><ThumbsDown className="h-4 w-4" /></button>
  <button title="Copy"><Copy className="h-4 w-4" /></button>
  <button title="Share"><Share2 className="h-4 w-4" /></button>
  <ThreeDotMenu />
</div>`,
  },

  {
    id: 'three-dot-menu',
    name: '3-Dot Menu',
    category: 'Shared',
    badge: '3-Dot Menu',
    description: 'Standalone 3-Dot More options dropdown menu component. Displays ONLY the 3-Dot button trigger which opens the full 9 action options: Reply, Forward, Pin Message, Star, Favorite, Flag, Archive, Action This >, and Delete >.',
    filePath: 'src/features/Message/components/chat/three-dot-menu.tsx',
    states: [
      { label: 'Default Menu', description: 'Clickable standalone 3-Dot trigger opening full 9-item menu' },
    ],
    renderPreview: (_si) => (
      <div className='flex min-h-48 w-full items-center justify-center p-4 sm:p-8'>
        <div className='flex items-center gap-3 rounded-xl border border-border bg-background p-2.5 shadow-xs'>
          <span className='text-xs text-muted-foreground font-medium'>Click 3-Dot Menu Ã¢â€ â€™</span>
          <ThreeDotMenu />
        </div>
      </div>
    ),
    usageCode: (_si) => `<ThreeDotMenu
  onReply={handleReply}
  onForward={handleForward}
  onPin={handlePin}
  onStar={handleStar}
  onFavorite={handleFavorite}
  onArchive={handleArchive}
  onActionThis={handleActionThis}
  onDelete={handleDelete}
/>`,
  },

  {
    id: 'side-list-card',
    name: 'Side List Card',
    category: 'Shared',
    badge: 'Side Card',
    description: 'Purple/indigo tinted item card with left accent bar, clean top timestamp ("18 aug 26 14.41 / about 2 hours ago"), demo sender name ("Jordan Lee"), and on hover or tap displays the Chat Icon Bar at the bottom with 3-dot menu.',
    filePath: 'src/features/Message/components/sidebar/side-list-card.tsx',
    states: [
      { label: 'Default Card', description: 'Clean card with top timestamp & hover/tap Chat Icon Bar on bottom' },
      { label: 'Selected State', description: 'Active selected state with prominent left border' },
    ],
    renderPreview: (si) => <SideListCardPreview stateIndex={si} />,
    usageCode: (si) => `<div className="group relative flex flex-col gap-1.5 rounded-xl p-4 bg-purple-500/10 border border-purple-200/60">
  <div className="absolute top-0 bottom-0 left-0 w-1 bg-purple-600 rounded-l-xl" />

  {/* Clean Top Timestamp */}
  <div className="flex items-start justify-between">
    <span className="font-bold text-sm">Jordan Lee</span>
    <div className="text-right text-xs text-muted-foreground">
      <div>18 aug 26 14.41</div>
      <div>about 2 hours ago</div>
    </div>
  </div>

  <p className="text-xs text-muted-foreground">test to check auto sync aug 18 2.40</p>

  {/* Hover Chat Icon Bar at Bottom */}
  <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
    <ChatIconBar />
  </div>
</div>`,
  },

  {
    id: 'attachment-card-uploader',
    name: 'Attachment Card & Uploader',
    category: 'Shared',
    badge: 'Attachment',
    description: 'File attachment card displaying title ("Attachments (1)"), file item with badge, name ("Q3-Update.pdf"), size ("2.4 MB"), download & view buttons, and an interactive "Attach Files" trigger with live upload progress bar animation.',
    filePath: 'src/features/Message/components/shared/attachment-card-uploader.tsx',
    states: [
      { label: 'Default View', description: 'Attachment list with Q3-Update.pdf card & Attach Files button' },
    ],
    renderPreview: (_si) => (
      <div className='flex min-h-48 w-full items-center justify-center p-4 sm:p-8'>
        <div className='w-full max-w-2xl rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6'>
          <AttachmentCardUploader />
        </div>
      </div>
    ),
    usageCode: (_si) => `<AttachmentCardUploader
  initialAttachments={[
    {
      id: 'att-1',
      name: 'Q3-Update.pdf',
      size: '2.4 MB',
      type: 'PDF',
    },
  ]}
/>`,
  },

  {
    id: 'progress-linear',
    name: 'Progress - Linear Bar & Status Colors',
    category: 'Shared',
    badge: 'Progress Bar',
    description: 'Animated linear progress bar with value display, status color variants (success emerald, processing indigo, warning amber), and interactive controls.',
    filePath: 'src/components/ui/progress.tsx',
    states: [
      { label: '45% Progress', description: 'Standard linear progress bar at 45%' },
      { label: '75% Progress', description: 'Progress bar at 75% completed state' },
      { label: 'Animated Simulation', description: 'Live progress simulation loop' },
    ],
    renderPreview: (si) => <ProgressLinearPreview stateIndex={si} />,
    usageCode: (si) => `import { Progress } from "@/components/ui/progress"

export function ProgressDemo() {
  return <Progress value={45} className="w-full" />
    }`,
  },

  {
    id: 'order-view',
    name: 'Order View',
    category: 'Order Custom UI',
    badge: 'New Order',
    description: 'Reviewable order summary with editable parties, items, terms, totals, and approval details.',
    filePath: 'src/components/order-custom-components/order-view.tsx',
    states: [{ label: 'Order Review', description: 'Order review step before PDF generation' }],
    renderPreview: () => <OrderViewPreview />,
    usageCode: () => `import { OrderView } from '@/components/order-custom-components/order-view'

<OrderView {...orderViewProps} />`,
  },

  {
    id: 'order-pdf-view',
    name: 'Order PDF View',
    category: 'Order Custom UI',
    badge: 'New Order',
    description: 'Generated purchase order PDF preview shown through the document viewer.',
    filePath: 'src/components/order-custom-components/order-pdf-view.tsx',
    states: [{ label: 'PDF View', description: 'Order PDF document preview' }],
    renderPreview: () => <OrderPdfViewPreview />,
    usageCode: () => `import { OrderPdfView } from '@/components/order-custom-components/order-pdf-view'

<OrderPdfView {...orderPdfViewProps} />`,
  },

  {
    id: 'progress-step-indicator',
    name: 'Progress - Segmented Step Indicator',
    category: 'Shared',
    badge: 'Step Indicator',
    description: 'Multi-stage step progress tracker showing active, completed, and pending workflow steps with connecting line indicator.',
    filePath: 'src/features/MessageComponentGallery/previews/ProgressPreviews.tsx',
    states: [
      { label: 'Step 2 Active', description: 'Step 2 currently active with Step 1 completed' },
      { label: 'Step 3 Active', description: 'Step 3 currently active with Steps 1 & 2 completed' },
      { label: 'All Completed', description: 'All steps completed' },
    ],
    renderPreview: (si) => <ProgressStepIndicatorPreview stateIndex={si} />,
    usageCode: (si) => `// Segmented Step Indicator Flow
import { ProgressStepIndicatorPreview } from '@/features/MessageComponentGallery/previews/ProgressPreviews'

export default function StepperDemo() {
  return <ProgressStepIndicatorPreview stateIndex={${si}} />
}`,
  },

  {
    id: 'progress-circular',
    name: 'Progress - Circular Radial Ring',
    category: 'Shared',
    badge: 'Radial Ring',
    description: 'Radial circular progress ring with center percentage readout and sync status message.',
    filePath: 'src/features/MessageComponentGallery/previews/ProgressPreviews.tsx',
    states: [
      { label: '68% Syncing', description: 'Radial ring at 68% in progress' },
      { label: '100% Synced', description: 'Completed ring at 100% with success check' },
      { label: '25% Low Progress', description: 'Warning state ring at 25%' },
    ],
    renderPreview: (si) => <ProgressCircularPreview stateIndex={si} />,
    usageCode: (si) => `// Radial Circular Progress Ring
import { ProgressCircularPreview } from '@/features/MessageComponentGallery/previews/ProgressPreviews'

export default function RadialDemo() {
  return <ProgressCircularPreview stateIndex={${si}} />
}`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ WIZARDS SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  {
    id: 'questionnaire-wizard',
    name: 'Questionnaire & Onboarding Wizard',
    category: 'Wizards',
    badge: 'Wizard Flow',
    description: 'Multi-step questionnaire flow matching shadcn Questionnaire specs. Features personal details, calendar session date & time picker, feature choices, progress bar, and summary view.',
    filePath: 'src/features/MessageComponentGallery/previews/QuestionnaireAndWizardPreviews.tsx',
    states: [
      { label: 'Step 1: Personal Details', description: 'Initial step with full name input and role selection cards' },
      { label: 'Step 2: Schedule & Date Picker', description: 'Session scheduling step with date picker popover and time slots' },
      { label: 'Summary & Completed', description: 'Completed questionnaire state with full recorded summary' },
    ],
    renderPreview: (si) => <QuestionnaireWizardPreview stateIndex={si} />,
    usageCode: (si) => `// Questionnaire Multi-Step Wizard
import { QuestionnaireWizardPreview } from '@/features/MessageComponentGallery/previews/QuestionnaireAndWizardPreviews'

export default function QuestionnairePage() {
  return <QuestionnaireWizardPreview stateIndex={${si}} />
}`,
  },

  {
    id: 'questionnaire-basic',
    name: 'Questionnaire - Basic Usage',
    category: 'Questions UI',
    badge: 'Basic Usage',
    description: 'A complete three-step questionnaire with required, multiple-selection, freeform, and skippable answers.',
    filePath: 'src/design-system/components/builders/questionnaire/basic.tsx',
    states: [{ label: 'Basic Usage', description: 'Build direction, progress update, and start timing questions.' }],
    renderPreview: () => <QuestionnaireBasic />,
    usageCode: () => `import { QuestionnaireBasic } from '@/design-system/components/builders/questionnaire'

export default function QuestionnaireBasicPage() {
  return <QuestionnaireBasic />
}`,
  },
  {
    id: 'questionnaire-multiple-selection',
    name: 'Questionnaire - Multiple Selection',
    category: 'Questions UI',
    badge: 'Multiple Selection',
    description: 'Select multiple context sources that may affect the implementation.',
    filePath: 'src/design-system/components/builders/questionnaire/multiple-selection.tsx',
    states: [{ label: 'Multiple Selection', description: 'Checkbox choices with a Share context action.' }],
    renderPreview: () => <QuestionnaireMultipleSelection />,
    usageCode: () => `import { QuestionnaireMultipleSelection } from '@/design-system/components/builders/questionnaire'

export default function MultipleSelectionPage() {
  return <QuestionnaireMultipleSelection />
}`,
  },
  {
    id: 'questionnaire-freeform-answer',
    name: 'Questionnaire - Freeform Answer',
    category: 'Questions UI',
    badge: 'Freeform Answer',
    description: 'Fixed choices combined with a custom freeform answer input.',
    filePath: 'src/design-system/components/builders/questionnaire/freeform-answer.tsx',
    states: [{ label: 'Freeform Answer', description: 'Choices plus a Describe another approach input.' }],
    renderPreview: () => <QuestionnaireFreeformAnswer />,
    usageCode: () => `import { QuestionnaireFreeformAnswer } from '@/design-system/components/builders/questionnaire'

export default function FreeformAnswerPage() {
  return <QuestionnaireFreeformAnswer />
}`,
  },
  {
    id: 'questionnaire-explicit-skip',
    name: 'Questionnaire - Explicit Skip',
    category: 'Questions UI',
    badge: 'Explicit Skip',
    description: 'Optional questionnaire step that can be intentionally skipped.',
    filePath: 'src/design-system/components/builders/questionnaire/explicit-skip.tsx',
    states: [{ label: 'Explicit Skip', description: 'Three-step flow with an optional constraints step.' }],
    renderPreview: () => <QuestionnaireExplicitSkip />,
    usageCode: () => `import { QuestionnaireExplicitSkip } from '@/design-system/components/builders/questionnaire'

export default function ExplicitSkipPage() {
  return <QuestionnaireExplicitSkip />
}`,
  },
  {
    id: 'questionnaire-answer-shortcuts',
    name: 'Questionnaire - Answer Shortcuts',
    category: 'Questions UI',
    badge: 'Answer Shortcuts',
    description: 'Keyboard letter shortcuts for selecting questionnaire answers.',
    filePath: 'src/design-system/components/builders/questionnaire/answer-shortcuts.tsx',
    states: [{ label: 'Answer Shortcuts', description: 'Use A or B to select an answer.' }],
    renderPreview: () => <QuestionnaireAnswerShortcuts />,
    usageCode: () => `import { QuestionnaireAnswerShortcuts } from '@/design-system/components/builders/questionnaire'

export default function AnswerShortcutsPage() {
  return <QuestionnaireAnswerShortcuts />
}`,
  },
  {
    id: 'questionnaire-controlled-navigation',
    name: 'Questionnaire - Controlled Navigation',
    category: 'Questions UI',
    badge: 'Controlled Navigation',
    description: 'Host-controlled active question state with Previous, Next, and Submit actions.',
    filePath: 'src/design-system/components/builders/questionnaire/controlled-navigation.tsx',
    states: [{ label: 'Controlled Navigation', description: 'The host owns the active questionnaire item.' }],
    renderPreview: () => <QuestionnaireControlledNavigation />,
    usageCode: () => `import { QuestionnaireControlledNavigation } from '@/design-system/components/builders/questionnaire'

export default function ControlledNavigationPage() {
  return <QuestionnaireControlledNavigation />
}`,
  },
  {
    id: 'questionnaire-custom-validation',
    name: 'Questionnaire - Custom Validation',
    category: 'Questions UI',
    badge: 'Custom Validation',
    description: 'External validation returns the user to the invalid questionnaire item and displays a custom error.',
    filePath: 'src/design-system/components/builders/questionnaire/custom-validation.tsx',
    states: [{ label: 'Custom Validation', description: 'Complete answers require a public audience.' }],
    renderPreview: () => <QuestionnaireCustomValidation />,
    usageCode: () => `import { QuestionnaireCustomValidation } from '@/design-system/components/builders/questionnaire'

export default function CustomValidationPage() {
  return <QuestionnaireCustomValidation />
}`,
  },
  {
    id: 'questionnaire-resume',
    name: 'Questionnaire - Resume',
    category: 'Questions UI',
    badge: 'Resume',
    description: 'Restores a saved active question and default answers with a reset action.',
    filePath: 'src/design-system/components/builders/questionnaire/resume.tsx',
    states: [{ label: 'Resumed Draft', description: 'Saved choices, note, active step, and reset action.' }],
    renderPreview: () => <QuestionnaireResume />,
    usageCode: () => `import { QuestionnaireResume } from '@/design-system/components/builders/questionnaire'

export default function ResumePage() {
  return <QuestionnaireResume />
}`,
  },
  {
    id: 'questionnaire-conditional-items',
    name: 'Questionnaire - Conditional Items',
    category: 'Questions UI',
    badge: 'Conditional Items',
    description: 'Disables a cloud-only question until the earlier runtime answer requires it.',
    filePath: 'src/design-system/components/builders/questionnaire/conditional-items.tsx',
    states: [{ label: 'Conditional Items', description: 'Cloud workspace adds an environment question to the flow.' }],
    renderPreview: () => <QuestionnaireConditionalItems />,
    usageCode: () => `import { QuestionnaireConditionalItems } from '@/design-system/components/builders/questionnaire'

export default function ConditionalItemsPage() {
  return <QuestionnaireConditionalItems />
}`,
  },
  {
    id: 'questionnaire-navigation-state',
    name: 'Questionnaire - Navigation State',
    category: 'Questions UI',
    badge: 'Navigation State',
    description: 'Uses the active item status to disable Next until the current question is answered.',
    filePath: 'src/design-system/components/builders/questionnaire/navigation-state.tsx',
    states: [{ label: 'Navigation State', description: 'Next stays disabled while the active question is unanswered.' }],
    renderPreview: () => <QuestionnaireNavigationState />,
    usageCode: () => `import { QuestionnaireNavigationState } from '@/design-system/components/builders/questionnaire'

export default function NavigationStatePage() {
  return <QuestionnaireNavigationState />
}`,
  },
  {
    id: 'questionnaire-custom-progress',
    name: 'Questionnaire - Custom Progress',
    category: 'Questions UI',
    badge: 'Custom Progress',
    description: 'Uses the Progress render state to display a custom checkpoint indicator.',
    filePath: 'src/design-system/components/builders/questionnaire/custom-progress.tsx',
    states: [{ label: 'Custom Progress', description: 'Four-step workflow with a Checkpoint X of Y indicator.' }],
    renderPreview: () => <QuestionnaireCustomProgress />,
    usageCode: () => `import { QuestionnaireCustomProgress } from '@/design-system/components/builders/questionnaire'

export default function CustomProgressPage() {
  return <QuestionnaireCustomProgress />
}`,
  },
  {
    id: 'questionnaire-animated-items',
    name: 'Questionnaire - Animated Items',
    category: 'Questions UI',
    badge: 'Animated Items',
    description: 'Animates the active question while keeping progress and navigation stationary.',
    filePath: 'src/design-system/components/builders/questionnaire/animated-items.tsx',
    states: [{ label: 'Animated Items', description: 'The active question fades and slides in when navigation changes.' }],
    renderPreview: () => <QuestionnaireAnimatedItems />,
    usageCode: () => `import { QuestionnaireAnimatedItems } from '@/design-system/components/builders/questionnaire'

export default function AnimatedItemsPage() {
  return <QuestionnaireAnimatedItems />
}`,
  },
  {
    id: 'questionnaire-card',
    name: 'Questionnaire - Card',
    category: 'Questions UI',
    badge: 'Card',
    description: 'Composes Questionnaire with Card sections while preserving semantic titles and descriptions.',
    filePath: 'src/design-system/components/builders/questionnaire/card.tsx',
    states: [{ label: 'Card Composition', description: 'Card header, content, action, and footer slots around the questionnaire.' }],
    renderPreview: () => <QuestionnaireCard />,
    usageCode: () => `import { QuestionnaireCard } from '@/design-system/components/builders/questionnaire'

export default function QuestionnaireCardPage() {
  return <QuestionnaireCard />
}`,
  },
  {
    id: 'questionnaire-dialog',
    name: 'Questionnaire - Dialog',
    category: 'Questions UI',
    badge: 'Dialog',
    description: 'Composes Questionnaire inside a Dialog while keeping cancellation separate from Skip and navigation.',
    filePath: 'src/design-system/components/builders/questionnaire/dialog.tsx',
    states: [{ label: 'Dialog Composition', description: 'Open a clarification flow inside a dismissible dialog.' }],
    renderPreview: () => <QuestionnaireDialog />,
    usageCode: () => `import { QuestionnaireDialog } from '@/design-system/components/builders/questionnaire'

export default function QuestionnaireDialogPage() {
  return <QuestionnaireDialog />
}`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ DATE PICKER SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  {
    id: 'date-picker-simple',
    name: 'Date Picker - Simple',
    category: 'Date Picker',
    badge: 'Simple Picker',
    description: 'Standard popover date picker with calendar trigger button, formatted date string ("August 19, 2026"), and clear date action.',
    filePath: 'src/components/ui/date-picker.tsx',
    states: [
      { label: 'Default State', description: 'Trigger button with "Pick a date" placeholder' },
      { label: 'Selected Date', description: 'Trigger displaying formatted date ("August 19, 2026")' },
    ],
    renderPreview: (si) => <DatePickerSimplePreview stateIndex={si} />,
    usageCode: (si) => `<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline" className="w-[240px] justify-start text-left font-normal">
      <CalendarIcon className="mr-2 h-4 w-4 text-teal-600" />
      {date ? format(date, "PPP") : <span>Pick a date</span>}
    </Button>
  </PopoverTrigger>
  <PopoverContent className="w-auto p-0" align="start">
    <Calendar mode="single" selected={date} onSelect={setDate} />
  </PopoverContent>
</Popover>`,
  },

  {
    id: 'date-picker-range',
    name: 'Date Picker - Range',
    category: 'Date Picker',
    badge: 'Date Range',
    description: 'Date range selection trigger button allowing start and end date pick with dual month view on desktop and single month view on mobile screens.',
    filePath: 'src/components/ui/date-picker.tsx',
    states: [
      { label: 'Default Range', description: 'Pre-selected 7-day range' },
      { label: 'Custom Range', description: 'Aug 10, 2026 - Aug 24, 2026 range' },
    ],
    renderPreview: (si) => <DatePickerRangePreview stateIndex={si} />,
    usageCode: (si) => `<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline" className="w-[300px] justify-start text-left font-normal">
      <CalendarDays className="mr-2 h-4 w-4 text-teal-600" />
      {dateRange?.from ? (
        dateRange.to ? (
          <>{format(dateRange.from, "LLL dd, yyyy")} - {format(dateRange.to, "LLL dd, yyyy")}</>
        ) : format(dateRange.from, "LLL dd, yyyy")
      ) : <span>Pick a date range</span>}
    </Button>
  </PopoverTrigger>
  <PopoverContent className="w-auto p-0" align="start">
    <Calendar mode="range" selected={dateRange} onSelect={setDateRange} numberOfMonths={2} />
  </PopoverContent>
</Popover>`,
  },

  {
    id: 'date-picker-presets',
    name: 'Date Picker - Quick Presets',
    category: 'Date Picker',
    badge: 'Presets',
    description: 'Date picker popover featuring sidebar shortcuts ("Today", "Tomorrow", "In 3 days", "In 1 week", "In 1 month") for quick date selection.',
    filePath: 'src/components/ui/date-picker.tsx',
    states: [
      { label: 'With Presets', description: 'Date picker popover with quick selection shortcuts' },
    ],
    renderPreview: () => <DatePickerPresetsPreview />,
    usageCode: () => `<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline" className="w-[240px] justify-start text-left font-normal">
      <Clock className="mr-2 h-4 w-4 text-teal-600" />
      {date ? format(date, "PPP") : <span>Pick a date</span>}
    </Button>
  </PopoverTrigger>
  <PopoverContent className="flex w-auto p-0" align="start">
    <div className="flex flex-col border-r border-border p-2 gap-1 bg-muted/20">
      <Button variant="ghost" size="sm" onClick={() => setDate(new Date())}>Today</Button>
      <Button variant="ghost" size="sm" onClick={() => setDate(addDays(new Date(), 1))}>Tomorrow</Button>
      <Button variant="ghost" size="sm" onClick={() => setDate(addDays(new Date(), 7))}>In 1 week</Button>
    </div>
    <Calendar mode="single" selected={date} onSelect={setDate} className="p-3" />
  </PopoverContent>
</Popover>`,
  },

  {
    id: 'date-picker-form',
    name: 'Date Picker - Form Field',
    category: 'Date Picker',
    badge: 'Form Picker',
    description: 'Date picker input integrated into a form structure with label, description, error validation state, and submit action.',
    filePath: 'src/components/ui/date-picker.tsx',
    states: [
      { label: 'Default State', description: 'Clean form input field' },
      { label: 'Validation Error', description: 'Field showing required error validation message' },
    ],
    renderPreview: (si) => <DatePickerFormPreview stateIndex={si} />,
    usageCode: (si) => `<div className="space-y-1.5">
  <Label>Date of Birth *</Label>
  <Popover>
    <PopoverTrigger asChild>
      <Button variant="outline" className="w-full justify-start text-left font-normal">
        <CalendarIcon className="mr-2 h-4 w-4 text-teal-600" />
        {date ? format(date, "PPP") : <span>Pick your date of birth</span>}
      </Button>
    </PopoverTrigger>
    <PopoverContent className="w-auto p-0" align="start">
      <Calendar mode="single" selected={date} onSelect={setDate} captionLayout="dropdown" fromYear={1960} toYear={2026} />
    </PopoverContent>
  </Popover>
  <p className="text-[11px] text-muted-foreground">Your date of birth is used to verify account eligibility.</p>
</div>`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ CALENDAR SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  {
    id: 'calendar-single',
    name: 'Calendar - Single Selection',
    category: 'Calendar',
    badge: 'Single Day',
    description: 'Standalone interactive calendar grid with month navigation controls, today highlight, single date selection, and selected date info card.',
    filePath: 'src/components/ui/calendar.tsx',
    states: [
      { label: 'Single Selection', description: 'Interactive calendar grid with date highlight' },
    ],
    renderPreview: (si) => <CalendarSinglePreview stateIndex={si} />,
    usageCode: () => `<Calendar
  mode="single"
  selected={date}
  onSelect={setDate}
  className="rounded-md border border-border bg-background p-3"
/>`,
  },

  {
    id: 'calendar-range',
    name: 'Calendar - Range Selection',
    category: 'Calendar',
    badge: 'Range Span',
    description: 'Multi-day range selection calendar grid with highlighted start date, end date, and intermediate range span.',
    filePath: 'src/components/ui/calendar.tsx',
    states: [
      { label: 'Range Selection', description: 'Calendar grid with multi-day range highlight' },
    ],
    renderPreview: (si) => <CalendarRangePreview stateIndex={si} />,
    usageCode: () => `<Calendar
  mode="range"
  selected={range}
  onSelect={setRange}
  className="rounded-md border border-border bg-background p-3"
/>`,
  },

  {
    id: 'calendar-events',
    name: 'Calendar - Event & Schedule View',
    category: 'Calendar',
    badge: 'Agenda View',
    description: 'Responsive event calendar view featuring dated indicators, agenda list panel, team tags, and Google Calendar sync status.',
    filePath: 'src/components/ui/calendar.tsx',
    states: [
      { label: 'Event Schedule', description: 'Interactive calendar with agenda schedule list' },
    ],
    renderPreview: () => <CalendarEventsPreview />,
    usageCode: () => `<div className="flex flex-col lg:flex-row w-full max-w-2xl border rounded-2xl overflow-hidden">
  <div className="p-4 border-r bg-background">
    <Calendar mode="single" selected={date} onSelect={setDate} />
  </div>
  <div className="flex-1 p-5 flex flex-col justify-between">
    <h4>{format(date, 'EEEE, MMMM d')}</h4>
    {/* Agenda Events */}
  </div>
</div>`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ RICH EDITOR SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  {
    id: 'minimal-tiptap-editor',
    name: 'Minimal Tiptap Editor',
    category: 'Rich Editor',
    badge: 'Editor',
    description: 'Feature-rich WYSIWYG rich text editor with toolbar for formatting, headings, lists, code blocks, and full post reader preview.',
    filePath: 'src/design-system/components/builders/minimal-tiptap/minimal-tiptap.tsx',
    states: [
      { label: 'Rich Text Editor', description: 'Interactive Minimal Tiptap WYSIWYG editor' },
    ],
    renderPreview: () => <RichEditorPreview />,
    usageCode: () => `import { MinimalTiptapEditor } from '@/design-system/components/builders/minimal-tiptap'\n\nexport default function EditorPage() {\n  const [value, setValue] = useState('')\n  return <MinimalTiptapEditor value={value} onChange={setValue} />\n}`,
  },

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ THEME SECTION Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  {
    id: 'lucide-icons-gallery',
    name: 'Lucide Icons Gallery',
    category: 'Theme',
    badge: 'Icons',
    description: 'Complete interactive catalog of all Lucide icons used across the app with search, category filters, size adjustments, and click-to-copy JSX imports.',
    filePath: 'src/features/MessageComponentGallery/previews/LucideIconsPreview.tsx',
    states: [
      { label: 'Lucide Icons Set', description: 'Official icon set from lucide.dev' },
    ],
    renderPreview: (stateIndex) => <LucideIconsPreview stateIndex={stateIndex} />,
    usageCode: () => `import { Search, Plus, Trash2, Mail } from 'lucide-react'\n\nexport default function IconsDemo() {\n  return <Search className="h-4 w-4 text-primary" />\n}`,
  },
  {
    id: 'app-themes-settings',
    name: 'App Theme & Colors',
    category: 'Theme',
    badge: 'Theme',
    description: 'Theme customizer from email settings featuring Catppuccin, Tokyo Night, Dracula, Nord, Gruvbox, Supabase, and dynamic CSS primary tokens.',
    filePath: 'src/features/email-settings/components/themes-tab.tsx',
    states: [
      { label: 'Accent Themes', description: 'Interactive color theme selector' },
    ],
    renderPreview: (stateIndex) => <AppThemesPreview stateIndex={stateIndex} />,
    usageCode: () => `import { ThemesTab } from '@/features/email-settings/components/themes-tab'\n\nexport default function ThemePage() {\n  return <ThemesTab />\n}`,
  },
]

export const galleryRegistry: GalleryEntry[] = registeredGalleryEntries.filter((entry) => ![
  'area-chart-card',
  'bar-chart-card',
  'line-chart-card',
  'pie-chart-card',
  'radar-chart-card',
  'radial-chart-card',
  'tooltip-chart-card',
].includes(entry.id))

export const GALLERY_CATEGORIES: GalleryCategory[] = [
  'All',
  'AI Category',
  'Wizards',
  'Questions UI',
  'Vouchers',
  'Kanban Board',
  'Data Cards',
  'Analytics',
  'Stats',
  'Charts',
  'Maps',
  'Task',
  'Mail',
  'Notifications',
  'Files',
  'Chat',
  'AI',
  'Shared',
  'Date Picker',
  'Calendar',
  'Rich Editor',
  'Theme',
  'Order Custom UI',
  'Zrimo Viewer',
  'Base Components',
  'Custom UI',
]
