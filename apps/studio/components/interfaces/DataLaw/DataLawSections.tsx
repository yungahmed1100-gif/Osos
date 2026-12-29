import dayjs from 'dayjs'
import saveAs from 'file-saver'
import Papa from 'papaparse'
import { toast } from 'sonner'
import { Button } from 'ui'

import { AddEntrySheet } from './AddEntrySheet'
import { BREACH_HOURS, getBreachReport, getDeadline, REQUEST_DAYS } from './DataLaw.utils'
import { DeadlineBadge, EntryTable } from './EntryTable'
import type { DataLawMutation } from '@/data/data-law/data-law-mutation'
import type { DataLaw } from '@/data/data-law/data-law-query'

interface SectionProps {
  data: DataLaw
  mutation: DataLawMutation
}

const REQUEST_KINDS = [
  { value: 'copy', label: 'Get a copy' },
  { value: 'correct', label: 'Correct it' },
  { value: 'erase', label: 'Erase it' },
  { value: 'move', label: 'Move it elsewhere' },
  { value: 'stop', label: 'Stop using it' },
]

const formatDate = (value: string) => dayjs(value).format('D MMM YYYY, HH:mm')
const nowForInput = () => dayjs().format('YYYY-MM-DDTHH:mm')
const toUtc = (value: string | boolean) => dayjs(String(value)).toISOString()

export const RequestsSection = ({ data, mutation }: SectionProps) => (
  <EntryTable
    title="Requests from people"
    description={`People can ask for a copy of their data, or ask you to correct or erase it. The limit is ${REQUEST_DAYS} days.`}
    columns={['Person', 'Request', 'Received', 'Deadline', '']}
    emptyText="No requests yet"
    actions={
      <AddEntrySheet
        id="data-law-request"
        title="Add request"
        submitLabel="Add request"
        description="The countdown starts from the day you received it."
        isPending={mutation.isPending}
        fields={[
          { name: 'person', label: 'Person', description: 'Their user ID' },
          { name: 'kind', label: 'Request', type: 'select', options: REQUEST_KINDS },
          {
            name: 'receivedAt',
            label: 'Received',
            type: 'datetime',
            defaultValue: nowForInput(),
          },
        ]}
        onSubmit={(values, close) =>
          mutation.mutate(
            {
              type: 'add-request',
              person: String(values.person),
              kind: String(values.kind),
              receivedAt: toUtc(values.receivedAt),
            },
            { onSuccess: close }
          )
        }
      />
    }
    rows={data.requests.map((request) => ({
      key: request.id,
      cells: [
        request.person,
        REQUEST_KINDS.find((kind) => kind.value === request.kind)?.label ?? request.kind,
        formatDate(request.received_at),
        <DeadlineBadge
          key="deadline"
          deadline={getDeadline({
            start: request.received_at,
            hours: REQUEST_DAYS * 24,
            doneAt: request.completed_at,
          })}
        />,
        request.completed_at === null && (
          <Button
            key="done"
            variant="default"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ type: 'complete-request', id: request.id })}
          >
            Mark as done
          </Button>
        ),
      ],
    }))}
  />
)

export const ConsentSection = ({ data, mutation }: SectionProps) => (
  <EntryTable
    title="Consent"
    description="Proof of what each person agreed to, and the exact words they saw. Apps add entries with osos_give_consent and osos_withdraw_consent."
    columns={['Person', 'Purpose', 'Words shown', 'Given', 'Status', '']}
    emptyText="No consent recorded yet"
    actions={
      <AddEntrySheet
        id="data-law-consent"
        title="Add consent"
        submitLabel="Add consent"
        description="Use this for consent given on paper or by phone."
        isPending={mutation.isPending}
        fields={[
          { name: 'person', label: 'Person', description: 'Their user ID' },
          { name: 'purpose', label: 'Purpose', description: 'One purpose for each entry' },
          { name: 'notice', label: 'Words shown to the person', type: 'textarea' },
        ]}
        onSubmit={(values, close) =>
          mutation.mutate(
            {
              type: 'add-consent',
              person: String(values.person),
              purpose: String(values.purpose),
              notice: String(values.notice),
            },
            { onSuccess: close }
          )
        }
      />
    }
    rows={data.consents.map((consent) => ({
      key: consent.id,
      cells: [
        consent.person,
        consent.purpose,
        <span key="notice" className="line-clamp-2 max-w-xs">
          {consent.notice}
        </span>,
        formatDate(consent.granted_at),
        consent.withdrawn_at ? `Withdrawn ${formatDate(consent.withdrawn_at)}` : 'Active',
        consent.withdrawn_at === null && (
          <Button
            key="withdraw"
            variant="default"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ type: 'withdraw-consent', id: consent.id })}
          >
            Withdraw
          </Button>
        ),
      ],
    }))}
  />
)

