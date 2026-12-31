<script setup lang="ts">
import { computed } from 'vue'

import ChildBand from '@/components/ChildBand.vue'
import DemoBar from '@/components/DemoBar.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import { useFamily } from '@/session'

const family = useFamily()

const today = new Date().toLocaleDateString('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})
const waiting = computed(
  () =>
    [...family.value.reports, ...family.value.requests].filter(({ status }) => status === 'waiting')
      .length,
)
</script>

<template>
  <div class="screen">
    <DemoBar />
    <SeaHeader>
      <div class="title">
        <h1>Kidébarrasse</h1>
        <p class="day">{{ today }}</p>
        <p v-if="waiting" class="waiting">
          <b>{{ waiting }}</b> {{ waiting > 1 ? 'attendent' : 'attend' }} un parent
        </p>
      </div>
    </SeaHeader>
    <main>
      <ChildBand v-for="child in family.children" :key="child.id" :family="family" :child="child" />
    </main>
    <div class="sand"></div>
  </div>
</template>

<style scoped>
.screen {
  --water-top: var(--shallow);

  display: flex;
  flex-direction: column;
  min-height: 100vh;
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
