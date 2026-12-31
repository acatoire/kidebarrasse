import {
  collection,
  doc,
  type CollectionReference,
  type DocumentReference,
  type Timestamp,
} from 'firebase/firestore'

import type { Child, Chore, Line, Report, Request, Reward } from '@/family/types'

import { db } from './firebase'

// What is stored, as firestore.rules checks it. The id of a document is not repeated inside it.

type Stored<T> = T extends unknown ? Omit<T, 'id'> : never

export interface UserDocument {
  familyIds: string[]
}

export interface InviteDocument {
  familyId: string
  /** To say what one is about to join. */
  familyName: string
  createdBy: string
  expiresAt: Timestamp
}

export interface FamilyDocument {
  name: string
  children: Child[]
  createdBy: string
  createdAt: Timestamp
}

export interface AdultDocument {
  firstName: string
  /** What let them in; null for the one who created the family. */
  invite: string | null
}

/** A chore of a child in a week. */
export interface GoalDocument {
  done: number
  /** The bonus already given. */
  credited: number
}

export interface Collections {
  adults: AdultDocument
  chores: Stored<Chore>
  rewards: Stored<Reward>
  reports: Stored<Report>
  requests: Stored<Request>
  goals: GoalDocument
  goBilles: Stored<Line> & { at: Timestamp }
}

export const userDocument = (uid: string) =>
  doc(db, 'users', uid) as DocumentReference<UserDocument>
export const inviteDocument = (token: string) =>
  doc(db, 'invites', token) as DocumentReference<InviteDocument>
export const familyDocument = (familyId: string) =>
  doc(db, 'families', familyId) as DocumentReference<FamilyDocument>

export const within = <Name extends keyof Collections>(familyId: string, name: Name) =>
  collection(db, 'families', familyId, name) as CollectionReference<Collections[Name]>
