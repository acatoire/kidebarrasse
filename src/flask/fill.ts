// How a flask fills up. Heights are in units: one unit is what a single marble or coin adds to the level.

/** What fits in a flask. */
export const CAPACITY = { marbles: 40, coins: 100 } as const

export type Content = keyof typeof CAPACITY

/** How many names fit next to a flask. The access rules know this number too. */
export const MOST_MARKS = 5

/** What one marble or one coin is worth, so that the largest amount still fits: 1, 2, 5, 10, 20… Coins start at 0.1. */
export function unitValue(content: Content, largest: number): number {
  for (let power = content === 'coins' ? 0.1 : 1; ; power *= 10) {
    const value = [1, 2, 5].map((n) => n * power).find((n) => largest <= n * CAPACITY[content])
    if (value) return value
  }
}

export interface Piece {
  /** From the left, in pieces. */
  x: number
  /** From the bottom, in rows. */
  row: number
  /** One of a few looks, always the same for the same piece. */
  look: number
}

/** Marbles lie in rows of four and three. */
export const marbles = (count: number): Piece[] =>
  Array.from({ length: count }, (_, i) => {
    const place = i % 7
    const upper = place >= 4
    return {
      x: upper ? place - 3.5 : place,
      row: Math.floor(i / 7) * 2 + (upper ? 1 : 0),
      look: (i * 3 + Math.floor(i / 5)) % 5,
    }
  })

/** Coins are seen from the edge, in three stacks. */
export const coins = (count: number): Piece[] =>
  Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / 3)
    return { x: i % 3, row, look: (i * 2 + row) % 5 }
  })

/** The cheapest, the dearest and the one closest to the middle: more could not be read from across the room. */
export function threeOf<T extends { price: number }>(items: T[]): T[] {
  const sorted = [...items].sort((a, b) => a.price - b.price)
  if (sorted.length <= 3) return sorted
  const first = sorted[0]!
  const last = sorted.at(-1)!
  const fromMiddle = ({ price }: T) => Math.abs(price - (first.price + last.price) / 2)
  const middle = sorted.slice(1, -1).reduce((a, b) => (fromMiddle(b) < fromMiddle(a) ? b : a))
  return [first, middle, last]
}

/** Moves labels up just enough to keep them apart, then down if the last ones pass the top. */
export function spread(heights: number[], gap: number, top: number): number[] {
  const order = heights
    .map((height, index) => ({ height, index }))
    .sort((a, b) => a.height - b.height)
  const placed: number[] = []
  for (const { height } of order) placed.push(Math.max(height, (placed.at(-1) ?? -Infinity) + gap))
  for (let i = placed.length - 1, limit = top; i >= 0; i--, limit -= gap) {
    placed[i] = Math.min(placed[i]!, limit)
  }
  const result: number[] = []
  order.forEach(({ index }, i) => (result[index] = placed[i]!))
  return result
}
