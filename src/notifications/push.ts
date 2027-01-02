import { onScopeDispose, ref } from 'vue'

import { useSeen } from '@/now'

/** Without the address of its Worker, this version of the app has no notifications. */
export const hasPush = Boolean(import.meta.env.VITE_PUSH_URL)

/**
 * What this device can do: `install` for an iPhone, where the app has to be on the home screen first; `refused` when the
 * person said no to the browser, which only their settings can change.
 */
export type State = 'unknown' | 'unsupported' | 'install' | 'refused' | 'off' | 'on'

export const pushState = ref<State>('unknown')

/** Loaded only when needed: Firebase comes with it. */
async function call(method: string, path: string, body?: object): Promise<Response> {
  return (await import('@/live/worker')).callWorker(method, path, body)
}

const registration = async () => navigator.serviceWorker?.getRegistration()

/** Looks at what this device allows, and whether it is turned on. */
export async function readPushState(): Promise<void> {
  pushState.value = await currentState()
}

/** Keeps it up to date while a page shows it: one may change it in the settings, then come back. */
export function usePushState(): void {
  useSeen(() => void readPushState())
  let status: PermissionStatus | undefined
  navigator.permissions?.query({ name: 'notifications' }).then(
    (found) => {
      status = found
      status.onchange = () => void readPushState()
    },
    () => {},
  )
  onScopeDispose(() => {
    if (status) status.onchange = null
  })
}

async function currentState(): Promise<State> {
  if (!hasPush || !('serviceWorker' in navigator)) return 'unsupported'
  if (!('PushManager' in window) || !('Notification' in window)) {
    return /iPhone|iPad/.test(navigator.userAgent) ? 'install' : 'unsupported'
  }
  if (Notification.permission === 'denied') return 'refused'
  const found = await registration()
  if (!found) return 'unsupported'
  return (await found.pushManager.getSubscription()) ? 'on' : 'off'
}

/**
 * Call it straight from a click: the browser asks the person, and only then. False when it was not allowed: the person said
 * no, or the phone keeps the browser from asking.
 */
export async function turnOn(): Promise<boolean> {
  if ((await Notification.requestPermission()) !== 'granted') {
    await readPushState()
    return false
  }
  const { key } = (await (await call('GET', '/key')).json()) as { key: string }
  const { pushManager } = await navigator.serviceWorker.ready
  const subscription = await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  })
  try {
    await call('PUT', '/device', subscription.toJSON())
  } catch (error) {
    // Nobody would write to it: better off than wrongly on
    await subscription.unsubscribe()
    throw error
  } finally {
    await readPushState()
  }
  return true
}

/** Sends a real notification to this device, all the way through the Worker and the service of the browser. */
export async function tryOut(): Promise<void> {
  const subscription = await (await registration())?.pushManager.getSubscription()
  if (!subscription) throw new Error('This device is not turned on')
  const send = async () => {
    const answer = await call('POST', '/test', { endpoint: subscription.endpoint })
    return ((await answer.json()) as { sent: number }).sent > 0
  }
  if (await send()) return
  // The Worker no longer knows this device: it gets its address again
  await call('PUT', '/device', subscription.toJSON())
  if (!(await send())) throw new Error('The test was not sent')
}

/** For this device; for all those of the person when they delete their account. */
export async function turnOff({ everywhere = false } = {}): Promise<void> {
  if (!hasPush) return
  const subscription = await (await registration())?.pushManager?.getSubscription()
  // First: whatever the Worker answers, nothing reaches this device any more
  await subscription?.unsubscribe()
  await readPushState()
  if (everywhere) await call('DELETE', '/device')
  else if (subscription) await call('DELETE', '/device', { endpoint: subscription.endpoint })
}

/**
 * Asks the Worker to tell the other adults that something waits for them. Nothing depends on it: it is on their page too.
 */
export async function tellAdults(
  familyId: string,
  part: 'reports' | 'requests' | 'pot',
  id: string,
): Promise<void> {
  if (!hasPush) return
  try {
    await call('POST', '/waiting', { familyId, part, id })
  } catch (error) {
    console.warn('The adults were not notified', error)
  }
}

/** Takes away what this device shows about a family: its adult is looking at it. */
export async function clearNotifications(familyId: string): Promise<void> {
  const shown = await (await registration())?.getNotifications?.({ tag: `family-${familyId}` })
  for (const notification of shown ?? []) notification.close()
}
