// Added to the service worker (vite.config.ts): shows the notifications sent by worker/, even with the app closed.

/** How many things a notification lists. */
const LISTED = 5

// One notification for each family, that fills up: a child who did five chores must not make a phone ring five times.
// It rings again only for a child who waits for an answer. A test is about no family, and stands alone.
async function show({ title, body, line, urgent, familyId }) {
  const tag = familyId ? `family-${familyId}` : 'test'
  const [open] = familyId ? await self.registration.getNotifications({ tag }) : []
  const lines = [line, ...(open?.data.lines ?? [])]
  const isAlone = lines.length === 1
  await self.registration.showNotification(isAlone ? title : `${lines.length} choses t'attendent`, {
    body: isAlone ? body : lines.slice(0, LISTED).join('\n'),
    tag,
    renotify: urgent,
    data: { lines, url: familyId ? `/parent?famille=${familyId}` : '/notifications' },
    icon: '/icon-192.png',
  })
}

async function open(url) {
  const [page] = await self.clients.matchAll({ type: 'window' })
  if (!page) return self.clients.openWindow(url)
  await page.focus()
  return page.navigate(url)
}

self.addEventListener('push', (event) => event.waitUntil(show(event.data.json())))

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(open(event.notification.data.url))
})
