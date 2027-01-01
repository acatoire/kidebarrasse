import { expect, it } from 'vitest'

import { browserOf, placeOf } from '../place'

const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Safari/604.1'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.0 Safari/605.1.15'

it('knows where the app runs', () => {
  const place = (userAgent: string, maxTouchPoints = 5, isInstalled = false) =>
    placeOf({ userAgent, maxTouchPoints, isInstalled })
  expect(place(`${ANDROID} Chrome/149.0.0.0 Mobile`)).toBe('android')
  expect(place(`${ANDROID} Chrome/149.0.0.0 Mobile`, 5, true)).toBe('installed')
  expect(place(IPHONE)).toBe('iphone')
  // An iPad
  expect(place(MAC)).toBe('iphone')
  expect(place(MAC, 0)).toBe('computer')
})

it('names the browser', () => {
  const chrome = `${ANDROID} Chrome/149.0.0.0 Mobile Safari/537.36`
  expect(browserOf(chrome, false)).toBe('Chrome')
  expect(browserOf(chrome, true)).toBe('Brave')
  expect(browserOf(`${ANDROID} SamsungBrowser/29.0 Chrome/136.0 Mobile`, false)).toBe(
    'Samsung Internet',
  )
  expect(browserOf(`${chrome} EdgA/149.0`, false)).toBe('Edge')
  expect(
    browserOf('Mozilla/5.0 (Android 14; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0', false),
  ).toBe('Firefox')
  expect(browserOf(IPHONE, false)).toBe('le navigateur')
})
