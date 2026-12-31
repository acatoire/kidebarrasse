import type { Amounts, Day, Line, Pocket } from '@/family/types'
import { addDays, addMonths, monthOf, weekOf } from '@/family/week'

// Pocket money and interest fall on their day, even when nobody opens the app: they are added at the next visit.

/** What falls next: a movement, unless there is nothing to add, and the pocket as it is afterwards. */
export interface Due {
  line: (Amounts & Pick<Line, 'id' | 'reason' | 'day'>) | null
  pocket: Pocket
}

const nextDate = (day: Day, { pace, payDay }: Pocket): Day =>
  pace === 'week' ? addDays(day, 7) : addMonths(day, 1, payDay)

/**
 * The least there was in the chest during a month, from what there is now and what moved since.
 * What moves on the first day counts for the whole month: the interest of the month before is there from the start.
 */
export function lowest(now: number, moves: { day: Day; savings: number }[], from: Day, to: Day) {
  const since = moves.filter(({ day }) => day > from)
  let chest = since.reduce((sum, { savings }) => sum - savings, now)
  let least = chest
  for (const { savings } of since
    .filter(({ day }) => day < to)
    .sort((a, b) => a.day.localeCompare(b.day))) {
    chest += savings
    least = Math.min(least, chest)
  }
  return least
}

/**
 * The next thing that fell until today, or null.
 * `savings` is what the chest holds now, and `moves` what went in and out at least since the month to pay.
 */
export function nextDue(
  childId: string,
  pocket: Pocket,
  savings: number,
  moves: { day: Day; savings: number }[],
  today: Day,
): Due | null {
  const { nextPay, nextInterest, amount, rate, cap } = pocket
  const toPay =
    nextPay !== null && nextPay <= today && (nextPay < nextInterest || nextInterest > today)
  if (toPay) {
    const toChest = Math.min(pocket.toChest, amount)
    return {
      line:
        amount > 0
          ? {
              id: `pay:${childId}:${nextPay}`,
              reason: 'Argent de poche',
              day: nextPay,
              goBilles: 0,
              euros: amount - toChest,
              savings: toChest,
            }
          : null,
      pocket: { ...pocket, nextPay: nextDate(nextPay, pocket) },
    }
  }
  if (nextInterest > today) return null
  const base = lowest(savings, moves, addMonths(nextInterest, -1), nextInterest)
  const earned = Math.min(cap, Math.round((Math.max(0, base) * rate) / 100))
  return {
    line:
      earned > 0
        ? {
            id: `interest:${childId}:${nextInterest}`,
            reason: 'Intérêts du coffre',
            day: nextInterest,
            goBilles: 0,
            euros: 0,
            savings: earned,
          }
        : null,
    pocket: { ...pocket, nextInterest: addMonths(nextInterest, 1) },
  }
}

/** A child without pocket money, whose chest earns nothing yet. */
export const newPocket = (today: Day): Pocket => ({
  amount: 0,
  pace: 'month',
  toChest: 0,
  nextPay: null,
  payDay: 1,
  rate: 0,
  cap: 500,
  nextInterest: addMonths(monthOf(today), 1),
  goal: null,
  wishes: [],
})

/** The first day to pay, today or later. `weekday` is 0 on Monday. */
export function firstPay(today: Day, pace: Pocket['pace'], payDay: number, weekday: number): Day {
  if (pace === 'week') {
    const day = addDays(weekOf(today), weekday)
    return day < today ? addDays(day, 7) : day
  }
  const day = addMonths(monthOf(today), 0, payDay)
  return day < today ? addMonths(day, 1, payDay) : day
}
