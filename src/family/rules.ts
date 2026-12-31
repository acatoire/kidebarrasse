import type { Chore, DailyChore, Day, Family, Line, Report } from './types'
import { weekOf } from './week'

// The rules of the game. Each function takes a family and gives the next one, without changing it.

function find<T extends { id: string }>(items: T[], id: string): T {
  const item = items.find((candidate) => candidate.id === id)
  if (!item) throw new Error(`Unknown: ${id}`)
  return item
}

const add = (lines: Line[], line: Line): Line[] =>
  lines.some(({ id }) => id === line.id) ? lines : [...lines, line]

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0)

export const balance = (lines: Line[], childId: string): number =>
  sum(lines.filter((line) => line.childId === childId).map(({ amount }) => amount))

/** The goBilles a child can still spend: what they asked for is set aside. */
export const available = ({ goBilles, requests }: Family, childId: string): number =>
  balance(goBilles, childId) -
  sum(
    requests
      .filter((request) => request.childId === childId && request.status === 'waiting')
      .map(({ price }) => price),
  )

export const isPaused = ({ pauses }: Family, childId: string, week: Day): boolean =>
  pauses.some((pause) => pause.childId === childId && pause.week === week)

/** How many times a chore was confirmed in this week: the day it was done counts, not the day of the answer. */
export const timesDone = (
  { reports }: Family,
  childId: string,
  choreId: string,
  week: Day,
): number =>
  reports.filter(
    (report) =>
      report.childId === childId &&
      report.choreId === choreId &&
      report.status === 'confirmed' &&
      weekOf(report.day) === week,
  ).length

/** What a goal earns now that the chore was done this many times, on top of what the week already gave. */
export function goalLine(
  childId: string,
  chore: DailyChore,
  week: Day,
  done: number,
  already: number,
): Line | null {
  const reached = chore.steps.filter(({ times }) => times <= done).at(-1)
  if (!reached || reached.bonus <= already) return null
  return {
    id: `${goalId(childId, chore.id, week)}:${reached.times}`,
    childId,
    amount: reached.bonus - already,
    reason: chore.name,
  }
}

export const goalId = (childId: string, choreId: string, week: Day) =>
  `goal:${childId}:${choreId}:${week}`

function creditGoal(family: Family, childId: string, chore: DailyChore, week: Day): Family {
  if (!chore.childIds.includes(childId) || isPaused(family, childId, week)) return family
  const already = sum(
    family.goBilles
      .filter(({ id }) => id.startsWith(`${goalId(childId, chore.id, week)}:`))
      .map(({ amount }) => amount),
  )
  const done = timesDone(family, childId, chore.id, week)
  const line = goalLine(childId, chore, week, done, already)
  return line ? { ...family, goBilles: add(family.goBilles, line) } : family
}

function credit(family: Family, { id, childId, choreId, day }: Report): Family {
  const chore: Chore = find(family.chores, choreId)
  if (chore.kind === 'daily') return creditGoal(family, childId, chore, weekOf(day))
  return {
    ...family,
    goBilles: add(family.goBilles, {
      id: `report:${id}`,
      childId,
      amount: chore.price,
      reason: chore.name,
    }),
  }
}

const withStatus = <T extends { id: string; status: string }>(
  items: T[],
  id: string,
  status: T['status'],
): T[] => items.map((item) => (item.id === id ? { ...item, status } : item))

/** A child says that a chore is done. */
export function report(family: Family, said: Omit<Report, 'status'>): Family {
  find(family.children, said.childId)
  find(family.chores, said.choreId)
  return { ...family, reports: [...family.reports, { ...said, status: 'waiting' }] }
}

/** An adult says that a chore is done. */
export const tick = (family: Family, said: Omit<Report, 'status'>): Family =>
  accept(report(family, said), said.id)

/** A child asks for a reward, whose price is set aside. */
export function ask(family: Family, id: string, childId: string, rewardId: string): Family {
  find(family.children, childId)
  const { name, price } = find(family.rewards, rewardId)
  if (price > available(family, childId)) throw new Error(`Not enough goBilles: ${name}`)
  return {
    ...family,
    requests: [...family.requests, { id, childId, name, price, status: 'waiting' }],
  }
}

/** Confirms a chore or accepts a reward. Changes nothing once someone has answered. */
export function accept(family: Family, id: string): Family {
  const done = family.reports.find((candidate) => candidate.id === id)
  if (done?.status === 'waiting') {
    return credit({ ...family, reports: withStatus(family.reports, id, 'confirmed') }, done)
  }
  const wanted = family.requests.find((candidate) => candidate.id === id)
  if (wanted?.status === 'waiting') {
    const { childId, name, price } = wanted
    return {
      ...family,
      requests: withStatus(family.requests, id, 'accepted'),
      goBilles: add(family.goBilles, {
        id: `request:${id}`,
        childId,
        amount: -price,
        reason: name,
      }),
    }
  }
  return family
}

/** Takes nothing away: the chore does not count, or what was set aside comes back. */
export function refuse(family: Family, id: string): Family {
  const isWaiting = (item: { id: string; status: string }) =>
    item.id === id && item.status === 'waiting'
  if (family.reports.some(isWaiting)) {
    return { ...family, reports: withStatus(family.reports, id, 'refused') }
  }
  if (family.requests.some(isWaiting)) {
    return { ...family, requests: withStatus(family.requests, id, 'refused') }
  }
  return family
}
