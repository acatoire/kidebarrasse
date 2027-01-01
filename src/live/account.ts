import { FirebaseError } from 'firebase/app'
import {
  deleteUser,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInAnonymously,
  signInWithCredential,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth'
import {
  arrayUnion,
  deleteDoc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore'

import { starterChores, starterRewards } from '@/family/catalogue'
import type { Child, Device, Stop } from '@/family/types'
import { dayOf } from '@/family/week'
import { newPocket } from '@/money/dues'
import { turnOff } from '@/notifications/push'

import {
  deviceLinkDocument,
  EMPTY_TOTAL,
  familyDocument,
  inFamily,
  userDocument,
  within,
  type Collections,
} from './documents'
import { erase, leave } from './erase'
import { auth, db, EMULATORS } from './firebase'

export interface FamilyName {
  id: string
  name: string
}

/** An adult signed in with Google. */
export interface Adult {
  kind: 'adult'
  id: string
  /** From their Google account, to save them typing it. */
  suggestedFirstName: string
  /** The families they created or joined, in that order. */
  families: FamilyName[]
}

/** A tablet or a phone without an account. */
export interface LinkedDevice {
  kind: 'device'
  id: string
  /** Null until an adult links it. */
  family: FamilyName | null
  /** The only child it shows, or null for all of them. */
  childId: string | null
}

export type Visitor = Adult | LinkedDevice

/** Calls back with who is there, then at each change; null for nobody. */
export function watchVisitor(
  onVisitor: (visitor: Visitor | null) => void,
  onError: (error: Error) => void,
): Stop {
  let stopUser: Stop = () => {}
  const stopAuth = onAuthStateChanged(auth, (user) => {
    stopUser()
    stopUser = () => {}
    if (!user) return onVisitor(null)
    stopUser = (user.isAnonymous ? watchDevice : watchAdult)(user, onVisitor, onError)
  })
  return () => {
    stopUser()
    stopAuth()
  }
}

type Watch = (
  user: User,
  onVisitor: (visitor: Visitor) => void,
  onError: (e: Error) => void,
) => Stop

const watchAdult: Watch = (user, onVisitor, onError) => {
  let turn = 0
  // Told once the server has it: before that, a new family cannot be read yet
  return onSnapshot(
    userDocument(user.uid),
    { includeMetadataChanges: true },
    async (snapshot) => {
      const { hasPendingWrites, fromCache } = snapshot.metadata
      if (hasPendingWrites || (fromCache && !snapshot.exists())) return
      const mine = ++turn
      const found = await Promise.all((snapshot.data()?.familyIds ?? []).map(nameOf))
      if (mine !== turn) return
      onVisitor({
        kind: 'adult',
        id: user.uid,
        suggestedFirstName: (user.displayName?.split(' ')[0] ?? '').slice(0, 30),
        families: found.filter((family) => family !== null),
      })
    },
    onError,
  )
}

const watchDevice: Watch = (user, onVisitor, onError) => {
  let stopDevice: Stop = () => {}
  const nobody = { kind: 'device', id: user.uid, family: null, childId: null } as const
  const stopLink = onSnapshot(
    deviceLinkDocument(user.uid),
    { includeMetadataChanges: true },
    async (snapshot) => {
      if (snapshot.metadata.fromCache && !snapshot.exists()) return
      stopDevice()
      stopDevice = () => {}
      const familyId = snapshot.data()?.familyId
      const family = familyId ? await nameOf(familyId) : null
      if (!family) return onVisitor(nobody)
      stopDevice = onSnapshot(
        inFamily(family.id, 'devices', user.uid),
        (device) => {
          const data = device.data()
          onVisitor(data ? { ...nobody, family, childId: data.childId } : nobody)
        },
        () => onVisitor(nobody),
      )
    },
    onError,
  )
  return () => {
    stopDevice()
    stopLink()
  }
}

/** Null when the family no longer opens. */
const nameOf = (id: string): Promise<FamilyName | null> =>
  getDoc(familyDocument(id)).then(
    (family) => {
      const data = family.data()
      return data ? { id, name: data.name } : null
    },
    () => null,
  )

// ── Coming and going

const CLOSED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

/** With the emulators, any address will do: Google's window is not used. */
function madeUpAccount(email: string) {
  const name = email.split('@')[0]
  return GoogleAuthProvider.credential(
    JSON.stringify({ sub: email, email, email_verified: true, name }),
  )
}

/** False when the person closed Google's window. */
export async function signIn(): Promise<boolean> {
  if (import.meta.env.DEV && EMULATORS) {
    const email = window.prompt('Adresse inventée')
    if (!email) return false
    await signInWithCredential(auth, madeUpAccount(email))
    return true
  }
  try {
    await signInWithPopup(auth, new GoogleAuthProvider())
    return true
  } catch (error) {
    if (error instanceof FirebaseError && CLOSED.includes(error.code)) return false
    throw error
  }
}

/** Gives this device an identity, without an account. An adult can then link it. */
export async function beDevice(): Promise<string> {
  const { user } = await signInAnonymously(auth)
  return user.uid
}

function user(): User {
  if (!auth.currentUser) throw new Error('Nobody is signed in')
  return auth.currentUser
}

/** A device that leaves is forgotten: it would never come back with the same identity. */
export async function signOut(): Promise<void> {
  const { currentUser } = auth
  if (!currentUser?.isAnonymous) {
    // The next person on this device must not get the news of this family
    await turnOff().catch(() => {})
    return firebaseSignOut(auth)
  }
  const familyId = (await getDoc(deviceLinkDocument(currentUser.uid))).data()?.familyId
  if (familyId) await unlinkDevice(familyId, currentUser.uid)
  await deleteUser(currentUser)
}

/** Leaves every family, erasing those where nobody else is left, then the account. */
export async function deleteAccount(): Promise<void> {
  const me = user()
  // Google asks again who it is: Firebase deletes only someone who signed in just before
  if (import.meta.env.DEV && EMULATORS) {
    await reauthenticateWithCredential(me, madeUpAccount(me.email ?? ''))
  } else {
    await reauthenticateWithPopup(me, new GoogleAuthProvider())
  }
  await turnOff({ everywhere: true })
  const familyIds = (await getDoc(userDocument(me.uid))).data()?.familyIds ?? []
  for (const id of familyIds) if (await nameOf(id)) await leave(id, me.uid)
  await deleteDoc(userDocument(me.uid))
  await deleteUser(me)
}

export const leaveFamily = (familyId: string) => leave(familyId, user().uid)
export const eraseFamily = (familyId: string) => erase(familyId, user().uid)

// ── Families

/** Remembers a family in the account of the person. */
const remember = (familyId: string) => ({ familyIds: arrayUnion(familyId) as unknown as string[] })

/** Creates a family with its first adult and what a family starts with, all at once. Gives its id. */
export async function createFamily(
  name: string,
  firstName: string,
  children: Child[],
): Promise<string> {
  const { uid } = user()
  const familyId = crypto.randomUUID()
  const childIds = children.map(({ id }) => id)
  const batch = writeBatch(db)
  batch.set(familyDocument(familyId), {
    name,
    currency: 'goBilles',
    children,
    childIds,
    createdBy: uid,
    createdAt: serverTimestamp() as Timestamp,
    closing: false,
  })
  batch.set(inFamily(familyId, 'adults', uid), { firstName, invite: null })
  batch.set(userDocument(uid), remember(familyId), { merge: true })
  for (const { id, ...chore } of starterChores(childIds)) {
    batch.set(inFamily(familyId, 'chores', id), chore as Collections['chores'])
  }
  for (const { id, ...reward } of starterRewards()) {
    batch.set(inFamily(familyId, 'rewards', id), reward)
  }
  for (const id of childIds) {
    batch.set(inFamily(familyId, 'totals', id), EMPTY_TOTAL)
    batch.set(inFamily(familyId, 'pockets', id), newPocket(dayOf(new Date())))
  }
  await batch.commit()
  return familyId
}

/** How long a link to join a family works, in days. */
const INVITE_DAYS = 7

/** What to put at the end of the link that lets another adult in, once. */
export async function createInvite({ id, name }: FamilyName): Promise<string> {
  const invites = await getDocs(within(id, 'invites'))
  const old = invites.docs.filter((entry) => entry.data().expiresAt.toMillis() < Date.now())
  await Promise.all(old.map(({ ref }) => deleteDoc(ref)))
  const token = crypto.randomUUID()
  await setDoc(inFamily(id, 'invites', token), {
    familyName: name,
    createdBy: user().uid,
    expiresAt: Timestamp.fromMillis(Date.now() + INVITE_DAYS * 86_400_000),
  })
  return `${id}/${token}`
}

/** The name of the family behind a link, or null when it was already used or is too old. */
export async function readInvite(familyId: string, token: string): Promise<string | null> {
  const invite = (await getDoc(inFamily(familyId, 'invites', token))).data()
  return invite && invite.expiresAt.toMillis() > Date.now() ? invite.familyName : null
}

/** Joins a family, which uses the link up. */
export async function joinFamily(familyId: string, token: string, firstName: string) {
  const { uid } = user()
  const batch = writeBatch(db)
  batch.set(inFamily(familyId, 'adults', uid), { firstName, invite: token })
  batch.set(userDocument(uid), remember(familyId), { merge: true })
  batch.delete(inFamily(familyId, 'invites', token))
  await batch.commit()
}

// ── Devices

/** Shows a family on a device, whose id comes from its own screen. */
export async function linkDevice(familyId: string, { id, ...device }: Device): Promise<void> {
  const batch = writeBatch(db)
  batch.set(inFamily(familyId, 'devices', id), device)
  batch.set(deviceLinkDocument(id), { familyId })
  await batch.commit()
}

export async function unlinkDevice(familyId: string, id: string): Promise<void> {
  const batch = writeBatch(db)
  batch.delete(deviceLinkDocument(id))
  batch.delete(inFamily(familyId, 'devices', id))
  await batch.commit()
}
