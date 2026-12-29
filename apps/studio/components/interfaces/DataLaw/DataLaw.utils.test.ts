import { describe, expect, it } from 'vitest'

import { BREACH_HOURS, getBreachReport, getDeadline } from './DataLaw.utils'

const start = '2027-01-01T00:00:00Z'
const deadline = (now: string, doneAt: string | null = null) =>
  getDeadline({ start, hours: BREACH_HOURS, doneAt, now })

describe('getDeadline', () => {
  it('counts down, warns in the last quarter, and reports overdue time', () => {
    expect(deadline('2027-01-01T00:00:00Z')).toEqual({ label: '3 days left', tone: 'ok' })
    expect(deadline('2027-01-03T12:00:00Z')).toEqual({ label: '12 hours left', tone: 'soon' })
    expect(deadline('2027-01-03T23:30:00Z')).toEqual({ label: 'under an hour left', tone: 'soon' })
    expect(deadline('2027-01-04T01:30:00Z')).toEqual({ label: '1 hour overdue', tone: 'late' })
  })

  it('judges finished work by when it was finished', () => {
    expect(deadline('2028-01-01', '2027-01-03T00:00:00Z').label).toBe('Done in time')
    expect(deadline('2028-01-01', '2027-01-05T00:00:00Z').label).toBe('Done late')
  })
})

describe('getBreachReport', () => {
  it('is marked as a draft and carries the facts in both languages', () => {
    const report = getBreachReport({
      id: '1',
      summary: 'Lost laptop',
      people_affected: '12',
      actions_taken: 'Reset passwords',
      is_high_risk: true,
      discovered_at: start,
      reported_at: null,
      people_told_at: null,
    })
    expect(report).toMatch(/^DRAFT/)
    expect(report.match(/Lost laptop/g)).toHaveLength(2)
    expect(report).toContain('نعم')
  })
})
