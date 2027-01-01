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
  query,
  serverTimestamp,
  setDoc,
  setLogLevel,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

let environment: RulesTestEnvironment

const TOKEN = 'a'.repeat(36)
const EMPTY = { goBilles: 0, euros: 0, savings: 0, lastLine: null }
const child = (id: string, more = {}) => ({
  id,
  firstName: id,
  animal: 'octopus',
  code: '',
  ...more,
})
const table = {
  kind: 'daily',
  name: 'Mettre la table',
  active: true,
  childIds: ['sacha'],
  steps: [{ times: 3, bonus: 4 }],
  occasions: 7,
}
const car = { kind: 'extra', name: 'Laver la voiture', active: true, price: 15 }
const film = { name: 'Choisir le film', active: true, price: 5, minutes: null, limit: null }
const pocket = (more = {}) => ({
  amount: 1000,
  pace: 'month',
  toChest: 300,
  nextPay: '2027-01-01',
  payDay: 1,
  rate: 2,
  cap: 500,
  nextInterest: '2027-01-01',
  goal: { name: 'Vélo', price: 25000 },
  wishes: [{ name: 'Casque', price: 3000 }],
  ...more,
})
const report = (more = {}) => ({
  childId: 'sacha',
  choreId: 'car',
  day: '2026-12-31',
  status: 'waiting',
  ...more,
})
const request = (more = {}) => ({
  childId: 'sacha',
  rewardId: 'film',
  name: 'Choisir le film',
  price: 5,
  minutes: null,
  day: '2026-12-31',
  status: 'waiting',
  endsAt: null,
  ...more,
})
const family = (createdBy: string, children = [child('sacha')], more = {}) => ({
  name: `Famille ${createdBy}`,
  currency: 'goBilles',
  children,
  childIds: children.map(({ id }) => id),
  createdBy,
  createdAt: serverTimestamp(),
  closing: false,
  ...more,
})
const inDays = (days: number) => Timestamp.fromMillis(Date.now() + days * 86_400_000)

const as = (uid: string, verified = true) =>
  environment
    .authenticatedContext(uid, { email: `${uid}@example.org`, email_verified: verified })
    .firestore() as unknown as Firestore
/** A device has no address. */
const device = (uid: string) =>
  environment.authenticatedContext(uid).firestore() as unknown as Firestore
const stranger = () => environment.unauthenticatedContext().firestore() as unknown as Firestore

/** What the app writes when someone creates a family. */
function create(db: Firestore, uid: string, familyId: string, content = family(uid)) {
  const batch = writeBatch(db)
  const at = (path: string) => doc(db, `families/${familyId}/${path}`)
  batch.set(doc(db, 'families', familyId), content)
  batch.set(at(`adults/${uid}`), { firstName: 'Alix', invite: null })
  batch.set(doc(db, 'users', uid), { familyIds: arrayUnion(familyId) }, { merge: true })
  for (const id of ['table', 'a', 'b', 'c', 'd', 'e', 'f', 'g'])
    batch.set(at(`chores/${id}`), table)
  for (const id of ['film', 'a', 'b', 'c', 'd', 'e']) batch.set(at(`rewards/${id}`), film)
  for (const id of content.childIds) {
    batch.set(at(`totals/${id}`), EMPTY)
    batch.set(at(`pockets/${id}`), pocket())
  }
  return batch.commit()
}

/** What the app writes when someone opens an invite. */
function join(db: Firestore, uid: string, familyId: string, token: string, useUp = true) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'families', familyId, 'adults', uid), { firstName: 'Billie', invite: token })
  batch.set(doc(db, 'users', uid), { familyIds: arrayUnion(familyId) }, { merge: true })
  if (useUp) batch.delete(doc(db, 'families', familyId, 'invites', token))
  return batch.commit()
}

const invite = (db: Firestore, createdBy: string, more = {}, token = TOKEN) =>
  setDoc(doc(db, 'families/one/invites', token), {
    familyName: 'Famille alix',
    createdBy,
    expiresAt: inDays(7),
    ...more,
  })

/** Links a device, as an adult does with the id it shows. */
function link(db: Firestore, familyId: string, id: string) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'families', familyId, 'devices', id), { name: 'Tablette', childId: null })
  batch.set(doc(db, 'deviceLinks', id), { familyId })
  return batch.commit()
}

interface Amounts {
  goBilles?: number
  euros?: number
  savings?: number
}

