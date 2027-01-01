// `npm run worker:key`: makes the key that signs the notifications, and gives it to Cloudflare. It is written nowhere
// else. Run it once: a new key silently cuts off every device that turned the notifications on.
import { spawnSync } from 'node:child_process'
import { webcrypto } from 'node:crypto'

const wrangler = (args, input) =>
  spawnSync('npx', ['--yes', 'wrangler@4.177.0', ...args, '--config', 'worker/wrangler.toml'], {
    input,
    encoding: 'utf8',
  })

const existing = wrangler(['secret', 'list'])
if (existing.stdout.includes('VAPID_PRIVATE_KEY') && !process.argv.includes('--replace')) {
  console.error('There is already a key. To replace it, and cut off every device: add -- --replace')
  process.exit(1)
}

const pair = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
  'sign',
])
const { kty, crv, x, y, d } = await webcrypto.subtle.exportKey('jwk', pair.privateKey)
const { status, stderr } = wrangler(
  ['secret', 'put', 'VAPID_PRIVATE_KEY'],
  JSON.stringify({ kty, crv, x, y, d }),
)
if (status !== 0) {
  console.error(stderr)
  process.exit(1)
}
console.log('Done: the key is in Cloudflare, and nowhere else.')
