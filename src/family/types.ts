/** A day in the family's own time, as YYYY-MM-DD. */
export type Day = string

export const ANIMALS = ['octopus', 'whale', 'crab', 'turtle', 'fish', 'starfish'] as const
export type Animal = (typeof ANIMALS)[number]

/** Children are a first name and an avatar, on purpose: there is no field for anything else about them. */
export interface Child {
  id: string
  firstName: string
  animal: Animal
  /** Three digits asked for on a shared screen, or nothing. It stops a brother or a sister, not a thief. */
  code: string
}

/** From this many times in a week, the bonus is worth this much in all: a later step replaces the one before. */
export interface Step {
  times: number
  bonus: number
}

interface Listed {
  id: string
  name: string
  /** Switched off, it is kept but no longer offered. */
  active: boolean
}

/** Expected every day: earns nothing each time, but a bonus when the goal of the week is reached. */
export interface DailyChore extends Listed {
  kind: 'daily'
  /** The children who have this goal. */
  childIds: string[]
  /** In order. The last one is the goal. */
  steps: Step[]
  /** How many times it can be done in a week, all children together. Null when each one has their own, like a bed. */
  occasions: number | null
}

/** Earns its price each time. */
export interface Extra extends Listed {
  kind: 'extra'
  price: number
}

export type Chore = DailyChore | Extra

export interface Reward extends Listed {
  price: number
  /** How long it lasts, for a timer. Null when it does not. */
  minutes: number | null
  /** At most this many times for each child. */
  limit: { times: number; per: 'day' | 'week' } | null
}

/** Someone said that a chore is done. */
export interface Report {
  id: string
  childId: string
  choreId: string
  /** When it was done, which is not always when it is confirmed. */
  day: Day
  status: 'waiting' | 'confirmed' | 'refused'
}

/** A child asked for a reward. Its price is set aside until an adult answers. */
export interface Request {
  id: string
  childId: string
  rewardId: string
  name: string
  price: number
  minutes: number | null
  day: Day
  status: 'waiting' | 'accepted' | 'refused'
  /** When its timer stops. */
  endsAt: Date | null
}

/** What a child has. Euros are in cents, and what is in the chest is not counted twice. */
export interface Amounts {
  goBilles: number
  euros: number
  savings: number
}

/** One movement. Never edited: what a child has is the sum of theirs. */
export interface Line extends Amounts {
  /** Made from what earned or spent it, so that the same thing counts only once. */
  id: string
  childId: string
  reason: string
  day: Day
  /** The adult behind it. */
  by: string
}

/** Something to buy, in cents. */
export interface Wish {
  name: string
  price: number
}

/** The pocket money of a child, and what the parents decided about their chest. In cents. */
export interface Pocket {
  amount: number
  pace: 'week' | 'month'
  /** The part of each payment that goes into the chest on its own. */
  toChest: number
  /** When the next payment falls. Null without pocket money. */
  nextPay: Day | null
  /** The day of the month it falls on, the 31st being the last day of a shorter one. */
  payDay: number
  /** Interest on the chest, in percent per month. */
  rate: number
  /** The most it can earn in a month. */
  cap: number
  /** The first of a month: when the interest of the month before falls. */
  nextInterest: Day
  /** What the chest is for. */
  goal: Wish | null
  wishes: Wish[]
  /** The rewards an adult chose to draw next to the marbles. None, or empty: the app picks three. */
  shownRewards?: string[]
}

/** A week that does not count for a child: shared custody, holidays, illness. */
export interface Pause {
  childId: string
  /** Its Monday. */
  week: Day
}

/** Something sold second-hand for the family pot, a swear word that an adult pays for, or something bought with the pot. */
export interface PotItem {
  id: string
  kind: 'sale' | 'swear' | 'spending'
  name: string
  /** Who said the swear word: an adult of the family, or someone close to it, by first name. */
  adultId?: string
  guest?: string
  /** The child who proposed to sell it, if one did. */
  childId: string | null
  /** In cents. 0 until it is sold, or confirmed. */
  amount: number
  status: 'proposed' | 'done' | 'refused'
  day: Day
}

