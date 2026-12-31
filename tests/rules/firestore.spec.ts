import { readFileSync } from 'node:fs'

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  setLogLevel,
  Timestamp,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

let environment: RulesTestEnvironment

const TOKEN = 'a'.repeat(36)
const sacha = { id: 'sacha', firstName: 'Sacha', animal: 'octopus' }
const table = {
  kind: 'daily',
  name: 'Mettre la table',
  childIds: ['sacha'],
  steps: [{ times: 3, bonus: 4 }],
}
const car = { kind: 'extra', name: 'Laver la voiture', price: 15 }
const report = (more = {}) => ({
  childId: 'sacha',
  choreId: 'car',
  day: '2026-12-31',
  status: 'waiting',
  ...more,
})
const line = (more = {}) => ({
  childId: 'sacha',
  amount: 15,
  reason: 'Laver la voiture',
  at: serverTimestamp(),
  ...more,
})
const family = (createdBy: string, more = {}) => ({
  name: `Famille ${createdBy}`,
  children: [sacha],
  createdBy,
  createdAt: serverTimestamp(),
  ...more,
})
const inDays = (days: number) => Timestamp.fromMillis(Date.now() + days * 86_400_000)

const as = (uid: string, verified = true) =>
  environment
    .authenticatedContext(uid, { email: `${uid}@example.org`, email_verified: verified })
    .firestore() as unknown as Firestore
const stranger = () => environment.unauthenticatedContext().firestore() as unknown as Firestore

/** What the app writes when someone creates a family. */
function create(db: Firestore, uid: string, familyId: string, more = {}) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'families', familyId), family(uid, more))
  batch.set(doc(db, 'families', familyId, 'adults', uid), { firstName: 'Alix', invite: null })
  batch.set(doc(db, 'users', uid), { familyIds: arrayUnion(familyId) }, { merge: true })
  batch.set(doc(db, 'families', familyId, 'chores', 'table'), table)
  batch.set(doc(db, 'families', familyId, 'rewards', 'film'), { name: 'Film', price: 5 })
  return batch.commit()
}

/** What the app writes when someone opens an invite. */
function join(db: Firestore, uid: string, familyId: string, token: string, useUp = true) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'families', familyId, 'adults', uid), { firstName: 'Billie', invite: token })
  batch.set(doc(db, 'users', uid), { familyIds: arrayUnion(familyId) }, { merge: true })
  if (useUp) batch.delete(doc(db, 'invites', token))
  return batch.commit()
}

const invite = (db: Firestore, createdBy: string, more = {}, token = TOKEN) =>
  setDoc(doc(db, 'invites', token), {
    familyId: 'one',
    familyName: 'Famille alix',
    createdBy,
    expiresAt: inDays(7),
    ...more,
  })

