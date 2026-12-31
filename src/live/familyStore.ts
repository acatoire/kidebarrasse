import { FirebaseError } from 'firebase/app'
import {
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Query,
  type Timestamp,
  type Transaction,
} from 'firebase/firestore'

import { available, goalId, goalLine } from '@/family/rules'
import type { Chore, Day, Family, FamilyStore, Line, Report, Stop } from '@/family/types'
import { dayOf, weekOf } from '@/family/week'

import { familyDocument, within } from './documents'
import { db } from './firebase'

/** How far back the chores are read, in days: this week, and what still waits for an answer. */
const RECENT = 35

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
export function createFamilyStore(familyId: string): FamilyStore {
  const inFamily = <Name extends Parameters<typeof within>[1]>(name: Name, id: string) =>
    doc(within(familyId, name), id)

  let latest: Family | undefined

  function addLine(transaction: Transaction, { id, ...line }: Line) {
    // The server's clock, which the rules ask for
    const at = serverTimestamp() as Timestamp
    transaction.set(inFamily('goBilles', id), { ...line, at })
  }

  /** Confirms a chore, already reported or not, and credits what it earns. All or nothing. */
  const confirm = (id: string, said?: { childId: string; choreId: string; day: Day }) =>
    transact(async (transaction) => {
      const reportRef = inFamily('reports', id)
      const reported = said ?? (await transaction.get(reportRef)).data()
      // Someone else answered first
      if (!reported || ('status' in reported && reported.status !== 'waiting')) return
      const { childId, choreId, day } = reported
      const stored = (await transaction.get(inFamily('chores', choreId))).data()
      if (!stored) throw new Error(`Unknown: ${choreId}`)
      const chore = { ...stored, id: choreId } as Chore

      let line: Line | null = null
      if (chore.kind === 'extra') {
        line = { id: `report:${id}`, childId, amount: chore.price, reason: chore.name }
      } else if (chore.childIds.includes(childId)) {
        const week = weekOf(day)
        const goalRef = inFamily('goals', goalId(childId, choreId, week))
        const goal = (await transaction.get(goalRef)).data() ?? { done: 0, credited: 0 }
        const done = goal.done + 1
        line = goalLine(childId, chore, week, done, goal.credited)
        transaction.set(goalRef, { done, credited: goal.credited + (line?.amount ?? 0) })
      }
      if (line) addLine(transaction, line)
      if (said) transaction.set(reportRef, { ...said, status: 'confirmed' })
      else transaction.update(reportRef, { status: 'confirmed' })
    })

  const grant = (id: string) =>
    transact(async (transaction) => {
      const requestRef = inFamily('requests', id)
      const request = (await transaction.get(requestRef)).data()
      if (request?.status !== 'waiting') return
      const { childId, name, price } = request
      addLine(transaction, { id: `request:${id}`, childId, amount: -price, reason: name })
      transaction.update(requestRef, { status: 'accepted' })
    })

  const isReport = (id: string) => latest?.reports.some((report) => report.id === id) ?? false

  return {
    watch(onFamily) {
      const parts: Partial<Family> = {}
      const names = ['children', 'chores', 'rewards', 'reports', 'requests', 'goBilles'] as const

      function tell(part: Partial<Family>) {
        Object.assign(parts, part)
        if (names.some((name) => !parts[name])) return
        latest = { pauses: [], euros: [], wishes: [], chests: [], ...parts } as Family
        onFamily(latest)
      }

      const listen = <T>(source: Query<T>, name: (typeof names)[number]): Stop =>
        onSnapshot(source, ({ docs }) =>
          tell({ [name]: docs.map((entry) => ({ ...entry.data(), id: entry.id })) }),
        )

      const since = new Date()
      since.setDate(since.getDate() - RECENT)
      const stops = [
        onSnapshot(familyDocument(familyId), (family) => {
          const data = family.data()
          if (data) tell({ children: data.children })
        }),
        listen(within(familyId, 'chores'), 'chores'),
        listen(within(familyId, 'rewards'), 'rewards'),
        listen(query(within(familyId, 'reports'), where('day', '>=', dayOf(since))), 'reports'),
        listen(query(within(familyId, 'requests'), where('status', '==', 'waiting')), 'requests'),
        listen(within(familyId, 'goBilles'), 'goBilles'),
      ]
      return () => stops.forEach((stop) => stop())
    },

    async report(childId, choreId) {
      const said: Omit<Report, 'id'> = {
        childId,
        choreId,
        day: dayOf(new Date()),
        status: 'waiting',
      }
      await setDoc(inFamily('reports', newId()), said)
    },
    tick: (childId, choreId) => confirm(newId(), { childId, choreId, day: dayOf(new Date()) }),
    async accept(ids) {
      // One after the other: two chores of the same goal must count one after the other
      for (const id of ids) await (isReport(id) ? confirm(id) : grant(id))
    },
    async refuse(id) {
      await updateDoc(inFamily(isReport(id) ? 'reports' : 'requests', id), { status: 'refused' })
    },
    async ask(childId, rewardId) {
      const reward = latest?.rewards.find(({ id }) => id === rewardId)
      if (!latest || !reward) throw new Error(`Unknown: ${rewardId}`)
      const { name, price } = reward
      if (price > available(latest, childId)) throw new Error(`Not enough goBilles: ${name}`)
      await setDoc(inFamily('requests', newId()), { childId, name, price, status: 'waiting' })
    },
  }
}
