import { FirebaseError } from 'firebase/app'
import {
  arrayRemove,
  arrayUnion,
  deleteDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  getDoc,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Query,
  type Transaction,
} from 'firebase/firestore'

import { isNewGuest, newProposal, newSwear, POT, potLine, SWEAR, swearOf } from '@/family/pot'
import {
  endOf,
  extraLine,
  goalId,
  goalLine,
  undoExtraLine,
  undoGoalLine,
  isPossible,
  newRequest,
  NOTHING,
  plus,
  requestLine,
} from '@/family/rules'
import type { Chore, Day, Family, FamilyStore, Line, PotItem, Stop } from '@/family/types'
import { addDays, addMonths, dayOf, weekOf } from '@/family/week'
import { newPocket, nextDue } from '@/money/dues'
import { tellAdults } from '@/notifications/push'

import {
  EMPTY_TOTAL,
  familyDocument,
  inFamily,
  within,
  type Collections,
  type Part,
} from './documents'
import { eraseChildren } from './erase'
import { auth, db } from './firebase'

/** How far back chores and requests are read, in days: this week, and what still waits for an answer. */
const RECENT = 35
/** How many movements the history shows. */
const HISTORY = 100
/** How many sales and spendings the family pot shows. */
const POT_SHOWN = 60

const newId = () => crypto.randomUUID()

const ATTEMPTS = 5

/**
 * Firestore starts a transaction again when what it read has changed. But the access rules may look first: they compare
 * with what the other adult just wrote, and refuse. That refusal means "read again" too.
 */
async function transact(run: (transaction: Transaction) => Promise<void>): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await runTransaction(db, run)
    } catch (error) {
      const refused = error instanceof FirebaseError && error.code === 'permission-denied'
      if (!refused || attempt === ATTEMPTS) throw error
      // Not at the same time as the other one again
      await new Promise((resolve) => setTimeout(resolve, Math.random() * 100 * attempt))
    }
  }
}

