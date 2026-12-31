<script setup lang="ts">
import { computed, shallowRef } from 'vue'

import ChildBand from '@/components/ChildBand.vue'
import CodePad from '@/components/CodePad.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import type { Child } from '@/family/types'
import { dayOf } from '@/family/week'
import { useNow } from '@/now'
import router from '@/router'
import { lock, session, unlock, useFamily } from '@/session'
import { longDay } from '@/words'

const family = await useFamily()
// Whoever was on their page left it
lock()

const now = useNow()
const waiting = computed(
  () =>
    [...family.value.reports, ...family.value.requests].filter(({ status }) => status === 'waiting')
      .length,
)

/** A device of one child shows this one only. */
const children = computed(() => {
  const only = session.value?.device?.childId
  return family.value.children.filter(({ id }) => !only || id === only)
})

/** Who has to type their code. */
const asked = shallowRef<Child | null>(null)

const enter = (child: Child, code: string) => {
  if (!unlock(child, code)) return false
  void router.push({ name: 'child', params: { childId: child.id } })
  return true
}
function open(child: Child) {
  if (!enter(child, session.value?.device?.childId ? child.code : '')) asked.value = child
}
</script>

<template>
  <div class="screen">
    <SeaHeader>
      <div class="title">
        <h1>{{ family.name }}</h1>
        <p class="day">{{ longDay(dayOf(now)) }}</p>
        <p v-if="waiting" class="waiting">
          <b>{{ waiting }}</b> {{ waiting > 1 ? 'attendent' : 'attend' }} un parent
        </p>
      </div>
    </SeaHeader>
    <main>
      <ChildBand
        v-for="child in children"
        :key="child.id"
        :family="family"
        :child="child"
        @open="open(child)"
      />
    </main>
    <div class="sand"></div>
    <CodePad
      v-if="asked"
      :title="`Salut ${asked.firstName} !`"
      hint="Tape ton code"
      :length="3"
      :check="(code) => enter(asked!, code)"
      @close="asked = null"
    />
  </div>
</template>

<style scoped>
.screen {
  --water-top: var(--shallow);

  display: flex;
  flex-direction: column;
  /* The bar above it aside */
  min-height: calc(100vh - 3.1rem);
}

.title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1.25rem;
}

h1 {
  font-size: 2.6rem;
}

.day {
  font-size: 1.25rem;
}

.waiting {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-left: auto;
  padding: 0.5rem 1.1rem 0.5rem 0.6rem;
  border-radius: 1.5rem;
  background: var(--ink);
  color: #fff;
}

.waiting b {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  background: var(--coral);
  color: var(--ink);
}

main {
  display: flex;
  flex: 1;
  flex-direction: column;
}

main > * {
  flex: 1;
  background: var(--deep);
}

/* Deeper and deeper */
main > :nth-child(3n + 1) {
  background: var(--shallow);
}

main > :nth-child(3n + 2) {
  background: var(--water);
}

.sand {
  height: 2rem;
  background: var(--sand);
}
</style>
