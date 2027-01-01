import { describe, expect, it } from 'vitest'

import { baseChores, baseRewards, baseWishes, starterChores, starterRewards } from '../catalogue'
import { keep, newProposal, POT, propose, settle } from '../pot'
import {
  accept,
  addLine,
  available,
  balanceOf,
  crowded,
  newRequest,
  NOTHING,
  obstacle,
  refuse,
  report,
  tick,
  timesDone,
  type Book,
} from '../rules'

const MONDAY = '2026-12-28'
const SUNDAY = '2027-01-03'
const NEXT_MONDAY = '2027-01-04'
const NOON = new Date('2026-12-28T12:00:00Z')
const BY = 'alix'

const book = (more: Partial<Book> = {}): Book => ({
  name: 'La tribu',
  currency: 'goBilles',
  children: [
    { id: 'sacha', firstName: 'Sacha', animal: 'octopus', code: '' },
    { id: 'lou', firstName: 'Lou', animal: 'whale', code: '' },
  ],
  chores: [
    {
      kind: 'daily',
      id: 'table',
      name: 'Mettre la table',
      active: true,
      childIds: ['sacha', 'lou'],
      steps: [
        { times: 3, bonus: 4 },
        { times: 5, bonus: 10 },
      ],
      occasions: 7,
    },
    { kind: 'extra', id: 'car', name: 'Laver la voiture', active: true, price: 15 },
  ],
  rewards: [
    { id: 'film', name: 'Choisir le film', active: true, price: 5, minutes: null, limit: null },
    {
      id: 'screen',
      name: "30 min d'écran",
      active: true,
      price: 1,
      minutes: 30,
      limit: { times: 2, per: 'day' },
    },
    { id: 'pyjama', name: 'Soirée pyjama', active: true, price: 40, minutes: null, limit: null },
  ],
  reports: [],
  requests: [],
  pauses: [],
  balances: {},
  pockets: {},
  pot: [],
  adults: [],
  devices: [],
  lines: [],
  ...more,
})

const goBilles = (of: Book, childId = 'sacha') => balanceOf(of, childId).goBilles
const yes = (to: Book, id: string) => accept(to, id, BY, NOON, MONDAY)
const ask = (to: Book, id: string, rewardId: string, day = MONDAY): Book => ({
  ...to,
  requests: [...to.requests, newRequest(to, id, 'sacha', rewardId, day)],
})

let next = 0
/** Sets the table this many times. */
const setTable = (start: Book, times: number, day = MONDAY, childId = 'sacha'): Book =>
  Array.from({ length: times }).reduce<Book>(
    (current) => tick(current, { id: `r${next++}`, childId, choreId: 'table', day }, BY),
    start,
  )

describe('extras', () => {
  const said = report(book(), { id: 'one', childId: 'sacha', choreId: 'car', day: MONDAY })

  it('earns nothing until an adult confirms', () => {
    expect(goBilles(said)).toBe(0)
    expect(goBilles(yes(said, 'one'))).toBe(15)
  })

  it('counts once when two adults confirm', () => {
    expect(goBilles(yes(yes(said, 'one'), 'one'))).toBe(15)
  })

  it('keeps the first answer', () => {
    expect(goBilles(yes(refuse(said, 'one'), 'one'))).toBe(0)
    expect(goBilles(refuse(yes(said, 'one'), 'one'))).toBe(15)
  })

  it('goes to the child who did it, and says which adult confirmed', () => {
    const confirmed = yes(said, 'one')
    expect(goBilles(confirmed, 'lou')).toBe(0)
    expect(confirmed.lines).toMatchObject([{ by: BY, day: MONDAY, reason: 'Laver la voiture' }])
  })
})

describe('the goal of the week', () => {
  it.each([
    [2, 0],
    [3, 4],
    [4, 4],
    [5, 10],
    [7, 10],
  ])('earns, for %i times, %i goBilles in all', (times, earned) => {
    expect(goBilles(setTable(book(), times))).toBe(earned)
  })

  it('starts again the next week', () => {
    const done = setTable(setTable(book(), 2), 2, NEXT_MONDAY)
    expect(goBilles(done)).toBe(0)
    expect(timesDone(done, 'sacha', 'table', NEXT_MONDAY)).toBe(2)
  })

  it('counts the day it was done, even when an adult confirms it the week after', () => {
    const late = report(setTable(book(), 2), {
      id: 'late',
      childId: 'sacha',
      choreId: 'table',
      day: SUNDAY,
    })
    expect(goBilles(accept(late, 'late', BY, NOON, NEXT_MONDAY))).toBe(4)
  })

  it('does not count in a paused week, while extras still earn', () => {
    const paused = book({ pauses: [{ childId: 'sacha', week: MONDAY }] })
    expect(goBilles(setTable(paused, 5))).toBe(0)
    const washed = tick(paused, { id: 'w', childId: 'sacha', choreId: 'car', day: MONDAY }, BY)
    expect(goBilles(washed)).toBe(15)
  })

  it('keeps what was earned when the bonus becomes smaller during the week', () => {
    const done = setTable(book(), 3)
    const cheaper: Book = {
      ...done,
      chores: done.chores.map((chore) =>
        chore.kind === 'daily' ? { ...chore, steps: [{ times: 3, bonus: 1 }] } : chore,
      ),
    }
    expect(goBilles(setTable(cheaper, 1))).toBe(4)
  })

  it('warns when the children would need more occasions than the week has', () => {
    expect(crowded(book())).toMatchObject([{ chore: { id: 'table' }, needed: 10 }])
    const alone = book()
    alone.chores = alone.chores.map((chore) =>
      chore.kind === 'daily' ? { ...chore, childIds: ['sacha', 'gone'] } : chore,
    )
    expect(crowded(alone)).toEqual([])
  })
})

