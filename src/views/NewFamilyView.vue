<script setup lang="ts">
import { computed, ref } from 'vue'

import SeaAnimal from '@/components/SeaAnimal.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import type { Animal, Child } from '@/family/types'
import { adult, createFamily } from '@/session'
import router from '@/router'

const ANIMALS: { id: Animal; name: string }[] = [
  { id: 'octopus', name: 'Poulpe' },
  { id: 'whale', name: 'Baleine' },
  { id: 'crab', name: 'Crabe' },
]
const MOST = 8

const name = ref('')
const firstName = ref(adult.value?.suggestedFirstName ?? '')
const newChild = (position: number): Child => ({
  id: crypto.randomUUID(),
  firstName: '',
  animal: ANIMALS[position % ANIMALS.length]!.id,
})
const children = ref([newChild(0)])

const ready = computed(
  () =>
    name.value.trim() &&
    firstName.value.trim() &&
    children.value.every((child) => child.firstName.trim()),
)

const saving = ref(false)
const failed = ref(false)
async function save() {
  saving.value = true
  failed.value = false
  try {
    await createFamily(
      name.value.trim(),
      firstName.value.trim(),
      children.value.map((child) => ({ ...child, firstName: child.firstName.trim() })),
    )
    await router.push({ name: 'parent' })
  } catch {
    failed.value = true
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <SeaHeader>
    <h1>Nouvelle famille</h1>
  </SeaHeader>
  <main class="page">
    <form class="panel" @submit.prevent="save">
      <p>Quelqu'un t'a envoyé un lien pour rejoindre sa famille ? Ouvre plutôt ce lien.</p>
      <label class="field">
        Le nom de la famille
        <input v-model="name" required maxlength="40" placeholder="La tribu, Chez Mamie…" />
        <small>Un surnom suffit, pas besoin du nom de famille.</small>
      </label>
      <label class="field">
        Ton prénom
        <input v-model="firstName" required maxlength="30" autocomplete="given-name" />
      </label>
      <fieldset v-for="(child, i) in children" :key="child.id">
        <legend>Enfant {{ i + 1 }}</legend>
        <label class="field">
          Prénom
          <input v-model="child.firstName" required maxlength="30" autocomplete="off" />
        </label>
        <div class="animals">
          <label v-for="animal in ANIMALS" :key="animal.id">
            <input v-model="child.animal" type="radio" :name="child.id" :value="animal.id" />
            <SeaAnimal :animal="animal.id" />
            <span>{{ animal.name }}</span>
          </label>
        </div>
        <button v-if="children.length > 1" type="button" @click="children.splice(i, 1)">
          Retirer
        </button>
      </fieldset>
      <button
        v-if="children.length < MOST"
        type="button"
        @click="children.push(newChild(children.length))"
      >
        Ajouter un enfant
      </button>
      <button class="button" :disabled="!ready || saving">Créer la famille</button>
      <p v-if="failed" role="alert">Ça n'a pas marché. Vérifie ta connexion, puis réessaie.</p>
    </form>
  </main>
</template>

<style scoped>
form {
  gap: 1.1rem;
}

fieldset {
  display: grid;
  gap: 0.75rem;
  min-width: 0;
  margin: 0;
  padding: 0.75rem 1rem 1rem;
  border: 3px solid var(--sky);
  border-radius: 1.1rem;
}

legend {
  padding-inline: 0.4rem;
  font-weight: 700;
}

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

.animals label:has(:focus-visible) {
  outline: 4px solid #f2b632;
}

.animals input {
  position: absolute;
  opacity: 0;
}

.animals svg {
  width: 3rem;
  height: 3rem;
}

form button:not(.button) {
  min-height: 3rem;
  border: 3px solid var(--water);
  border-radius: 1.5rem;
  background: #fff;
  font-weight: 700;
}
</style>
