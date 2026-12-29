import { asWriteSql, literal, safeSql, type SafeSqlFragment } from '@osos/pg-meta'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import type { DataLawConnection } from './data-law-query'
import { INSTALL_DATA_LAW_SQL } from './data-law.sql'
import { dataLawKeys } from './keys'
import { unguarded } from '@/data/fetchers'
import { executeSql } from '@/data/sql/execute-sql-mutation'
import type { StudioError } from '@/lib/errors/studio-errors'

export type DataLawAction =
  | { type: 'install' }
  | { type: 'add-consent'; person: string; purpose: string; notice: string }
  | { type: 'withdraw-consent'; id: string }
  | {
      type: 'add-record'
      dataHeld: string
      purpose: string
      whoHasAccess: string
      recipients: string
      keptFor: string
    }
  | { type: 'add-request'; person: string; kind: string; receivedAt: string }
  | { type: 'complete-request'; id: string }
  | {
      type: 'add-breach'
      summary: string
      peopleAffected: string
      actionsTaken: string
      isHighRisk: boolean
      discoveredAt: string
    }
  | { type: 'report-breach'; id: string }
  | { type: 'tell-people'; id: string }
  | { type: 'watch-table'; schema: string; table: string; column: string }
  | { type: 'unwatch-table'; schema: string; table: string }
  | { type: 'find-person'; person: string }
  | { type: 'export-person'; person: string }
  | { type: 'erase-person'; person: string }

const getActionSql = (action: DataLawAction): SafeSqlFragment => {
  switch (action.type) {
    case 'install':
      return INSTALL_DATA_LAW_SQL
    case 'add-consent':
      return safeSql`insert into osos_law.consents (person, purpose, notice) values (${literal(action.person)}, ${literal(action.purpose)}, ${literal(action.notice)})`
    case 'withdraw-consent':
      return safeSql`update osos_law.consents set withdrawn_at = now() where id = ${literal(action.id)} and withdrawn_at is null`
    case 'add-record':
      return safeSql`insert into osos_law.processing_records (data_held, purpose, who_has_access, recipients, kept_for) values (${literal(action.dataHeld)}, ${literal(action.purpose)}, ${literal(action.whoHasAccess)}, ${literal(action.recipients)}, ${literal(action.keptFor)})`
    case 'add-request':
      return safeSql`insert into osos_law.requests (person, kind, received_at) values (${literal(action.person)}, ${literal(action.kind)}, ${literal(action.receivedAt)})`
    case 'complete-request':
      return safeSql`update osos_law.requests set completed_at = now() where id = ${literal(action.id)} and completed_at is null`
    case 'add-breach':
      return safeSql`insert into osos_law.breaches (summary, people_affected, actions_taken, is_high_risk, discovered_at) values (${literal(action.summary)}, ${literal(action.peopleAffected)}, ${literal(action.actionsTaken)}, ${literal(action.isHighRisk)}, ${literal(action.discoveredAt)})`
    case 'report-breach':
      return safeSql`update osos_law.breaches set reported_at = now() where id = ${literal(action.id)} and reported_at is null`
    case 'tell-people':
      return safeSql`update osos_law.breaches set people_told_at = now() where id = ${literal(action.id)} and people_told_at is null`
    case 'watch-table':
      return safeSql`select osos_law.watch_table(${literal(action.schema)}, ${literal(action.table)}, ${literal(action.column)})`
    case 'unwatch-table':
      return safeSql`select osos_law.unwatch_table(${literal(action.schema)}, ${literal(action.table)})`
    case 'find-person':
      return safeSql`select osos_law.find_person(${literal(action.person)}) as data`
    case 'export-person':
      return safeSql`select osos_law.export_person(${literal(action.person)}) as data`
    case 'erase-person':
      return safeSql`select osos_law.erase_person(${literal(action.person)}) as data`
  }
}

export const useDataLawMutation = (connection: DataLawConnection) => {
  const queryClient = useQueryClient()
  return useMutation<unknown, StudioError, DataLawAction>({
    mutationFn: async (action) => {
      const { result } = await executeSql<{ data?: unknown }[]>({
        ...connection,
        sql: asWriteSql(getActionSql(action)),
        sqlOrigin: 'studio',
        queryName: `data-law-${action.type}`,
        grant: unguarded.byDesign(
          'Osos projects have one owner, who already signed in to the dashboard'
        ),
      })
      return result[0]?.data
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: dataLawKeys.all(connection.projectRef) }),
    onError: (error) => toast.error(error.message),
  })
}

export type DataLawMutation = ReturnType<typeof useDataLawMutation>
