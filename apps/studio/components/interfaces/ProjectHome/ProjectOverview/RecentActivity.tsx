import dayjs from 'dayjs'
import { Card } from 'ui'
import { ShimmeringLoader } from 'ui-patterns/ShimmeringLoader'

import type { ActivityItem } from './ProjectOverview.utils'

interface RecentActivityProps {
  items: readonly ActivityItem[]
  isPending: boolean
  isError: boolean
}

export const RecentActivity = ({ items, isPending, isError }: RecentActivityProps) => {
  const isReady = !isPending && !isError

  return (
    <Card className="rounded-2xl p-5">
      <h2 className="heading-default">Recent activity</h2>
      {isPending && (
        <div className="mt-4 space-y-3">
          <ShimmeringLoader />
          <ShimmeringLoader className="w-3/4" />
        </div>
      )}
      {!isPending && isError && (
        <p className="mt-4 text-sm text-foreground-lighter">
          Activity appears here once your database is connected.
        </p>
      )}
      {isReady && items.length === 0 && (
        <p className="mt-4 text-sm text-foreground-lighter">
          Nothing yet. Database changes and function updates appear here.
        </p>
      )}
      {isReady && items.length > 0 && (
        <ul className="mt-4 space-y-4">
          {items.map((item) => (
            <li key={item.key} className="flex gap-3">
              <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-foreground">{item.title}</p>
                <p className="truncate text-xs text-foreground-lighter">{item.description}</p>
              </div>
              <time
                dateTime={dayjs(item.timestamp).toISOString()}
                className="shrink-0 text-xs text-foreground-lighter"
              >
                {dayjs(item.timestamp).fromNow()}
              </time>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