describe('rewards', () => {
  const start = { ...NOTHING, childId: 'sacha', reason: 'Avant', day: MONDAY, by: BY }
  const rich = addLine(book(), { ...start, id: 'start', goBilles: 8 })
  const asked = ask(rich, 'please', 'film')

  it('sets the price aside', () => {
    expect(available(asked, 'sacha')).toBe(3)
    expect(goBilles(asked)).toBe(8)
  })

  it('spends it when an adult accepts, once', () => {
    const accepted = yes(yes(asked, 'please'), 'please')
    expect(available(accepted, 'sacha')).toBe(3)
    expect(goBilles(accepted)).toBe(3)
  })

  it('gives it back in full when an adult refuses', () => {
    expect(available(refuse(asked, 'please'), 'sacha')).toBe(8)
  })

  it('refuses what the child cannot afford, set aside included', () => {
    expect(() => ask(rich, 'big', 'pyjama')).toThrow('price')
    expect(() => ask(asked, 'again', 'film')).toThrow('price')
  })

  it('starts a timer when it lasts', () => {
    const accepted = yes(ask(rich, 'watch', 'screen'), 'watch')
    expect(accepted.requests[0]?.endsAt).toEqual(new Date('2026-12-28T12:30:00Z'))
    expect(yes(asked, 'please').requests[0]?.endsAt).toBeNull()
  })

  it('has a limit per day, which a refusal does not use up', () => {
    const screen = rich.rewards[1]!
    const twice = ask(ask(rich, 'a', 'screen'), 'b', 'screen')
    expect(() => ask(twice, 'c', 'screen')).toThrow('limit')
    expect(obstacle(twice, 'sacha', screen, '2026-12-29')).toBeNull()
    expect(obstacle(refuse(twice, 'a'), 'sacha', screen, MONDAY)).toBeNull()
    expect(obstacle(twice, 'lou', screen, MONDAY)).toBe('price')
  })
})

describe('the family pot', () => {
  const act = { by: BY, day: MONDAY }
  const bike = newProposal('bike', 'sacha', 'Le vélo trop petit', MONDAY)
  const proposed = propose(book(), bike)
  const euros = (of: Book) => balanceOf(of, POT).euros

  it('gets what a sale brought, and none of the children does', () => {
    const sold = settle(proposed, { ...bike, amount: 4000 }, act)
    expect(euros(proposed)).toBe(0)
    expect(euros(sold)).toBe(4000)
    expect(balanceOf(sold, 'sacha').euros).toBe(0)
    expect(sold.pot).toMatchObject([{ id: 'bike', status: 'done', childId: 'sacha' }])
  })

  it('counts a sale once, and nothing for what is kept', () => {
    const sold = settle(proposed, { ...bike, amount: 4000 }, act)
    expect(euros(settle(sold, { ...bike, amount: 4000 }, act))).toBe(4000)
    expect(euros(settle(keep(proposed, 'bike'), { ...bike, amount: 4000 }, act))).toBe(0)
  })

  it('is spent together, never more than there is', () => {
    const rich = settle(book(), { ...bike, amount: 4000 }, act)
    const outing = { ...newProposal('out', null, 'Karting', MONDAY), kind: 'spending' as const }
    expect(euros(settle(rich, { ...outing, amount: 3000 }, act))).toBe(1000)
    expect(() => settle(rich, { ...outing, amount: 5000 }, act)).toThrow('Below zero')
  })
})

it('never lets a balance go below zero', () => {
  const line = { ...NOTHING, id: 'x', childId: 'sacha', reason: 'Achat', day: MONDAY, by: BY }
  expect(() => addLine(book(), { ...line, euros: -1 })).toThrow('Below zero')
})

it('has a catalogue without two lines of the same id, and a short start', () => {
  const ids = [...baseChores([]), ...baseRewards()].map(({ id }) => id)
  expect(new Set(ids).size).toBe(ids.length)
  expect(ids).toHaveLength(57)
  expect(starterChores(['a'])).toHaveLength(7)
  expect(starterRewards()).toHaveLength(6)
})

it('has wishes that fit in their field, the cheapest first', () => {
  const names = baseWishes.map(({ name }) => name)
  expect(new Set(names).size).toBe(names.length)
  expect(names.filter((name) => name.length > 40)).toEqual([])
  const prices = baseWishes.map(({ price }) => price)
  expect(prices).toEqual([...prices].sort((a, b) => a - b))
})
