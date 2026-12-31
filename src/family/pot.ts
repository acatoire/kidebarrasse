import { addLine, balanceOf, NOTHING, type Act, type Book } from './rules'
import type { Family, Line, PotItem } from './types'

// The family pot: what was sold second-hand, for all the children together. It is kept like the money of a child, under
// an id that no child has.

export const POT = 'family'

export const newProposal = (
  id: string,
  childId: string | null,
  name: string,
  day: string,
): PotItem => ({ id, kind: 'sale', name, childId, amount: 0, status: 'proposed', day })

/** The movement that goes with a sale or a spending. */
export const potLine = ({ id, kind, name, amount }: PotItem, act: Act): Line => ({
  ...NOTHING,
  ...act,
  id: `pot:${id}`,
  childId: POT,
  euros: kind === 'sale' ? amount : -amount,
  reason: name,
})

/** A child has something to sell. */
export const propose = (book: Book, item: PotItem): Book => ({ ...book, pot: [item, ...book.pot] })

/** Something was sold, proposed before or not, or the family spent some of the pot. */
export function settle(book: Book, item: PotItem, act: Act): Book {
  const known = book.pot.find(({ id }) => id === item.id)
  if (known && known.status !== 'proposed') return book
  if (item.amount <= 0) throw new Error(`Nothing to count: ${item.name}`)
  const done: PotItem = { ...item, status: 'done', day: act.day }
  const pot = known ? book.pot.filter(({ id }) => id !== item.id) : book.pot
  return addLine({ ...book, pot: [done, ...pot] }, potLine(done, act))
}

/** It is kept after all. */
export const keep = (book: Book, id: string): Book => ({
  ...book,
  pot: book.pot.map((item) =>
    item.id === id && item.status === 'proposed' ? { ...item, status: 'refused' } : item,
  ),
})

/** What the pot holds, and the first wish it does not reach yet. In cents. */
export function potOf(family: Family) {
  const amount = balanceOf(family, POT).euros
  const wishes = family.pockets[POT]?.wishes ?? []
  const next = [...wishes].sort((a, b) => a.price - b.price).find(({ price }) => price > amount)
  return { amount, wishes, next }
}
