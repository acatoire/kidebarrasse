<script setup lang="ts">
import { ref } from 'vue'

import SeaHeader from '@/components/SeaHeader.vue'
import { createInviteLink, session } from '@/session'

const link = ref('')
const failed = ref(false)
const copied = ref(false)

async function create() {
  failed.value = false
  copied.value = false
  try {
    link.value = await createInviteLink()
  } catch {
    failed.value = true
  }
}

async function copy() {
  await navigator.clipboard.writeText(link.value)
  copied.value = true
}
</script>

<template>
  <SeaHeader>
    <h1>Inviter un adulte</h1>
  </SeaHeader>
  <main class="page">
    <section class="panel">
      <p>
        L'autre parent, un grand-parent… Dans « {{ session?.family.name }} », tous les adultes ont
        les mêmes droits.
      </p>
      <p>Envoie le lien à une seule personne : il ne sert qu'une fois, pendant une semaine.</p>
      <label v-if="link" class="field">
        Le lien à envoyer
        <input :value="link" readonly />
      </label>
      <button v-if="link" type="button" class="button" @click="copy">
        {{ copied ? 'Copié' : 'Copier le lien' }}
      </button>
      <button type="button" class="button dark" @click="create">
        {{ link ? 'Un autre lien' : 'Créer un lien' }}
      </button>
      <p v-if="failed" role="alert">Ça n'a pas marché. Vérifie ta connexion, puis réessaie.</p>
    </section>
  </main>
</template>
