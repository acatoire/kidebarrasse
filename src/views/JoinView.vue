<script setup lang="ts">
import { ref, watch } from 'vue'

import SeaHeader from '@/components/SeaHeader.vue'
import SignInButton from '@/components/SignInButton.vue'
import type { FamilyName } from '@/live/account'
import router from '@/router'
import { adult, joinFamily, readInvite } from '@/session'

const { token } = defineProps<{ token: string }>()

/** Undefined until the link was read, null when it no longer works. */
const family = ref<FamilyName | null>()
const firstName = ref('')
const failed = ref(false)

// A link can only be read by someone signed in
watch(
  () => adult.value?.id,
  async (id) => {
    if (!id) return
    firstName.value ||= adult.value?.suggestedFirstName ?? ''
    family.value = await readInvite(token).catch(() => null)
  },
  { immediate: true },
)

async function join() {
  if (!family.value) return
  failed.value = false
  try {
    await joinFamily(token, family.value.id, firstName.value.trim())
    await router.push({ name: 'parent' })
  } catch {
    failed.value = true
  }
}
</script>

<template>
  <SeaHeader>
    <h1>Rejoindre une famille</h1>
  </SeaHeader>
  <main class="page">
    <section class="panel">
      <template v-if="!adult">
        <p>Quelqu'un t'invite dans sa famille. Connecte-toi pour la rejoindre.</p>
        <SignInButton />
      </template>
      <p v-else-if="family === undefined">Un instant…</p>
      <p v-else-if="family === null">
        Ce lien ne marche plus : il ne sert qu'une fois, pendant une semaine. Demandes-en un
        nouveau.
      </p>
      <form v-else @submit.prevent="join">
        <h2>{{ family.name }}</h2>
        <p>Tu pourras valider les tâches et tout changer, comme les autres adultes.</p>
        <label class="field">
          Ton prénom
          <input v-model="firstName" required maxlength="30" autocomplete="given-name" />
        </label>
        <button class="button">Rejoindre</button>
        <p v-if="failed" role="alert">Ça n'a pas marché. Le lien a peut-être déjà servi.</p>
      </form>
    </section>
  </main>
</template>

<style scoped>
form {
  display: grid;
  gap: 1rem;
}
</style>
