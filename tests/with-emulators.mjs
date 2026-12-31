// Runs a command with the Firebase emulators, which need Java:
//   node tests/with-emulators.mjs <auth,firestore> <command>
// They listen on free ports, since the CI runs on the same Mac as local work.
import { spawnSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'

const [only, command] = process.argv.slice(2)

const freePort = () =>
  new Promise((resolve) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })

// Next to firebase.json: the paths in it are relative to it
const configFile = `firebase.test-${process.pid}.json`
const { firestore } = JSON.parse(readFileSync('firebase.json', 'utf8'))
const emulators = {
  auth: { port: await freePort() },
  firestore: { port: await freePort(), websocketPort: await freePort() },
  hub: { port: await freePort() },
  logging: { port: await freePort() },
  ui: { enabled: false },
}
writeFileSync(configFile, JSON.stringify({ firestore: { rules: firestore.rules }, emulators }))

try {
  const { status } = spawnSync(
    'npx',
    [
      '--yes',
      'firebase-tools@16.0.1',
      'emulators:exec',
      '--config',
      configFile,
      '--only',
      only,
      '--project',
      'demo-kidebarrasse',
      command,
    ],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        // Read by src/live/firebase.ts
        VITE_AUTH_EMULATOR_PORT: String(emulators.auth.port),
        VITE_FIRESTORE_EMULATOR_PORT: String(emulators.firestore.port),
        E2E_PORT: String(await freePort()),
      },
    },
  )
  process.exitCode = status ?? 1
} finally {
  rmSync(configFile)
}
