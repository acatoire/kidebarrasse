import { expect, it } from 'vitest'

import { balance, MONTH_GOAL, monthTotal } from '../balance'
import { starterChores } from '../catalogue'
import type { Chore, DailyChore, Extra } from '../types'

const goal = (id: string, bonuses: number[], childIds = ['a', 'b']): DailyChore => ({
  kind: 'daily',
  id,
  name: id,
  active: true,
  childIds,
  steps: bonuses.map((bonus, i) => ({ times: i + 1, bonus })),
  occasions: null,
})
const extra = (price: number): Extra => ({
  kind: 'extra',
  id: `extra-${price}`,
  name: 'Extra',
  active: true,
  price,
})
const worth = (chores: Chore[]) =>
  chores.map((one) => (one.kind === 'daily' ? one.steps.map(({ bonus }) => bonus) : one.price))

it('makes the goals of a month worth 40, in the same proportions, extras included', () => {
  const chores = [goal('table', [8, 20]), goal('bed', [4, 10]), goal('room', [20]), extra(15)]
  expect(monthTotal(chores, 'a')).toBe(200)
  expect(worth(balance(chores))).toEqual([[2, 4], [1, 2], [4], 3])
  expect(worth(balance(chores, 400))).toEqual([[16, 40], [8, 20], [40], 30])
})

it('falls right in spite of rounding, up and down', () => {
  for (const count of [1, 3, 7, 10]) {
    for (const full of [3, 10, 37]) {
      const goals = Array.from({ length: count }, (_, i) => goal(`${i}`, [1, full + (i % 3)]))
      const after = balance(goals)
      expect(monthTotal(after, 'a')).toBe(MONTH_GOAL)
      for (const one of after) {
        const bonuses = one.kind === 'daily' ? one.steps.map(({ bonus }) => bonus) : []
        expect(bonuses.length).toBeGreaterThan(0)
        expect(bonuses[0]).toBeGreaterThanOrEqual(1)
        expect(new Set(bonuses).size).toBe(bonuses.length)
      }
    }
  }
})

it('keeps only the last step of a goal worth one', () => {
  const goals = Array.from({ length: 10 }, (_, i) => goal(`${i}`, [4, 10]))
  const [first] = balance(goals)
  expect(first).toMatchObject({ steps: [{ times: 2, bonus: 1 }] })
})

it('leaves eight goals worth one or two each', () => {
  const full = [6, 10, 15, 10, 8, 8, 10, 5]
  const goals = full.map((bonus, i) => goal(`${i}`, [2, bonus]))
  expect(monthTotal(goals, 'a')).toBe(288)
  const after = balance(goals)
  expect(monthTotal(after, 'a')).toBe(MONTH_GOAL)
  expect(worth(after)).toEqual([[1], [1, 2], [1, 2], [1], [1], [1], [1], [1]])
})

it('goes by the child who can earn the most', () => {
  const after = balance([goal('table', [4, 10]), goal('plants', [2, 10], ['b'])])
  expect(monthTotal(after, 'b')).toBe(MONTH_GOAL)
  expect(monthTotal(after, 'a')).toBe(20)
})

it('does nothing without a goal, and stops when there are too many', () => {
  expect(balance([])).toEqual([])
  expect(balance([goal('nobody', [4, 10], []), extra(5)])).toEqual([
    goal('nobody', [4, 10], []),
    extra(5),
  ])
  const many = balance(Array.from({ length: 12 }, (_, i) => goal(`${i}`, [1, 2])))
  expect(monthTotal(many, 'a')).toBe(48)
})

it('starts a new family at 40 a month', () => {
  expect(monthTotal(starterChores(['a', 'b']), 'b')).toBe(MONTH_GOAL)
})
