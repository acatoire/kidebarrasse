import { expect, it } from 'vitest'

import { coins, marbles, spread, threeOf, unitValue } from '../fill'

it.each([
  ['marbles', 34, 1],
  ['marbles', 40, 1],
  ['marbles', 41, 2],
  ['coins', 10, 0.1],
  ['coins', 20, 0.2],
  ['coins', 45, 0.5],
  ['coins', 90, 1],
  ['coins', 140, 2],
  ['coins', 500, 5],
  ['coins', 501, 10],
] as const)('makes one of the %s worth, up to %i, %i', (content, largest, value) => {
  expect(unitValue(content, largest)).toBe(value)
})

it('lays marbles in rows of four and three', () => {
  expect(marbles(9).map(({ x, row }) => [x, row])).toEqual([
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
    [0.5, 1],
    [1.5, 1],
    [2.5, 1],
    [0, 2],
    [1, 2],
  ])
})

it('stacks coins in three', () => {
  expect(coins(4).map(({ x, row }) => [x, row])).toEqual([
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
  ])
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
