import { expect, it } from 'vitest'

import { dayOf, weekOf } from '../week'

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
