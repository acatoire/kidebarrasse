import { describe, expect, it } from 'vitest'

import { borrow, save } from '../forecast'

// The examples of docs/specification.md, section 7
describe('something at 30 €, with 5 € a month', () => {
  it('takes 6 months to save, and earns 1.54 € at 2 %', () => {
    const months = save({ price: 3000, perMonth: 500, rate: 2 })
    expect(months).toHaveLength(6)
    expect(months?.at(-1)).toEqual({ paid: 3000, interest: 154 })
  })

  it('costs 2.28 € more over 7 months when borrowed at 2 %', () => {
    const months = borrow({ price: 3000, perMonth: 500, rate: 2 })
    expect(months).toHaveLength(7)
    expect(months?.at(-1)).toEqual({ paid: 3000, interest: 228 })
  })

  it('costs nothing more at 0 %', () => {
    const months = borrow({ price: 3000, perMonth: 500, rate: 0 })
    expect(months).toHaveLength(6)
    expect(months?.at(-1)).toEqual({ paid: 3000, interest: 0 })
  })
})

it('never ends when the interest is as much as what is paid back', () => {
  expect(borrow({ price: 6000, perMonth: 500, rate: 10 })).toBeNull()
})

it('starts from what is in the chest, and stops the interest at its limit', () => {
  const free = save({ price: 25_000, perMonth: 1000, rate: 2, start: 9000 })
  const capped = save({ price: 25_000, perMonth: 1000, rate: 2, start: 9000, cap: 100 })
  expect(free).toHaveLength(13)
  expect(capped!.length).toBeGreaterThan(13)
  expect(capped!.at(-1)!.interest).toBe(100 * capped!.length)
})

it('gives up on what would never be reached, and has nothing to do when it is there already', () => {
  expect(save({ price: 5000, perMonth: 0, rate: 0 })).toBeNull()
  expect(save({ price: 5000, perMonth: 0, rate: 0, start: 5000 })).toEqual([])
})
