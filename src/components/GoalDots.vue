<script setup lang="ts">
import type { Step } from '@/family/types'

const { done, steps } = defineProps<{ done: number; steps: Step[] }>()
</script>

<template>
  <span role="img" :aria-label="`${done} fois sur ${steps.at(-1)?.times ?? 0}`">
    <i
      v-for="n in steps.at(-1)?.times ?? 0"
      :key="n"
      :class="{ filled: n <= done, bonus: steps.some(({ times }) => times === n) }"
    ></i>
  </span>
</template>

<style scoped>
span {
  display: flex;
  flex: none;
  align-items: center;
  gap: 6px;
}

i {
  width: var(--dot-size, 18px);
  height: var(--dot-size, 18px);
  border: 3px solid var(--dot, var(--mist));
  border-radius: 50%;
}

/* The times that give a bonus */
.bonus {
  width: var(--bonus-size, 26px);
  height: var(--bonus-size, 26px);
}

.filled {
  background: var(--dot-filled, var(--foam));
}

@media (width < 30rem) {
  span {
    gap: 5px;
  }

  i {
    width: 14px;
    height: 14px;
    border-width: 2.5px;
  }

  .bonus {
    width: 20px;
    height: 20px;
  }
}
</style>
