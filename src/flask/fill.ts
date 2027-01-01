// How a flask fills up. It is full at the biggest thing drawn next to it: the marbles and the coins get the size for that.

export type Content = 'marbles' | 'coins'

/** How many names fit next to a flask. The access rules know this number too. */
export const MOST_MARKS = 5

/** The inside of a flask, in pixels. */
const WIDTH = 72
export const FULL = 180

/** More than that, and one could not tell them apart. */
const MOST = { marbles: 112, coins: 100 } as const
/** Fewer cents than that: a coin is worth 1 € as soon as it can. */
const MOST_CENTS = 23

/** What one marble or one coin is worth, so that the goal still fits: 1, 2, 5, 10, 20… Coins start at 0.1. */
export function valueOf(content: Content, goal: number): number {
  for (let power = content === 'coins' ? 0.1 : 1; ; power *= 10) {
    const value = [1, 2, 5]
      .map((n) => n * power)
      .find((n) => goal <= n * (n < 1 ? MOST_CENTS : MOST[content]))
    if (value) return value
  }
}

/** How the pieces lie, all in pixels. */
export interface Pile {
  /** The width of a piece, which is the height of a marble too. */
  width: number
  /** From one row to the next. */
  row: number
  /** From the left and from the bottom, for each piece in turn. */
  place: (i: number) => { left: number; bottom: number }
}

/** Coins are seen from the edge. Fewer coins are larger ones, in one stack, two or three. */
function stacked(count: number): Pile {
  const stacks = count <= 25 ? 1 : count <= 50 ? 2 : 3
  const width = WIDTH / stacks
  const row = (FULL * stacks) / count
  return {
    width,
    row,
    place: (i) => ({ left: (i % stacks) * width, bottom: Math.floor(i / stacks) * row }),
  }
}

/** Marbles lie in the hollows of the row below. They are as large as they can be for this many of them. */
function heaped(count: number): Pile {
  // A row takes the width of 1.5 marbles, then 2, 2.5… In the hollows, there is room for half a marble less
  for (let halves = 3; ; halves++) {
    const width = (WIDTH * 2) / halves
    const wide = Math.floor(halves / 2)
    const pair = wide + Math.floor((halves - 1) / 2)
    const row = (FULL * pair) / 2 / count
    if (row < width * 0.86) continue
    const place = (i: number) => {
      const inPair = i % pair
      const upper = inPair >= wide
      return {
        left: (upper ? inPair - wide + 0.5 : inPair) * width,
        bottom: (Math.floor(i / pair) * 2 + (upper ? 1 : 0)) * row,
      }
    }
    return { width, row, place }
  }
}

/** The pile that fills the flask with this many pieces. */
export const pileOf = (content: Content, count: number): Pile =>
  content === 'coins' ? stacked(count) : heaped(count)

/** One of five looks, always the same for the same piece. */
export const lookOf = (content: Content, i: number): number =>
  content === 'coins' ? (i * 2 + Math.floor(i / 3)) % 5 : (i * 3 + Math.floor(i / 5)) % 5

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
