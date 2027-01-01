import type { Chore, DailyChore } from './types'

/** What a child earns in a month when they reach all their goals, unless the family chose another number. */
export const MONTH_GOAL = 40
/** Goals are counted by the week: here, a month is four of them. */
const WEEKS = 4

const isGoal = (chore: Chore): chore is DailyChore => chore.kind === 'daily' && chore.active
const fullBonus = ({ steps }: DailyChore): number => steps.at(-1)?.bonus ?? 0
const weekOf = (chores: Chore[], childId: string): number =>
  chores
    .filter(isGoal)
    .filter(({ childIds }) => childIds.includes(childId))
    .reduce((sum, goal) => sum + fullBonus(goal), 0)

/** What the goals earn a child in a month, if they reach them all. The extras come on top. */
export const monthTotal = (chores: Chore[], childId: string): number =>
  WEEKS * weekOf(chores, childId)

/** The closest target that whole goBilles can reach, week after week. */
export const roundTarget = (target: number): number => WEEKS * Math.round(target / WEEKS)

/**
 * The same chores, worth more or less, so that the child who can earn the most with their goals earns exactly this much
 * in a month. What a chore is worth next to the others stays the same, as far as whole numbers allow.
 */
export function balance(chores: Chore[], target = MONTH_GOAL): Chore[] {
  const goals = chores.filter(isGoal)
  const totals = [...new Set(goals.flatMap(({ childIds }) => childIds))]
    .map((id) => ({ id, week: weekOf(goals, id) }))
    .sort((a, b) => b.week - a.week)
  const top = totals[0]
  if (!top?.week) return chores
  const week = Math.round(target / WEEKS)
  const factor = week / top.week

  const next = goals.map((goal) => {
    const ideal = fullBonus(goal) * factor
    return { goal, ideal, full: Math.max(1, Math.round(ideal)) }
  })
  // Rounding leaves a few too many, or too few: they go where they are noticed the least
  const theirs = next.filter(({ goal }) => goal.childIds.includes(top.id))
  const left = () => week - theirs.reduce((sum, { full }) => sum + full, 0)
  while (left() !== 0) {
    const way = Math.sign(left())
    const free = theirs.filter(({ full }) => full + way >= 1)
    // So many goals that one each is already more
    if (free.length === 0) break
    const off = ({ full, ideal }: (typeof next)[number]) => (full + way - ideal) * way
    free.reduce((a, b) => (off(b) < off(a) ? b : a)).full += way
  }

  const fullOf = new Map(next.map(({ goal, full }) => [goal.id, full]))
  return chores.map((chore) => {
    if (chore.kind === 'extra') {
      return { ...chore, price: Math.max(1, Math.round(chore.price * factor)) }
    }
    const full = fullOf.get(chore.id)
    return full === undefined ? chore : { ...chore, steps: scaled(chore, full) }
  })
}

/** The steps of a goal for another full bonus, each worth more than the one before. Too small a bonus has one step only. */
function scaled({ steps }: DailyChore, full: number) {
  const before = steps.at(-1)?.bonus ?? 1
  const kept = steps.slice(-full)
  const last = kept.length - 1
  let least = 1
  return kept.map(({ times, bonus }, i) => {
    const ideal = i === last ? full : Math.round((bonus * full) / before)
    const value = Math.min(full - (last - i), Math.max(least, ideal))
    least = value + 1
    return { times, bonus: value }
  })
}
