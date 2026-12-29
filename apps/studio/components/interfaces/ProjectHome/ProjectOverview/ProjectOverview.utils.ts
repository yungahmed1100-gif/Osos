import dayjs from 'dayjs'

import { parseMigrationVersion } from '@/lib/migration-utils'

const MAX_ACTIVITY_ITEMS = 5

/** Above this, counts come from the database's own estimate: an exact count would scan every row */
export const MAX_EXACT_COUNT = 50_000

/** Marks counts that may be estimates, so they are never read as exact. */
export const formatCount = (count: number) =>
  count > MAX_EXACT_COUNT ? `~${count.toLocaleString()}` : count.toLocaleString()

export interface ActivityItem {
  key: string
  title: string
  description: string
  /** Milliseconds since the epoch */
  timestamp: number
}

interface MigrationLike {
  version: string
  name?: string
}

interface FunctionLike {
  slug: string
  name: string
  updated_at: number
}

/** The latest database changes and function updates, newest first. Entries without a usable date are left out. */
export const getRecentActivity = (
  migrations: readonly MigrationLike[],
  functions: readonly FunctionLike[]
): ActivityItem[] => {
  const migrationItems = migrations.flatMap(({ version, name }) => {
    const date = parseMigrationVersion(version)
    if (!date) return []
    return {
      key: `migration-${version}`,
      title: 'Database changed',
      description: name || version,
      timestamp: date.valueOf(),
    }
  })

  const functionItems = functions.flatMap(({ slug, name, updated_at }) => {
    const date = dayjs(updated_at)
    if (!updated_at || !date.isValid()) return []
    return {
      key: `function-${slug}`,
      title: 'Function updated',
      description: name,
      timestamp: date.valueOf(),
    }
  })

  return [...migrationItems, ...functionItems]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, MAX_ACTIVITY_ITEMS)
}