/** Who swore. */
export type Swearer = { adultId: string } | { guest: string }

export interface Member {
  id: string
  firstName: string
}

/** A tablet or a phone without an account. */
export interface Device {
  id: string
  name: string
  /** The only child it shows, or null for all of them. */
  childId: string | null
}

export interface Family {
  name: string
  /** How this family calls its goBilles. */
  currency: string
  /** What all the goals of a month should earn a child. `MONTH_GOAL` when the family chose nothing. */
  monthGoal?: number
  /** Aunts and friends who have a swear flask, by first name. */
  guests?: string[]
  children: Child[]
  chores: Chore[]
  rewards: Reward[]
  /** The last weeks only. */
  reports: Report[]
  requests: Request[]
  pauses: Pause[]
  /** By child, like the two below. */
  balances: Record<string, Amounts>
  pockets: Record<string, Pocket>
  /** What was sold and spent, the latest first. What the pot holds is in `balances`, and its wishes in `pockets`. */
  pot: PotItem[]
  adults: Member[]
  /** Known to adults only. */
  devices: Device[]
}

export type Stop = () => void

/** Where a family is kept. The screens know nothing else about storage. */
export interface FamilyStore {
  /** Calls back with the family, then at each change, and once if it no longer opens. */
  watch(onFamily: (family: Family) => void, onGone?: () => void): Stop

  // What a child does
  /** Says that a chore is done: it waits for an adult. */
  report(childId: string, choreId: string): Promise<void>
  /** Asks for a reward. Fails when they cannot have it. */
  ask(childId: string, rewardId: string): Promise<void>
  /** Says no, or takes back what was asked. Nothing is lost. */
  refuse(id: string): Promise<void>
  /** Proposes something to sell, for the family pot. */
  propose(childId: string | null, name: string): Promise<void>
  /** Keeps something that was proposed. */
  keep(id: string): Promise<void>
  /**
   * Says that someone swore. It waits for an adult, then it costs them `SWEAR`, and someone new gets a flask.
   */
  hearSwear(who: Swearer, childId: string | null): Promise<void>

  // What an adult does
  /** Something was sold: proposed before, or not. */
  sell(item: Pick<PotItem, 'name' | 'childId'> & { id?: string }, amount: number): Promise<void>
  /** Takes money out of the family pot. Fails when there is not enough. */
  spend(name: string, amount: number): Promise<void>
  /** Says that a chore is done: nothing to confirm. Gives the id to undo it. */
  tick(childId: string, choreId: string): Promise<string>
  /** A chore was noted by mistake. Fails when what it earned is spent already. */
  undo(reportId: string): Promise<void>
  /** Confirms chores and swear words, or accepts rewards. The first answer stands. */
  accept(ids: string[]): Promise<void>
  /** Adds or takes away. Fails when something would go below zero. */
  move(childId: string, amounts: Partial<Amounts>, reason: string): Promise<void>
  /** The latest movements of a child, last first. */
  history(childId: string): Promise<Line[]>
  /** Adds the pocket money and the interest that fell since the last visit. */
  payDues(): Promise<void>
  savePocket(childId: string, pocket: Pocket): Promise<void>
  saveChore(chore: Chore): Promise<void>
  saveReward(reward: Reward): Promise<void>
  /** Children who are no longer in the list are erased, with all that is theirs. */
  saveFamily(changes: Pick<Family, 'name' | 'currency' | 'children'>): Promise<void>
  saveMonthGoal(monthGoal: number): Promise<void>
  /** Takes the swear flask of someone away. What they paid stays in the pot. */
  removeGuest(name: string): Promise<void>
  pause(childId: string, week: Day, paused: boolean): Promise<void>
}
