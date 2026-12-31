import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'

import App from '../App.vue'
import router from '../router'

it('opens on the home page', async () => {
  await router.push('/')
  const app = mount(App, { global: { plugins: [router] } })
  expect(app.get('h1').text()).toBe('Kidébarrasse')
})

it('sends an unknown address to the home page', async () => {
  await router.push('/nulle-part')
  expect(router.currentRoute.value.name).toBe('home')
})
