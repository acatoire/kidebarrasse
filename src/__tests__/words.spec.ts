import { expect, it } from 'vitest'

import { inEffort, inThisWeek } from '../words'

it('says how long a price takes to earn', () => {
  const words = (...prices: number[]) => prices.map((price) => inEffort(price, 40))
  expect(words(1, 2, 5, 8)).toEqual(['1 jour', '1 jour', '4 jours', '6 jours'])
  expect(words(10, 15, 20)).toEqual(['1 semaine', '1 semaine et demie', '2 semaines'])
  expect(words(40, 60, 80, 120)).toEqual(['1 mois', '1 mois et demi', '2 mois', '3 mois'])
})

it('says until when the goals of the week count', () => {
  expect(inThisWeek('2026-12-28')).toContain('encore 7 jours')
  expect(inThisWeek('2027-01-02')).toContain('encore 2 jours')
  expect(inThisWeek('2027-01-03')).toContain("C'est le dernier jour")
})
