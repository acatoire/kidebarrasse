import type { Animal, Day } from '@/family/types'

/** An amount in cents, without decimals when there is nothing to say: 5 €, 5,85 €. */
export const inEuros = (cents: number): string =>
  (cents / 100).toLocaleString('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  })

/** 1re, 2e, 3e. */
export const rank = (n: number): string => (n === 1 ? '1re' : `${n}e`)

/** lundi 4 janvier. */
export const longDay = (day: Day): string =>
  new Date(`${day}T12:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

export const WEEKDAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']

export const ANIMAL_NAMES: Record<Animal, string> = {
  octopus: 'Poulpe',
  whale: 'Baleine',
  crab: 'Crabe',
  turtle: 'Tortue',
  fish: 'Poisson',
  starfish: 'Étoile',
}

/** How long to wait, in words. */
export function inMonths(count: number): string {
  if (count > 60) return 'plus de 5 ans'
  return count === 1 ? '1 mois' : `${count} mois`
}
