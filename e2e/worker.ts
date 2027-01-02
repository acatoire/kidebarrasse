import type { Page } from '@playwright/test'

import { WORKER } from '../playwright.config'
import worker, { type Env } from '../worker/src/index'

const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/phone'

const keyPair = (name: string, uses: KeyUsage[]) =>
  crypto.subtle.generateKey({ name, namedCurve: 'P-256' }, true, uses) as Promise<CryptoKeyPair>
const toText = (bytes: ArrayBuffer | Uint8Array) =>
  Buffer.from(bytes as ArrayBuffer).toString('base64url')

/**
 * The real Worker of the notifications, reading the emulator with the real firestore.rules. Only what belongs to the
 * browsers is played: the address of a phone, and the service that carries the messages to it.
 */
export async function startWorker(origin: string) {
  const store = new Map<string, string>()
  let sent = 0
  const signing = await keyPair('ECDSA', ['sign', 'verify'])
  const env: Env = {
    DEVICES: {
      get: async (key) => store.get(key) ?? null,
      put: async (key, value) => void store.set(key, value),
      delete: async (key) => void store.delete(key),
    },
    VAPID_PRIVATE_KEY: JSON.stringify(await crypto.subtle.exportKey('jwk', signing.privateKey)),
    ALLOWED_ORIGINS: origin,
    FIREBASE_PROJECT: 'demo-kidebarrasse',
    ADMIN_CONTACT: 'https://example.org/contact',
  }

  const { fetch } = globalThis
  const emulator = `http://127.0.0.1:${process.env.VITE_FIRESTORE_EMULATOR_PORT}`
  globalThis.fetch = async (url, init) => {
    if (url !== ENDPOINT) {
      return fetch(String(url).replace('https://firestore.googleapis.com', emulator), init)
    }
    sent++
    return new Response(null, { status: 201 })
  }

  return {
    /** How many messages reached the phone. */
    sent: () => sent,
    /** How many people have a device that is told. */
    known: () => store.size,
    stop: () => void (globalThis.fetch = fetch),

    /** Lets a page reach the Worker. */
    serve: (page: Page) =>
      page.route(`${WORKER}/**`, async (route) => {
        const request = route.request()
        const answer = await worker.fetch(
          new Request(request.url(), {
            method: request.method(),
            headers: await request.allHeaders(),
            body: request.postData(),
          }),
          env,
        )
        await route.fulfill({
          status: answer.status,
          headers: Object.fromEntries(answer.headers),
          body: await answer.text(),
        })
      }),
  }
}

/**
 * Gives a page what a phone has, and a browser driven by a test does not: a way to receive messages. It refuses them while
 * `test:refused` is in its storage, and does not even ask while `test:silent` is.
 */
export async function bePhone(page: Page): Promise<void> {
  const receiving = await keyPair('ECDH', ['deriveBits'])
  const keys = {
    p256dh: toText(await crypto.subtle.exportKey('raw', receiving.publicKey)),
    auth: toText(crypto.getRandomValues(new Uint8Array(16))),
  }
  await page.addInitScript(
    (device) => {
      const IS_ON = 'test:subscribed'
      const subscription = {
        endpoint: device.endpoint,
        toJSON: () => device,
        unsubscribe: async () => localStorage.removeItem(IS_ON),
      }
      const pushManager = {
        getSubscription: async () => (localStorage.getItem(IS_ON) ? subscription : null),
        subscribe: async () => {
          localStorage.setItem(IS_ON, 'true')
          return subscription
        },
      }
      const registration = { pushManager, getNotifications: async () => [] }
      Object.defineProperty(navigator, 'serviceWorker', {
        value: {
          getRegistration: async () => registration,
          ready: Promise.resolve(registration),
        },
      })
      Object.defineProperty(Notification, 'permission', {
        get: () => (localStorage.getItem('test:refused') ? 'denied' : 'default'),
      })
      Notification.requestPermission = async () =>
        localStorage.getItem('test:silent') ? 'default' : 'granted'
    },
    { endpoint: ENDPOINT, keys },
  )
}
