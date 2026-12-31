import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, expect, it, vi } from 'vitest'
import { h, Suspense, type Component } from 'vue'

// Each test gets a new family: it lives as long as the module
beforeEach(() => vi.resetModules())

async function open() {
  const { startDemo } = await import('@/session')
  await startDemo()
  const [{ default: ParentView }, { default: DashboardView }] = await Promise.all([
    import('../ParentView.vue'),
    import('../DashboardView.vue'),
  ])
  // Both wait for the family before they show anything
  const show = (view: Component) =>
    mount({ render: () => h(Suspense, null, { default: () => h(view) }) })
  const screens = { parent: show(ParentView), dashboard: show(DashboardView) }
  await flushPromises()
  return screens
}

type Screen = Awaited<ReturnType<typeof open>>['dashboard']
const goBilles = (dashboard: Screen, name: string) =>
  Number(dashboard.get(`section[aria-label="${name}"] .flask strong`).text())

it('credits an extra on the shared screen as soon as a parent says yes', async () => {
  const { parent, dashboard } = await open()
  expect(goBilles(dashboard, 'Sacha')).toBe(34)
  await parent.get('[aria-label^="Oui : Sacha"]').trigger('click')
  await vi.waitFor(() => expect(goBilles(dashboard, 'Sacha')).toBe(39))
  expect(parent.get('h1').text()).toBe('2 réponses à donner')
})

it('gives back what was set aside when a parent says no', async () => {
  const { parent, dashboard } = await open()
  expect(goBilles(dashboard, 'Noé')).toBe(21)
  await parent.get('[aria-label^="Non : Noé"]').trigger('click')
  await vi.waitFor(() => expect(goBilles(dashboard, 'Noé')).toBe(29))
})

it('answers everything at once', async () => {
  const { parent } = await open()
  await parent.get('.button.dark').trigger('click')
  await vi.waitFor(() => expect(parent.get('h1').text()).toBe('Tout est à jour'))
})

it('ticks a chore in two taps, and the fifth time gives the full bonus', async () => {
  const { parent, dashboard } = await open()
  const button = (text: string) => parent.findAll('button').find((one) => one.text() === text)!
  await button('Sacha').trigger('click')
  await button('Mettre la table').trigger('click')
  await vi.waitFor(() => expect(goBilles(dashboard, 'Sacha')).toBe(40))
  expect(parent.get('[aria-live]').text()).toBe('Mettre la table : noté pour Sacha.')
})

it('offers only the chores of the child', async () => {
  const { parent } = await open()
  expect(parent.get('.chores').text()).not.toContain('Arroser les plantes')
  await parent.findAll('.children button').at(-1)!.trigger('click')
  expect(parent.get('.chores').text()).toContain('Arroser les plantes')
})
