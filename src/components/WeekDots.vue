<script setup lang="ts">
import { computed } from 'vue'

import type { Day } from '@/family/types'
import { weekdayOf } from '@/family/week'
import { WEEKDAYS } from '@/words'

/** How far the week is: the goals start again on Monday. */
const { day } = defineProps<{ day: Day }>()
const today = computed(() => weekdayOf(day))

/** The days that are not like the others: a starfish on Wednesday, a boat on Saturday, the sun on Sunday. */
const PICTURES: Record<number, string> = {
  2: 'M12 3l2.7 5.9 6.4.7-4.8 4.4 1.3 6.3-5.6-3.2-5.6 3.2 1.3-6.3L2.9 9.6l6.4-.7z',
  5: 'M11 3v11H4zM13.5 6l5.5 8h-5.5zM3.5 17h17l-3 4h-11z',
  6: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
}
</script>

<template>
  <ol role="img" :aria-label="`${WEEKDAYS[today]}, jour ${today + 1} sur 7`">
    <li v-for="(name, i) in WEEKDAYS" :key="name" :class="{ past: i < today, today: i === today }">
      <svg v-if="PICTURES[i]" viewBox="0 0 24 24"><path :d="PICTURES[i]" /></svg>
      <template v-else>{{ name[0]?.toUpperCase() }}</template>
    </li>
  </ol>
</template>

<style scoped>
ol {
  --size: 1.7rem;
  --gap: 0.35rem;

  display: flex;
  align-items: center;
  gap: var(--gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: var(--size);
  height: var(--size);
  border: 2px solid var(--water);
  border-radius: 50%;
  color: var(--water);
  font-size: calc(var(--size) * 0.58);
  font-weight: 700;
  line-height: 1;
}

/* A thread from one day to the next */
li + li::before {
  position: absolute;
  right: 100%;
  width: calc(var(--gap) + 2px);
  height: 2px;
  background: var(--water);
  content: '';
}

.past {
  background: var(--water);
  color: #fff;
}

.today {
  --size: 2.2rem;

  border-color: var(--ink);
  background: var(--coral);
  color: var(--ink);
}

svg {
  width: 68%;
  height: 68%;
  fill: currentcolor;
  stroke: currentcolor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

@media (width < 30rem) {
  ol {
    --size: 1.3rem;
    --gap: 0.25rem;
  }

  .today {
    --size: 1.7rem;
  }
}
</style>
