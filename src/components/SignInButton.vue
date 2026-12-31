<script setup lang="ts">
import { ref } from 'vue'

import { signIn } from '@/session'

const failed = ref(false)

async function start() {
  failed.value = false
  try {
    await signIn()
  } catch {
    failed.value = true
  }
}
</script>

<template>
  <div>
    <button type="button" class="button" @click="start">Se connecter avec Google</button>
    <p v-if="failed" role="alert">La connexion n'a pas marché. Réessaie dans un instant.</p>
  </div>
</template>

<style scoped>
p {
  margin-top: 0.5rem;
}
</style>
