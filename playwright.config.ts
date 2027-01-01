import { defineConfig, devices } from '@playwright/test'

// Run through `npm run test:e2e`, which starts the Firebase emulators and picks the port
const port = Number(process.env.E2E_PORT)
/** Nobody answers there: a test that needs the Worker of the notifications plays it. */
export const WORKER = 'https://push.test'

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: true,
  // Each test has its own accounts
  fullyParallel: true,
  workers: 3,
  reporter: 'list',
  timeout: 45_000,
  use: {
    ...devices['Pixel 7'],
    baseURL: `http://localhost:${port}`,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    actionTimeout: 8_000,
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `npx vite --port ${port} --strictPort`,
    port,
    env: { VITE_PUSH_URL: WORKER },
  },
})
