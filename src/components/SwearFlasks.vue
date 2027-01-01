<script setup lang="ts">
import { computed } from 'vue'

import { SWEAR, swearFlasks } from '@/family/pot'
import type { Day, Family } from '@/family/types'
import { inEuros } from '@/words'

import AppIcon from './AppIcon.vue'

/** A small flask for each person: a coin for each time they swore since that day. */
const { family, since } = defineProps<{ family: Family; since: Day; canRemove?: boolean }>()
const emit = defineEmits<{ remove: [name: string] }>()

const flasks = computed(() => swearFlasks(family, since))
/** The same scale for everyone, to compare. */
const most = computed(() => Math.max(8, ...flasks.value.map(({ times }) => times)))
</script>

<template>
  <ul :style="{ '--most': most }">
    <li v-for="{ name, who, times } in flasks" :key="name">
      <div class="glass" aria-hidden="true">
        <i v-for="n in times" :key="n"></i>
      </div>
      <strong>{{ name }}</strong>
      <small>{{ times === 0 ? 'Aucun' : `${times} fois, ${inEuros(times * SWEAR)}` }}</small>
      <button
        v-if="canRemove && 'guest' in who"
        type="button"
        class="outline"
        :aria-label="`Retirer la fiole : ${name}`"
        title="Retirer la fiole"
        @click="emit('remove', name)"
      >
        <AppIcon name="remove" />
      </button>
    </li>
  </ul>
</template>

<style scoped>
ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr));
  gap: 0.75rem 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: start;
  text-align: center;
  line-height: 1.2;
}

/* The flask of the big ones, without its details */
.glass {
  display: flex;
  flex-direction: column-reverse;
  width: 2.6rem;
  height: 4.2rem;
  margin: 0.9rem 0 0.3rem;
  border: 3px solid var(--water);
  border-radius: 0.7rem 0.7rem 0.5rem 0.5rem;
  background: var(--abyss);
}

.glass::after {
  position: absolute;
  top: 0;
  left: calc(50% - 0.65rem);
  width: 1.3rem;
  height: 0.95rem;
  border-radius: 0.25rem 0.25rem 0 0;
  background: #b98048;
  content: '';
}

i {
  width: 85%;
  height: calc(94% / var(--most));
  margin-left: 5%;
  border: solid #dda02a;
  border-width: 0 2px;
  border-bottom: 1px solid #a85f00;
  border-radius: 2px;
  background: #f7c64e;
}

i:nth-child(even) {
  margin-left: 10%;
}

small {
  color: var(--ink-soft);
}

.outline {
  position: absolute;
  top: 0.4rem;
  right: 0;
  display: grid;
  place-items: center;
  width: 2rem;
  min-height: 2rem;
  padding: 0;
  border-width: 2px;
  border-radius: 50%;
}

.outline svg {
  width: 1rem;
  height: 1rem;
}
</style>
