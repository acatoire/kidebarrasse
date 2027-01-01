<script setup lang="ts">
import { ANIMALS, type Child } from '@/family/types'
import { ANIMAL_NAMES } from '@/words'

import SeaAnimal from './SeaAnimal.vue'

const { withCode = false } = defineProps<{ withCode?: boolean }>()
const children = defineModel<Child[]>({ required: true })

const MOST = 8
function add() {
  const animal = ANIMALS[children.value.length % ANIMALS.length]!
  children.value.push({ id: crypto.randomUUID(), firstName: '', animal, code: '' })
}
</script>

<template>
  <fieldset v-for="(child, i) in children" :key="child.id">
    <legend>Enfant {{ i + 1 }}</legend>
    <label class="field">
      Prénom
      <input v-model="child.firstName" required maxlength="30" autocomplete="off" />
    </label>
    <div class="animals">
      <label v-for="animal in ANIMALS" :key="animal">
        <input v-model="child.animal" type="radio" :name="child.id" :value="animal" />
        <SeaAnimal :animal="animal" />
        <span>{{ ANIMAL_NAMES[animal] }}</span>
      </label>
    </div>
    <label v-if="withCode" class="field">
      Code pour ouvrir sa page
      <input
        v-model="child.code"
        inputmode="numeric"
        pattern="[0-9]{3}"
        maxlength="3"
        autocomplete="off"
      />
      <small>3 chiffres, ou rien. Pour qu'un frère ou une sœur ne réponde pas à sa place.</small>
    </label>
    <button
      v-if="children.length > 1"
      type="button"
      class="outline"
      :aria-label="`Retirer : ${child.firstName}`"
      @click="children.splice(i, 1)"
    >
      Retirer
    </button>
  </fieldset>
  <button v-if="children.length < MOST" type="button" class="outline" @click="add">
    Ajouter un enfant
  </button>
</template>

<style scoped>
.animals {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
}

.animals label {
  display: grid;
  justify-items: center;
  gap: 0.25rem;
  padding: 0.5rem;
  border: 3px solid var(--sky);
  border-radius: 1.1rem;
  cursor: pointer;
}

.animals label:has(:checked) {
  border-color: var(--water);
  background: var(--sky);
}

.animals input {
  position: absolute;
  opacity: 0;
}

.animals svg {
  width: 3rem;
  height: 3rem;
}
</style>
