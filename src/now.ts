import { onScopeDispose, shallowRef } from 'vue'

/** The time, often enough for a timer in minutes. */
export function useNow() {
  const now = shallowRef(new Date())
  const timer = setInterval(() => (now.value = new Date()), 5000)
  onScopeDispose(() => clearInterval(timer))
  return now
}

const SIGNS_OF_LIFE = ['pointerdown', 'keydown', 'scroll'] as const

/** Does something once nobody touched the screen for a while. */
export function useIdle(seconds: number, act: () => void): void {
  let timer: ReturnType<typeof setTimeout>
  const wait = () => {
    clearTimeout(timer)
    timer = setTimeout(act, seconds * 1000)
  }
  wait()
  for (const sign of SIGNS_OF_LIFE) window.addEventListener(sign, wait, { passive: true })
  onScopeDispose(() => {
    clearTimeout(timer)
    for (const sign of SIGNS_OF_LIFE) window.removeEventListener(sign, wait)
  })
}

/** Does something when this page shows, then each time one comes back to it from another app. */
export function useSeen(act: () => void): void {
  const look = () => {
    if (document.visibilityState === 'visible') act()
  }
  look()
  document.addEventListener('visibilitychange', look)
  onScopeDispose(() => document.removeEventListener('visibilitychange', look))
}

/** By day, between these two hours. At night, a screen in the living room may sleep. */
const DAY = [7, 21] as const

/** Keeps the screen on while this page shows, by day. Not every browser can: then it sleeps as usual. */
export function useAwake(): void {
  let lock: WakeLockSentinel | null = null
  async function check() {
    const hour = new Date().getHours()
    const isWanted = document.visibilityState === 'visible' && hour >= DAY[0] && hour < DAY[1]
    if (!isWanted) {
      await lock?.release()
      lock = null
    } else if (!lock || lock.released) {
      // The browser may refuse, when the battery is low for instance
      lock = (await navigator.wakeLock?.request('screen').catch(() => null)) ?? null
    }
  }
  void check()
  const timer = setInterval(() => void check(), 60_000)
  // Leaving the page lets go of the screen: it has to be asked again
  const onChange = () => void check()
  document.addEventListener('visibilitychange', onChange)
  onScopeDispose(() => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onChange)
    void lock?.release()
  })
}
