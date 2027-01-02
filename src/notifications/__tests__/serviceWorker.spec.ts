import { readFileSync } from 'node:fs'

import { beforeEach, expect, it } from 'vitest'

interface Shown {
  title: string
  body: string
  tag: string
  renotify: boolean
  data: { url: string }
}

let shown: Shown[]
let handlers: Record<string, (event: object) => void>
let windows: { focus: () => Promise<void>; navigate: (url: string) => void }[]
let opened: string[]

// The file is not part of the app: it runs in the service worker, which jsdom does not have
beforeEach(() => {
  shown = []
  handlers = {}
  windows = []
  opened = []
  const self = {
    registration: {
      getNotifications: async ({ tag }: { tag: string }) => shown.filter((one) => one.tag === tag),
      showNotification: async (title: string, options: Omit<Shown, 'title'>) => {
        // Like a phone: the same tag takes the place of the one before
        shown = [...shown.filter((one) => one.tag !== options.tag), { title, ...options }]
      },
    },
    clients: { matchAll: async () => windows, openWindow: async (url: string) => opened.push(url) },
    addEventListener: (name: string, act: (event: object) => void) => (handlers[name] = act),
  }
  new Function('self', readFileSync('public/push.js', 'utf8'))(self)
})

/** Sends an event, and waits for what the service worker makes of it. */
async function fire(name: string, event: object) {
  let done: Promise<unknown> | undefined
  handlers[name]!({ ...event, waitUntil: (work: Promise<unknown>) => (done = work) })
  await done
}
const push = (line: string, more = {}) =>
  fire('push', {
    data: {
      json: () => ({
        title: `Titre de ${line}`,
        body: `Détail de ${line}`,
        line,
        urgent: false,
        familyId: 'one',
        ...more,
      }),
    },
  })

it('says everything about a single thing', async () => {
  await push('Sacha : Mettre la table')
  expect(shown).toMatchObject([
    {
      title: 'Titre de Sacha : Mettre la table',
      body: 'Détail de Sacha : Mettre la table',
      data: { url: '/parent?famille=one' },
    },
  ])
})

it('fills one notification up without ringing again, except for a child who waits', async () => {
  await push('Sacha : Mettre la table')
  await push('Sacha : Faire son lit')
  expect(shown).toMatchObject([
    {
      title: "2 choses t'attendent",
      body: 'Sacha : Faire son lit\nSacha : Mettre la table',
      renotify: false,
    },
  ])
  await push('Lou demande : Choisir le film', { urgent: true })
  expect(shown).toMatchObject([{ title: "3 choses t'attendent", renotify: true }])
})

it('lists the last ones only', async () => {
  for (const n of [1, 2, 3, 4, 5, 6, 7]) await push(`Tâche ${n}`)
  expect(shown[0]?.title).toBe("7 choses t'attendent")
  expect(shown[0]?.body.split('\n')).toEqual([7, 6, 5, 4, 3].map((n) => `Tâche ${n}`))
})

it('keeps two families apart', async () => {
  await push('Sacha : Mettre la table')
  await push('Noé : Mettre la table', { familyId: 'two' })
  expect(shown.map(({ data }) => data.url)).toEqual(['/parent?famille=one', '/parent?famille=two'])
})

it('shows a test alone, and rings each time', async () => {
  await push('Sacha : Mettre la table')
  const test = { title: 'Ça marche !', body: 'Bravo', line: undefined, familyId: undefined }
  await push('', { ...test, urgent: true })
  await push('', { ...test, urgent: true })
  expect(shown).toHaveLength(2)
  expect(shown[1]).toMatchObject({
    title: 'Ça marche !',
    renotify: true,
    data: { url: '/notifications' },
  })
})

it('opens the page of the parents, in the app when it is there already', async () => {
  let isClosed = false
  const notification = { data: { url: '/parent?famille=one' }, close: () => (isClosed = true) }
  await fire('notificationclick', { notification })
  expect(opened).toEqual(['/parent?famille=one'])
  expect(isClosed).toBe(true)

  const went: string[] = []
  windows = [{ focus: async () => {}, navigate: (url) => went.push(url) }]
  await fire('notificationclick', { notification })
  expect(went).toEqual(['/parent?famille=one'])
  expect(opened).toHaveLength(1)
})
