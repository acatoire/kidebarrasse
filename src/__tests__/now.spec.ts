import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { useAwake } from '../now'

const release = vi.fn<() => Promise<void>>(async () => {})
const request = vi.fn<() => Promise<unknown>>(async () => ({ released: false, release }))
const page = {
  setup: useAwake,
  template: '<p></p>',
  render: () => null,
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
  vi.stubGlobal('navigator', { wakeLock: { request } })
})
afterEach(() => vi.useRealTimers())

it('keeps the screen on by day, and lets it sleep at night', async () => {
  vi.setSystemTime(new Date(2027, 0, 6, 20, 58))
  const shown = mount(page)
  await vi.advanceTimersByTimeAsync(60_000)
  expect(request).toHaveBeenCalledTimes(1)
  expect(release).not.toHaveBeenCalled()
  // Nine in the evening
  await vi.advanceTimersByTimeAsync(120_000)
  expect(release).toHaveBeenCalledTimes(1)
  // Seven in the morning
  await vi.advanceTimersByTimeAsync(10 * 3600_000)
  expect(request).toHaveBeenCalledTimes(2)
  shown.unmount()
  expect(release).toHaveBeenCalledTimes(2)
})

it('does without, when the browser refuses or cannot', async () => {
  vi.setSystemTime(new Date(2027, 0, 6, 10))
  request.mockRejectedValueOnce(new Error('NotAllowedError'))
  mount(page).unmount()
  vi.stubGlobal('navigator', {})
  mount(page).unmount()
  await vi.advanceTimersByTimeAsync(0)
  expect(release).not.toHaveBeenCalled()
})
