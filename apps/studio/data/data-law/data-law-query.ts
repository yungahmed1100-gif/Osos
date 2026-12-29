import { safeSql } from '@osos/pg-meta'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'

import { dataLawKeys, type DataLawConnection } from './keys'
import { unguarded } from '@/data/fetchers'
import { executeSql } from '@/data/sql/execute-sql-mutation'
import type { StudioError } from '@/lib/errors/studio-errors'

export type { DataLawConnection }

const grant = unguarded.byDesign(
  'Osos projects have one owner, who already signed in to the dashboard'
)

const consentSchema = z.object({
  id: z.string(),
  person: z.string(),
  purpose: z.string(),
  notice: z.string(),
  source: z.string(),
  granted_at: z.string(),
  withdrawn_at: z.string().nullable(),
})
const processingRecordSchema = z.object({
  id: z.string(),
  data_held: z.string(),
  purpose: z.string(),
  who_has_access: z.string(),
  recipients: z.string(),
  kept_for: z.string(),
  created_at: z.string(),
})
const requestSchema = z.object({
  id: z.string(),
  person: z.string(),
  kind: z.string(),
  received_at: z.string(),
  completed_at: z.string().nullable(),
})
const breachSchema = z.object({
  id: z.string(),
  summary: z.string(),
  people_affected: z.string(),
  actions_taken: z.string(),
  is_high_risk: z.boolean(),
  discovered_at: z.string(),
  reported_at: z.string().nullable(),
  people_told_at: z.string().nullable(),
})
const personTableSchema = z.object({
  schema_name: z.string(),
  table_name: z.string(),
  person_column: z.string(),
})
const activitySchema = z.object({
  id: z.number(),
  happened_at: z.string(),
  actor: z.string(),
  action: z.string(),
  target: z.string(),
  changed_columns: z.array(z.string()).nullable(),
})
const dataLawSchema = z.object({
  consents: z.array(consentSchema),
  records: z.array(processingRecordSchema),
  requests: z.array(requestSchema),
  breaches: z.array(breachSchema),
  tables: z.array(personTableSchema),
  activity: z.array(activitySchema),
})

export type Breach = z.infer<typeof breachSchema>
export type DataLaw = z.infer<typeof dataLawSchema>

const isInstalledSql = safeSql`select to_regclass('osos_law.activity') is not null as installed`

const dataLawSql = safeSql`
select jsonb_build_object(
  'consents', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (select * from osos_law.consents order by granted_at desc limit 200) t),
  'records', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (select * from osos_law.processing_records order by created_at) t),
  'requests', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (select * from osos_law.requests order by completed_at is not null, received_at limit 200) t),
  'breaches', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (select * from osos_law.breaches order by reported_at is not null, discovered_at limit 200) t),
  'tables', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (select * from osos_law.person_tables order by 1, 2) t),
  'activity', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (select id, happened_at, actor, action, target, changed_columns from osos_law.activity order by id desc limit 100) t)
) as data`

/** Returns null when the data law tools have not been turned on for the project. */
async function getDataLaw(connection: DataLawConnection, signal?: AbortSignal) {
  const base = { ...connection, sqlOrigin: 'studio', grant } as const
  const { result: status } = await executeSql<{ installed: boolean }[]>(
    { ...base, sql: isInstalledSql, queryName: 'data-law-status' },
    signal
  )
  if (!status[0]?.installed) return null

  const { result } = await executeSql<{ data: unknown }[]>(
    { ...base, sql: dataLawSql, queryName: 'data-law' },
    signal
  )
  return dataLawSchema.parse(result[0]?.data)
}

export const useDataLawQuery = ({ projectRef, connectionString }: DataLawConnection) =>
  useQuery<DataLaw | null, StudioError>({
    queryKey: dataLawKeys.overview({ projectRef, connectionString }),
    queryFn: ({ signal }) => getDataLaw({ projectRef, connectionString }, signal),
    enabled: projectRef !== undefined,
  })

const tableChoicesSql = safeSql`
select n.nspname as schema_name, c.relname as table_name,
  array_agg(a.attname::text order by a.attnum) as columns
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
where c.relkind in ('r', 'p') and n.nspname = 'public'
group by 1, 2 order by 1, 2`

export type TableChoice = { schema_name: string; table_name: string; columns: string[] }

export const useTableChoicesQuery = (
  { projectRef, connectionString }: DataLawConnection,
  enabled: boolean
) =>
  useQuery<TableChoice[], StudioError>({
    queryKey: dataLawKeys.tableChoices({ projectRef, connectionString }),
    queryFn: async ({ signal }) => {
      const { result } = await executeSql<TableChoice[]>(
        {
          projectRef,
          connectionString,
          sql: tableChoicesSql,
          sqlOrigin: 'studio',
          queryName: 'data-law-tables',
          grant,
        },
        signal
      )
      return result
    },
    enabled: enabled && projectRef !== undefined,
  })
