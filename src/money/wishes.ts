import { chestIdeas } from '@/family/catalogue'
import type { Wish } from '@/family/types'
import { MOST_MARKS } from '@/flask/fill'

/** The wishes to edit, with room for the ones that are missing. */
export const toFill = (wishes: Wish[]): Wish[] =>
  Array.from({ length: MOST_MARKS }, (_, i) => ({ ...(wishes[i] ?? { name: '', price: 0 }) }))

/** The ones that have a name and a price. */
export const filled = (wishes: Wish[]): Wish[] =>
  wishes
    .map(({ name, price }) => ({ name: name.trim(), price }))
    .filter(({ name, price }) => name !== '' && price > 0)

/** How many ideas give an order of magnitude. */
const IDEAS = 4

/** What an amount could buy already, and what comes next: as many of each, where there are. The biggest first. */
export function ideasAround(amount: number): (Wish & { reached: boolean })[] {
  const reached = chestIdeas.filter(({ price }) => price <= amount).length
  const first = Math.min(Math.max(reached - IDEAS / 2, 0), chestIdeas.length - IDEAS)
  return chestIdeas
    .slice(first, first + IDEAS)
    .map((idea) => ({ ...idea, reached: idea.price <= amount }))
    .reverse()
}
