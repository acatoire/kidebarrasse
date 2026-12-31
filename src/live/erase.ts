import {
  arrayRemove,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch,
  type DocumentReference,
} from 'firebase/firestore'

import {
  deviceLinkDocument,
  familyDocument,
  inFamily,
  PARTS,
  PARTS_BY_FIELD,
  PARTS_BY_ID,
  userDocument,
  within,
} from './documents'
import { db } from './firebase'

/** Firestore takes 500 writes at a time, and the rules read a few documents for each one. */
const AT_ONCE = 100

async function deleteAll(documents: DocumentReference[]): Promise<void> {
  for (let i = 0; i < documents.length; i += AT_ONCE) {
    const batch = writeBatch(db)
    for (const document of documents.slice(i, i + AT_ONCE)) batch.delete(document)
    await batch.commit()
  }
}

/** Erases what belongs to children who are no longer in the family. */
export async function eraseChildren(familyId: string, childIds: string[]): Promise<void> {
  for (const childId of childIds) {
    for (const part of PARTS_BY_FIELD) {
      const theirs = query(within(familyId, part), where('childId', '==', childId))
      await deleteAll((await getDocs(theirs)).docs.map(({ ref }) => ref))
    }
    await deleteAll(PARTS_BY_ID.map((part) => inFamily(familyId, part, childId)))
    // What was sold stays in the history of the pot, without saying whose it was
    const sold = await getDocs(query(within(familyId, 'pot'), where('childId', '==', childId)))
    await Promise.all(sold.docs.map(({ ref }) => updateDoc(ref, { childId: null })))
  }
}

/** Erases a whole family. Stopped halfway, it can be started again: the family stays marked until the end. */
export async function erase(familyId: string, uid: string): Promise<void> {
  await updateDoc(familyDocument(familyId), { closing: true })
  for (const part of PARTS) {
    const found = (await getDocs(within(familyId, part))).docs
    if (part === 'devices') await deleteAll(found.map(({ id }) => deviceLinkDocument(id)))
    // This adult goes with the family itself, at the very end
    await deleteAll(found.filter(({ id }) => id !== uid).map(({ ref }) => ref))
  }
  const batch = writeBatch(db)
  batch.delete(familyDocument(familyId))
  batch.delete(inFamily(familyId, 'adults', uid))
  batch.set(
    userDocument(uid),
    { familyIds: arrayRemove(familyId) as unknown as string[] },
    { merge: true },
  )
  await batch.commit()
}

/** Leaves a family to its other adults; the last one takes it with them. */
export async function leave(familyId: string, uid: string): Promise<void> {
  const adults = await getDocs(within(familyId, 'adults'))
  if (adults.docs.every(({ id }) => id === uid)) return erase(familyId, uid)
  const batch = writeBatch(db)
  batch.delete(inFamily(familyId, 'adults', uid))
  batch.set(
    userDocument(uid),
    { familyIds: arrayRemove(familyId) as unknown as string[] },
    { merge: true },
  )
  await batch.commit()
}
