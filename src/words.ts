import type { Animal, Day } from '@/family/types'
import { weekdayOf } from '@/family/week'

/** An amount in cents, without decimals when there is nothing to say: 5 €, 5,85 €. */
export const inEuros = (cents: number): string =>
  (cents / 100).toLocaleString('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  })

/** How long a price takes to earn, for a child who reaches all their goals: in days, then half weeks, then half months. */
export function inEffort(price: number, monthGoal: number): string {
  const months = price / monthGoal
  const days = Math.max(1, Math.round(months * 28))
  if (days < 7) return days === 1 ? '1 jour' : `${days} jours`
  const isLong = months >= 1
  const halves = Math.round((isLong ? months : months * 4) * 2)
  const whole = Math.floor(halves / 2)
  const half = halves % 2 === 1
  if (isLong) return `${whole} mois${half ? ' et demi' : ''}`
  return `${whole} semaine${whole > 1 ? 's' : ''}${half ? ' et demie' : ''}`
}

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

/** How long the goals of this week still count: they start again on Monday. */
export function inThisWeek(day: Day): string {
  const left = 7 - weekdayOf(day)
  if (left === 1) return "C'est le dernier jour : demain, on recommence !"
  return `Tu as jusqu'à dimanche soir : encore ${left} jours avec aujourd'hui.`
}

/** How long to wait, in words. */
export function inMonths(count: number): string {
  if (count > 60) return 'plus de 5 ans'
  return count === 1 ? '1 mois' : `${count} mois`
}
