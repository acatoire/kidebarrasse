<script lang="ts">
import type { Chore, Reward } from '@/family/types'

/** A line of the catalogue. */
export type Item = Chore | (Reward & { kind: 'reward' })
</script>

<script setup lang="ts">
import { ref, toRaw } from 'vue'

import type { Child, Step } from '@/family/types'

const { item, children } = defineProps<{ item: Item; children: Child[] }>()
const emit = defineEmits<{ save: [item: Item]; cancel: [] }>()

const draft = ref<Item>(structuredClone(toRaw(item)))

/** Each step has to be worth more than the one before, and an empty one goes. */
const inOrder = (steps: Step[]): Step[] =>
  steps
    .filter(({ times, bonus }) => times > 0 && bonus > 0)
    .sort((a, b) => a.times - b.times)
    .filter((step, i, all) => i === 0 || step.bonus > all[i - 1]!.bonus)

function save() {
  const done = structuredClone(toRaw(draft.value))
  done.name = done.name.trim()
  if (done.kind === 'daily') {
    done.steps = inOrder(done.steps)
    if (done.steps.length === 0) return
    // A cleared field gives an empty text
    done.occasions = done.occasions || null
  }
  if (done.kind === 'reward') done.minutes = done.minutes || null
  emit('save', done)
}

function limit(event: Event) {
  if (draft.value.kind !== 'reward') return
  const per = (event.target as HTMLSelectElement).value
  draft.value.limit =
    per === 'day' || per === 'week' ? { times: draft.value.limit?.times ?? 1, per } : null
}
</script>

<template>
  <form @submit.prevent="save">
    <label class="field">
      Nom
      <input v-model="draft.name" required maxlength="60" />
    </label>
    <template v-if="draft.kind === 'daily'">
      <div v-for="(step, i) in draft.steps" :key="i" class="row">
        <label class="field">
          {{ i === 0 && draft.steps.length > 1 ? 'Petit bonus à' : 'Grand bonus à' }}
          <span
            ><input v-model.number="step.times" type="number" min="1" max="21" required />
            fois</span
          >
        </label>
        <label class="field">
          Il rapporte
          <input v-model.number="step.bonus" type="number" min="1" max="1000" required />
        </label>
      </div>
      <fieldset>
        <legend>Pour qui</legend>
        <label v-for="child in children" :key="child.id" class="choice">
          <input v-model="draft.childIds" type="checkbox" :value="child.id" />
          {{ child.firstName }}
        </label>
      </fieldset>
      <label class="field">
        Occasions dans la semaine, tous ensemble
        <input v-model.number="draft.occasions" type="number" min="1" max="50" />
        <small>7 pour les dîners. Rien si chacun a la sienne, comme faire son lit.</small>
      </label>
    </template>
    <label v-else class="field">
      {{ draft.kind === 'extra' ? 'Ça rapporte' : 'Prix' }}
      <input v-model.number="draft.price" type="number" min="1" max="1000" required />
    </label>
    <template v-if="draft.kind === 'reward'">
      <label class="field">
        Minuteur, en minutes
        <input v-model.number="draft.minutes" type="number" min="1" max="600" />
        <small>Pour les écrans. Rien si ça n'a pas de durée.</small>
      </label>
      <div class="row">
        <label class="field">
          Limite
          <select :value="draft.limit?.per ?? ''" @change="limit">
            <option value="">Aucune</option>
            <option value="day">Par jour</option>
            <option value="week">Par semaine</option>
          </select>
        </label>
        <label v-if="draft.limit" class="field">
          Au plus
          <span
            ><input v-model.number="draft.limit.times" type="number" min="1" max="20" required />
            fois</span
          >
        </label>
      </div>
    </template>
    <div class="row">
      <button class="button">Enregistrer</button>
      <button type="button" class="outline" @click="emit('cancel')">Annuler</button>
    </div>
  </form>
</template>

<style scoped>
form {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 1.1rem;
  background: var(--sky);
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.row > * {
  flex: 1 1 8rem;
}

.field span {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 400;
}

fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
}
</style>
