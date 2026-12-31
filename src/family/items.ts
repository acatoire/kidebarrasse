import { baseChores, baseRewards } from './catalogue'
import type { Chore, Family, FamilyStore, Reward } from './types'

/** A line of the catalogue. */
export type Item = Chore | (Reward & { kind: 'reward' })
export type Kind = Item['kind']

const asItem = (it: Chore | Reward): Item => ('kind' in it ? it : { ...it, kind: 'reward' })

/** What an item earns or costs. For a goal, what the whole week earns. */
export const priceOf = (item: Item): number =>
  item.kind === 'daily' ? (item.steps.at(-1)?.bonus ?? 0) : item.price

export const HIGHEST_PRICE = 1000
/** A goal is always worth more than the step before it. */
export const lowestPrice = (item: Item): number =>
  item.kind === 'daily' ? (item.steps.at(-2)?.bonus ?? 0) + 1 : 1

export const withPrice = (item: Item, price: number): Item =>
  item.kind === 'daily'
    ? {
        ...item,
        steps: item.steps.map((step, i, all) =>
          i === all.length - 1 ? { ...step, bonus: price } : step,
        ),
      }
    : { ...item, price }

/** All that a family can pick from, the cheapest first. What it does not use is not active. */
export function itemsOf({ chores, rewards, children }: Family): Item[] {
  const mine = [...chores, ...rewards].map(asItem)
  const known = new Set(mine.map(({ id }) => id))
  const ideas = [...baseChores(children.map(({ id }) => id)), ...baseRewards()]
    .map((it) => ({ ...asItem(it), active: false }))
    .filter(({ id }) => !known.has(id))
  return [...mine, ...ideas].sort((a, b) => priceOf(a) - priceOf(b))
}

export function saveItem(store: FamilyStore, item: Item): Promise<void> {
  if (item.kind !== 'reward') return store.saveChore(item)
  const { id, name, active, price, minutes, limit } = item
  return store.saveReward({ id, name, active, price, minutes, limit })
}
