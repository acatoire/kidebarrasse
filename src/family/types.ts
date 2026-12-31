/** A day in the family's own time, as YYYY-MM-DD. */
export type Day = string

export type Animal = 'octopus' | 'whale' | 'crab'

/** Children are a first name and an avatar, on purpose: there is no field for anything else. */
export interface Child {
  id: string
  firstName: string
  animal: Animal
}

/** From this many times in a week, the bonus is worth this much in all: a later step replaces the one before. */
export interface Step {
  times: number
  bonus: number
}

/** Expected every day: earns nothing each time, but a bonus when the goal of the week is reached. */
export interface DailyChore {
  kind: 'daily'
  id: string
  name: string
  /** The children who have this goal. */
  childIds: string[]
  /** In order. The last one is the goal. */
  steps: Step[]
}

/** Earns its price each time. */
export interface Extra {
  kind: 'extra'
  id: string
  name: string
  price: number
}

export type Chore = DailyChore | Extra

/** Someone said that a chore is done. */
export interface Report {
  id: string
  childId: string
  choreId: string
  /** When it was done, which is not always when it is confirmed. */
  day: Day
  status: 'waiting' | 'confirmed' | 'refused'
}

/** One movement of a child's goBilles or euros. Never edited: a balance is the sum of its lines. */
export interface Line {
  /** Made from what earned or spent it, so that the same thing counts only once. */
  id: string
  childId: string
  amount: number
  reason: string
}

export interface Reward {
  id: string
  name: string
  price: number
}

/** A child asked for a reward. Its price is set aside until an adult answers. */
export interface Request {
  id: string
  childId: string
  name: string
  price: number
  status: 'waiting' | 'accepted' | 'refused'
}

/** Something a child would like to buy with their pocket money, in cents. */
export interface Wish {
  childId: string
  name: string
  price: number
}

/** What a child puts aside for one thing, in cents. */
export interface Chest {
  childId: string
  name: string
  price: number
  saved: number
}

/** A week that does not count for a child: shared custody, holidays, illness. */
export interface Pause {
  childId: string
  /** Its Monday. */
  week: Day
}

export interface Family {
  children: Child[]
  chores: Chore[]
  rewards: Reward[]
  reports: Report[]
  requests: Request[]
  pauses: Pause[]
  goBilles: Line[]
  /** In cents. */
  euros: Line[]
  wishes: Wish[]
  chests: Chest[]
}

export type Stop = () => void

/** Where a family is kept. The screens know nothing else about storage. */
export interface FamilyStore {
  /** Calls back with the family, then at each change. */
  watch(onFamily: (family: Family) => void): Stop
  /** A child says that a chore is done: it waits for an adult. */
  report(childId: string, choreId: string): Promise<void>
  /** An adult says it: nothing to confirm. */
  tick(childId: string, choreId: string): Promise<void>
  /** Confirms a chore or accepts a reward. The first answer stands. */
  accept(ids: string[]): Promise<void>
  refuse(id: string): Promise<void>
  /** A child asks for a reward. Fails when they cannot afford it. */
  ask(childId: string, rewardId: string): Promise<void>
}
