import { baseChores, starterRewards } from '@/family/catalogue'
import { keep, newProposal, newSwear, POT, propose, settle, SWEAR, swearOf } from '@/family/pot'
import {
  accept,
  addLine,
  find,
  isPossible,
  newRequest,
  NOTHING,
  plus,
  balanceOf,
  refuse,
  report,
  tick,
  undo,
  type Book,
} from '@/family/rules'
import type { Amounts, Family, FamilyStore, Pocket } from '@/family/types'
import { addDays, addMonths, dayOf, monthOf, weekOf } from '@/family/week'
import { newPocket, nextDue } from '@/money/dues'

const PARENT = { id: 'demo-parent', firstName: 'Camille' }
const OTHER = { id: 'demo-other', firstName: 'Alix' }
const euros = (amount: number) => amount * 100

/**
 * What each child had before this week, in goBilles, euros and savings. The flask is for the small things of every day,
 * the chest for the big one: it holds much more.
 */
const BEFORE: Record<string, [number, number, number]> = {
  sacha: [32, 24, 340],
  lou: [10, 7, 320],
  noe: [23, 38, 620],
}

/** What was already done this week: child, chore, how many times. */
const DONE = [
  ['sacha', 'table', 4],
  ['sacha', 'bed', 3],
  ['lou', 'table', 3],
  ['lou', 'bed', 5],
  ['noe', 'plants', 2],
  ['noe', 'table', 3],
  ['noe', 'bed', 1],
] as const

/** What was sold already, for the family pot. */
const SOLD = [
  ['Le siège auto', 35, null],
  ['Le jeu de société en double', 12, 'noe'],
  ['Le vélo trop petit', 40, 'sacha'],
] as const

function pocketsOf(today: string): Record<string, Pocket> {
  const start = newPocket(today)
  const wish = (name: string, price: number) => ({ name, price: euros(price) })
  // The next payment is still to come: nothing falls while someone tries the app
  const nextPay = addMonths(monthOf(today), 1)
  const monthly = { ...start, nextPay, payDay: 1 }
  return {
    sacha: {
      ...monthly,
      amount: euros(20),
      toChest: euros(10),
      rate: 1,
      goal: wish('PlayStation', 500),
      wishes: [wish('Une BD', 12), wish('Casque', 30), wish('Maquette', 45)],
    },
    lou: {
      ...start,
      amount: euros(4),
      toChest: euros(2),
      pace: 'week',
      nextPay: addDays(weekOf(today), 7),
      goal: wish('Vélo', 500),
      wishes: [wish('Autocollants', 5), wish('Puzzle', 12), wish('Ballon', 20)],
    },
    [POT]: {
      ...start,
      wishes: [wish('Escape game', 80), wish('Karting', 130), wish("Parc d'attractions", 200)],
    },
    noe: {
      ...monthly,
      amount: euros(30),
      toChest: euros(20),
      rate: 0.5,
      goal: wish('Ordinateur', 1000),
      wishes: [
        wish('Figurine', 10),
        wish('Un livre', 15),
        wish('Sac à dos', 35),
        wish('Skateboard', 45),
        wish('Montre', 50),
      ],
    },
  }
}

function createBook(today: string, newId: () => string): Book {
  const all = ['sacha', 'lou', 'noe']
  const who: Record<string, string[]> = { plants: ['noe'] }
  const offered = ['table', 'plants', 'bed', 'dishwasher', 'vacuum', 'car']
  let book: Book = {
    name: 'Famille inventée',
    currency: 'goBilles',
    children: [
      { id: 'sacha', firstName: 'Sacha', animal: 'octopus', code: '123' },
      { id: 'lou', firstName: 'Lou', animal: 'whale', code: '' },
      { id: 'noe', firstName: 'Noé', animal: 'crab', code: '' },
    ],
    chores: baseChores(all)
      .filter(({ id }) => offered.includes(id))
      .map((chore) =>
        chore.kind === 'daily' ? { ...chore, childIds: who[chore.id] ?? all } : chore,
      ),
    rewards: starterRewards(),
    reports: [],
    requests: [],
    pauses: [],
    balances: {},
    pockets: pocketsOf(today),
    pot: [],
    adults: [PARENT, OTHER],
    guests: ['Tata Julie'],
    devices: [],
    lines: [],
  }
  const monday = weekOf(today)
  const by = PARENT.id
  for (const [childId, [goBilles, money, savings]] of Object.entries(BEFORE)) {
    book = addLine(book, {
      id: `before:${childId}`,
      childId,
      goBilles,
      euros: euros(money),
      savings: euros(savings),
      reason: 'Avant',
      day: addDays(monday, -7),
      by,
    })
  }
  for (const [childId, choreId, times] of DONE) {
    for (let i = 0; i < times; i++) {
      book = tick(book, { id: newId(), childId, choreId, day: monday }, by)
    }
  }
  const act = { by, day: addDays(monday, -3) }
  for (const [name, amount, childId] of SOLD) {
    const item = newProposal(newId(), childId, name, act.day)
    book = settle(book, { ...item, amount: euros(amount) }, act)
  }
  book = propose(book, newProposal(newId(), 'lou', 'Mes rollers trop petits', today))
  book = report(book, { id: newId(), childId: 'sacha', choreId: 'vacuum', day: today })
  book = report(book, { id: newId(), childId: 'lou', choreId: 'table', day: today })
  return {
    ...book,
    requests: [newRequest(book, newId(), 'noe', 'dinner', today)],
  }
}

