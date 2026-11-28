import {
  LayoutDashboard, User, Wrench, FolderKanban, Search, Sparkles, FileText,
  Briefcase, MessageSquare, Bell, Star, Wallet, Receipt, Settings, HelpCircle,
  Bot, CreditCard, LifeBuoy, PlusCircle, Users,
} from 'lucide-react'

/**
 * Freelancer navigation — collapsible groups.
 * Shape: direct { to, label, icon } or group { id, label, icon, children }
 */
export const freelancerNav = [
  { to: '/freelancer/dashboard', label: 'Dashboard', icon: LayoutDashboard },

  { id: 'profile', label: 'My Profile', icon: User, children: [
    { to: '/freelancer/profile',   label: 'Profile',           icon: User },
    { to: '/freelancer/skills',    label: 'Skills Management', icon: Wrench },
    { to: '/freelancer/portfolio', label: 'Portfolio',         icon: FolderKanban },
  ]},

  { id: 'find-work', label: 'Find Work', icon: Search, children: [
    { to: '/freelancer/projects',        label: 'Browse Projects',   icon: Search },
    { to: '/freelancer/recommendations', label: 'AI Recommendations', icon: Sparkles },
    { to: '/freelancer/proposals',       label: 'My Proposals',      icon: FileText },
  ]},

  // Find Users — peer discovery and direct messaging
  { id: 'find-users', label: 'Find Users', icon: Users, children: [
    { to: '/freelancer/find-users', label: 'Find Users', icon: Users },
  ]},

  { id: 'my-work', label: 'My Work', icon: Briefcase, children: [
    { to: '/freelancer/active', label: 'My Active Projects', icon: Briefcase },
  ]},

  { id: 'communication', label: 'Communication', icon: MessageSquare, children: [
    { to: '/freelancer/messages',      label: 'Messages',      icon: MessageSquare },
    { to: '/freelancer/notifications', label: 'Notifications', icon: Bell },
  ]},

  { id: 'finance', label: 'Finance & Reputation', icon: CreditCard, children: [
    { to: '/freelancer/earnings',     label: 'Earnings & Payments', icon: Wallet },
    { to: '/freelancer/transactions', label: 'Transactions',        icon: Receipt },
    { to: '/freelancer/reviews',      label: 'Reviews & Ratings',   icon: Star },
  ]},

  { id: 'ai-workspace', label: 'AI Workspace', icon: Bot, children: [
    { to: '/freelancer/ai-tools', label: 'AI Tools', icon: Bot },
  ]},

  { id: 'account-support', label: 'Account & Support', icon: LifeBuoy, children: [
    { to: '/freelancer/settings', label: 'Account Settings', icon: Settings },
    { to: '/freelancer/help',     label: 'Help & Support',   icon: HelpCircle },
  ]},
]

/**
 * Client navigation — collapsible groups.
 * Only Dashboard is live; other groups are scaffolded for future Client Module pages.
 */
export const clientNav = [
  { to: '/client/dashboard', label: 'Dashboard', icon: LayoutDashboard },

  { id: 'projects', label: 'Projects', icon: Briefcase, children: [
    { to: '/client/projects/post', label: 'Post a Project', icon: PlusCircle },
    { to: '/client/projects',      label: 'My Projects',    icon: Briefcase },
  ]},

  { id: 'hiring', label: 'Hiring', icon: Users, children: [
    { to: '/client/freelancers',         label: 'Find Freelancers',   icon: Search },
    { to: '/client/find-users',          label: 'Find Users',         icon: Users },
    { to: '/client/proposals',           label: 'Proposals Received', icon: FileText },
    { to: '/client/hired-freelancers',   label: 'Hired Freelancers',  icon: Star },
  ]},

  { id: 'client-communication', label: 'Communication', icon: MessageSquare, children: [
    { to: '/client/messages',       label: 'Messages',       icon: MessageSquare },
    { to: '/client/notifications',  label: 'Notifications',  icon: Bell },
  ]},

  { id: 'client-finance', label: 'Finance', icon: CreditCard, children: [
    { to: '/client/payments',  label: 'Payments & Transactions', icon: Wallet },
    { to: '/client/reviews',   label: 'Reviews & Ratings',       icon: Star },
    { to: '/client/ai-tools',  label: 'AI Tools',                icon: Bot },
  ]},

  { id: 'client-account', label: 'Account & Support', icon: LifeBuoy, children: [
    { to: '/client/settings', label: 'Account Settings', icon: Settings },
    { to: '/client/help',     label: 'Help & Support',   icon: HelpCircle },
  ]},
]
