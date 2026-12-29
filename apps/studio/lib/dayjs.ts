import dayjs from 'dayjs'

export const OMAN_TIMEZONE = 'Asia/Muscat'

export function guessLocalTimezone(): string {
  const guess = dayjs.tz.guess()
  try {
    Intl.DateTimeFormat(undefined, { timeZone: guess })
    return guess
  } catch {
    return OMAN_TIMEZONE
  }
}
