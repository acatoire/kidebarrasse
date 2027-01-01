import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'

import App from '../App.vue'
import router from '../router'
import { leaveDemo, startDemo } from '../session'

// Not in jsdom
vi.stubGlobal('scrollTo', () => {})

it('opens on the home page', async () => {
  await router.push('/')
  const app = mount(App, { global: { plugins: [router] } })
  expect(app.get('h1').text()).toBe('Kidébarrasse')
})

it('opens the made-up family, and leaves its page when it goes away', async () => {
  await router.push('/tableau-de-bord')
  expect(router.currentRoute.value.name).toBe('home')
  const app = mount(App, { global: { plugins: [router] } })
  await startDemo()
  await vi.waitFor(() => expect(app.get('h1').text()).toBe('3 réponses à donner'))
  expect(document.title).toBe('Parent · Kidébarrasse')
  expect(app.get('.unseen').text()).toBe('Parent')
  await leaveDemo()
  await vi.waitFor(() => expect(app.get('h1').text()).toBe('Kidébarrasse'))
  expect(router.currentRoute.value.name).toBe('home')
})

it('opens the made-up family from its link', async () => {
  await router.push('/essai')
  await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('parent'))
  await leaveDemo()
  await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('home'))
})

it('sends an unknown address to the home page', async () => {
  await router.push('/nulle-part')
  expect(router.currentRoute.value.name).toBe('home')
})
