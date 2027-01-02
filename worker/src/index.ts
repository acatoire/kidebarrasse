import { buildPushHTTPRequest, type PushSubscription } from '@pushforge/builder'

import { list, read, Refused } from './firestore'
import { messageOf, PARTS, type Family, type Item, type Message, type Part } from './messages'

/** The part of Cloudflare's key-value store used here. */
export interface Store {
  get(key: string): Promise<string | null>
  put(key: string, value: string): Promise<void>
  delete(key: string): Promise<void>
}

export interface Env {
  /** The devices of each adult, by `devices:<uid>`. */
  DEVICES: Store
  VAPID_PRIVATE_KEY: string
  ALLOWED_ORIGINS: string
  FIREBASE_PROJECT: string
  ADMIN_CONTACT: string
}

/** The services of the browsers. Anything else could make the Worker call an address of someone's choice. */
const PUSH_SERVICES = [
  /^fcm\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /\.push\.apple\.com$/,
  /\.notify\.windows\.com$/,
]
const DEVICES_KEPT = 5
// The free plan of Cloudflare allows 50 calls per request: 4 to read, one for each adult, one for each device
const ADULTS_TOLD = 10
const DEVICES_REACHED = 35
/** Something is told right after it is written: what is old is not told again. */
const FRESH = 5 * 60_000
/** What a phone that was off still gets, in seconds: a chore of the evening can wait until the morning. */
const KEPT = 12 * 3600

const isId = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value)

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin') ?? ''
    if (!env.ALLOWED_ORIGINS.split(',').includes(origin)) return new Response(null, { status: 403 })
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, PUT, DELETE, POST',
      Vary: 'Origin',
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    const answer = (status: number, body?: unknown) =>
      body === undefined
        ? new Response(null, { status, headers })
        : Response.json(body, { status, headers })

    try {
      const route = `${request.method} ${new URL(request.url).pathname}`
      if (route === 'GET /key') return answer(200, { key: publicKey(env) })

      const token = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? ''
      const uid = uidOf(token)
      if (!uid) return answer(401)
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null

      if (route === 'PUT /device') {
        const device = toDevice(body)
        if (!device) return answer(400)
        // Only someone who is, or was, in a family has an account here
        if (!(await accountOf(env, uid, token))) return answer(403)
        const others = (await devicesOf(env, uid)).filter((d) => d.endpoint !== device.endpoint)
        await save(env, uid, [device, ...others].slice(0, DEVICES_KEPT))
        return answer(204)
      }
      if (route === 'DELETE /device') {
        await accountOf(env, uid, token)
        // Without an address: all of them, when someone deletes their account
        const left = body?.endpoint
          ? (await devicesOf(env, uid)).filter(({ endpoint }) => endpoint !== body.endpoint)
          : []
        await save(env, uid, left)
        return answer(204)
      }
      if (route === 'POST /waiting') return answer(200, { sent: await tell(env, uid, token, body) })
      if (route === 'POST /test') {
        await accountOf(env, uid, token)
        return answer(200, { sent: await test(env, uid, body?.endpoint) })
      }
      return answer(404)
    } catch (error) {
      if (error instanceof Refused) return answer(403)
      console.error(error)
      return answer(502)
    }
  },
}

/**
 * Whom the token says it belongs to. It is not checked here: each use reads something in Firestore with it, and Google
 * refuses a token that is forged, expired or made for another project.
 */