/** A movement and the total after it. `total` is what the total becomes, right or wrong. */
function move(db: Firestore, id: string, amounts: Amounts, total: Amounts, more = {}) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'families/one/lines', id), {
    childId: 'sacha',
    goBilles: 0,
    euros: 0,
    savings: 0,
    ...amounts,
    reason: 'Laver la voiture',
    day: '2026-12-31',
    by: 'alix',
    at: serverTimestamp(),
    ...more,
  })
  batch.set(doc(db, 'families/one/totals/sacha'), { ...EMPTY, ...total, lastLine: id })
  return batch.commit()
}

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
  await Promise.all([create(as('alix'), 'alix', 'one'), create(as('zoe'), 'zoe', 'two')])
})

describe('creating a family', () => {
  it('takes a verified address', async () => {
    await assertFails(create(as('new', false), 'new', 'three'))
    await assertFails(create(device('tablet'), 'tablet', 'three'))
    await assertSucceeds(create(as('new'), 'new', 'three'))
  })

  it('takes up to eight children', async () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => child(`child-${i}`))
    await assertSucceeds(create(as('new'), 'new', 'three', family('new', many(8))))
    await assertFails(create(as('new'), 'new', 'four', family('new', many(9))))
  })

  it('refuses one without its first adult, or in the name of someone else', async () => {
    const db = as('new')
    await assertFails(setDoc(doc(db, 'families/three'), family('new')))
    await assertFails(create(db, 'new', 'three', family('alix')))
  })

  it('refuses to know more about children than a first name', async () => {
    for (const more of [
      { lastName: 'Martin' },
      { birthday: '2018-01-01' },
      { animal: 'photo' },
      { code: 'secret' },
    ]) {
      const content = family('new', [child('sacha', more)])
      await assertFails(create(as('new'), 'new', 'three', content))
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

const PARTS = [
  'adults',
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
]

describe('someone outside the family', () => {
  it('reads nothing of it', async () => {
    for (const db of [as('zoe'), device('tablet'), stranger()]) {
      await assertFails(getDoc(doc(db, 'families/one')))
      await assertFails(getDocs(collection(db, 'families')))
      for (const part of PARTS) await assertFails(getDocs(collection(db, 'families/one', part)))
    }
  })

  it('writes nothing in it', async () => {
    for (const db of [as('zoe'), device('tablet'), stranger()]) {
      const at = (path: string) => doc(db, `families/one/${path}`)
      await assertFails(updateDoc(doc(db, 'families/one'), { name: 'Prise' }))
      await assertFails(setDoc(at('chores/car'), car))
      await assertFails(setDoc(at('reports/r'), report()))
      await assertFails(setDoc(at('requests/r'), request()))
      await assertFails(setDoc(at('pockets/sacha'), pocket()))
      await assertFails(setDoc(at('goals/g'), { childId: 'sacha', done: 1, credited: 0 }))
      await assertFails(move(db, 'l', { goBilles: 15 }, { goBilles: 15 }))
    }
  })

  it('does not let themselves in', async () => {
    const db = as('zoe')
    const adult = doc(db, 'families/one/adults/zoe')
    await assertFails(setDoc(adult, { firstName: 'Zoé', invite: null }))
    await assertFails(setDoc(adult, { firstName: 'Zoé', invite: 'made-up' }))
    await assertFails(link(db, 'one', 'zoe'))
    await assertFails(link(db, 'one', 'tablet'))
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

  it('has to be used up by the one who joins, who has an account', async () => {
    await invite(as('alix'), 'alix')
    await assertFails(join(as('billie'), 'billie', 'one', TOKEN, false))
    await assertFails(join(device('tablet'), 'tablet', 'one', TOKEN))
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

  it('is not removed by someone else', async () => {
    await invite(as('alix'), 'alix')
    await assertFails(getDoc(doc(stranger(), 'families/one/invites', TOKEN)))
    await assertFails(deleteDoc(doc(as('zoe'), 'families/one/invites', TOKEN)))
  })
})

describe('chores and rewards', () => {
  const at = (path: string) => doc(as('alix'), `families/one/${path}`)

  it('takes only what makes sense', async () => {
    await assertSucceeds(setDoc(at('chores/car'), car))
    await assertFails(setDoc(at('chores/car'), { ...car, price: 0 }))
    await assertFails(setDoc(at('chores/car'), { ...car, name: 'x'.repeat(61) }))
    await assertFails(setDoc(at('chores/table'), { ...table, steps: [] }))
    await assertFails(setDoc(at('rewards/film'), { ...film, price: -5 }))
    await assertFails(setDoc(at('rewards/film'), { ...film, limit: { times: 0, per: 'day' } }))
    await assertSucceeds(
      setDoc(at('rewards/film'), { ...film, minutes: 90, limit: { times: 1, per: 'week' } }),
    )
  })

  it('takes a target for the month', async () => {
    const family = doc(as('alix'), 'families/one')
    await assertSucceeds(updateDoc(family, { monthGoal: 30 }))
    for (const monthGoal of [0, 2000, 12.5, '40']) {
      await assertFails(updateDoc(family, { monthGoal }))
    }
    await assertSucceeds(updateDoc(family, { name: 'La tribu' }))
    await link(as('alix'), 'one', 'tablet')
    await assertFails(updateDoc(doc(device('tablet'), 'families/one'), { monthGoal: 50 }))
  })

  it('keeps the first answer, unless an adult takes back a mistake', async () => {
    await link(as('alix'), 'one', 'tablet')
    const tablet = doc(device('tablet'), 'families/one/reports/r')
    await assertSucceeds(setDoc(at('reports/r'), report()))
    await assertSucceeds(updateDoc(at('reports/r'), { status: 'confirmed' }))
    await assertFails(updateDoc(at('reports/r'), { status: 'waiting' }))
    await assertFails(updateDoc(tablet, { status: 'refused' }))
    await assertSucceeds(updateDoc(at('reports/r'), { status: 'refused' }))
    await assertFails(updateDoc(at('reports/r'), { status: 'confirmed' }))
    await setDoc(at('reports/other'), report())
    await assertFails(updateDoc(at('reports/other'), { status: 'confirmed', childId: 'lou' }))
  })

  it('asks for a reward at its price', async () => {
    await assertSucceeds(setDoc(at('requests/r'), request()))
    await assertFails(setDoc(at('requests/cheap'), request({ price: 1 })))
    await assertFails(setDoc(at('requests/long'), request({ minutes: 600 })))
    await assertFails(setDoc(at('requests/given'), request({ status: 'accepted' })))
    await assertSucceeds(updateDoc(at('requests/r'), { status: 'accepted', endsAt: null }))
    await assertFails(updateDoc(at('requests/r'), { status: 'refused' }))
    await updateDoc(at('rewards/film'), { active: false })
    await assertFails(setDoc(at('requests/off'), request()))
  })

  it('counts a goal one by one', async () => {
    const goal = (done: number, credited: number) => ({ childId: 'sacha', done, credited })
    await assertFails(setDoc(at('goals/g'), goal(5, 10)))
    await assertSucceeds(setDoc(at('goals/g'), goal(1, 0)))
    await assertSucceeds(setDoc(at('goals/g'), goal(2, 0)))
    await assertFails(setDoc(at('goals/g'), goal(4, 4)))
    await assertFails(setDoc(at('goals/g'), { ...goal(3, 0), childId: 'lou' }))
    // One time was a mistake: one less, and no more goBilles for it
    await assertFails(setDoc(at('goals/g'), goal(0, 0)))
    await assertFails(setDoc(at('goals/g'), goal(1, 4)))
    await assertSucceeds(setDoc(at('goals/g'), goal(1, 0)))
    await assertSucceeds(setDoc(at('goals/g'), goal(0, 0)))
    await assertFails(setDoc(at('goals/g'), goal(-1, 0)))
    await assertSucceeds(setDoc(at('goals/g'), goal(1, 0)))
  })
})

describe('movements', () => {
  it('go with their total', async () => {
    const db = as('alix')
    await assertSucceeds(move(db, 'a', { goBilles: 15 }, { goBilles: 15 }))
    await assertSucceeds(
      move(db, 'b', { euros: 700, savings: 300 }, { goBilles: 15, euros: 700, savings: 300 }),
    )
    // From the pocket to the chest
    await assertSucceeds(
      move(db, 'c', { euros: -200, savings: 200 }, { goBilles: 15, euros: 500, savings: 500 }),
    )
    // Wrong sums
    await assertFails(move(db, 'd', { goBilles: 5 }, { goBilles: 500, euros: 500, savings: 500 }))
    await assertFails(move(db, 'd', { goBilles: 5 }, { goBilles: 20, euros: 9999, savings: 500 }))
  })

  it('never put anything below zero', async () => {
    await assertFails(move(as('alix'), 'a', { euros: -100 }, { euros: -100 }))
  })

  it('are never edited, removed, replayed, nor written in the name of someone else', async () => {
    const db = as('alix')
    const line = doc(db, 'families/one/lines/a')
    await move(db, 'a', { goBilles: 15 }, { goBilles: 15 })
    await assertFails(updateDoc(line, { goBilles: 500 }))
    await assertFails(deleteDoc(line))
    await assertFails(move(db, 'a', { goBilles: 15 }, { goBilles: 30 }))
    await assertFails(move(db, 'b', { goBilles: 15 }, { goBilles: 30 }, { by: 'zoe' }))
    await assertFails(move(db, 'b', { goBilles: 15 }, { goBilles: 30 }, { at: inDays(-3) }))
    await assertFails(move(db, 'b', { goBilles: 0.5 }, { goBilles: 15.5 }))
  })

  it('cannot be without a total, nor a total without a movement', async () => {
    const db = as('alix')
    const total = doc(db, 'families/one/totals/sacha')
    await assertFails(setDoc(total, { ...EMPTY, goBilles: 500, lastLine: 'nothing' }))
    await assertFails(updateDoc(total, { goBilles: 500 }))
    await move(db, 'a', { goBilles: 15 }, { goBilles: 15 })
    await assertFails(setDoc(total, { ...EMPTY, goBilles: 500, lastLine: 'a' }))
    await assertFails(deleteDoc(total))
  })
})

describe('the family pot', () => {
  const at = (db: Firestore, path: string) => doc(db, `families/one/${path}`)
  const item = (more = {}) => ({
    kind: 'sale',
    name: 'Le vélo trop petit',
    childId: 'sacha',
    amount: 0,
    status: 'proposed',
    day: '2026-12-31',
    ...more,
  })
  /** A sale with its movement: `counted` is what the movement says, right or wrong. */
  function sell(db: Firestore, id: string, amount: number, counted = amount, total = counted) {
    const batch = writeBatch(db)
    batch.set(at(db, `pot/${id}`), item({ amount, status: 'done' }))
    batch.set(at(db, `lines/pot:${id}`), {
      childId: 'family',
      goBilles: 0,
      euros: counted,
      savings: 0,
      reason: 'Le vélo trop petit',
      day: '2026-12-31',
      by: 'alix',
      at: serverTimestamp(),
    })
    batch.set(at(db, 'totals/family'), { ...EMPTY, euros: total, lastLine: `pot:${id}` })
    return batch.commit()
  }
  // A family made before the pot gets its total at the first sale
  beforeEach(() => setDoc(at(as('alix'), 'totals/family'), EMPTY))

  it('takes a sale with its movement, for the same amount', async () => {
    const db = as('alix')
    await assertSucceeds(setDoc(at(db, 'pot/bike'), item()))
    await assertFails(updateDoc(at(db, 'pot/bike'), { status: 'done', amount: 4000 }))
    await assertFails(sell(db, 'bike', 4000, 9000))
    await assertSucceeds(sell(db, 'bike', 4000))
    await assertFails(updateDoc(at(db, 'pot/bike'), { amount: 9000 }))
    await assertFails(setDoc(at(db, 'pot/free'), item({ amount: 4000, status: 'done' })))
    await assertFails(sell(as('zoe'), 'other', 4000))
  })

  it('lets a device propose or change its mind, not sell', async () => {
    await link(as('alix'), 'one', 'tablet')
    const tablet = device('tablet')
    await assertSucceeds(setDoc(at(tablet, 'pot/bike'), item()))
    await assertFails(setDoc(at(tablet, 'pot/rich'), item({ amount: 4000 })))
    await assertFails(sell(tablet, 'bike', 4000))
    await assertSucceeds(updateDoc(at(tablet, 'pot/bike'), { status: 'refused' }))
    await assertFails(sell(as('alix'), 'bike', 4000))
  })

  it('takes a swear word from a device, and counts it once an adult confirms', async () => {
    const swear = (more = {}) =>
      item({ kind: 'swear', name: 'Gros mot', adultId: 'alix', childId: null, ...more })
    await link(as('alix'), 'one', 'tablet')
    const tablet = device('tablet')
    await assertSucceeds(setDoc(at(tablet, 'pot/oops'), swear()))
    // Someone who is not in the family, nobody, a price of one's own, or a sale that accuses
    for (const wrong of [
      swear({ adultId: 'zoe' }),
      item({ kind: 'swear' }),
      swear({ amount: 5000 }),
      swear({ kind: 'sale' }),
      swear({ guest: 'Tata Julie' }),
      item({ kind: 'swear', guest: 'x'.repeat(31) }),
      item({ guest: 'Tata Julie' }),
    ]) {
      await assertFails(setDoc(at(tablet, 'pot/wrong'), wrong))
    }
    // Someone close to the family, whom only an adult can give a flask
    await assertSucceeds(
      setDoc(at(tablet, 'pot/aunt'), item({ kind: 'swear', guest: 'Tata Julie' })),
    )
    const family = (db: Firestore) => doc(db, 'families/one')
    await assertFails(updateDoc(family(tablet), { guests: ['Tata Julie'] }))
    await assertSucceeds(updateDoc(family(as('alix')), { guests: ['Tata Julie'] }))
    for (const guests of ['Tata Julie', [''], [3], Array.from({ length: 9 }, (_, i) => `${i}`)]) {
      await assertFails(updateDoc(family(as('alix')), { guests }))
    }
    const confirm = (db: Firestore, by: string, euros: number) => {
      const batch = writeBatch(db)
      batch.update(at(db, 'pot/oops'), { amount: 50, status: 'done' })
      batch.set(at(db, 'lines/pot:oops'), {
        childId: 'family',
        goBilles: 0,
        euros,
        savings: 0,
        reason: 'Gros mot',
        day: '2026-12-31',
        by,
        at: serverTimestamp(),
      })
      batch.set(at(db, 'totals/family'), { ...EMPTY, euros, lastLine: 'pot:oops' })
      return batch.commit()
    }
    await assertFails(confirm(tablet, 'tablet', 50))
    await assertFails(confirm(as('alix'), 'alix', 5000))
    await assertSucceeds(confirm(as('alix'), 'alix', 50))
  })

  it('stays when a child goes, and forgets whose things they were', async () => {
    const db = as('alix')
    await sell(db, 'bike', 4000)
    for (const path of ['pot/bike', 'lines/pot:bike', 'totals/family']) {
      await assertFails(deleteDoc(at(db, path)))
    }
    await assertSucceeds(updateDoc(at(db, 'pot/bike'), { childId: null }))
  })
})

describe('pocket money', () => {
  it('takes only what makes sense', async () => {
    const at = doc(as('alix'), 'families/one/pockets/sacha')
    const wishes = (...prices: number[]) => prices.map((price) => ({ name: 'Casque', price }))
    await assertSucceeds(setDoc(at, pocket()))
    await assertSucceeds(setDoc(at, pocket({ wishes: wishes(1, 2, 3, 4, 5) })))
    for (const shownRewards of [[], ['film'], ['a', 'b', 'c', 'd', 'e']]) {
      await assertSucceeds(setDoc(at, pocket({ shownRewards })))
    }
    for (const more of [
      { amount: -1 },
      { toChest: 2000 },
      { rate: 50 },
      { pace: 'day' },
      { payDay: 40 },
      { goal: { name: 'Vélo', price: 0 } },
      { wishes: wishes(1, 2, 3, 4, 5, 6) },
      { shownRewards: 'film' },
      { shownRewards: ['a', 'b', 'c', 'd', 'e', 'f'] },
      { shownRewards: ['a', 'b', 'c', 'd', 5] },
      { wishes: wishes(1, 2, 3, 0) },
      { wishes: wishes(1, 2, 3, 4, 0) },
    ]) {
      await assertFails(setDoc(at, pocket(more)))
    }
  })
})

describe('a linked device', () => {
  const tablet = () => device('tablet')
  const at = (path: string) => doc(tablet(), `families/one/${path}`)
  beforeEach(() => link(as('alix'), 'one', 'tablet'))

  it('sees what it shows, and not the devices nor the history', async () => {
    await assertSucceeds(getDoc(doc(tablet(), 'families/one')))
    await assertSucceeds(getDoc(doc(tablet(), 'deviceLinks/tablet')))
    for (const part of [
      'chores',
      'rewards',
      'reports',
      'requests',
      'totals',
      'pauses',
      'pockets',
      'adults',
    ]) {
      await assertSucceeds(getDocs(collection(tablet(), 'families/one', part)))
    }
    for (const part of ['invites', 'devices', 'lines', 'goals']) {
      await assertFails(getDocs(collection(tablet(), 'families/one', part)))
    }
    await assertFails(getDoc(doc(tablet(), 'families/two')))
  })

  it('reports and asks, but never confirms', async () => {
    await assertSucceeds(setDoc(at('reports/r'), report()))
    await assertFails(setDoc(at('reports/done'), report({ status: 'confirmed' })))
    await assertFails(updateDoc(at('reports/r'), { status: 'confirmed' }))
    await assertSucceeds(updateDoc(at('reports/r'), { status: 'refused' }))
    await assertSucceeds(setDoc(at('requests/r'), request()))
    await assertFails(updateDoc(at('requests/r'), { status: 'accepted', endsAt: null }))
    await assertSucceeds(updateDoc(at('requests/r'), { status: 'refused' }))
  })

  it('changes nothing else', async () => {
    await assertFails(updateDoc(doc(tablet(), 'families/one'), { name: 'Ma tablette' }))
    await assertFails(setDoc(at('chores/car'), { ...car, price: 1000 }))
    await assertFails(setDoc(at('rewards/film'), { ...film, price: 1 }))
    await assertFails(setDoc(at('pockets/sacha'), pocket({ amount: 99_999 })))
    await assertFails(move(tablet(), 'l', { goBilles: 15 }, { goBilles: 15 }, { by: 'tablet' }))
    await assertFails(link(tablet(), 'one', 'other'))
    await assertFails(invite(tablet(), 'tablet'))
  })

  it('sees nothing more once it is unlinked, by an adult or by itself', async () => {
    await assertFails(deleteDoc(doc(as('zoe'), 'families/one/devices/tablet')))
    await assertFails(deleteDoc(doc(as('zoe'), 'deviceLinks/tablet')))
    const db = as('alix')
    const batch = writeBatch(db)
    batch.delete(doc(db, 'families/one/devices/tablet'))
    batch.delete(doc(db, 'deviceLinks/tablet'))
    await assertSucceeds(batch.commit())
    await assertFails(getDoc(doc(tablet(), 'families/one')))
  })

  it('is not taken by another family', async () => {
    await assertFails(link(as('zoe'), 'two', 'tablet'))
  })
})

describe('erasing', () => {
  const db = () => as('alix')
  const at = (path: string) => doc(db(), `families/one/${path}`)
  beforeEach(async () => {
    await setDoc(at('reports/r'), report())
    await move(db(), 'a', { goBilles: 15 }, { goBilles: 15 })
  })

  it('takes what belongs to a child only once they are out of the family', async () => {
    for (const path of ['reports/r', 'lines/a', 'totals/sacha', 'pockets/sacha']) {
      await assertFails(deleteDoc(at(path)))
    }
    await updateDoc(doc(db(), 'families/one'), { children: [child('lou')], childIds: ['lou'] })
    for (const path of ['reports/r', 'lines/a', 'totals/sacha', 'pockets/sacha']) {
      await assertSucceeds(deleteDoc(at(path)))
    }
    const theirs = query(collection(db(), 'families/one/lines'), where('childId', '==', 'sacha'))
    await assertSucceeds(getDocs(theirs))
  })

  it('takes the whole family once it is being closed, by one of its adults', async () => {
    await assertFails(deleteDoc(doc(db(), 'families/one')))
    await assertFails(updateDoc(doc(as('zoe'), 'families/one'), { closing: true }))
    await assertSucceeds(updateDoc(doc(db(), 'families/one'), { closing: true }))
    await assertFails(updateDoc(doc(db(), 'families/one'), { closing: false }))
    await assertSucceeds(deleteDoc(at('lines/a')))
    await assertFails(deleteDoc(doc(as('zoe'), 'families/one/reports/r')))
    const same = db()
    const batch = writeBatch(same)
    batch.delete(doc(same, 'families/one'))
    batch.delete(doc(same, 'families/one/adults/alix'))
    await assertSucceeds(batch.commit())
  })

  it('lets an adult leave, but not push another one out', async () => {
    await invite(db(), 'alix')
    await join(as('billie'), 'billie', 'one', TOKEN)
    await assertFails(deleteDoc(at('adults/billie')))
    await assertSucceeds(deleteDoc(doc(as('billie'), 'families/one/adults/billie')))
  })
})
