import {
  Mail,
  HelpCircle,
  Settings,
  Command,
  Bot,
  Workflow,
  SearchIcon,
  Bell,
  ChartArea,
  Map,
  Route,
  Link,
  Ticket,
  ClipboardList,
  FolderOpen,
  CalendarDays,
  MessageSquare,
  Files
} from 'lucide-react'
import { type SidebarData } from '../types'
import { hasAgentPage, listAgents } from '@/agents/registry'

// One menu item per agent with its own page and showInSidebar on, linking to /<id>
const agentItems = listAgents()
  .filter((a) => hasAgentPage(a) && a.layout.showInSidebar)
  .map((a) => ({ title: a.name, url: `/${a.id}`, icon: Bot }))

export const sidebarData: SidebarData = {
  user: {
    name: 'satnaing',
    email: 'satnaingdev@gmail.com',
    avatar: '/avatars/shadcn.jpg',
  },

  teams: [
    {
      name: 'Amoga App',
      logo: Command,
      plan: 'Demo Company',
    },
  ],

  navGroups: [
    {
      title: 'Menu',
      items: [
        {
          title: 'Chat',
          url: '/chat',
          icon: MessageSquare,
        },
        {
          title: 'Email',
          url: '/message?tab=email',
          icon: Mail,
        },
        {
          title: 'My files',
          url: '/message?tab=myfiles',
          icon: FolderOpen,
        },
        {
          title: 'Files',
          url: '/message?tab=files',
          icon: Files,
        },
        {
          title: 'Notifications',
          url: '/notifications',
          icon: Bell,
        },
        {
          title: 'Big Calendar',
          url: '/big-calendar',
          icon: CalendarDays,
        },
        {
          title: 'Message',
          url: '/message',
          icon: Mail,
        },
        {
          title: 'App Settings',
          url: '/app-settings',
          icon: Settings,
        },
        {
          title: 'Design System',
          url: '/',
          icon: Settings,
        },
        {
          title: 'Vouchers',
          url: '/vouchers',
          icon: Ticket,
        },
        {
          title: 'Order Template',
          url: '/ordertemplate',
          icon: ClipboardList,
        },
        {
          title: 'Files Template',
          url: '/filestempalte',
          icon: FolderOpen,
        },
        {
          title: 'AI Chat',
          url: '/ai_chat',
          icon: Bot,
        },
        {
          title: 'Agent Flow Runs',
          url: '/agent_flow_runs',
          icon: Workflow,
        },
        {
          title: 'AI Search',
          url: '/ai_search',
          icon: SearchIcon,
        },
        {
          title: 'Chart Template',
          url: '/charttemplate',
          icon: ChartArea,
        },
        {
          title: 'Map Template',
          url: '/map',
          icon: Map,
        },
        {
          title: 'Route Doc',
          url: '/routedoc',
          icon: Route,
        },
        {
          title: 'Link Maker',
          url: '/link-maker',
          icon: Link,
        },
      ],
    },
    ...(agentItems.length ? [{ title: 'Agents', items: agentItems }] : []),
    {
      title: 'Other',
      items: [
        {
          title: 'Settings',
          icon: Settings,
          items: [
            // Add settings pages here
          ],
        },
        {
          title: 'Help Center',
          url: '/help-center',
          icon: HelpCircle,
        },
      ],
    },
  ],
}
