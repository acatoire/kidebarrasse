import { accept, ask, refuse, report, tick } from '@/family/rules'
import type { Family, FamilyStore } from '@/family/types'
import { dayOf, weekOf } from '@/family/week'

const euros = (amount: number) => amount * 100

/** What a new family finds, in short: see docs/catalogue.md. */
const START: Family = {
  children: [
    { id: 'sacha', firstName: 'Sacha', animal: 'octopus' },
    { id: 'lou', firstName: 'Lou', animal: 'whale' },
    { id: 'noe', firstName: 'Noé', animal: 'crab' },
  ],
  chores: [
    {
      kind: 'daily',
      id: 'set-table',
      name: 'Mettre la table',
      childIds: ['sacha', 'lou'],
      steps: [
        { times: 3, bonus: 4 },
        { times: 5, bonus: 10 },
      ],
    },
    {
      kind: 'daily',
      id: 'clear-table',
      name: 'Débarrasser la table',
      childIds: ['sacha', 'lou', 'noe'],
      steps: [
        { times: 3, bonus: 4 },
        { times: 5, bonus: 10 },
      ],
    },
    {
      kind: 'daily',
      id: 'plants',
      name: 'Arroser les plantes',
      childIds: ['noe'],
      steps: [
        { times: 1, bonus: 2 },
        { times: 2, bonus: 4 },
      ],
    },
    {
      kind: 'daily',
      id: 'bed',
      name: 'Faire son lit',
      childIds: ['sacha', 'lou', 'noe'],
      steps: [
        { times: 3, bonus: 2 },
        { times: 5, bonus: 5 },
      ],
    },
    { kind: 'extra', id: 'dishwasher', name: 'Vider le lave-vaisselle', price: 3 },
    { kind: 'extra', id: 'vacuum', name: "Passer l'aspirateur", price: 5 },
    { kind: 'extra', id: 'car', name: 'Laver la voiture', price: 15 },
  ],
  rewards: [
    { id: 'screen', name: "30 min d'écran", price: 5 },
    { id: 'dinner', name: 'Choisir le dîner', price: 8 },
    { id: 'console', name: '1 h de console', price: 10 },
    { id: 'pool', name: 'Piscine', price: 25 },
    { id: 'pyjama', name: 'Soirée pyjama', price: 40 },
  ],
  reports: [],
  requests: [],
  pauses: [],
  goBilles: [
    { id: 'before:sacha', childId: 'sacha', amount: 28, reason: 'Semaines passées' },
    { id: 'before:lou', childId: 'lou', amount: 4, reason: 'Semaines passées' },
    { id: 'before:noe', childId: 'noe', amount: 21, reason: 'Semaines passées' },
  ],
  euros: [
    { id: 'money:sacha', childId: 'sacha', amount: euros(185), reason: 'Argent de poche' },
    { id: 'money:lou', childId: 'lou', amount: euros(22), reason: 'Argent de poche' },
    { id: 'money:noe', childId: 'noe', amount: euros(320), reason: 'Argent de poche' },
  ],
  wishes: [
    { childId: 'sacha', name: 'Casque', price: euros(30) },
    { childId: 'sacha', name: 'Skate', price: euros(130) },
    { childId: 'sacha', name: 'PlayStation', price: euros(500) },
    { childId: 'lou', name: 'Puzzle', price: euros(18) },
    { childId: 'lou', name: 'Ballon', price: euros(40) },
    { childId: 'lou', name: 'Rollers', price: euros(90) },
    { childId: 'noe', name: 'Sac à dos', price: euros(35) },
    { childId: 'noe', name: 'Montre', price: euros(140) },
    { childId: 'noe', name: 'Steam Deck', price: euros(450) },
  ],
  chests: [
    { childId: 'sacha', name: 'Vélo', price: euros(250), saved: euros(90) },
    { childId: 'lou', name: 'Trottinette', price: euros(60), saved: euros(12) },
    { childId: 'noe', name: 'Guitare', price: euros(80), saved: euros(60) },
  ],
}

/** What was already done this week: child, chore, how many times. */
const DONE = [
  ['sacha', 'set-table', 4],
  ['sacha', 'clear-table', 2],
  ['sacha', 'bed', 3],
  ['lou', 'set-table', 1],
  ['lou', 'clear-table', 3],
  ['lou', 'bed', 5],
  ['noe', 'plants', 2],
  ['noe', 'clear-table', 3],
  ['noe', 'bed', 1],
] as const

/** A made-up family, kept in memory: reloading the page forgets everything. */
export function createDemoFamily(now = () => new Date()): FamilyStore {
  const today = () => dayOf(now())
  let count = 0
  const newId = () => `demo-${count++}`
  const monday = weekOf(today())

  let family = START
  for (const [childId, choreId, times] of DONE) {
    for (let i = 0; i < times; i++) {
      family = tick(family, { id: newId(), childId, choreId, day: monday })
    }
  }
  family = report(family, { id: newId(), childId: 'sacha', choreId: 'vacuum', day: today() })
  family = report(family, { id: newId(), childId: 'lou', choreId: 'set-table', day: today() })
  family = ask(family, newId(), 'noe', 'dinner')

  const listeners = new Set<(family: Family) => void>()
  async function change(next: (family: Family) => Family): Promise<void> {
    family = next(family)
    listeners.forEach((listener) => listener(family))
  }

  return {
    watch(onFamily) {
      listeners.add(onFamily)
      onFamily(family)
      return () => listeners.delete(onFamily)
    },
    report: (childId, choreId) =>
      change((current) => report(current, { id: newId(), childId, choreId, day: today() })),
    tick: (childId, choreId) =>
      change((current) => tick(current, { id: newId(), childId, choreId, day: today() })),
    accept: (ids) => change((current) => ids.reduce(accept, current)),
    refuse: (id) => change((current) => refuse(current, id)),
    ask: (childId, rewardId) => change((current) => ask(current, newId(), childId, rewardId)),
  }
}
