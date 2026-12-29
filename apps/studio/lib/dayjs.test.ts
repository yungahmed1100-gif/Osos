import dayjs from 'dayjs'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { guessLocalTimezone, OMAN_TIMEZONE } from './dayjs'

dayjs.extend(utc)
dayjs.extend(timezone)

describe('guessLocalTimezone', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('uses the time zone the browser reports', () => {
    vi.spyOn(dayjs.tz, 'guess').mockReturnValue('Europe/London')

    expect(guessLocalTimezone()).toBe('Europe/London')
  })

  it('falls back to Oman time when the browser reports one that is not valid', () => {
    vi.spyOn(dayjs.tz, 'guess').mockReturnValue('Not/AZone')

    expect(guessLocalTimezone()).toBe(OMAN_TIMEZONE)
  })
})
