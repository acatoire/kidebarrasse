<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import ChildrenFields from '@/components/ChildrenFields.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import type { Child } from '@/family/types'
import router from '@/router'
import { adult, createFamily, signOut } from '@/session'

const name = ref('')
const firstName = ref(adult.value?.suggestedFirstName ?? '')
const children = ref<Child[]>([
  { id: crypto.randomUUID(), firstName: '', animal: 'octopus', code: '' },
])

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
      <ChildrenFields v-model="children" />
      <button class="button" :disabled="!ready || saving">Créer la famille</button>
      <p v-if="failed" role="alert">Ça n'a pas marché. Vérifie ta connexion, puis réessaie.</p>
      <p>
        <RouterLink :to="{ name: 'privacy' }">Ce que l'appli garde, et qui le voit</RouterLink>
      </p>
    </form>
    <button type="button" class="quiet" @click="signOut">Se déconnecter</button>
  </main>
</template>
