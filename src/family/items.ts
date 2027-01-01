import { baseChores, baseRewards } from './catalogue'
import type { Chore, Family, FamilyStore, Reward } from './types'

/** A line of the catalogue. */
export type Item = Chore | (Reward & { kind: 'reward' })
export type Kind = Item['kind']

const asItem = (it: Chore | Reward): Item => ('kind' in it ? it : { ...it, kind: 'reward' })

/** What an item earns or costs. A goal has one price for each of its steps, the full bonus last. */
export const pricesOf = (item: Item): number[] =>
  item.kind === 'daily' ? item.steps.map(({ bonus }) => bonus) : [item.price]

export const withPrices = (item: Item, prices: number[]): Item =>
  item.kind === 'daily'
    ? { ...item, steps: item.steps.map((step, i) => ({ ...step, bonus: prices[i] ?? step.bonus })) }
    : { ...item, price: prices[0] ?? item.price }

const HIGHEST_PRICE = 1000
/** A step is always worth more than the one before it, and less than the one after. */
export const boundsOf = (prices: number[], i: number) => ({
  min: (prices[i - 1] ?? 0) + 1,
  max: (prices[i + 1] ?? HIGHEST_PRICE + 1) - 1,
})

/** The cheapest first: by the full bonus, then by the small one. */
export const byPrices = (a: number[], b: number[]): number =>
  (a.at(-1) ?? 0) - (b.at(-1) ?? 0) || (a[0] ?? 0) - (b[0] ?? 0)

/** All that a family can pick from, the cheapest first. What it does not use is not active. */
export function itemsOf({ chores, rewards, children }: Family): Item[] {
  const mine = [...chores, ...rewards].map(asItem)
  const known = new Set(mine.map(({ id }) => id))
  const ideas = [...baseChores(children.map(({ id }) => id)), ...baseRewards()]
    .map((it) => ({ ...asItem(it), active: false }))
    .filter(({ id }) => !known.has(id))
  return [...mine, ...ideas].sort((a, b) => byPrices(pricesOf(a), pricesOf(b)))
}

export function saveItem(store: FamilyStore, item: Item): Promise<void> {
  if (item.kind !== 'reward') return store.saveChore(item)
  const { id, name, active, price, minutes, limit } = item
  return store.saveReward({ id, name, active, price, minutes, limit })
}
