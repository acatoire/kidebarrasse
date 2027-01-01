import {
  collection,
  doc,
  type CollectionReference,
  type DocumentReference,
  type Timestamp,
} from 'firebase/firestore'

import type {
  Amounts,
  Child,
  Chore,
  Device,
  Line,
  Pause,
  Pocket,
  PotItem,
  Report,
  Request,
  Reward,
} from '@/family/types'

import { db } from './firebase'

// What is stored, as firestore.rules checks it. The id of a document is not repeated inside it.

type Stored<T> = T extends unknown ? Omit<T, 'id'> : never

export interface UserDocument {
  familyIds: string[]
}

export interface DeviceLinkDocument {
  familyId: string
}

export interface FamilyDocument {
  name: string
  currency: string
  monthGoal?: number
  guests?: string[]
  children: Child[]
  /** Their ids, that the rules can look into. */
  childIds: string[]
  createdBy: string
  createdAt: Timestamp
  /** Someone is deleting it. */
  closing: boolean
}

export interface Collections {
  adults: {
    firstName: string
    /** What let them in; null for the one who created the family. */
    invite: string | null
  }
  invites: {
    /** To say what one is about to join. */
    familyName: string
    createdBy: string
    expiresAt: Timestamp
  }
  devices: Stored<Device>
  chores: Stored<Chore>
  rewards: Stored<Reward>
  reports: Stored<Report>
  requests: Omit<Request, 'id' | 'endsAt'> & { endsAt: Timestamp | null }
  /** A chore of a child in a week, by goalId(). */
  goals: {
    childId: string
    done: number
    /** The bonus already given. */
    credited: number
  }
  lines: Stored<Line> & { at: Timestamp }
  /** The sum of the lines, by child. */
  totals: Amounts & { lastLine: string | null }
  pauses: Pause
  /** By child, or for the family pot. */
  pockets: Pocket
  pot: Stored<PotItem>
}

export type Part = keyof Collections

/** Everything inside a family, the adults last: they are the ones who may delete the rest. */
export const PARTS = [
  'invites',
  'devices',
  'chores',
  'rewards',
  'reports',
  'requests',
  'goals',
  'lines',
  'totals',
  'pauses',
  'pockets',
  'pot',
  'adults',
] as const satisfies Part[]

/** The parts that belong to a child, with their field or by their id. */
export const PARTS_BY_FIELD = ['reports', 'requests', 'goals', 'lines', 'pauses'] as const
export const PARTS_BY_ID = ['totals', 'pockets'] as const

export const userDocument = (uid: string) =>
  doc(db, 'users', uid) as DocumentReference<UserDocument>
export const deviceLinkDocument = (uid: string) =>
  doc(db, 'deviceLinks', uid) as DocumentReference<DeviceLinkDocument>
export const familyDocument = (familyId: string) =>
  doc(db, 'families', familyId) as DocumentReference<FamilyDocument>

export const within = <Name extends Part>(familyId: string, name: Name) =>
  collection(db, 'families', familyId, name) as CollectionReference<Collections[Name]>

export const inFamily = <Name extends Part>(familyId: string, name: Name, id: string) =>
  doc(within(familyId, name), id)

export const EMPTY_TOTAL: Collections['totals'] = {
  goBilles: 0,
  euros: 0,
  savings: 0,
  lastLine: null,
}
