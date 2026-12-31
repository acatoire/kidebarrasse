import { computed, onScopeDispose, shallowReadonly, shallowRef, type ShallowRef } from 'vue'

import type { Child, Family, FamilyStore } from '@/family/types'
import type { Adult, FamilyName } from '@/live/account'

/** A family being looked at. */
export interface Session {
  family: FamilyName
  store: FamilyStore
  /** Made up: nothing is saved. */
  demo: boolean
}

const current = shallowRef<Session | null>(null)
const signedIn = shallowRef<Adult | null>(null)

export const session = shallowReadonly(current)
/** Who is signed in with Google. */
export const adult = shallowReadonly(signedIn)

/** Where this person has to go on. */
export const nextPage = computed(() => {
  if (current.value) return 'parent'
  return signedIn.value ? 'new-family' : 'home'
})

/** The family on screen, kept up to date. Await it in the setup of a page. */
export async function useFamily(): Promise<Readonly<ShallowRef<Family>>> {
  const family = shallowRef<Family>()
  if (!current.value) throw new Error('No family is open')
  const { store } = current.value
  await new Promise<void>((resolve) => {
    onScopeDispose(
      store.watch((latest) => {
        family.value = latest
        resolve()
      }),
    )
  })
  return family as ShallowRef<Family>
}

export function useStore(): FamilyStore {
  if (!current.value) throw new Error('No family is open')
  return current.value.store
}

// ── A made-up family

export async function startDemo(): Promise<void> {
  const { createDemoFamily } = await import('@/demo/demoFamily')
  current.value = {
    family: { id: 'demo', name: 'Famille inventée' },
    store: createDemoFamily(),
    demo: true,
  }
}

export async function leaveDemo(): Promise<void> {
  current.value = null
  if (signedIn.value) await openFamily()
}

// ── Real accounts. Firebase is loaded only for those who sign in, or did on this device.

/** Whether this version of the app knows its Firebase project. */
export const hasAccounts = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY || import.meta.env.VITE_AUTH_EMULATOR_PORT,
)

const SIGNED_IN = 'kidebarrasse:signed-in'
const LAST_FAMILY = 'kidebarrasse:family'
/** How long to wait for Firebase before showing the page without it, in milliseconds. */
const PATIENCE = 8000

let watching: Promise<void> | undefined

/** Follows who is signed in; done once that is known. */
function watch(): Promise<void> {
  watching ??= import('@/live/account').then(
    ({ watchAdult }) =>
      new Promise((resolve) => {
        setTimeout(resolve, PATIENCE)
        watchAdult(
          async (latest) => {
            signedIn.value = latest
            if (latest) localStorage.setItem(SIGNED_IN, 'true')
            else localStorage.removeItem(SIGNED_IN)
            if (!current.value?.demo) await openFamily()
            resolve()
          },
          () => resolve(),
        )
      }),
  )
  return watching
}

/** Opens a family of this adult: the one asked for, or the last one on this device, or the first. */
export async function openFamily(familyId?: string): Promise<void> {
  const families = signedIn.value?.families ?? []
  const wanted = familyId ?? localStorage.getItem(LAST_FAMILY)
  const family = families.find(({ id }) => id === wanted) ?? families[0]
  if (!family) {
    current.value = null
    return
  }
  localStorage.setItem(LAST_FAMILY, family.id)
  // The screens stay as they are when only something else changed in the account
  if (current.value?.family.id === family.id) return
  const { createFamilyStore } = await import('@/live/familyStore')
  current.value = { family, store: createFamilyStore(family.id), demo: false }
}

/** Finds back the person who signed in on this device, if any. */
export async function restore(): Promise<void> {
  if (hasAccounts && localStorage.getItem(SIGNED_IN)) await watch()
}

/** Waits for the account to say so: the server has to know before the family can be read. */
async function until(done: () => boolean): Promise<void> {
  for (let waited = 0; !done() && waited < PATIENCE; waited += 50) {
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
}

/** False when the person closed Google's window. */
export async function signIn(): Promise<boolean> {
  if (!(await (await import('@/live/account')).signIn())) return false
  await watch()
  await until(() => signedIn.value !== null)
  return true
}

export async function signOut(): Promise<void> {
  await (await import('@/live/account')).signOut()
  await until(() => signedIn.value === null)
}

const isIn = (familyId: string) =>
  signedIn.value?.families.some(({ id }) => id === familyId) ?? false

export async function createFamily(name: string, firstName: string, children: Child[]) {
  const id = await (await import('@/live/account')).createFamily(name, firstName, children)
  await until(() => isIn(id))
  await openFamily(id)
}

export async function readInvite(token: string): Promise<FamilyName | null> {
  return (await import('@/live/account')).readInvite(token)
}

/** Joins the family behind a link, or just opens it for someone who is already in. */
export async function joinFamily(token: string, familyId: string, firstName: string) {
  if (!isIn(familyId)) {
    await (await import('@/live/account')).joinFamily(token, familyId, firstName)
    await until(() => isIn(familyId))
  }
  await openFamily(familyId)
}

/** The link that lets another adult into the family on screen, once and for a week. */
export async function createInviteLink(): Promise<string> {
  if (!current.value || current.value.demo) throw new Error('No real family is open')
  const { createInvite } = await import('@/live/account')
  return `${location.origin}/rejoindre/${await createInvite(current.value.family)}`
}
