<script setup lang="ts">
import { computed } from 'vue'

import type { Wish } from '@/family/types'
import { inEuros } from '@/words'

import AppIcon from './AppIcon.vue'
import EuroField from './EuroField.vue'

const wishes = defineModel<Wish[]>({ required: true })
const { ideas = [] } = defineProps<{ ideas?: Wish[] }>()

const left = computed(() =>
  ideas.filter(({ name }) => !wishes.value.some((wish) => wish.name === name)),
)
const isEmpty = ({ name, price }: Wish) => !name.trim() && !price
const free = computed(() => wishes.value.findIndex(isEmpty))
</script>

<template>
  <!-- The wishes, and one empty line for the next one -->
  <template v-for="(wish, i) in wishes" :key="i">
    <div
      v-if="i === free || !isEmpty(wish)"
      class="wish"
      role="group"
      :aria-label="`Envie ${i + 1}`"
    >
      <label class="field">
        <input
          v-model="wish.name"
          aria-label="Quoi"
          maxlength="40"
          :placeholder="`Envie ${i + 1}`"
        />
      </label>
      <EuroField v-model="wish.price" label="Prix" bare />
      <button
        v-if="!isEmpty(wish)"
        type="button"
        class="outline"
        :aria-label="`Vider : ${wish.name}`"
        title="Vider"
        @click="wishes[i] = { name: '', price: 0 }"
      >
        <AppIcon name="remove" />
      </button>
    </div>
  </template>
  <details v-if="left.length">
    <summary>Piocher dans {{ left.length }} idées</summary>
    <p v-if="free < 0">Vide une ligne pour prendre une de ces idées.</p>
    <div class="ideas">
      <button
        v-for="idea in left"
        :key="idea.name"
        type="button"
        :disabled="free < 0"
        @click="wishes[free] = { ...idea }"
      >
        {{ idea.name }} <strong>{{ inEuros(idea.price) }}</strong>
      </button>
    </div>
  </details>
</template>

<style scoped>
/* One wish on one line */
.wish {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6rem 2.5rem;
  align-items: center;
  gap: 0.4rem;
}

.outline {
  display: grid;
  place-items: center;
  width: 2.5rem;
  min-height: 2.5rem;
  padding: 0;
  border-radius: 50%;
}

summary {
  min-height: 2.75rem;
  padding-block: 0.6rem;
  font-weight: 700;
  cursor: pointer;
}

.ideas {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  padding-top: 0.25rem;
}

.ideas button {
  min-height: 2.5rem;
  padding: 0.2rem 0.8rem;
  border: 3px solid var(--water);
  border-radius: 1.3rem;
  background: #fff;
}

.ideas button:disabled {
  color: inherit;
  opacity: 0.5;
}
</style>
