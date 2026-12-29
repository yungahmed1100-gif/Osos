import dayjs from 'dayjs'

import type { Breach, DataLaw } from '@/data/data-law/data-law-query'

export const REQUEST_DAYS = 45
export const BREACH_HOURS = 72

export type Deadline = { label: string; tone: 'done' | 'ok' | 'soon' | 'late' }

type DeadlineInput = {
  start: string
  hours: number
  doneAt: string | null
  now?: dayjs.ConfigType
}

const formatHours = (hours: number) => {
  if (hours < 1) return 'under an hour'
  if (hours < 48) return `${Math.floor(hours)} ${Math.floor(hours) === 1 ? 'hour' : 'hours'}`
  return `${Math.floor(hours / 24)} days`
}

export const getDeadline = ({ start, hours, doneAt, now }: DeadlineInput): Deadline => {
  const due = dayjs(start).add(hours, 'hour')
  if (doneAt) {
    return dayjs(doneAt).isAfter(due)
      ? { label: 'Done late', tone: 'late' }
      : { label: 'Done in time', tone: 'done' }
  }
  const hoursLeft = due.diff(now ?? dayjs(), 'hour', true)
  if (hoursLeft < 0) return { label: `${formatHours(-hoursLeft)} overdue`, tone: 'late' }
  return { label: `${formatHours(hoursLeft)} left`, tone: hoursLeft < hours / 4 ? 'soon' : 'ok' }
}

export const getBreachReport = (breach: Breach) => {
  const discovered = dayjs(breach.discovered_at).format('YYYY-MM-DD HH:mm Z')
  const risk = breach.is_high_risk
  return [
    'DRAFT. A person must review this before it is sent.',
    '',
    'PERSONAL DATA BREACH NOTICE',
    `Discovered: ${discovered}`,
    `What happened: ${breach.summary}`,
    `People affected: ${breach.people_affected}`,
    `Actions taken: ${breach.actions_taken}`,
    `High risk to people: ${risk ? 'Yes' : 'No'}`,
    '',
    'مسودة. يجب أن يراجعها شخص قبل الإرسال.',
    '',
    'إشعار بخرق بيانات شخصية',
    `وقت الاكتشاف: ${discovered}`,
    `ما الذي حدث: ${breach.summary}`,
    `الأشخاص المتأثرون: ${breach.people_affected}`,
    `الإجراءات المتخذة: ${breach.actions_taken}`,
    `خطر كبير على الأشخاص: ${risk ? 'نعم' : 'لا'}`,
    '',
  ].join('\n')
}

export type ChecklistItem = { label: string; isDone: boolean }

export const getChecklist = (data: DataLaw): ChecklistItem[] => [
  { label: 'Tables with personal data are marked', isDone: data.tables.length > 0 },
  { label: 'The processing record has an entry', isDone: data.records.length > 0 },
  {
    label: 'No request is overdue',
    isDone: data.requests.every(
      (request) =>
        request.completed_at !== null ||
        getDeadline({ start: request.received_at, hours: REQUEST_DAYS * 24, doneAt: null }).tone !==
          'late'
    ),
  },
  {
    label: 'Every breach has been reported',
    isDone: data.breaches.every((breach) => breach.reported_at !== null),
  },
]
