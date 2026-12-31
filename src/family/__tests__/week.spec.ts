import { expect, it } from 'vitest'

import { addDays, addMonths, dayOf, monthOf, weekOf } from '../week'

it.each([
  ['2026-12-28', '2026-12-28'],
  ['2026-12-31', '2026-12-28'],
  ['2027-01-03', '2026-12-28'],
  ['2027-01-04', '2027-01-04'],
])('puts %s in the week of %s', (day, monday) => {
  expect(weekOf(day)).toBe(monday)
})

it('tells the day it is here, even close to midnight', () => {
  expect(dayOf(new Date(2027, 0, 3, 23, 59))).toBe('2027-01-03')
  expect(dayOf(new Date(2027, 0, 4, 0, 1))).toBe('2027-01-04')
})

it('counts days and months across the year', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addMonths('2026-12-15', 1)).toBe('2027-01-15')
  expect(addMonths('2027-01-01', -1)).toBe('2026-12-01')
  expect(monthOf('2027-02-17')).toBe('2027-02-01')
})

it('stays in the month when it is shorter', () => {
  expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
  expect(addMonths('2027-02-28', 1, 31)).toBe('2027-03-31')
})
