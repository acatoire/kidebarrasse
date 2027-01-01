<script setup lang="ts">
import { computed } from 'vue'

import type { Reward } from '@/family/types'
import { MOST_MARKS } from '@/flask/fill'

/** The rewards that were chosen, by id. */
const ids = defineModel<string[]>({ required: true })
const { rewards } = defineProps<{ rewards: Reward[] }>()

const sorted = computed(() => [...rewards].sort((a, b) => a.price - b.price))
const isFull = computed(() => ids.value.length >= MOST_MARKS)

function toggle(id: string) {
  ids.value = ids.value.includes(id) ? ids.value.filter((one) => one !== id) : [...ids.value, id]
}
</script>

<template>
  <details>
    <summary>
      <template v-if="ids.length">Choisies : {{ ids.length }} sur {{ MOST_MARKS }}</template>
      <template v-else>Trois, choisies par l'appli</template>
    </summary>
    <div class="chips">
      <button
        v-for="{ id, name, price } in sorted"
        :key="id"
        type="button"
        :aria-pressed="ids.includes(id)"
        :disabled="isFull && !ids.includes(id)"
        @click="toggle(id)"
      >
        {{ name }} <strong>{{ price }}</strong>
      </button>
    </div>
  </details>
</template>
