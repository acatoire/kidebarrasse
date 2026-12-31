<script setup lang="ts">
import type { Child } from '@/family/types'

defineProps<{ children: Child[] }>()
const chosen = defineModel<string>({ required: true })
</script>

<template>
  <div class="tabs" role="group" aria-label="Enfant">
    <button
      v-for="{ id, firstName } in children"
      :key="id"
      type="button"
      :aria-pressed="id === chosen"
      @click="chosen = id"
    >
      {{ firstName }}
    </button>
  </div>
</template>

<style scoped>
.tabs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(5rem, 1fr));
  gap: 0.5rem;
}

button {
  min-height: 3rem;
  overflow: hidden;
  border: 3px solid var(--water);
  border-radius: 1.5rem;
  background: #fff;
  font-weight: 700;
  text-overflow: ellipsis;
}

[aria-pressed='true'] {
  background: var(--water);
  color: #fff;
}
</style>
