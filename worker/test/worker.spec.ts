// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

import worker, { type Env } from '../src/index'
import { messageOf, type Item, type Part } from '../src/messages'

const family = {
  currency: 'goBilles',
  children: [
    { id: 'sacha', firstName: 'Sacha' },
    { id: 'lou', firstName: 'Lou' },
  ],
}
const report = { childId: 'sacha', choreId: 'table', day: '2027-01-01', status: 'waiting' }
const film = {
  childId: 'lou',
  rewardId: 'film',
  name: 'Choisir le film',
  price: 5,
  minutes: null,
  day: '2027-01-01',
  status: 'waiting',
  endsAt: null,
}
const sale = { kind: 'sale', name: 'Trottinette', childId: 'lou', amount: 0, status: 'proposed' }
const swear = { ...sale, kind: 'swear', name: 'Gros mot' }

describe('what the adults are told', () => {
  const adults = [{ id: 'alix', firstName: 'Alix' }]
  const tell = (part: Part, item: Item, chore = 'Mettre la table') =>
    messageOf(part, item, { family, chore, adults })

  it('names the child and what they did or ask for', () => {
    expect(tell('reports', report)).toEqual({
      title: 'Sacha a fini une tâche',
      body: 'Mettre la table',
      line: 'Sacha : Mettre la table',
      urgent: false,
    })
    expect(tell('requests', film)).toEqual({
      title: 'Lou demande une récompense',
      body: 'Choisir le film, pour 5 goBilles',
      line: 'Lou demande : Choisir le film',
      urgent: true,
    })
  })

  it('tells what goes in the family pot', () => {
    expect(tell('pot', sale)?.title).toBe('Lou propose un objet à vendre')
    expect(tell('pot', { ...sale, childId: null })?.title).toBe('Un objet à vendre')
    expect(tell('pot', { ...swear, adultId: 'alix' })?.body).toBe('Alix, à confirmer')
    expect(tell('pot', { ...swear, guest: 'Tata Julie' })?.line).toBe('Gros mot : Tata Julie')
  })

  it('says nothing of what no longer waits, or of a child who left', () => {
    expect(tell('reports', { ...report, status: 'confirmed' })).toBeUndefined()
    expect(tell('requests', { ...film, status: 'refused' })).toBeUndefined()
    expect(tell('pot', { ...sale, status: 'done' })).toBeUndefined()
    expect(tell('reports', { ...report, childId: 'noe' })).toBeUndefined()
  })
})

