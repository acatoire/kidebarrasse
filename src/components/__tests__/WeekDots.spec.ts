import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'

import WeekDots from '../WeekDots.vue'

it.each([
  ['2027-01-04', 'lundi, jour 1 sur 7', 0],
  ['2027-01-06', 'mercredi, jour 3 sur 7', 2],
  ['2027-01-10', 'dimanche, jour 7 sur 7', 6],
])('shows how far the week is on %s', (day, label, past) => {
  const week = mount(WeekDots, { props: { day } })
  expect(week.get('ol').attributes('aria-label')).toBe(label)
  expect(week.findAll('.past')).toHaveLength(past)
  expect(week.findAll('li')[past]!.classes()).toContain('today')
  // Wednesday, Saturday and Sunday have a picture of their own
  expect(week.findAll('li').map((one) => one.text() || 'picture')).toEqual([
    'L',
    'M',
    'picture',
    'J',
    'V',
    'picture',
    'picture',
  ])
})
