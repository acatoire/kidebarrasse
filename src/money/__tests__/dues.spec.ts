import { describe, expect, it } from 'vitest'

import type { Pocket } from '@/family/types'

import { firstPay, lowest, newPocket, nextDue } from '../dues'

const pocket = (more: Partial<Pocket> = {}): Pocket => ({ ...newPocket('2027-01-15'), ...more })

/** Everything that falls until a day, with what the chest becomes. */
function until(today: string, start: Pocket, chest = 0) {
  let current = start
  const moves: { day: string; savings: number }[] = []
  const lines = []
  for (;;) {
    const due = nextDue('sacha', current, chest, moves, today)
    if (!due) return { lines, chest }
    current = due.pocket
    if (!due.line) continue
    chest += due.line.savings
    moves.push(due.line)
    lines.push(due.line)
  }
}

describe('pocket money', () => {
  it('falls every month on the same day, the last one when the month is short', () => {
    const { lines } = until(
      '2027-05-31',
      pocket({ amount: 1000, nextPay: '2027-01-31', payDay: 31 }),
    )
    expect(lines.map(({ day }) => day)).toEqual([
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
      '2027-04-30',
      '2027-05-31',
    ])
  })

  it('falls every week', () => {
    const weekly = pocket({ amount: 200, pace: 'week', nextPay: '2027-01-30' })
    expect(until('2027-02-13', weekly).lines.map(({ day }) => day)).toEqual([
      '2027-01-30',
      '2027-02-06',
      '2027-02-13',
    ])
  })

  it('puts a part of it in the chest', () => {
    const [line] = until(
      '2027-01-20',
      pocket({ amount: 1000, toChest: 300, nextPay: '2027-01-20', payDay: 20 }),
    ).lines
    expect(line).toMatchObject({ id: 'pay:sacha:2027-01-20', euros: 700, savings: 300 })
  })

  it('waits for its day, and adds nothing without an amount', () => {
    expect(until('2027-01-19', pocket({ amount: 1000, nextPay: '2027-01-20' })).lines).toEqual([])
    expect(until('2028-01-01', pocket()).lines).toEqual([])
  })
})

describe('interest', () => {
  it('counts what stayed the whole month', () => {
    // 50 € at the start, 20 € more on the 10th, 40 € out on the 20th: 30 € at the least
    const moves = [
      { day: '2027-01-10', savings: 2000 },
      { day: '2027-01-20', savings: -4000 },
      { day: '2027-02-02', savings: 700 },
    ]
    expect(lowest(3700, moves, '2027-01-01', '2027-02-01')).toBe(3000)
  })

  it('earns on the first of the month, on the interest too', () => {
    const { lines, chest } = until('2027-04-01', pocket({ rate: 10, cap: 100_000 }), 10_000)
    expect(lines.map(({ day, savings }) => [day, savings])).toEqual([
      ['2027-02-01', 1000],
      ['2027-03-01', 1100],
      ['2027-04-01', 1210],
    ])
    expect(chest).toBe(13_310)
  })

  it('stops at the limit of the month', () => {
    const { lines } = until('2027-02-01', pocket({ rate: 10, cap: 300 }), 10_000)
    expect(lines[0]?.savings).toBe(300)
  })

  it('does not count a payment that falls the same day', () => {
    const both = pocket({ rate: 10, cap: 9999, amount: 1000, toChest: 1000, nextPay: '2027-02-01' })
    const { lines } = until('2027-02-01', both, 1000)
    expect(lines.map(({ savings }) => savings)).toEqual([100, 1000])
  })

  it('catches up after months without a visit, in order', () => {
    const start = pocket({
      rate: 10,
      cap: 9999,
      amount: 1000,
      toChest: 1000,
      nextPay: '2027-01-15',
      payDay: 15,
    })
    const { lines } = until('2027-03-20', start)
    expect(lines.map(({ day, savings }) => [day, savings])).toEqual([
      ['2027-01-15', 1000],
      // Nothing for January: the chest was empty at first
      ['2027-02-15', 1000],
      ['2027-03-01', 100],
      ['2027-03-15', 1000],
    ])
  })
})

it('finds the first day to pay, today included', () => {
  // The 20th of January 2027 is a Wednesday
  expect(firstPay('2027-01-20', 'month', 20, 0)).toBe('2027-01-20')
  expect(firstPay('2027-01-20', 'month', 5, 0)).toBe('2027-02-05')
  expect(firstPay('2027-01-30', 'month', 31, 0)).toBe('2027-01-31')
  expect(firstPay('2027-02-10', 'month', 31, 0)).toBe('2027-02-28')
  expect(firstPay('2027-01-20', 'week', 1, 2)).toBe('2027-01-20')
  expect(firstPay('2027-01-20', 'week', 1, 0)).toBe('2027-01-25')
})
