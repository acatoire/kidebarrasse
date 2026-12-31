import type { Pocket } from '@/family/types'

// What happens month after month to someone who saves, or who borrows. In cents; rates in percent per month.

export interface Month {
  /** What the person paid so far, interest aside. */
  paid: number
  /** The interest so far: received when saving, paid when borrowing. */
  interest: number
}

/** Longer than this, nobody waits: 50 years. */
const LONGEST = 600

const interestOn = (amount: number, rate: number, cap = Infinity) =>
  Math.min(cap, Math.round((amount * rate) / 100))

export interface Saving {
  price: number
  perMonth: number
  rate: number
  /** What is already there. */
  start?: number
  /** The most the interest can give in a month. */
  cap?: number
}

/** Until the price is reached. Null when it never is. */
export function save({ price, perMonth, rate, start = 0, cap }: Saving): Month[] | null {
  const months: Month[] = []
  let paid = start
  let interest = 0
  while (paid + interest < price) {
    if (months.length === LONGEST) return null
    interest += interestOn(paid + interest, rate, cap)
    // The interest alone may be enough
    if (paid + interest < price) paid += perMonth
    months.push({ paid, interest })
  }
  return months
}

/** Until everything is paid back. Null when the interest is as much as what is paid: it never ends. */
export function borrow({ price, perMonth, rate }: Omit<Saving, 'start' | 'cap'>): Month[] | null {
  const months: Month[] = []
  let left = price
  let interest = 0
  while (left > 0) {
    const more = interestOn(left, rate)
    if (more >= perMonth || months.length === LONGEST) return null
    interest += more
    left += more - Math.min(perMonth, left + more)
    months.push({ paid: price - left, interest })
  }
  return months
}

/** What goes into the chest in a month on its own. A year has 52 weeks and 12 months. */
export const monthlyPart = ({ nextPay, pace, toChest }: Pocket): number =>
  nextPay === null ? 0 : pace === 'week' ? Math.round((toChest * 52) / 12) : toChest
