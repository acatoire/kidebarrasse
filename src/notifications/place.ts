/** Where the app runs, for the help: each has its own way to allow the notifications. */
export type Place = 'android' | 'installed' | 'iphone' | 'computer'

interface Device {
  userAgent: string
  /** An iPad says that it is a Mac, but one can touch it. */
  maxTouchPoints: number
  /** Opened from its icon on the home screen, without the bar of a browser. */
  isInstalled: boolean
}

export function placeOf({ userAgent, maxTouchPoints, isInstalled }: Device): Place {
  if (/iPhone|iPad/.test(userAgent)) return 'iphone'
  if (/Macintosh/.test(userAgent) && maxTouchPoints > 1) return 'iphone'
  if (/Android/.test(userAgent)) return isInstalled ? 'installed' : 'android'
  return 'computer'
}

/** The name of the browser, as the phone lists it. Most of them also say that they are Chrome. */
export function browserOf(userAgent: string, isBrave: boolean): string {
  if (isBrave) return 'Brave'
  const names = { SamsungBrowser: 'Samsung Internet', 'Edg(A|iOS)?': 'Edge', OPR: 'Opera' }
  const found = Object.entries(names).find(([sign]) => new RegExp(`${sign}/`).test(userAgent))
  if (found) return found[1]
  if (/Firefox\//.test(userAgent)) return 'Firefox'
  return /Chrome\//.test(userAgent) ? 'Chrome' : 'le navigateur'
}