export const BreachesSection = ({ data, mutation }: SectionProps) => (
  <EntryTable
    title="Breaches"
    description={`Record a breach as soon as you find it. The limit for telling the ministry is ${BREACH_HOURS} hours, and high-risk breaches must also be shared with the people affected.`}
    columns={['What happened', 'Found', 'Ministry', 'People', '']}
    emptyText="No breaches recorded"
    actions={
      <AddEntrySheet
        id="data-law-breach"
        title="Record breach"
        submitLabel="Record breach"
        description="The countdown starts from when you found it."
        isPending={mutation.isPending}
        fields={[
          { name: 'summary', label: 'What happened', type: 'textarea' },
          {
            name: 'discoveredAt',
            label: 'When it was found',
            type: 'datetime',
            defaultValue: nowForInput(),
          },
          { name: 'peopleAffected', label: 'People affected', description: 'How many, and who' },
          { name: 'actionsTaken', label: 'Actions taken', type: 'textarea' },
          { name: 'isHighRisk', label: 'High risk to the people affected', type: 'checkbox' },
        ]}
        onSubmit={(values, close) =>
          mutation.mutate(
            {
              type: 'add-breach',
              summary: String(values.summary),
              peopleAffected: String(values.peopleAffected),
              actionsTaken: String(values.actionsTaken),
              isHighRisk: values.isHighRisk === true,
              discoveredAt: toUtc(values.discoveredAt),
            },
            { onSuccess: close }
          )
        }
      />
    }
    rows={data.breaches.map((breach) => {
      const start = breach.discovered_at
      return {
        key: breach.id,
        cells: [
          breach.summary,
          formatDate(start),
          <DeadlineBadge
            key="ministry"
            deadline={getDeadline({ start, hours: BREACH_HOURS, doneAt: breach.reported_at })}
          />,
          breach.is_high_risk ? (
            <DeadlineBadge
              key="people"
              deadline={getDeadline({ start, hours: BREACH_HOURS, doneAt: breach.people_told_at })}
            />
          ) : (
            'Not high risk'
          ),
          <div key="actions" className="flex flex-wrap gap-2">
            <Button
              variant="default"
              onClick={() =>
                saveAs(
                  new Blob([getBreachReport(breach)], { type: 'text/plain;charset=utf-8' }),
                  'breach-notice-draft.txt'
                )
              }
            >
              Download draft
            </Button>
            {breach.reported_at === null && (
              <Button
                variant="default"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate({ type: 'report-breach', id: breach.id })}
              >
                Ministry told
              </Button>
            )}
            {breach.is_high_risk && breach.people_told_at === null && (
              <Button
                variant="default"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate({ type: 'tell-people', id: breach.id })}
              >
                People told
              </Button>
            )}
          </div>,
        ],
      }
    })}
  />
)

export const RecordsSection = ({ data, mutation }: SectionProps) => (
  <EntryTable
    title="Processing record"
    description="What personal data you hold, why, who can see it and how long you keep it. Download it when an auditor asks."
    columns={['Data held', 'Purpose', 'Who has access', 'Shared with', 'Kept for']}
    emptyText="No entries yet"
    actions={
      <>
        <Button
          variant="default"
          disabled={data.records.length === 0}
          onClick={() => {
            const csv = Papa.unparse(
              data.records.map(({ id: _id, ...record }) => record),
              { escapeFormulae: true }
            )
            saveAs(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'processing-record.csv')
            toast.success('Processing record downloaded')
          }}
        >
          Download
        </Button>
        <AddEntrySheet
          id="data-law-record"
          title="Add entry"
          submitLabel="Add entry"
          description="Add one entry for each kind of personal data."
          isPending={mutation.isPending}
          fields={[
            {
              name: 'dataHeld',
              label: 'Data held',
              description: 'Such as names and phone numbers',
            },
            { name: 'purpose', label: 'Purpose' },
            { name: 'whoHasAccess', label: 'Who has access' },
            {
              name: 'recipients',
              label: 'Shared with',
              description: 'Write "Nobody" if not shared',
            },
            {
              name: 'keptFor',
              label: 'Kept for',
              description: 'Such as 2 years after the last order',
            },
          ]}
          onSubmit={(values, close) =>
            mutation.mutate(
              {
                type: 'add-record',
                dataHeld: String(values.dataHeld),
                purpose: String(values.purpose),
                whoHasAccess: String(values.whoHasAccess),
                recipients: String(values.recipients),
                keptFor: String(values.keptFor),
              },
              { onSuccess: close }
            )
          }
        />
      </>
    }
    rows={data.records.map((record) => ({
      key: record.id,
      cells: [
        record.data_held,
        record.purpose,
        record.who_has_access,
        record.recipients,
        record.kept_for,
      ],
    }))}
  />
)

export const ActivitySection = ({ data }: Pick<SectionProps, 'data'>) => (
  <EntryTable
    title="Activity"
    description="Changes to the tables you marked, newest first. Entries cannot be edited here, and the changed values are not stored. Reading data is not logged yet."
    columns={['When', 'Who', 'Action', 'Where', 'Columns changed']}
    emptyText="Nothing logged yet. Mark a table under People to start."
    rows={data.activity.map((entry) => ({
      key: String(entry.id),
      cells: [
        formatDate(entry.happened_at),
        entry.actor,
        entry.action,
        entry.target,
        entry.changed_columns?.join(', ') ?? '',
      ],
    }))}
  />
)
