import { defineConfig } from 'vitest/config'

// Run by `npm run test:rules`, inside the emulator
export default defineConfig({ test: { include: ['tests/rules/*.spec.ts'], testTimeout: 20_000 } })