beforeAll(async () => {
  setLogLevel('silent')
  environment = await initializeTestEnvironment({
    projectId: 'demo-kidebarrasse',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
afterAll(() => environment.cleanup())

// Alix has the family "one", Zoe the family "two"
beforeEach(async () => {
  await environment.clearFirestore()
  await create(as('alix'), 'alix', 'one')
  await create(as('zoe'), 'zoe', 'two')
})

describe('creating a family', () => {
  it('takes a verified address', async () => {
    await assertFails(create(as('new', false), 'new', 'three'))
    await assertSucceeds(create(as('new'), 'new', 'three'))
  })

  it('refuses one without its first adult, or in the name of someone else', async () => {
    const db = as('new')
    await assertFails(setDoc(doc(db, 'families/three'), family('new')))
    await assertFails(create(db, 'new', 'three', { createdBy: 'alix' }))
  })

  it('refuses to know more about children than a first name', async () => {
    for (const more of [{ lastName: 'Martin' }, { birthday: '2018-01-01' }, { animal: 'photo' }]) {
      await assertFails(create(as('new'), 'new', 'three', { children: [{ ...sacha, ...more }] }))
    }
  })

  it('can be done several times by the same person, up to ten', async () => {
    const db = as('alix')
    for (let i = 0; i < 9; i++) await assertSucceeds(create(db, 'alix', `more-${i}`))
    await assertFails(create(db, 'alix', 'one-too-many'))
    await assertSucceeds(getDoc(doc(db, 'families/one')))
    await assertSucceeds(getDoc(doc(db, 'families/more-8')))
  })

  it('refuses to take over a family that exists', async () => {
    await assertFails(create(as('new'), 'new', 'one'))
  })
})

describe('someone outside the family', () => {
  const PARTS = ['adults', 'chores', 'rewards', 'reports', 'requests', 'goals', 'goBilles']

  it('reads nothing of it', async () => {
    for (const db of [as('zoe'), stranger()]) {
      await assertFails(getDoc(doc(db, 'families/one')))
      await assertFails(getDocs(collection(db, 'families')))
      for (const part of PARTS) await assertFails(getDocs(collection(db, 'families/one', part)))
    }
  })

  it('writes nothing in it', async () => {
    for (const db of [as('zoe'), stranger()]) {
      await assertFails(updateDoc(doc(db, 'families/one'), { children: [] }))
      await assertFails(setDoc(doc(db, 'families/one/chores/car'), car))
      await assertFails(setDoc(doc(db, 'families/one/reports/r'), report()))
      await assertFails(setDoc(doc(db, 'families/one/goBilles/l'), line()))
      await assertFails(setDoc(doc(db, 'families/one/goals/g'), { done: 1, credited: 0 }))
    }
  })

  it('does not let themselves in', async () => {
    const db = as('zoe')
    const adult = doc(db, 'families/one/adults/zoe')
    await assertFails(setDoc(adult, { firstName: 'Zoé', invite: null }))
    await assertFails(setDoc(adult, { firstName: 'Zoé', invite: 'made-up' }))
    await assertFails(getDoc(doc(db, 'users/alix')))
    // They can write its name in their own list, which opens nothing
    await updateDoc(doc(db, 'users/zoe'), { familyIds: arrayUnion('one') })
    await assertFails(getDoc(doc(db, 'families/one')))
  })
})

describe('invites', () => {
  it('lets one person in, once', async () => {
    await assertSucceeds(invite(as('alix'), 'alix'))
    await assertSucceeds(join(as('billie'), 'billie', 'one', TOKEN))
    await assertSucceeds(getDoc(doc(as('billie'), 'families/one')))
    // Someone who already has a family can join a second one
    await invite(as('alix'), 'alix', {}, 'c'.repeat(36))
    await assertSucceeds(join(as('zoe'), 'zoe', 'one', 'c'.repeat(36)))
    await assertSucceeds(getDoc(doc(as('zoe'), 'families/two')))
    await assertFails(join(as('charlie'), 'charlie', 'one', TOKEN))
  })

  it('has to be used up by the one who joins', async () => {
    await invite(as('alix'), 'alix')
    await assertFails(join(as('billie'), 'billie', 'one', TOKEN, false))
  })

  it('does not open another family, nor work once it is too old', async () => {
    await invite(as('alix'), 'alix')
    await assertFails(join(as('billie'), 'billie', 'two', TOKEN))
    const old = 'b'.repeat(36)
    await invite(as('alix'), 'alix', { expiresAt: inDays(-1) }, old)
    await assertFails(join(as('billie'), 'billie', 'one', old))
  })

  it('comes from an adult of the family, for a few days, and is hard to guess', async () => {
    await assertFails(invite(as('zoe'), 'zoe'))
    await assertFails(invite(as('alix'), 'zoe'))
    await assertFails(invite(as('alix'), 'alix', { expiresAt: inDays(30) }))
    await assertFails(invite(as('alix'), 'alix', {}, 'short'))
    await assertFails(invite(as('alix'), 'alix', { familyName: 'Une autre' }))
  })

  it('is never listed, nor removed by someone else', async () => {
    await invite(as('alix'), 'alix')
    await assertFails(getDocs(collection(as('zoe'), 'invites')))
    await assertFails(getDoc(doc(stranger(), 'invites', TOKEN)))
    await assertFails(deleteDoc(doc(as('zoe'), 'invites', TOKEN)))
  })
})

describe('inside the family', () => {
  const at = (path: string) => doc(as('alix'), `families/one/${path}`)

  it('keeps the first answer', async () => {
    await assertSucceeds(setDoc(at('reports/r'), report()))
    await assertSucceeds(updateDoc(at('reports/r'), { status: 'confirmed' }))
    await assertFails(updateDoc(at('reports/r'), { status: 'refused' }))
    await setDoc(at('reports/other'), report())
    await assertFails(updateDoc(at('reports/other'), { status: 'confirmed', childId: 'lou' }))
  })

  it('never edits nor removes a movement of goBilles', async () => {
    await assertSucceeds(setDoc(at('goBilles/l'), line()))
    await assertFails(updateDoc(at('goBilles/l'), { amount: 500 }))
    await assertFails(setDoc(at('goBilles/l'), line()))
    await assertFails(deleteDoc(at('goBilles/l')))
    await assertFails(setDoc(at('goBilles/old'), line({ at: inDays(-3) })))
    await assertFails(setDoc(at('goBilles/half'), line({ amount: 0.5 })))
  })

  it('counts a goal one by one', async () => {
    await assertFails(setDoc(at('goals/g'), { done: 5, credited: 10 }))
    await assertSucceeds(setDoc(at('goals/g'), { done: 1, credited: 0 }))
    await assertSucceeds(setDoc(at('goals/g'), { done: 2, credited: 0 }))
    await assertFails(setDoc(at('goals/g'), { done: 4, credited: 4 }))
  })

  it('takes only chores and rewards that make sense', async () => {
    await assertSucceeds(setDoc(at('chores/car'), car))
    await assertFails(setDoc(at('chores/car'), { ...car, price: 0 }))
    await assertFails(setDoc(at('chores/car'), { ...car, name: 'x'.repeat(61) }))
    await assertFails(setDoc(at('chores/table'), { ...table, steps: [] }))
    await assertFails(setDoc(at('rewards/film'), { name: 'Film', price: -5 }))
  })
})
