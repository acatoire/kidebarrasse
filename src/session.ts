import {
  computed,
  onScopeDispose,
  readonly,
  ref,
  shallowReadonly,
  shallowRef,
  type ShallowRef,
} from 'vue'

import { contact } from '@/contact'
import type { Child, Device, Family, FamilyStore } from '@/family/types'
import type { FamilyName, Visitor } from '@/live/account'

/** A family being looked at. */
export interface Session {
  family: FamilyName
  store: FamilyStore
  /** Made up: nothing is saved. */
  demo: boolean
  /** On a device without an account: it reports and asks, nothing more. */
  device: { childId: string | null } | null
}

const current = shallowRef<Session | null>(null)
const currentVisitor = shallowRef<Visitor | null>(null)

export const session = shallowReadonly(current)
/** Who is there: an adult signed in with Google, or a device waiting for one. */
export const visitor = shallowReadonly(currentVisitor)
export const adult = computed(() =>
  currentVisitor.value?.kind === 'adult' ? currentVisitor.value : null,
)

// ── In the hands of a child

const LENT = 'kidebarrasse:lent'

/** The code that takes the phone back, while it is lent to a child. Kept when the page is reloaded. */
const lentCode = ref(localStorage.getItem(LENT))
/** The child who typed their code, on a shared screen. */
const openChild = ref<string | null>(null)

/** Only the screens of the children: on a linked device, or a phone lent to a child. */
export const forChildren = computed(() => lentCode.value !== null || Boolean(current.value?.device))
export const isLent = computed(() => lentCode.value !== null)
export const unlockedChild = readonly(openChild)

/** Lends the phone. It stops a curious child, not a determined teenager: the phone stays signed in as its owner. */
export function lend(code: string): void {
  lentCode.value = code
  localStorage.setItem(LENT, code)
}

export function takeBack(code: string): boolean {
  if (code !== lentCode.value) return false
  lentCode.value = null
  localStorage.removeItem(LENT)
  return true
}

export function unlock(child: Child, code: string): boolean {
  if (code !== child.code) return false
  openChild.value = child.id
  return true
}

export function lock(): void {
  openChild.value = null
}

// ── Where to go on

/** A family or an account is being erased. */
const isLeaving = ref(false)

export const nextPage = computed(() => {
  if (isLeaving.value) return 'leaving'
  if (current.value?.device) return 'dashboard'
  if (current.value) return forChildren.value ? 'dashboard' : 'parent'
  if (currentVisitor.value?.kind === 'device') return 'device'
  return currentVisitor.value ? 'new-family' : 'home'
})

/** The family on screen, kept up to date. Await it in the setup of a page. */
export async function useFamily(): Promise<Readonly<ShallowRef<Family>>> {
  const family = shallowRef<Family>()
  const { store, device, family: name } = open()
  await new Promise<void>((resolve) => {
    onScopeDispose(
      store.watch(
        (latest) => {
          family.value = latest
          resolve()
        },
        () => {
          forget(name.id)
          void showVisitor()
        },
      ),
    )
  })
  // Pocket money falls on its day, whoever opens the app first. Without a network, the next visit does it
  if (!device) store.payDues().catch(() => {})
  return family as ShallowRef<Family>
}

function open(): Session {
  if (!current.value) throw new Error('No family is open')
  return current.value
}
export const useStore = (): FamilyStore => open().store

function show(next: Session | null): void {
  current.value = next
  openChild.value = null
}

// ── A made-up family

export async function startDemo(): Promise<void> {
  const { createDemoFamily } = await import('@/demo/demoFamily')
  const family = { id: 'demo', name: 'Famille inventée' }
  show({ family, store: createDemoFamily(), demo: true, device: null })
}

export async function leaveDemo(): Promise<void> {
  show(null)
  await showVisitor()
}

// ── Real accounts. Firebase is loaded only for those who sign in, or did on this device.

/** Whether this version of the app knows its Firebase project, and who answers for the data. */
export const hasAccounts = Boolean(
  import.meta.env.VITE_AUTH_EMULATOR_PORT || (import.meta.env.VITE_FIREBASE_API_KEY && contact),
)

const SIGNED_IN = 'kidebarrasse:signed-in'
const LAST_FAMILY = 'kidebarrasse:family'
/** How long to wait for Firebase before showing the page without it, in milliseconds. */
const PATIENCE = 8000

const account = () => import('@/live/account')

let watching: Promise<void> | undefined

