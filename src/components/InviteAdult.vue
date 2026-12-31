<script setup lang="ts">
import { ref } from 'vue'

import { createInviteLink } from '@/session'

const { familyName } = defineProps<{ familyName: string }>()

const link = ref('')
const failed = ref(false)
const copied = ref(false)

async function create() {
  failed.value = false
  copied.value = false
  try {
    link.value = await createInviteLink(familyName)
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
  <p>Envoie un lien à une seule personne : il ne sert qu'une fois, pendant une semaine.</p>
  <label v-if="link" class="field">
    Le lien à envoyer
    <input :value="link" readonly />
  </label>
  <button v-if="link" type="button" class="button" @click="copy">
    {{ copied ? 'Copié' : 'Copier le lien' }}
  </button>
  <button type="button" class="button dark" @click="create">
    {{ link ? 'Un autre lien' : 'Inviter un adulte' }}
  </button>
  <p v-if="failed" role="alert">Ça n'a pas marché. Vérifie ta connexion, puis réessaie.</p>
</template>
