import type { DailyChore, Extra, Reward } from './types'

// What a new family starts with: the starred lines of docs/catalogue.md

const shared = [
  { times: 3, bonus: 4 },
  { times: 5, bonus: 10 },
]

export const starterChores = (childIds: string[]): (DailyChore | Extra)[] => [
  { kind: 'daily', id: 'set-table', name: 'Mettre la table', childIds, steps: shared },
  { kind: 'daily', id: 'clear-table', name: 'Débarrasser la table', childIds, steps: shared },
  {
    kind: 'daily',
    id: 'bed',
    name: 'Faire son lit',
    childIds,
    steps: [
      { times: 3, bonus: 2 },
      { times: 5, bonus: 5 },
    ],
  },
  { kind: 'extra', id: 'dishwasher', name: 'Vider le lave-vaisselle', price: 3 },
  { kind: 'extra', id: 'dishes', name: 'Faire la vaisselle', price: 5 },
  { kind: 'extra', id: 'vacuum', name: "Passer l'aspirateur", price: 5 },
  { kind: 'extra', id: 'cook', name: 'Cuisiner avec un parent', price: 8 },
  { kind: 'extra', id: 'car', name: 'Laver la voiture', price: 15 },
]

export const starterRewards: Reward[] = [
  { id: 'screen', name: "30 min d'écran", price: 5 },
  { id: 'film', name: 'Choisir le film', price: 5 },
  { id: 'dinner', name: 'Choisir le dîner', price: 8 },
  { id: 'console', name: '1 h de console', price: 10 },
  { id: 'ride', name: 'Chez un copain', price: 10 },
  { id: 'pyjama', name: 'Soirée pyjama', price: 40 },
]
