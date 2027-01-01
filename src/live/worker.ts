import { auth } from './firebase'

/** Calls the Cloudflare Worker of worker/, as the person or the device that is signed in. */
export async function callWorker(method: string, path: string, body?: object): Promise<Response> {
  const token = await auth.currentUser?.getIdToken()
  const answer = await fetch(`${import.meta.env.VITE_PUSH_URL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  if (!answer.ok) throw new Error(`The Worker answered ${answer.status}`)
  return answer
}
