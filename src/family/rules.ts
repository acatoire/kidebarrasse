import type {
  Amounts,
  Chore,
  DailyChore,
  Day,
  Family,
  Line,
  Report,
  Request,
  Reward,
} from './types'
import { threeOf } from '@/flask/fill'

import { weekOf } from './week'

// The rules of the game. Each function that changes something takes a family and gives the next one.

/** A family with all its movements: the made-up one. Firestore keeps them apart, and only adds to them. */
export interface Book extends Family {
  lines: Line[]
}

export const NOTHING: Amounts = { goBilles: 0, euros: 0, savings: 0 }

/** Who does something, and when. */
export interface Act {
  by: string
  day: Day
}

export function find<T extends { id: string }>(items: T[], id: string): T {
  const item = items.find((candidate) => candidate.id === id)
  if (!item) throw new Error(`Unknown: ${id}`)
  return item
}

export const balanceOf = ({ balances }: Family, childId: string): Amounts =>
  balances[childId] ?? NOTHING

export const plus = (a: Amounts, b: Amounts): Amounts => ({
  goBilles: a.goBilles + b.goBilles,
  euros: a.euros + b.euros,
  savings: a.savings + b.savings,
})

/** Whether nothing is below zero. */
export const isPossible = ({ goBilles, euros, savings }: Amounts): boolean =>
  goBilles >= 0 && euros >= 0 && savings >= 0

/** Adds a movement, unless it is already there. */
export function addLine(book: Book, line: Line): Book {
  if (book.lines.some(({ id }) => id === line.id)) return book
  const balance = plus(balanceOf(book, line.childId), line)
  if (!isPossible(balance)) throw new Error(`Below zero: ${line.reason}`)
  return {
    ...book,
    lines: [...book.lines, line],
    balances: { ...book.balances, [line.childId]: balance },
  }
}

/** The goBilles a child can still spend: what they asked for is set aside. */
export const available = (family: Family, childId: string): number =>
  family.requests
    .filter((request) => request.childId === childId && request.status === 'waiting')
    .reduce((left, { price }) => left - price, balanceOf(family, childId).goBilles)

export const isPaused = ({ pauses }: Pick<Family, 'pauses'>, childId: string, week: Day): boolean =>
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

/** The goals of a child this week. */
export const goalsOf = ({ chores }: Family, childId: string): DailyChore[] =>
  chores.filter(
    (chore): chore is DailyChore =>
      chore.kind === 'daily' && chore.active && chore.childIds.includes(childId),
  )

/** How many times a day a child can say that a goal was done: twice when the week has two occasions a day. */
export const timesADay = ({ occasions }: DailyChore): number => Math.ceil((occasions ?? 7) / 7)

export const goalId = (childId: string, choreId: string, week: Day) =>
  `goal:${childId}:${choreId}:${week}`

/** What a goal earns now that the chore was done this many times, on top of what the week already gave. */
export function goalLine(
  childId: string,
  chore: DailyChore,
  week: Day,
  { done, credited }: { done: number; credited: number },
  act: Act,
): Line | null {
  const reached = chore.steps.filter(({ times }) => times <= done).at(-1)
  if (!reached || reached.bonus <= credited) return null
  return {
    ...NOTHING,
    ...act,
    id: `${goalId(childId, chore.id, week)}:${reached.times}`,
    childId,
    goBilles: reached.bonus - credited,
    reason: chore.name,
  }
}

export const extraLine = (reportId: string, childId: string, chore: Chore, act: Act): Line => ({
  ...NOTHING,
  ...act,
  id: `report:${reportId}`,
  childId,
  goBilles: chore.kind === 'extra' ? chore.price : 0,
  reason: chore.name,
})

export const requestLine = ({ id, childId, name, price }: Request, act: Act): Line => ({
  ...NOTHING,
  ...act,
  id: `request:${id}`,
  childId,
  goBilles: -price,
  reason: name,
})

/** When the timer of a reward stops, if it has one. */
export const endOf = ({ minutes }: Pick<Request, 'minutes'>, now: Date): Date | null =>
  minutes === null ? null : new Date(now.getTime() + minutes * 60_000)

