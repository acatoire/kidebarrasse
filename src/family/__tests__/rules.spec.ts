import { describe, expect, it } from 'vitest'

import { accept, ask, available, balance, refuse, report, tick, timesDone } from '../rules'
import type { Family } from '../types'

const MONDAY = '2026-12-28'
const SUNDAY = '2027-01-03'
const NEXT_MONDAY = '2027-01-04'

const family = (more: Partial<Family> = {}): Family => ({
  children: [
    { id: 'sacha', firstName: 'Sacha', animal: 'octopus' },
    { id: 'lou', firstName: 'Lou', animal: 'whale' },
  ],
  chores: [
    {
      kind: 'daily',
      id: 'table',
      name: 'Mettre la table',
      childIds: ['sacha', 'lou'],
      steps: [
        { times: 3, bonus: 4 },
        { times: 5, bonus: 10 },
      ],
    },
    { kind: 'extra', id: 'car', name: 'Laver la voiture', price: 15 },
  ],
  rewards: [
    { id: 'film', name: 'Choisir le film', price: 5 },
    { id: 'pyjama', name: 'Soirée pyjama', price: 40 },
  ],
  reports: [],
  requests: [],
  pauses: [],
  goBilles: [],
  euros: [],
  wishes: [],
  chests: [],
  ...more,
})

let next = 0
/** Sets the table this many times. */
const setTable = (start: Family, times: number, day = MONDAY, childId = 'sacha'): Family =>
  Array.from({ length: times }).reduce<Family>(
    (current) => tick(current, { id: `r${next++}`, childId, choreId: 'table', day }),
    start,
  )

describe('extras', () => {
  const said = report(family(), { id: 'one', childId: 'sacha', choreId: 'car', day: MONDAY })

  it('earns nothing until an adult confirms', () => {
    expect(balance(said.goBilles, 'sacha')).toBe(0)
    expect(balance(accept(said, 'one').goBilles, 'sacha')).toBe(15)
  })

  it('counts once when two adults confirm', () => {
    expect(balance(accept(accept(said, 'one'), 'one').goBilles, 'sacha')).toBe(15)
  })

  it('keeps the first answer', () => {
    expect(balance(accept(refuse(said, 'one'), 'one').goBilles, 'sacha')).toBe(0)
    expect(balance(refuse(accept(said, 'one'), 'one').goBilles, 'sacha')).toBe(15)
  })

  it('goes to the child who did it', () => {
    expect(balance(accept(said, 'one').goBilles, 'lou')).toBe(0)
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
    expect(balance(setTable(family(), times).goBilles, 'sacha')).toBe(earned)
  })

  it('starts again the next week', () => {
    const done = setTable(setTable(family(), 2), 2, NEXT_MONDAY)
    expect(balance(done.goBilles, 'sacha')).toBe(0)
    expect(timesDone(done, 'sacha', 'table', NEXT_MONDAY)).toBe(2)
  })

  it('counts the day it was done, even when an adult confirms it the week after', () => {
    const late = report(setTable(family(), 2), {
      id: 'late',
      childId: 'sacha',
      choreId: 'table',
      day: SUNDAY,
    })
    expect(balance(accept(late, 'late').goBilles, 'sacha')).toBe(4)
  })

  it('does not count in a paused week, while extras still earn', () => {
    const paused = family({ pauses: [{ childId: 'sacha', week: MONDAY }] })
    expect(balance(setTable(paused, 5).goBilles, 'sacha')).toBe(0)
    const washed = tick(paused, { id: 'w', childId: 'sacha', choreId: 'car', day: MONDAY })
    expect(balance(washed.goBilles, 'sacha')).toBe(15)
  })

  it('keeps what was earned when the bonus becomes smaller during the week', () => {
    const done = setTable(family(), 3)
    const cheaper: Family = {
      ...done,
      chores: done.chores.map((chore) =>
        chore.kind === 'daily' ? { ...chore, steps: [{ times: 3, bonus: 1 }] } : chore,
      ),
    }
    expect(balance(setTable(cheaper, 1).goBilles, 'sacha')).toBe(4)
  })
})

describe('rewards', () => {
  const rich = family({
    goBilles: [{ id: 'start', childId: 'sacha', amount: 8, reason: 'Avant' }],
  })
  const asked = ask(rich, 'please', 'sacha', 'film')

  it('sets the price aside', () => {
    expect(available(asked, 'sacha')).toBe(3)
    expect(balance(asked.goBilles, 'sacha')).toBe(8)
  })

  it('spends it when an adult accepts, once', () => {
    const accepted = accept(accept(asked, 'please'), 'please')
    expect(available(accepted, 'sacha')).toBe(3)
    expect(balance(accepted.goBilles, 'sacha')).toBe(3)
  })

  it('gives it back in full when an adult refuses', () => {
    expect(available(refuse(asked, 'please'), 'sacha')).toBe(8)
  })

  it('refuses what the child cannot afford, set aside included', () => {
    expect(() => ask(rich, 'big', 'sacha', 'pyjama')).toThrow('Not enough goBilles')
    expect(() => ask(asked, 'again', 'sacha', 'film')).toThrow('Not enough goBilles')
  })
})
