import { expect, it } from 'vitest'

import { available } from '@/family/rules'
import type { Family } from '@/family/types'

import { createDemoFamily } from '../demoFamily'

function open() {
  const store = createDemoFamily()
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

it('tells those who watch, until they stop', async () => {
  const { store, stop, family } = open()
  await store.tick('lou', 'car')
  expect(available(family(), 'lou')).toBe(28)
  stop()
  await store.tick('lou', 'car')
  expect(available(family(), 'lou')).toBe(28)
})

it('fails when a child asks for too much', async () => {
  const { store } = open()
  await expect(store.ask('lou', 'pyjama')).rejects.toThrow('Not enough goBilles')
})
