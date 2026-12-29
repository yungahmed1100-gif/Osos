import { safeSql } from '@osos/pg-meta/src/pg-format'
import { useQuery } from '@tanstack/react-query'

import { storageKeys } from './keys'
import { unguarded } from '@/data/fetchers'
import { executeSql } from '@/data/sql/execute-sql-mutation'
import type { StudioError } from '@/lib/errors/studio-errors'
import type { UseCustomQueryOptions } from '@/types'

export type ObjectsCountVariables = {
  projectRef?: string
  connectionString?: string | null
}

// Large tables use the planner's estimate: an exact count would scan every row on each visit
const OBJECTS_COUNT_SQL = safeSql`
with approximation as (
  select reltuples as estimate from pg_class where oid = 'storage.objects'::regclass
)
select
  case when estimate > 50000 then estimate::int
    else (select count(*)::int from (select 1 from storage.objects limit 50001) as objects)
  end as count
from approximation;
`

export async function getObjectsCount(
  { projectRef, connectionString }: ObjectsCountVariables,
  signal?: AbortSignal
) {
  const { result } = await executeSql(
    {
      projectRef,
      connectionString,
      sqlOrigin: 'studio',
      queryName: 'storage-objects-count',
      sql: OBJECTS_COUNT_SQL,
      queryKey: ['storage-objects-count'],
      grant: unguarded.byDesign(
        'Osos projects have one owner, who already signed in to the dashboard'
      ),
    },
    signal
  )

  const count = result?.[0]?.count
  if (typeof count !== 'number') throw new Error('Failed to count files')
  return count
}

export type ObjectsCountData = Awaited<ReturnType<typeof getObjectsCount>>

export const useObjectsCountQuery = <TData = ObjectsCountData>(
  { projectRef, connectionString }: ObjectsCountVariables,
  { enabled = true, ...options }: UseCustomQueryOptions<ObjectsCountData, StudioError, TData> = {}
) =>
  useQuery<ObjectsCountData, StudioError, TData>({
    queryKey: storageKeys.objectsCount(projectRef),
    queryFn: ({ signal }) => getObjectsCount({ projectRef, connectionString }, signal),
    enabled: enabled && typeof projectRef !== 'undefined',
    ...options,
  })
