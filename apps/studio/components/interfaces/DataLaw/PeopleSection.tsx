import saveAs from 'file-saver'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  Button,
  Card,
  CardContent,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from 'ui'
import { TextConfirmModal } from 'ui-patterns/Dialogs/TextConfirmModal'

import { EntryTable } from './EntryTable'
import type { DataLawMutation } from '@/data/data-law/data-law-mutation'
import {
  useTableChoicesQuery,
  type DataLaw,
  type DataLawConnection,
} from '@/data/data-law/data-law-query'

interface PeopleSectionProps {
  data: DataLaw
  mutation: DataLawMutation
  connection: DataLawConnection
}

type Match = { table: string; rows: number }

const MarkTable = ({ data, mutation, connection }: PeopleSectionProps) => {
  const [tableName, setTableName] = useState('')
  const [column, setColumn] = useState('')
  const choices = useTableChoicesQuery(connection, true)
  const marked = new Set(data.tables.map((table) => table.table_name))
  const available = (choices.data ?? []).filter((choice) => !marked.has(choice.table_name))
  const selected = available.find((choice) => choice.table_name === tableName)

  const handleMark = () => {
    if (!selected) return
    mutation.mutate(
      { type: 'watch-table', schema: selected.schema_name, table: selected.table_name, column },
      {
        onSuccess: () => {
          setTableName('')
          setColumn('')
        },
      }
    )
  }

  if (choices.isError) return <p className="text-sm">Your tables could not be loaded.</p>

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={tableName}
        onValueChange={(value) => {
          setTableName(value)
          setColumn('')
        }}
      >
        <SelectTrigger className="w-44" aria-label="Table">
          <SelectValue placeholder={choices.isPending ? 'Loading tables' : 'Choose a table'} />
        </SelectTrigger>
        <SelectContent>
          {available.map((choice) => (
            <SelectItem key={choice.table_name} value={choice.table_name}>
              {choice.table_name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={column} onValueChange={setColumn} disabled={!selected}>
        <SelectTrigger className="w-44" aria-label="Column that identifies the person">
          <SelectValue placeholder="User ID column" />
        </SelectTrigger>
        <SelectContent>
          {selected?.columns.map((name) => (
            <SelectItem key={name} value={name}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="primary"
        disabled={!column}
        loading={mutation.isPending}
        onClick={handleMark}
      >
        Mark table
      </Button>
    </div>
  )
}

const FindPerson = ({ data, mutation }: Pick<PeopleSectionProps, 'data' | 'mutation'>) => {
  const [person, setPerson] = useState('')
  const [found, setFound] = useState<{ person: string; matches: Match[] }>()
  const [isErasing, setIsErasing] = useState(false)
  const total = found?.matches.reduce((sum, match) => sum + match.rows, 0) ?? 0

  const handleFind = () => {
    const target = person.trim()
    mutation.mutate(
      { type: 'find-person', person: target },
      { onSuccess: (result) => setFound({ person: target, matches: result as Match[] }) }
    )
  }

  const handleExport = () => {
    if (!found) return
    mutation.mutate(
      { type: 'export-person', person: found.person },
      {
        onSuccess: (result) =>
          saveAs(
            new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }),
            'personal-data.json'
          ),
      }
    )
  }

  const handleErase = () => {
    if (!found) return
    mutation.mutate(
      { type: 'erase-person', person: found.person },
      {
        onSuccess: (removed) => {
          toast.success(removed === 1 ? '1 row erased' : `${removed} rows erased`)
          setFound(undefined)
          setIsErasing(false)
        },
      }
    )
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            handleFind()
          }}
        >
          <div className="flex min-w-64 flex-1 flex-col gap-2">
            <Label htmlFor="data-law-person">Find one person’s data</Label>
            <Input
              id="data-law-person"
              placeholder="User ID"
              value={person}
              onChange={(event) => setPerson(event.target.value)}
            />
          </div>
          <Button
            type="submit"
            variant="default"
            disabled={!person.trim() || data.tables.length === 0}
            loading={mutation.isPending}
          >
            Find
          </Button>
        </form>
        {data.tables.length === 0 && (
          <p className="text-sm text-foreground-light">Mark a table below first.</p>
        )}
        {found && (
          <div className="flex flex-wrap items-center justify-between gap-3" role="status">
            <p className="text-sm">
              {total === 0
                ? 'Nothing found in the marked tables.'
                : found.matches
                    .filter((match) => match.rows > 0)
                    .map((match) => `${match.table}: ${match.rows}`)
                    .join(', ')}
            </p>
            {total > 0 && (
              <div className="flex gap-2">
                <Button variant="default" loading={mutation.isPending} onClick={handleExport}>
                  Download copy
                </Button>
                <Button variant="danger" onClick={() => setIsErasing(true)}>
                  Erase
                </Button>
              </div>
            )}
          </div>
        )}
        <TextConfirmModal
          visible={isErasing}
          loading={mutation.isPending}
          title="Erase this person’s data"
          variant="destructive"
          confirmLabel="Erase"
          confirmPlaceholder="Type the user ID"
          confirmString={found?.person ?? ''}
          alert={{
            title: `This deletes ${total} rows and cannot be undone`,
            description:
              'Only the marked tables are erased. The sign-in account, files, backups and consent proof stay.',
          }}
          onConfirm={handleErase}
          onCancel={() => setIsErasing(false)}
        />
      </CardContent>
    </Card>
  )
}

export const PeopleSection = ({ data, mutation, connection }: PeopleSectionProps) => (
  <div className="flex flex-col gap-8">
    <FindPerson data={data} mutation={mutation} />
    <EntryTable
      title="Tables with personal data"
      description="Marked tables are included when you find, copy or erase a person’s data, and every change to them is logged."
      columns={['Table', 'User ID column', '']}
      emptyText="No tables marked yet"
      actions={<MarkTable data={data} mutation={mutation} connection={connection} />}
      rows={data.tables.map((table) => ({
        key: `${table.schema_name}.${table.table_name}`,
        cells: [
          table.table_name,
          table.person_column,
          <Button
            key="unmark"
            variant="default"
            disabled={mutation.isPending}
            onClick={() =>
              mutation.mutate({
                type: 'unwatch-table',
                schema: table.schema_name,
                table: table.table_name,
              })
            }
          >
            Unmark
          </Button>,
        ],
      }))}
    />
  </div>
)