describe('the Worker', () => {
  const store = new Map<string, string>()
  let env: Env
  let device: { endpoint: string; keys: { p256dh: string; auth: string } }
  /** What Firestore holds, by path. */
  let documents: Record<string, { name: string; fields: object; updateTime: string }>
  /** Who belongs to the family. The real rules are tried in e2e/. */
  let members: string[]
  let pushed: string[]
  let pushAnswer: number

  const base64url = (bytes: ArrayBuffer | Uint8Array) =>
    Buffer.from(bytes as ArrayBuffer).toString('base64url')
  const tokenOf = (uid: string) => `x.${base64url(Buffer.from(JSON.stringify({ sub: uid })))}.x`
  const toValue = (value: unknown): object => {
    if (value === null) return { nullValue: null }
    if (typeof value === 'string') return { stringValue: value }
    if (typeof value === 'number') return { integerValue: String(value) }
    if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } }
    return { mapValue: { fields: toFields(value as object) } }
  }
  const toFields = (data: object) =>
    Object.fromEntries(Object.entries(data).map(([name, value]) => [name, toValue(value)]))
  const put = (path: string, data: object, updateTime = new Date().toISOString()) =>
    (documents[path] = { name: `projects/x/documents/${path}`, fields: toFields(data), updateTime })

  function firestore(path: string, uid: string): Response {
    const isTheirs = path.startsWith('users/') ? path === `users/${uid}` : members.includes(uid)
    if (!isTheirs) return new Response(null, { status: 403 })
    if (path.endsWith('/adults')) {
      const found = Object.entries(documents).filter(([name]) => name.startsWith(`${path}/`))
      return Response.json({ documents: found.map(([, document]) => document) })
    }
    const document = documents[path]
    return document ? Response.json(document) : new Response(null, { status: 404 })
  }

  const call = (
    method: string,
    path: string,
    uid?: string,
    body?: object,
    origin = 'https://app',
  ) =>
    worker.fetch(
      new Request(`https://worker${path}`, {
        method,
        headers: { Origin: origin, ...(uid && { Authorization: `Bearer ${tokenOf(uid)}` }) },
        ...(body && { body: JSON.stringify(body) }),
      }),
      env,
    )
  const tell = async (uid: string, more = {}) => {
    const body = { familyId: 'one', part: 'reports', id: 'r1', ...more }
    const answer = await call('POST', '/waiting', uid, body)
    return answer.ok ? ((await answer.json()) as { sent: number }).sent : answer.status
  }

  beforeEach(async () => {
    store.clear()
    pushed = []
    pushAnswer = 201
    documents = {}
    members = ['alix', 'billie', 'tablet']
    const algorithm = { name: 'ECDSA', namedCurve: 'P-256' }
    const signing = await crypto.subtle.generateKey(algorithm, true, ['sign', 'verify'])
    const browser = await crypto.subtle.generateKey({ ...algorithm, name: 'ECDH' }, true, [
      'deriveBits',
    ])
    env = {
      DEVICES: {
        get: async (key) => store.get(key) ?? null,
        put: async (key, value) => void store.set(key, value),
        delete: async (key) => void store.delete(key),
      },
      VAPID_PRIVATE_KEY: JSON.stringify(await crypto.subtle.exportKey('jwk', signing.privateKey)),
      ALLOWED_ORIGINS: 'https://app',
      FIREBASE_PROJECT: 'demo',
      ADMIN_CONTACT: 'https://app/contact',
    }
    device = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/alix',
      keys: {
        p256dh: base64url(await crypto.subtle.exportKey('raw', browser.publicKey)),
        auth: base64url(crypto.getRandomValues(new Uint8Array(16))),
      },
    }
    put('users/alix', { familyIds: ['one'] })
    put('users/billie', { familyIds: ['one'] })
    put('families/one', family)
    put('families/one/adults/alix', { firstName: 'Alix', invite: null })
    put('families/one/adults/billie', { firstName: 'Billie', invite: 'x' })
    put('families/one/chores/table', { name: 'Mettre la table' })
    put('families/one/reports/r1', report)
    put('families/one/requests/q1', film)
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      if (!url.startsWith('https://firestore.googleapis.com/')) {
        pushed.push(url)
        return new Response(null, { status: pushAnswer })
      }
      const token = new Headers(init.headers).get('Authorization')!.split('.')[1]!
      const { sub } = JSON.parse(Buffer.from(token, 'base64url').toString()) as { sub: string }
      return firestore(url.split('/documents/')[1]!.split('?')[0]!, sub)
    })
  })

  it('answers the app only', async () => {
    expect((await call('GET', '/key', undefined, undefined, 'https://elsewhere')).status).toBe(403)
    const { key } = (await (await call('GET', '/key')).json()) as { key: string }
    expect(Buffer.from(key, 'base64url')).toHaveLength(65)
  })

  it('keeps a device for an adult who has an account', async () => {
    expect((await call('PUT', '/device', undefined, device)).status).toBe(401)
    expect((await call('PUT', '/device', 'tablet', device)).status).toBe(403)
    expect((await call('PUT', '/device', 'alix', device)).status).toBe(204)
    expect([...store.keys()]).toEqual(['devices:alix'])
  })

  it('refuses an address that is not a push service', async () => {
    for (const endpoint of ['https://example.org/x', 'http://fcm.googleapis.com/x', 'nothing']) {
      expect((await call('PUT', '/device', 'alix', { ...device, endpoint })).status).toBe(400)
    }
  })

  it('tells every adult but the one who asks', async () => {
    const other = { ...device, endpoint: 'https://fcm.googleapis.com/fcm/send/billie' }
    await call('PUT', '/device', 'alix', device)
    await call('PUT', '/device', 'billie', other)
    expect(await tell('tablet')).toBe(2)
    // All at once: whichever comes first
    expect(pushed.sort()).toEqual([device.endpoint, other.endpoint])
    pushed = []
    expect(await tell('alix', { part: 'requests', id: 'q1' })).toBe(1)
    expect(pushed).toEqual([other.endpoint])
  })

  it('sends a test to the device one holds, and to no other', async () => {
    const other = { ...device, endpoint: 'https://fcm.googleapis.com/fcm/send/billie' }
    await call('PUT', '/device', 'alix', device)
    await call('PUT', '/device', 'billie', other)
    const test = async (uid: string, endpoint?: string) =>
      (await call('POST', '/test', uid, { endpoint })).json()
    expect(await test('alix', device.endpoint)).toEqual({ sent: 1 })
    expect(await test('alix', other.endpoint)).toEqual({ sent: 0 })
    expect(await test('alix')).toEqual({ sent: 0 })
    expect(pushed).toEqual([device.endpoint])
  })

  it('serves the family only, about what is there', async () => {
    await call('PUT', '/device', 'alix', device)
    expect(await tell('eve')).toBe(403)
    expect(await tell('tablet', { id: 'unknown' })).toBe(403)
    expect(await tell('tablet', { part: 'totals' })).toBe(403)
    expect(await tell('tablet', { id: '../../two/reports/r1' })).toBe(403)
    expect(pushed).toEqual([])
  })

  it('stays silent about what was answered, or is old', async () => {
    await call('PUT', '/device', 'alix', device)
    put('families/one/reports/r1', { ...report, status: 'confirmed' })
    expect(await tell('tablet')).toBe(0)
    put('families/one/reports/r1', report, new Date(Date.now() - 600_000).toISOString())
    expect(await tell('tablet')).toBe(0)
    expect(pushed).toEqual([])
  })

  it('forgets a device that is gone, one that is turned off, and all of someone who leaves', async () => {
    await call('PUT', '/device', 'alix', device)
    pushAnswer = 410
    expect(await tell('tablet')).toBe(0)
    expect(store.size).toBe(0)

    await call('PUT', '/device', 'alix', device)
    await call('DELETE', '/device', 'alix', { endpoint: 'another' })
    expect(store.size).toBe(1)
    await call('DELETE', '/device', 'alix', { endpoint: device.endpoint })
    expect(store.size).toBe(0)

    await call('PUT', '/device', 'alix', device)
    await call('DELETE', '/device', 'alix')
    expect(store.size).toBe(0)
  })
})
