import type { Day } from './types'

const two = (value: number) => String(value).padStart(2, '0')

/** The day it is here, not in Greenwich. */
export const dayOf = (date: Date): Day =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`

/** The Monday of the week of this day. */
export function weekOf(day: Day): Day {
  const date = new Date(`${day}T00:00:00Z`)
  const sinceMonday = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - sinceMonday)
  return date.toISOString().slice(0, 10)
}
