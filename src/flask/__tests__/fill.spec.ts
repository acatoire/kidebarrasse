import { expect, it } from 'vitest'

import { FULL, pileOf, spread, threeOf, valueOf } from '../fill'

it.each([
  // One marble is one goBille, one coin is one euro, as long as they can be told apart
  ['marbles', 40, 1],
  ['marbles', 80, 1],
  ['marbles', 120, 2],
  ['coins', 2, 0.1],
  ['coins', 4, 0.2],
  ['coins', 6, 0.5],
  ['coins', 12, 1],
  ['coins', 50, 1],
  ['coins', 100, 1],
  ['coins', 200, 2],
  ['coins', 500, 5],
  ['coins', 501, 10],
] as const)('makes one of the %s, up to %i, worth %d', (content, goal, value) => {
  expect(valueOf(content, goal)).toBe(value)
})

it.each(['marbles', 'coins'] as const)(
  'fills the flask with %s, whatever their number',
  (content) => {
    for (let count = 1; count <= 100; count++) {
      const { width, row, place } = pileOf(content, count)
      const all = Array.from({ length: count }, (_, i) => place(i))
      // Inside the glass, side to side
      expect(Math.min(...all.map(({ left }) => left))).toBeGreaterThanOrEqual(0)
      expect(Math.max(...all.map(({ left }) => left)) + width).toBeLessThanOrEqual(72.01)
      // The last row is the one at the top, give or take what a row of marbles holds
      const top = Math.max(...all.map(({ bottom }) => bottom)) + row
      expect(top).toBeGreaterThan(FULL * 0.85)
      expect(top).toBeLessThan(FULL + row)
    }
  },
)

it('never lays a marble on another', () => {
  for (const count of [5, 21, 45, 80, 112]) {
    const { width, place } = pileOf('marbles', count)
    const all = Array.from({ length: count }, (_, i) => place(i))
    for (const [i, a] of all.entries()) {
      for (const b of all.slice(i + 1)) {
        expect(Math.hypot(a.left - b.left, a.bottom - b.bottom)).toBeGreaterThan(width * 0.98)
      }
    }
  }
})

it('marks the cheapest, the dearest and the one in between', () => {
  const prices = (...all: number[]) => threeOf(all.map((price) => ({ price }))).map((m) => m.price)
  expect(prices(40, 5, 10, 8, 25)).toEqual([5, 25, 40])
  expect(prices(40, 5)).toEqual([5, 40])
})

it('keeps labels apart, in the order they came, below the top', () => {
  expect(spread([10, 60, 100], 20, 200)).toEqual([10, 60, 100])
  expect(spread([100, 10, 15], 20, 200)).toEqual([100, 10, 30])
  expect(spread([190, 195], 20, 195)).toEqual([175, 195])
})
