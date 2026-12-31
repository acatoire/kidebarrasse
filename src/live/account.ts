import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import { FirebaseError } from 'firebase/app'
import {
  arrayUnion,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore'

import { starterChores, starterRewards } from '@/family/catalogue'
import type { Child, Stop } from '@/family/types'

import { familyDocument, inviteDocument, userDocument, within } from './documents'
import { auth, db, EMULATORS } from './firebase'

export interface FamilyName {
  id: string
  name: string
}

/** An adult signed in with Google. */
export interface Adult {
  id: string
  /** From their Google account, to save them typing it. */
  suggestedFirstName: string
  /** The families they created or joined, in that order. */
  families: FamilyName[]
}

/** Calls back with who is signed in, then at each change; null for nobody. */
export function watchAdult(
  onAdult: (adult: Adult | null) => void,
  onError: (error: Error) => void,
): Stop {
  let stopUser: Stop = () => {}
  const stopAuth = onAuthStateChanged(auth, (user) => {
    stopUser()
    stopUser = () => {}
    if (!user) return onAdult(null)
    let turn = 0
    // Told once the server has it: before that, a new family cannot be read yet
    stopUser = onSnapshot(
      userDocument(user.uid),
      { includeMetadataChanges: true },
      async (snapshot) => {
        const { hasPendingWrites, fromCache } = snapshot.metadata
        if (hasPendingWrites || (fromCache && !snapshot.exists())) return
        const mine = ++turn
        const families = await namesOf(snapshot.data()?.familyIds ?? [])
        if (mine !== turn) return
        const suggestedFirstName = (user.displayName?.split(' ')[0] ?? '').slice(0, 30)
        onAdult({ id: user.uid, suggestedFirstName, families })
      },
      onError,
    )
  })
  return () => {
    stopUser()
    stopAuth()
  }
}

/** Leaves out the families that no longer open. */
async function namesOf(familyIds: string[]): Promise<FamilyName[]> {
  const found = await Promise.all(
    familyIds.map((id) =>
      getDoc(familyDocument(id)).then(
        (family) => ({ id, name: family.data()?.name }),
        () => ({ id, name: undefined }),
      ),
    ),
  )
  return found.flatMap(({ id, name }) => (name ? [{ id, name }] : []))
}

/** False when the person closed Google's window. */
export async function signIn(): Promise<boolean> {
  if (import.meta.env.DEV && EMULATORS) {
    // Google's window is not used with the emulators: any address will do
    const email = window.prompt('Adresse inventée') ?? ''
    if (!email) return false
    const name = email.split('@')[0]
    const token = JSON.stringify({ sub: email, email, email_verified: true, name })
    await signInWithCredential(auth, GoogleAuthProvider.credential(token))
    return true
  }
  try {
    await signInWithPopup(auth, new GoogleAuthProvider())
    return true
  } catch (error) {
    const closed = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']
    if (error instanceof FirebaseError && closed.includes(error.code)) return false
    throw error
  }
}

export const signOut = () => firebaseSignOut(auth)

function me(): string {
  if (!auth.currentUser) throw new Error('Nobody is signed in')
  return auth.currentUser.uid
}

/** Remembers a family in the account of the person. */
const remember = (familyId: string) => ({ familyIds: arrayUnion(familyId) as unknown as string[] })

/** Creates a family with its first adult and what a family starts with, all at once. Gives its id. */
export async function createFamily(
  name: string,
  firstName: string,
  children: Child[],
): Promise<string> {
  const uid = me()
  const familyId = crypto.randomUUID()
  const batch = writeBatch(db)
  batch.set(familyDocument(familyId), {
    name,
    children,
    createdBy: uid,
    createdAt: serverTimestamp() as Timestamp,
  })
  batch.set(doc(within(familyId, 'adults'), uid), { firstName, invite: null })
  batch.set(userDocument(uid), remember(familyId), { merge: true })
  for (const { id, ...chore } of starterChores(children.map((child) => child.id))) {
    batch.set(doc(within(familyId, 'chores'), id), chore)
  }
  for (const { id, ...reward } of starterRewards) {
    batch.set(doc(within(familyId, 'rewards'), id), reward)
  }
  await batch.commit()
  return familyId
}

/** How long a link to join a family works, in days. */
const INVITE_DAYS = 7

/** What to put at the end of the link that lets another adult in, once. */
export async function createInvite({ id, name }: FamilyName): Promise<string> {
  const token = crypto.randomUUID()
  await setDoc(inviteDocument(token), {
    familyId: id,
    familyName: name,
    createdBy: me(),
    expiresAt: Timestamp.fromMillis(Date.now() + INVITE_DAYS * 86_400_000),
  })
  return token
}

/** The family behind a link, or null when it was already used or is too old. */
export async function readInvite(token: string): Promise<FamilyName | null> {
  const invite = (await getDoc(inviteDocument(token))).data()
  if (!invite || invite.expiresAt.toMillis() < Date.now()) return null
  return { id: invite.familyId, name: invite.familyName }
}

/** Joins a family, which uses the link up. */
export async function joinFamily(token: string, familyId: string, firstName: string) {
  const uid = me()
  const batch = writeBatch(db)
  batch.set(doc(within(familyId, 'adults'), uid), { firstName, invite: token })
  batch.set(userDocument(uid), remember(familyId), { merge: true })
  batch.delete(inviteDocument(token))
  await batch.commit()
}
