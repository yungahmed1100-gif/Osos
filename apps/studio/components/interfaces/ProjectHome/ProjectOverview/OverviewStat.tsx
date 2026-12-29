import type { ReactNode } from 'react'
import { ShimmeringLoader } from 'ui-patterns/ShimmeringLoader'

import { DynamicLink } from '@/components/ui/DynamicLink'

export interface OverviewStatProps {
  label: string
  href: string
  icon: ReactNode
  value?: string
  isPending: boolean
}

export const OverviewStat = ({ label, href, icon, value, isPending }: OverviewStatProps) => (
  <DynamicLink
    href={href}
    className="group flex flex-col gap-3 bg-dash-sidebar p-5 transition-colors hover:bg-surface-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
  >
    <span className="flex items-center gap-2 text-sm text-foreground-lighter [&>svg]:size-4 group-hover:[&>svg]:text-primary-bright">
      {icon}
      {label}
    </span>
    {isPending && <ShimmeringLoader className="h-9 w-20 py-0" />}
    {!isPending && value !== undefined && (
      <span className="text-3xl tracking-tight tabular-nums text-foreground">{value}</span>
    )}
    {!isPending && value === undefined && (
      <span className="flex h-9 items-center text-sm text-foreground-lighter">No data</span>
    )}
  </DynamicLink>
)