/** A family kept in Firestore. The rules of the game are those of src/family, applied in transactions. */
export function createFamilyStore(familyId: string, as: 'adult' | 'device'): FamilyStore {
  const at = <Name extends Part>(name: Name, id: string) => inFamily(familyId, name, id)
  const today = () => dayOf(new Date())
  const act = () => {
    if (!auth.currentUser) throw new Error('Nobody is signed in')
    return { by: auth.currentUser.uid, day: today() }
  }

  let latest: Family | undefined
  const known = () => {
    if (!latest) throw new Error('The family is not there yet')
    return latest
  }

  /** Reads what a child has, and gives what writes a movement: in a transaction, everything is read first. */
  async function ledger(transaction: Transaction, childId: string) {
    const totalRef = at('totals', childId)
    const total = (await transaction.get(totalRef)).data() ?? EMPTY_TOTAL
    return {
      total,
      add({ id, ...line }: Line) {
        const { goBilles, euros, savings } = plus(total, line)
        if (!isPossible({ goBilles, euros, savings })) throw new Error(`Below zero: ${line.reason}`)
        // The server's clock, which the rules ask for
        transaction.set(at('lines', id), { ...line, at: serverTimestamp() as Timestamp })
        transaction.set(totalRef, { goBilles, euros, savings, lastLine: id })
      },
    }
  }

  /** Confirms a chore, already reported or not, and credits what it earns. All or nothing. */
  const confirm = (id: string, said?: { childId: string; choreId: string; day: Day }) =>
    transact(async (transaction) => {
      const reportRef = at('reports', id)
      const reported = said ?? (await transaction.get(reportRef)).data()
      // Someone else answered first
      if (!reported || ('status' in reported && reported.status !== 'waiting')) return
      const { childId, choreId, day } = reported
      const stored = (await transaction.get(at('chores', choreId))).data()
      if (!stored) throw new Error(`Unknown: ${choreId}`)
      const chore = { ...stored, id: choreId } as Chore
      const week = weekOf(day)
      const goalRef = at('goals', goalId(childId, choreId, week))
      const goal = (await transaction.get(goalRef)).data() ?? { childId, done: 0, credited: 0 }
      const paused = (await transaction.get(at('pauses', `${childId}:${week}`))).exists()
      const { add } = await ledger(transaction, childId)

      let line: Line | null = null
      if (chore.kind === 'extra') {
        line = extraLine(id, childId, chore, act())
      } else if (chore.childIds.includes(childId) && !paused) {
        const done = goal.done + 1
        line = goalLine(id, childId, chore, week, { done, credited: goal.credited }, act())
        const credited = goal.credited + (line?.goBilles ?? 0)
        transaction.set(goalRef, { childId, done, credited })
      }
      if (line) add(line)
      if (said) transaction.set(reportRef, { ...said, status: 'confirmed' })
      else transaction.update(reportRef, { status: 'confirmed' })
    })

  /** Takes back a chore that an adult confirmed by mistake, with what it earned. */
  const undo = (id: string) =>
    transact(async (transaction) => {
      const reportRef = at('reports', id)
      const said = (await transaction.get(reportRef)).data()
      if (said?.status !== 'confirmed') return
      const { childId, choreId, day } = said
      const week = weekOf(day)
      const goalRef = at('goals', goalId(childId, choreId, week))
      const stored = (await transaction.get(at('chores', choreId))).data()
      const earned = (await transaction.get(at('lines', `report:${id}`))).data()
      const goal = (await transaction.get(goalRef)).data()
      const paused = (await transaction.get(at('pauses', `${childId}:${week}`))).exists()
      const { add } = await ledger(transaction, childId)

      const chore = stored && ({ ...stored, id: choreId } as Chore)
      if (chore?.kind === 'extra' && earned) {
        add(undoExtraLine({ ...earned, id: `report:${id}` }, id, act()))
      } else if (chore?.kind === 'daily' && goal && goal.done > 0 && !paused) {
        const left = { done: goal.done - 1, credited: goal.credited }
        const line = undoGoalLine(id, childId, chore, week, left, act())
        if (line) add(line)
        transaction.set(goalRef, {
          childId,
          done: left.done,
          credited: goal.credited + (line?.goBilles ?? 0),
        })
      }
      transaction.update(reportRef, { status: 'refused' })
    })

  const grant = (id: string) =>
    transact(async (transaction) => {
      const requestRef = at('requests', id)
      const request = (await transaction.get(requestRef)).data()
      if (request?.status !== 'waiting') return
      const { add } = await ledger(transaction, request.childId)
      add(requestLine({ ...request, id, endsAt: null }, act()))
      const end = endOf(request, new Date())
      const endsAt = end && Timestamp.fromDate(end)
      transaction.update(requestRef, { status: 'accepted', endsAt })
    })

  const isReport = (id: string) => known().reports.some((report) => report.id === id)

  /** Counts a sale, a swear word or a spending, once, with its movement. */
  async function settle({ id, ...item }: PotItem) {
    // The families made before the pot existed have no total for it
    const totalRef = at('totals', POT)
    if (!(await getDoc(totalRef)).exists()) await setDoc(totalRef, EMPTY_TOTAL)
    await transact(async (transaction) => {
      const itemRef = at('pot', id)
      const before = (await transaction.get(itemRef)).data()
      if (before && before.status !== 'proposed') return
      const { add } = await ledger(transaction, POT)
      const done = { ...item, status: 'done', day: today() } as const
      add(potLine({ ...done, id }, act()))
      transaction.set(itemRef, done)
      if (isNewGuest(known(), { ...done, id })) {
        transaction.update(familyDocument(familyId), { guests: arrayUnion(done.guest) })
      }
    })
  }

  /** What moved in the chest of a child since a day. */
  async function movesSince(childId: string, day: Day) {
    const found = await getDocs(query(within(familyId, 'lines'), where('day', '>=', day)))
    return found.docs.map((entry) => entry.data()).filter((line) => line.childId === childId)
  }

  /** Adds the next thing that fell for a child; false when there is nothing left. */
  async function payNext(childId: string): Promise<boolean> {
    const pocket = known().pockets[childId]
    const day = today()
    const falls = ({ nextPay, nextInterest }: { nextPay: Day | null; nextInterest: Day }) =>
      nextInterest <= day || (nextPay !== null && nextPay <= day)
    if (!pocket || !falls(pocket)) return false
    const moves = await movesSince(childId, addMonths(pocket.nextInterest, -1))
    let more = false
    await transact(async (transaction) => {
      const pocketRef = at('pockets', childId)
      const current = (await transaction.get(pocketRef)).data()
      const { total, add } = await ledger(transaction, childId)
      // Another phone is paying too, or the chest just moved: the next turn sees it
      const same =
        current?.nextPay === pocket.nextPay && current?.nextInterest === pocket.nextInterest
      if (!current || !same) return
      const due = nextDue(childId, current, total.savings, moves, day)
      if (!due) return
      const isThere = due.line && (await transaction.get(at('lines', due.line.id))).exists()
      if (due.line && !isThere) add({ ...due.line, childId, by: act().by })
      transaction.set(pocketRef, due.pocket)
      more = true
      latest = { ...known(), pockets: { ...known().pockets, [childId]: due.pocket } }
    })
    return more
  }

  return {
    watch(onFamily, onGone) {
      const parts: Partial<Family> = as === 'device' ? { devices: [] } : {}
      const NAMES = [
        'children',
        'chores',
        'rewards',
        'reports',
        'requests',
        'pauses',
        'balances',
        'pockets',
        'pot',
        'adults',
        'devices',
      ] as const

      function tell(part: Partial<Family>) {
        Object.assign(parts, part)
        if (NAMES.some((name) => !parts[name])) return
        latest = { ...parts } as Family
        onFamily(latest)
      }

      let isGone = false
      /** Another adult erased the family, or took this device out: everything is refused at once. */
      function gone() {
        if (isGone) return
        isGone = true
        onGone?.()
      }

      /** A collection as a list, each item with its id. */
      const list = <T extends DocumentData>(source: Query<T>, name: (typeof NAMES)[number]): Stop =>
        onSnapshot(
          source,
          ({ docs }) => tell({ [name]: docs.map((entry) => ({ ...entry.data(), id: entry.id })) }),
          gone,
        )
      /** A collection by the id of the child. */
      const byChild = <T extends DocumentData>(source: Query<T>, name: 'balances' | 'pockets') =>
        onSnapshot(
          source,
          ({ docs }) =>
            tell({ [name]: Object.fromEntries(docs.map((entry) => [entry.id, entry.data()])) }),
          gone,
        )

      const since = addDays(today(), -RECENT)
      const stops = [
        onSnapshot(
          familyDocument(familyId),
          (family) => {
            const data = family.data()
            if (data) {
              const { name, currency, monthGoal, guests, children } = data
              tell({ name, currency, monthGoal, guests, children })
            }
          },
          gone,
        ),
        list(within(familyId, 'chores'), 'chores'),
        list(within(familyId, 'rewards'), 'rewards'),
        list(query(within(familyId, 'reports'), where('day', '>=', since)), 'reports'),
        onSnapshot(
          query(within(familyId, 'requests'), where('day', '>=', since)),
          ({ docs }) =>
            tell({
              requests: docs.map((entry) => {
                const { endsAt, ...request } = entry.data()
                return { ...request, id: entry.id, endsAt: endsAt?.toDate() ?? null }
              }),
            }),
          gone,
        ),
        list(within(familyId, 'pauses'), 'pauses'),
        list(query(within(familyId, 'pot'), orderBy('day', 'desc'), limit(POT_SHOWN)), 'pot'),
        byChild(within(familyId, 'totals'), 'balances'),
        byChild(within(familyId, 'pockets'), 'pockets'),
        list(within(familyId, 'adults'), 'adults'),
        ...(as === 'adult' ? [list(within(familyId, 'devices'), 'devices')] : []),
      ]
      return () => stops.forEach((stop) => stop())
    },

    async report(childId, choreId) {
      const id = newId()
      await setDoc(at('reports', id), { childId, choreId, day: today(), status: 'waiting' })
      void tellAdults(familyId, 'reports', id)
    },
    async ask(childId, rewardId) {
      const { id, ...request } = newRequest(known(), newId(), childId, rewardId, today())
      await setDoc(at('requests', id), { ...request, endsAt: null })
      void tellAdults(familyId, 'requests', id)
    },
    async refuse(id) {
      const part = isReport(id) ? 'reports' : swearOf(known(), id) ? 'pot' : 'requests'
      await updateDoc(at(part, id), { status: 'refused' })
    },
    async propose(childId, name) {
      const { id, ...item } = newProposal(newId(), childId, name, today())
      await setDoc(at('pot', id), item)
      void tellAdults(familyId, 'pot', id)
    },
    async keep(id) {
      await updateDoc(at('pot', id), { status: 'refused' })
    },
    async hearSwear(who, childId) {
      const { id, ...item } = newSwear(newId(), childId, who, today())
      await setDoc(at('pot', id), item)
      void tellAdults(familyId, 'pot', id)
    },
    sell: ({ id = newId(), name, childId }, amount) =>
      settle({ ...newProposal(id, childId, name, today()), amount }),
    spend: (name, amount) =>
      settle({ ...newProposal(newId(), null, name, today()), kind: 'spending', amount }),

    async tick(childId, choreId) {
      const id = newId()
      await confirm(id, { childId, choreId, day: today() })
      return id
    },
    undo,
    async accept(ids) {
      // One after the other: two chores of the same goal must count one after the other
      for (const id of ids) {
        const swear = swearOf(known(), id)
        if (swear) await settle({ ...swear, amount: SWEAR })
        else await (isReport(id) ? confirm(id) : grant(id))
      }
    },
    move: (childId, amounts, reason) => {
      const id = newId()
      return transact(async (transaction) => {
        const { add } = await ledger(transaction, childId)
        add({ ...NOTHING, ...amounts, ...act(), id, childId, reason })
      })
    },
    async history(childId) {
      const found = await getDocs(
        query(
          within(familyId, 'lines'),
          where('childId', '==', childId),
          orderBy('at', 'desc'),
          limit(HISTORY),
        ),
      )
      return found.docs.map((entry) => {
        const { at: _, ...line } = entry.data()
        return { ...line, id: entry.id }
      })
    },
    async payDues() {
      if (as === 'device') return
      for (const { id } of known().children) while (await payNext(id));
    },
    async savePocket(childId, pocket) {
      await setDoc(at('pockets', childId), pocket)
    },
    async saveChore({ id, ...chore }) {
      await setDoc(at('chores', id), chore as Collections['chores'])
    },
    async saveReward({ id, ...reward }) {
      await setDoc(at('rewards', id), reward)
    },
    async removeGuest(name) {
      await updateDoc(familyDocument(familyId), { guests: arrayRemove(name) })
    },
    async saveMonthGoal(monthGoal) {
      await updateDoc(familyDocument(familyId), { monthGoal })
    },
    async saveFamily({ name, currency, children }) {
      const childIds = children.map(({ id }) => id)
      const before = known().children.map(({ id }) => id)
      const batch = writeBatch(db)
      batch.update(familyDocument(familyId), { name, currency, children, childIds })
      for (const id of childIds.filter((childId) => !before.includes(childId))) {
        batch.set(at('totals', id), EMPTY_TOTAL)
        batch.set(at('pockets', id), newPocket(today()))
      }
      await batch.commit()
      await eraseChildren(
        familyId,
        before.filter((id) => !childIds.includes(id)),
      )
    },
    async pause(childId, week, paused) {
      const pauseRef = at('pauses', `${childId}:${week}`)
      if (!paused) return deleteDoc(pauseRef)
      if (!known().pauses.some((pause) => pause.childId === childId && pause.week === week)) {
        await setDoc(pauseRef, { childId, week })
      }
    },
  }
}
