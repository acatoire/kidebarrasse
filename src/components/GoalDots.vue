<script setup lang="ts">
import type { Step } from '@/family/types'

/** `worth` writes in the big ones what each adds. */
const {
  done,
  steps,
  worth = false,
} = defineProps<{ done: number; steps: Step[]; worth?: boolean }>()

/** What this time adds, when it gives a bonus: a later bonus takes the place of the one before. */
function added(n: number): number | null {
  const i = steps.findIndex(({ times }) => times === n)
  return i < 0 ? null : steps[i]!.bonus - (steps[i - 1]?.bonus ?? 0)
}
</script>

<template>
  <span role="img" :class="{ worth }" :aria-label="`${done} fois sur ${steps.at(-1)?.times ?? 0}`">
    <i
      v-for="n in steps.at(-1)?.times ?? 0"
      :key="n"
      :class="{ filled: n <= done, bonus: added(n) !== null }"
      >{{ worth && added(n) ? `+${added(n)}` : '' }}</i
    >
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

/* Large enough to read what is inside */
.worth .bonus {
  display: grid;
  place-items: center;
  width: auto;
  min-width: 2.1rem;
  height: 2.1rem;
  padding-inline: 0.2rem;
  border-radius: 1.05rem;
  font-size: 0.95rem;
  font-style: normal;
  font-weight: 700;
  line-height: 1;
}

.worth .filled {
  color: #fff;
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
