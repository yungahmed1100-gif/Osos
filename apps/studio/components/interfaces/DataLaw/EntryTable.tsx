import type { ReactNode } from 'react'
import { Badge, Card, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from 'ui'

import type { Deadline } from './DataLaw.utils'

interface EntryTableProps {
  title: string
  description: string
  actions?: ReactNode
  columns: string[]
  rows: { key: string; cells: ReactNode[] }[]
  emptyText: string
}

export const EntryTable = ({
  title,
  description,
  actions,
  columns,
  rows,
  emptyText,
}: EntryTableProps) => (
  <section aria-label={title} className="flex flex-col gap-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="max-w-2xl">
        <h2 className="text-base text-foreground">{title}</h2>
        <p className="text-sm text-foreground-light">{description}</p>
      </div>
      <div className="flex gap-2">{actions}</div>
    </div>
    <Card className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column}>
                {column || <span className="sr-only">Actions</span>}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="py-8 text-center text-foreground-light"
              >
                {emptyText}
              </TableCell>
            </TableRow>
          )}
          {rows.map((row) => (
            <TableRow key={row.key}>
              {row.cells.map((cell, index) => (
                <TableCell key={columns[index]} className="align-top">
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  </section>
)

const TONE_VARIANT = {
  done: 'success',
  ok: 'default',
  soon: 'warning',
  late: 'destructive',
} as const

export const DeadlineBadge = ({ deadline }: { deadline: Deadline }) => (
  <Badge variant={TONE_VARIANT[deadline.tone]}>{deadline.label}</Badge>
)