/** A made-up family, kept in memory: reloading the page forgets everything. */
export function createDemoFamily(now = () => new Date()): FamilyStore {
  const today = () => dayOf(now())
  let count = 0
  const newId = () => `demo-${count++}`
  const by = PARENT.id
  let book = createBook(today(), newId)

  const listeners = new Set<(family: Family) => void>()
  async function change(next: (book: Book) => Book): Promise<void> {
    book = next(book)
    listeners.forEach((listener) => listener(book))
  }
  /** Replaces an item, or adds it. */
  const put = <T extends { id: string }>(items: T[], item: T): T[] =>
    items.some(({ id }) => id === item.id)
      ? items.map((other) => (other.id === item.id ? item : other))
      : [...items, item]

  return {
    watch(onFamily) {
      listeners.add(onFamily)
      onFamily(book)
      return () => listeners.delete(onFamily)
    },
    report: (childId, choreId) =>
      change((current) => report(current, { id: newId(), childId, choreId, day: today() })),
    ask: (childId, rewardId) =>
      change((current) => ({
        ...current,
        requests: [...current.requests, newRequest(current, newId(), childId, rewardId, today())],
      })),
    refuse: (id) =>
      change((current) => (swearOf(current, id) ? keep(current, id) : refuse(current, id))),
    propose: (childId, name) =>
      change((current) => propose(current, newProposal(newId(), childId, name, today()))),
    keep: (id) => change((current) => keep(current, id)),
    hearSwear: (who, childId) =>
      change((current) => propose(current, newSwear(newId(), childId, who, today()))),
    sell: ({ id = newId(), name, childId }, amount) =>
      change((current) =>
        settle(
          current,
          { ...newProposal(id, childId, name, today()), amount },
          { by, day: today() },
        ),
      ),
    spend: (name, amount) =>
      change((current) => {
        const item = newProposal(newId(), null, name, today())
        return settle(current, { ...item, kind: 'spending', amount }, { by, day: today() })
      }),
    tick: async (childId, choreId) => {
      const id = newId()
      await change((current) => tick(current, { id, childId, choreId, day: today() }, by))
      return id
    },
    undo: (reportId) => change((current) => undo(current, reportId, { by, day: today() })),
    accept: (ids) =>
      change((current) =>
        ids.reduce((next, id) => {
          const swear = swearOf(next, id)
          return swear
            ? settle(next, { ...swear, amount: SWEAR }, { by, day: today() })
            : accept(next, id, by, now(), today())
        }, current),
      ),
    move: (childId, amounts: Partial<Amounts>, reason) =>
      change((current) => {
        const line = { ...NOTHING, ...amounts, id: newId(), childId, reason, day: today(), by }
        if (!isPossible(plus(balanceOf(current, childId), line))) {
          throw new Error(`Below zero: ${reason}`)
        }
        return addLine(current, line)
      }),
    history: async (childId) => book.lines.filter((line) => line.childId === childId).reverse(),
    payDues: () =>
      change((current) => {
        let next = current
        for (const { id: childId } of current.children) {
          for (;;) {
            const pocket = next.pockets[childId]
            const { savings } = balanceOf(next, childId)
            const moves = next.lines.filter((line) => line.childId === childId)
            const due = pocket && nextDue(childId, pocket, savings, moves, today())
            if (!due) break
            if (due.line) next = addLine(next, { ...due.line, childId, by })
            next = { ...next, pockets: { ...next.pockets, [childId]: due.pocket } }
          }
        }
        return next
      }),
    savePocket: (childId, pocket) =>
      change((current) => {
        if (childId !== POT) find(current.children, childId)
        return { ...current, pockets: { ...current.pockets, [childId]: pocket } }
      }),
    saveChore: (chore) => change((current) => ({ ...current, chores: put(current.chores, chore) })),
    saveReward: (reward) =>
      change((current) => ({ ...current, rewards: put(current.rewards, reward) })),
    removeGuest: (name) =>
      change((current) => ({
        ...current,
        guests: current.guests?.filter((guest) => guest !== name),
      })),
    saveMonthGoal: (monthGoal) => change((current) => ({ ...current, monthGoal })),
    saveFamily: (changes) =>
      change((current) => {
        const kept = new Set(changes.children.map(({ id }) => id))
        const isKept = ({ childId }: { childId: string }) => kept.has(childId)
        return {
          ...current,
          ...changes,
          reports: current.reports.filter(isKept),
          requests: current.requests.filter(isKept),
          pauses: current.pauses.filter(isKept),
          lines: current.lines.filter(isKept),
        }
      }),
    pause: (childId, week, paused) =>
      change((current) => ({
        ...current,
        pauses: [
          ...current.pauses.filter((pause) => pause.childId !== childId || pause.week !== week),
          ...(paused ? [{ childId, week }] : []),
        ],
      })),
  }
}