function uidOf(token: string): string | null {
  try {
    const { sub } = JSON.parse(atob(token.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/')))
    return isId(sub) ? sub : null
  } catch {
    return null
  }
}

/** Only this person may read their account: Firestore answers for the token. */
const accountOf = (env: Env, uid: string, token: string) =>
  read(env.FIREBASE_PROJECT, `users/${uid}`, token)

function toDevice(body: Record<string, unknown> | null): PushSubscription | null {
  const { endpoint, keys } = (body ?? {}) as Partial<PushSubscription>
  if (typeof endpoint !== 'string' || endpoint.length > 1000) return null
  if (typeof keys?.p256dh !== 'string' || typeof keys.auth !== 'string') return null
  if (keys.p256dh.length > 200 || keys.auth.length > 100) return null
  const url = URL.canParse(endpoint) ? new URL(endpoint) : null
  if (url?.protocol !== 'https:' || !PUSH_SERVICES.some((host) => host.test(url.hostname))) {
    return null
  }
  return { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } }
}

async function devicesOf(env: Env, uid: string): Promise<PushSubscription[]> {
  return JSON.parse((await env.DEVICES.get(`devices:${uid}`)) ?? '[]') as PushSubscription[]
}

const save = (env: Env, uid: string, devices: PushSubscription[]) =>
  devices.length > 0
    ? env.DEVICES.put(`devices:${uid}`, JSON.stringify(devices))
    : env.DEVICES.delete(`devices:${uid}`)

/**
 * Tells the adults of a family that something waits for them, except the one who asks: it happens on their own phone. It
 * believes what is stored, not the call, and reads it with the rights of who asks: someone of this family, or refused.
 */
async function tell(env: Env, uid: string, token: string, body: Record<string, unknown> | null) {
  const { familyId, part, id } = body ?? {}
  if (!isId(familyId) || !isId(id) || !PARTS.includes(part as Part)) throw new Refused()

  const project = env.FIREBASE_PROJECT
  const at = `families/${familyId}`
  const [family, item, adults] = await Promise.all([
    read<Family>(project, at, token),
    read<Item>(project, `${at}/${part}/${id}`, token),
    list<{ firstName: string }>(project, `${at}/adults`, token, ADULTS_TOLD),
  ])
  if (!family || !item) throw new Refused()
  if (Date.now() - item.updatedAt.getTime() > FRESH) return 0

  const { choreId } = item.data
  const chore = choreId
    ? await read<{ name: string }>(project, `${at}/chores/${encodeURIComponent(choreId)}`, token)
    : null
  const message = messageOf(part as Part, item.data, {
    family: family.data,
    chore: chore?.data.name,
    adults: adults.map((adult) => ({ id: adult.id, firstName: adult.data.firstName })),
  })
  if (!message) return 0

  const others = adults.filter((adult) => adult.id !== uid)
  const targets = await Promise.all(
    others.map(async (adult) =>
      (await devicesOf(env, adult.id)).map((device) => ({ adultId: adult.id, device })),
    ),
  )
  const results = await Promise.all(
    targets
      .flat()
      .slice(0, DEVICES_REACHED)
      .map(({ adultId, device }) =>
        send(env, adultId, device, { ...message, familyId }).catch((error: unknown) => {
          console.error(error)
          return false
        }),
      ),
  )
  return results.filter(Boolean).length
}

/** Sends someone a message to the device they hold, to hear whether it rings. Never to the device of someone else. */
async function test(env: Env, uid: string, endpoint: unknown): Promise<number> {
  const device = (await devicesOf(env, uid)).find((one) => one.endpoint === endpoint)
  if (!device) return 0
  const body = 'Kidébarrasse peut te prévenir sur cet appareil.'
  return Number(await send(env, uid, device, { title: 'Ça marche !', body, urgent: true }))
}

/** What public/push.js shows. A test has no line to add to what waits, and is about no family. */
type Payload = (Message & { familyId: string }) | Pick<Message, 'title' | 'body' | 'urgent'>

/** Encrypted for this device: the service of the browser carries it without reading it. */
async function send(
  env: Env,
  adultId: string,
  device: PushSubscription,
  payload: Payload,
): Promise<boolean> {
  const { endpoint, headers, body } = await buildPushHTTPRequest({
    privateJWK: env.VAPID_PRIVATE_KEY,
    subscription: device,
    message: {
      payload: { ...payload },
      adminContact: env.ADMIN_CONTACT,
      options: { ttl: KEPT, urgency: 'high' },
    },
  })
  const answer = await fetch(endpoint, { method: 'POST', headers, body })
  // The browser was removed, or the person took the permission back
  if (answer.status === 404 || answer.status === 410) {
    const left = (await devicesOf(env, adultId)).filter((d) => d.endpoint !== device.endpoint)
    await save(env, adultId, left)
  }
  return answer.ok
}

/** What browsers ask to know who sends: the point of the key, without its secret part. */
function publicKey(env: Env): string {
  const { x, y } = JSON.parse(env.VAPID_PRIVATE_KEY) as { x: string; y: string }
  const bytes = (text: string) => atob(text.replace(/-/g, '+').replace(/_/g, '/'))
  return btoa(`\u0004${bytes(x)}${bytes(y)}`)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}
