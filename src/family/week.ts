import type { Day } from './types'

const two = (value: number) => String(value).padStart(2, '0')

/** The day it is here, not in Greenwich. */
export const dayOf = (date: Date): Day =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`

const noon = (day: Day) => new Date(`${day}T12:00:00Z`)
const back = (date: Date): Day => date.toISOString().slice(0, 10)

export function addDays(day: Day, days: number): Day {
  const date = noon(day)
  date.setUTCDate(date.getUTCDate() + days)
  return back(date)
}

/** 0 on Monday, 6 on Sunday. */
export const weekdayOf = (day: Day): number => (noon(day).getUTCDay() + 6) % 7

/** The Monday of the week of this day. */
export const weekOf = (day: Day): Day => addDays(day, -weekdayOf(day))

/** The first day of the month of this day. */
export const monthOf = (day: Day): Day => `${day.slice(0, 7)}-01`

/** Some months later, the 31st becoming the last day of a shorter month. `wanted` is the day of the month aimed for. */
export function addMonths(day: Day, months: number, wanted = Number(day.slice(8))): Day {
  const date = noon(monthOf(day))
  date.setUTCMonth(date.getUTCMonth() + months + 1, 0)
  if (date.getUTCDate() > wanted) date.setUTCDate(wanted)
  return back(date)
}
