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
