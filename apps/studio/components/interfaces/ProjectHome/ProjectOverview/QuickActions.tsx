import {
  ArrowRightIcon,
  FolderPlusIcon,
  SquareTerminalIcon,
  Table2Icon,
  UserPlusIcon,
} from 'lucide-react'
import { Card } from 'ui'

import { DynamicLink } from '@/components/ui/DynamicLink'

const getActions = (projectRef: string) => [
  {
    title: 'Create a table',
    description: 'Decide what your app stores',
    icon: Table2Icon,
    href: `/project/${projectRef}/editor?create=table`,
  },
  {
    title: 'Manage users',
    description: 'See who can sign in',
    icon: UserPlusIcon,
    href: `/project/${projectRef}/auth/users`,
  },
  {
    title: 'Store files',
    description: 'Create a bucket and upload',
    icon: FolderPlusIcon,
    href: `/project/${projectRef}/storage/files`,
  },
  {
    title: 'Run a query',
    description: 'Ask your database with SQL',
    icon: SquareTerminalIcon,
    href: `/project/${projectRef}/sql/new`,
  },
]

export const QuickActions = ({ projectRef }: { projectRef: string }) => (
  <Card className="rounded-2xl p-5">
    <h2 className="heading-default">Quick actions</h2>
    <ul className="mt-4 grid gap-3 @lg:grid-cols-2">
      {getActions(projectRef).map(({ title, description, icon: Icon, href }) => (
        <li key={title}>
          <DynamicLink
            href={href}
            className="group flex items-center gap-3 rounded-xl border p-3 transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary-bright">
              <Icon size={18} strokeWidth={1.5} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-foreground">{title}</span>
              <span className="block truncate text-xs text-foreground-lighter">{description}</span>
            </span>
            <ArrowRightIcon
              size={16}
              strokeWidth={1.5}
              className="shrink-0 text-foreground-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary-bright motion-reduce:transition-none"
            />
          </DynamicLink>
        </li>
      ))}
    </ul>
  </Card>
)
