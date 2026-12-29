import { DatabaseIcon, FolderIcon, UsersIcon, ZapIcon } from 'lucide-react'
import { Button, cn } from 'ui'
import { Admonition } from 'ui-patterns/Admonition'

import { ProjectConnectionPopover } from '../ProjectConnectionPopover'
import { OverviewStat } from './OverviewStat'
import { formatCount, getRecentActivity, MAX_EXACT_COUNT } from './ProjectOverview.utils'
import { QuickActions } from './QuickActions'
import { RecentActivity } from './RecentActivity'
import { StrandsArt } from './StrandsArt'
import { useUsersCountQuery } from '@/data/auth/users-count-query'
import { useDatabaseSizeQuery } from '@/data/database/database-size-query'
import { useMigrationsQuery } from '@/data/database/migrations-query'
import { useEdgeFunctionsQuery } from '@/data/edge-functions/edge-functions-query'
import { useObjectsCountQuery } from '@/data/storage/objects-count-query'
import { useSelectedProjectQuery } from '@/hooks/misc/useSelectedProject'
import { formatBytes } from '@/lib/helpers'

type ConnectionState = 'checking' | 'connected' | 'disconnected'

const CONNECTION_LABEL: Record<ConnectionState, string> = {
  checking: 'Checking database',
  connected: 'Database connected',
  disconnected: 'Database not connected',
}

const getConnectionState = (isPending: boolean, isError: boolean): ConnectionState => {
  if (isPending) return 'checking'
  return isError ? 'disconnected' : 'connected'
}

export const ProjectOverview = () => {
  const { data: project } = useSelectedProjectQuery()
  const projectRef = project?.ref
  const connection = { projectRef, connectionString: project?.connectionString }

  const databaseSize = useDatabaseSizeQuery(connection)
  // The rest would only fail one by one while the database cannot be reached
  const isConnected = databaseSize.isSuccess
  const usersEstimate = useUsersCountQuery(connection, { enabled: isConnected })
  // The estimate can be far off on a small or new table, where an exact count is cheap
  const isUsersCountCheap = usersEstimate.isSuccess && usersEstimate.data.count <= MAX_EXACT_COUNT
  const exactUsers = useUsersCountQuery(
    { ...connection, forceExactCount: true },
    { enabled: isUsersCountCheap }
  )
  const users = isUsersCountCheap ? exactUsers : usersEstimate
  const files = useObjectsCountQuery(connection, { enabled: isConnected })
  const migrations = useMigrationsQuery(connection, { enabled: isConnected })
  const functions = useEdgeFunctionsQuery({ projectRef })

  const state = getConnectionState(databaseSize.isPending, databaseSize.isError)
  const basePath = `/project/${projectRef ?? 'default'}`

  return (
    <div className="flex flex-col gap-4 @container">
      <section className="relative overflow-hidden rounded-2xl border bg-surface-100 px-6 py-8 md:px-8 md:py-10">
        <StrandsArt className="absolute inset-y-0 right-0 h-full w-full md:w-3/4" />
        <div className="relative">
          <p className="flex items-center gap-2 text-sm text-foreground-light" role="status">
            <span
              aria-hidden
              className={cn(
                'size-2 rounded-full',
                state === 'checking' && 'bg-foreground-muted',
                state === 'connected' && 'bg-primary',
                state === 'disconnected' && 'bg-warning'
              )}
            />
            {CONNECTION_LABEL[state]}
          </p>
          <h1 className="mt-3 text-4xl tracking-tight">{project?.name ?? 'Your project'}</h1>
          <ProjectConnectionPopover projectRef={projectRef} />
        </div>
      </section>

      {state === 'disconnected' && (
        <Admonition
          type="default"
          layout="responsive"
          className="mb-0 rounded-2xl"
          title="No database is connected"
          description="Numbers appear here once this dashboard can reach your database."
          actions={
            <Button
              variant="default"
              loading={databaseSize.isFetching}
              onClick={() => databaseSize.refetch()}
            >
              Try again
            </Button>
          }
        />
      )}

      <section
        aria-label="Project numbers"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border @3xl:grid-cols-4"
      >
        <OverviewStat
          label="Database"
          icon={<DatabaseIcon strokeWidth={1.5} />}
          href={`${basePath}/database/schemas`}
          isPending={state === 'checking'}
          value={databaseSize.data === undefined ? undefined : formatBytes(databaseSize.data, 1)}
        />
        <OverviewStat
          label="Users"
          icon={<UsersIcon strokeWidth={1.5} />}
          href={`${basePath}/auth/users`}
          isPending={state === 'checking' || (isConnected && users.isPending)}
          value={users.data && formatCount(users.data.count)}
        />
        <OverviewStat
          label="Files"
          icon={<FolderIcon strokeWidth={1.5} />}
          href={`${basePath}/storage/files`}
          isPending={state === 'checking' || (isConnected && files.isPending)}
          value={files.data === undefined ? undefined : formatCount(files.data)}
        />
        <OverviewStat
          label="Functions"
          icon={<ZapIcon strokeWidth={1.5} />}
          href={`${basePath}/functions`}
          isPending={functions.isPending}
          value={functions.data?.length.toLocaleString()}
        />
      </section>

      <div className="grid gap-4 @4xl:grid-cols-[1.6fr_1fr]">
        <QuickActions projectRef={projectRef ?? 'default'} />
        <RecentActivity
          items={getRecentActivity(migrations.data ?? [], functions.data ?? [])}
          isPending={state === 'checking' || (isConnected && migrations.isPending)}
          isError={state === 'disconnected' || migrations.isError}
        />
      </div>
    </div>
  )
}
