<script setup lang="ts">
import { ref } from 'vue'

import SeaHeader from '@/components/SeaHeader.vue'
import router from '@/router'
import { linkDevice, useFamily } from '@/session'

const { deviceId } = defineProps<{ deviceId: string }>()

const family = await useFamily()
const name = ref('Tablette')
/** Empty for all of them. */
const childId = ref('')
const failed = ref(false)

async function link() {
  failed.value = false
  try {
    await linkDevice({ id: deviceId, name: name.value.trim(), childId: childId.value || null })
    await router.push({ name: 'settings' })
  } catch {
    failed.value = true
  }
}
</script>

<template>
  <SeaHeader>
    <h1>Relier un appareil</h1>
  </SeaHeader>
  <main class="page">
    <form class="panel" @submit.prevent="link">
      <p>
        Il montrera la famille <strong>{{ family.name }}</strong>. Fais-le seulement si ce code
        vient d'un appareil à vous.
      </p>
      <label class="field">
        Comment l'appeler
        <input v-model="name" required maxlength="40" />
      </label>
      <label class="field">
        Il montre
        <select v-model="childId">
          <option value="">Tous les enfants</option>
          <option v-for="child in family.children" :key="child.id" :value="child.id">
            {{ child.firstName }} seulement
          </option>
        </select>
      </label>
      <button class="button">Relier</button>
      <p v-if="failed" role="alert">
        Ça n'a pas marché. L'appareil est peut-être déjà relié à une famille.
      </p>
    </form>
  </main>
</template>