function credit(book: Book, { id, childId, choreId, day }: Report, act: Act): Book {
  const chore = find(book.chores, choreId)
  if (chore.kind === 'extra') return addLine(book, extraLine(id, childId, chore, act))
  const week = weekOf(day)
  if (!chore.childIds.includes(childId) || isPaused(book, childId, week)) return book
  const credited = book.lines
    .filter((line) => line.id.startsWith(`${goalId(childId, choreId, week)}:`))
    .reduce((sum, { goBilles }) => sum + goBilles, 0)
  const done = timesDone(book, childId, choreId, week)
  const line = goalLine(childId, chore, week, { done, credited }, act)
  return line ? addLine(book, line) : book
}

/** A child says that a chore is done. */
export function report(book: Book, said: Omit<Report, 'status'>): Book {
  find(book.children, said.childId)
  find(book.chores, said.choreId)
  return { ...book, reports: [...book.reports, { ...said, status: 'waiting' }] }
}

/** An adult says that a chore is done. */
export const tick = (book: Book, said: Omit<Report, 'status'>, by: string): Book =>
  accept(report(book, said), said.id, by, new Date(`${said.day}T12:00:00`), said.day)

/** The rewards drawn next to the marbles of a child: those an adult chose, or three picked by their price. */
export function shownRewards({ rewards, pockets }: Family, childId: string): Reward[] {
  const active = rewards.filter((reward) => reward.active)
  const ids = pockets[childId]?.shownRewards ?? []
  const chosen = active.filter(({ id }) => ids.includes(id))
  return chosen.length > 0 ? chosen : threeOf(active)
}

/** Why a child cannot have a reward now, if so. */
export function obstacle(
  family: Family,
  childId: string,
  reward: Reward,
  day: Day,
): 'price' | 'limit' | null {
  if (reward.limit) {
    const { times, per } = reward.limit
    const had = family.requests.filter(
      (request) =>
        request.childId === childId &&
        request.rewardId === reward.id &&
        request.status !== 'refused' &&
        (per === 'day' ? request.day === day : weekOf(request.day) === weekOf(day)),
    )
    if (had.length >= times) return 'limit'
  }
  return reward.price > available(family, childId) ? 'price' : null
}

/** What a child asks for: its price is set aside. Fails when they cannot have it. */
export function newRequest(
  family: Family,
  id: string,
  childId: string,
  rewardId: string,
  day: Day,
): Request {
  find(family.children, childId)
  const reward = find(family.rewards, rewardId)
  const no = reward.active ? obstacle(family, childId, reward, day) : 'limit'
  if (no) throw new Error(`Not possible (${no}): ${reward.name}`)
  const { name, price, minutes } = reward
  return { id, childId, rewardId, name, price, minutes, day, status: 'waiting', endsAt: null }
}

const change = <T extends { id: string }>(items: T[], id: string, changes: Partial<T>): T[] =>
  items.map((item) => (item.id === id ? { ...item, ...changes } : item))

/** Confirms a chore or accepts a reward. Changes nothing once someone has answered. */
export function accept(book: Book, id: string, by: string, now: Date, day: Day): Book {
  const act = { by, day }
  const done = book.reports.find((candidate) => candidate.id === id)
  if (done?.status === 'waiting') {
    return credit(
      { ...book, reports: change(book.reports, id, { status: 'confirmed' }) },
      done,
      act,
    )
  }
  const wanted = book.requests.find((candidate) => candidate.id === id)
  if (wanted?.status === 'waiting') {
    const requests = change(book.requests, id, { status: 'accepted', endsAt: endOf(wanted, now) })
    return addLine({ ...book, requests }, requestLine(wanted, act))
  }
  return book
}

/** Takes nothing away: the chore does not count, or what was set aside comes back. */
export function refuse(book: Book, id: string): Book {
  const isWaiting = (item: { id: string; status: string }) =>
    item.id === id && item.status === 'waiting'
  if (book.reports.some(isWaiting)) {
    return { ...book, reports: change(book.reports, id, { status: 'refused' }) }
  }
  if (book.requests.some(isWaiting)) {
    return { ...book, requests: change(book.requests, id, { status: 'refused' }) }
  }
  return book
}

/** The goals that cannot all be reached: together, the children would need more occasions than the week has. */
export const crowded = (family: Family): { chore: DailyChore; needed: number }[] =>
  family.chores.flatMap((chore) => {
    if (chore.kind !== 'daily' || !chore.active || chore.occasions === null) return []
    const many = family.children.filter(({ id }) => chore.childIds.includes(id)).length
    const needed = many * (chore.steps.at(-1)?.times ?? 0)
    return needed > chore.occasions ? [{ chore, needed }] : []
  })