/** Follows who is there; done once that is known. */
function watch(): Promise<void> {
  watching ??= account().then(
    ({ watchVisitor }) =>
      new Promise((resolve) => {
        setTimeout(resolve, PATIENCE)
        watchVisitor(
          async (latest) => {
            currentVisitor.value = latest
            if (latest) localStorage.setItem(SIGNED_IN, 'true')
            else localStorage.removeItem(SIGNED_IN)
            if (!current.value?.demo) await showVisitor()
            resolve()
          },
          () => resolve(),
        )
      }),
  )
  return watching
}

async function showVisitor(): Promise<void> {
  if (isLeaving.value) return
  const latest = currentVisitor.value
  if (latest?.kind !== 'device') return openFamily()
  const { family, childId } = latest
  if (!family) return show(null)
  const { createFamilyStore } = await import('@/live/familyStore')
  show({
    family,
    store: createFamilyStore(family.id, 'device'),
    demo: false,
    device: { childId },
  })
}

/** This family no longer opens. */
function forget(familyId: string): void {
  const latest = currentVisitor.value
  if (latest?.kind === 'adult') {
    const families = latest.families.filter(({ id }) => id !== familyId)
    currentVisitor.value = { ...latest, families }
  } else if (latest) currentVisitor.value = { ...latest, family: null }
}

/** Opens a family of this adult: the one asked for, or the last one on this device, or the first. */
export async function openFamily(familyId?: string): Promise<void> {
  const families = adult.value?.families ?? []
  const wanted = familyId ?? localStorage.getItem(LAST_FAMILY)
  const family = families.find(({ id }) => id === wanted) ?? families[0]
  if (!family) return show(null)
  localStorage.setItem(LAST_FAMILY, family.id)
  // The screens stay as they are when only something else changed in the account
  if (current.value?.family.id === family.id) return
  const { createFamilyStore } = await import('@/live/familyStore')
  show({ family, store: createFamilyStore(family.id, 'adult'), demo: false, device: null })
}

/** Finds back who was signed in on this device, if any. */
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
  if (!(await (await account()).signIn())) return false
  await watch()
  await until(() => currentVisitor.value !== null)
  return true
}

const isGone = () => currentVisitor.value === null

export async function signOut(): Promise<void> {
  await (await account()).signOut()
  await until(isGone)
}

/** Shows a page to wait on, then goes on with what is left, or comes back when it failed. */
async function whileLeaving(act: () => Promise<void>): Promise<void> {
  isLeaving.value = true
  show(null)
  try {
    await act()
  } finally {
    isLeaving.value = false
    await showVisitor()
  }
}

/** Erases the account, and the families where nobody else is left. */
export const deleteAccount = (): Promise<void> =>
  whileLeaving(async () => {
    await (await account()).deleteAccount()
    await until(isGone)
  })

export const isIn = (familyId: string): boolean =>
  adult.value?.families.some(({ id }) => id === familyId) ?? false

export async function createFamily(name: string, firstName: string, children: Child[]) {
  const id = await (await account()).createFamily(name, firstName, children)
  await until(() => isIn(id))
  await openFamily(id)
}

/**
 * Leaves the family on screen, or erases it for everyone. Its screens are closed first: they must not listen to something
 * that is going away.
 */
export async function quitFamily(how: 'leave' | 'erase'): Promise<void> {
  const { id } = open().family
  await whileLeaving(async () => {
    const { eraseFamily, leaveFamily } = await account()
    await (how === 'erase' ? eraseFamily : leaveFamily)(id)
    forget(id)
  })
}

export const readInvite = async (familyId: string, token: string) =>
  (await account()).readInvite(familyId, token)

/** Joins the family behind a link, or just opens it for someone who is already in. */
export async function joinFamily(familyId: string, token: string, firstName: string) {
  if (!isIn(familyId)) {
    await (await account()).joinFamily(familyId, token, firstName)
    await until(() => isIn(familyId))
  }
  await openFamily(familyId)
}

/** The link that lets another adult into the family on screen, once and for a week. */
export async function createInviteLink(name: string): Promise<string> {
  const { createInvite } = await account()
  return `${location.origin}/rejoindre/${await createInvite({ id: open().family.id, name })}`
}

// ── Devices without an account

/** Prepares this device, and gives the link that an adult opens to show their family on it. */
export async function beDevice(): Promise<string> {
  const id = await (await account()).beDevice()
  localStorage.setItem(SIGNED_IN, 'true')
  await watch()
  return deviceLink(id)
}

export const deviceLink = (id: string) => `${location.origin}/relier/${id}`

export const linkDevice = async (device: Device) =>
  (await account()).linkDevice(open().family.id, device)
export const unlinkDevice = async (id: string) =>
  (await account()).unlinkDevice(open().family.id, id)
