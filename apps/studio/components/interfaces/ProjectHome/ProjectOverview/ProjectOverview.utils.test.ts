import { describe, expect, it } from 'vitest'

import { formatCount, getRecentActivity } from './ProjectOverview.utils'

describe('formatCount', () => {
  it('marks only counts that may be estimates', () => {
    expect(formatCount(3)).toBe('3')
    expect(formatCount(50_000)).toBe('50,000')
    expect(formatCount(50_001)).toBe('~50,001')
  })
})

describe('getRecentActivity', () => {
  it('mixes migrations and functions, newest first', () => {
    const activity = getRecentActivity(
      [
        { version: '20260101000000', name: 'create_orders' },
        { version: '20260301000000', name: 'add_invoices' },
      ],
      [{ slug: 'send', name: 'send', updated_at: Date.UTC(2026, 1, 1) }]
    )

    expect(activity.map((item) => item.description)).toEqual([
      'add_invoices',
      'send',
      'create_orders',
    ])
  })

  it('leaves out entries that have no real date', () => {
    expect(
      getRecentActivity([{ version: '001' }], [{ slug: 'a', name: 'a', updated_at: 0 }])
    ).toEqual([])
  })
})
