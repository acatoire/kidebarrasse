import { expect, it } from 'vitest'

import { available, balanceOf } from '@/family/rules'
import type { Family } from '@/family/types'

import { createDemoFamily } from '../demoFamily'

function open(now = () => new Date()) {
  const store = createDemoFamily(now)
  let family!: Family
  const stop = store.watch((latest) => (family = latest))
  return { store, stop, family: () => family }
}

it('starts with something in each flask, and three answers to give', () => {
  const { family } = open()
  expect(family().children.map(({ id }) => available(family(), id))).toEqual([34, 13, 21])
  const waiting = [...family().reports, ...family().requests].filter(
    ({ status }) => status === 'waiting',
  )
  expect(waiting).toHaveLength(3)
})

it('keeps more in the chest than in the flask, whose wishes are the small ones', () => {
  const { family } = open()
  for (const { id } of family().children) {
    const { euros, savings } = balanceOf(family(), id)
    const { goal, wishes } = family().pockets[id]!
    expect(savings).toBeGreaterThan(euros)
    expect(goal!.price).toBeGreaterThan(Math.max(...wishes.map(({ price }) => price)))
  }
})

it('tells those who watch, until they stop', async () => {
  const { store, stop, family } = open()
  await store.tick('lou', 'car')
  expect(available(family(), 'lou')).toBe(17)
  stop()
  await store.tick('lou', 'car')
  expect(available(family(), 'lou')).toBe(17)
})

it('fails when a child asks for too much, or an adult takes too much', async () => {
  const { store } = open()
  await expect(store.ask('lou', 'pyjama')).rejects.toThrow('Not possible')
  await expect(store.move('lou', { euros: -99_999 }, 'Achat')).rejects.toThrow('Below zero')
})

it('adds the pocket money and the interest that fell, once', async () => {
  let now = new Date(2027, 0, 20, 12)
  const { store, family } = open(() => now)
  await store.payDues()
  expect(balanceOf(family(), 'sacha')).toMatchObject({ euros: 2400, savings: 34_000 })
  now = new Date(2027, 2, 2, 12)
  await store.payDues()
  await store.payDues()
  // Nothing on 1 February: the chest was empty on 1 January. On 1 March, 1 % of the 350 € of February
  expect(balanceOf(family(), 'sacha')).toMatchObject({ euros: 4400, savings: 36_350 })
  const latest = (await store.history('sacha')).slice(0, 3)
  expect(latest.map(({ reason, day }) => [reason, day])).toEqual([
    ['Argent de poche', '2027-03-01'],
    ['Intérêts du coffre', '2027-03-01'],
    ['Argent de poche', '2027-02-01'],
  ])
})

it('erases what belongs to a child who is taken out', async () => {
  const { store, family } = open()
  const { name, currency, children } = family()
  await store.saveFamily({ name, currency, children: children.filter(({ id }) => id !== 'sacha') })
  expect(await store.history('sacha')).toEqual([])
  expect(family().reports.some(({ childId }) => childId === 'sacha')).toBe(false)
})
