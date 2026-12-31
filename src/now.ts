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
