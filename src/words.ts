/** An amount in cents, without decimals when there is nothing to say: 5 €, 5,85 €. */
export const inEuros = (cents: number): string =>
  (cents / 100).toLocaleString('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  })

/** 1re, 2e, 3e. */
export const rank = (n: number): string => (n === 1 ? '1re' : `${n}e`)
