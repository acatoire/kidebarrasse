<script setup lang="ts">
import { computed } from 'vue'

import type { Family } from '@/family/types'

const { family, childId, now } = defineProps<{ family: Family; childId: string; now: Date }>()

/** Kept on screen for a while once it is over: someone has to notice. */
const OVER = 10

/** What runs for this child, the first to end first. */
const running = computed(() =>
  family.requests
    .flatMap((request) =>
      request.childId === childId && request.status === 'accepted' && request.endsAt
        ? [{ name: request.name, left: (request.endsAt.getTime() - now.getTime()) / 60_000 }]
        : [],
    )
    .filter(({ left }) => left > -OVER)
    .sort((a, b) => a.left - b.left),
)
</script>

<template>
  <strong v-if="running[0]" role="timer" :class="{ over: running[0].left <= 0 }">
    {{ running[0].name }} :
    {{ running[0].left > 0 ? `encore ${Math.ceil(running[0].left)} min` : "c'est fini" }}
  </strong>
  <span v-else><slot /></span>
</template>

<style scoped>
strong {
  padding: 0.1rem 0.6rem;
  border-radius: 1rem;
  background: var(--foam);
  color: var(--ink);
}

.over {
  background: var(--coral);
}
</style>
