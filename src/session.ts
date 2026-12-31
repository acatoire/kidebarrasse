import { onScopeDispose, shallowRef, type ShallowRef } from 'vue'

import { createDemoFamily } from '@/demo/demoFamily'
import type { Family, FamilyStore } from '@/family/types'

// One family for the whole visit: what is ticked on one screen shows on the other. There are no accounts yet.
export const store: FamilyStore = createDemoFamily()

/** The family, kept up to date while the component is shown. */
export function useFamily(): Readonly<ShallowRef<Family>> {
  const family = shallowRef<Family>()
  onScopeDispose(store.watch((latest) => (family.value = latest)))
  return family as ShallowRef<Family>
}
