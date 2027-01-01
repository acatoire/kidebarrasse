<script setup lang="ts">
import { computed } from 'vue'

import type { Wish } from '@/family/types'
import { inEuros } from '@/words'

import EuroField from './EuroField.vue'

const wishes = defineModel<Wish[]>({ required: true })
const { ideas = [] } = defineProps<{ ideas?: Wish[] }>()

const left = computed(() =>
  ideas.filter(({ name }) => !wishes.value.some((wish) => wish.name === name)),
)
const free = computed(() => wishes.value.findIndex(({ name, price }) => !name.trim() && !price))
</script>

<template>
  <template v-if="left.length">
    <div class="ideas" role="group" aria-label="Des idées">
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
    <p v-if="free < 0">Vide une envie pour prendre une de ces idées.</p>
  </template>
  <fieldset v-for="(wish, i) in wishes" :key="i">
    <legend>Envie {{ i + 1 }}</legend>
    <label class="field">
      Quoi
      <input v-model="wish.name" maxlength="40" />
    </label>
    <EuroField v-model="wish.price" label="Prix" />
  </fieldset>
</template>

<style scoped>
.ideas {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.ideas button {
  min-height: 2.75rem;
  padding: 0.25rem 0.9rem;
  border: 3px solid var(--water);
  border-radius: 1.4rem;
  background: #fff;
}

.ideas button:disabled {
  color: inherit;
  opacity: 0.5;
}
</style>
