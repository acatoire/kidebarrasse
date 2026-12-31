<script setup lang="ts">
import { renderSVG } from 'uqr'
import { computed, ref } from 'vue'

import SeaHeader from '@/components/SeaHeader.vue'
import { beDevice, deviceLink, session, signOut, visitor } from '@/session'

const failed = ref(false)
async function prepare() {
  failed.value = false
  await beDevice().catch(() => (failed.value = true))
}

const link = computed(() =>
  visitor.value?.kind === 'device' ? deviceLink(visitor.value.id) : null,
)
const code = computed(() => link.value && renderSVG(link.value, { border: 2 }))

function forget() {
  if (window.confirm('Cet appareil ne montrera plus la famille. Continuer ?')) void signOut()
}
</script>

<template>
  <SeaHeader>
    <h1>Cet appareil</h1>
  </SeaHeader>
  <main class="page">
    <section class="panel">
      <template v-if="session?.device">
        <p>Il montre la famille <strong>{{ session.family.name }}</strong>.</p>
        <button type="button" class="outline" @click="forget">Ne plus la montrer</button>
      </template>
      <template v-else-if="link">
        <h2>Scanne ce code</h2>
        <p>
          Avec le téléphone d'un adulte déjà connecté à Kidébarrasse. Cette page change toute seule
          ensuite.
        </p>
        <!-- eslint-disable-next-line vue/no-v-html -- drawn here, from an address of this app -->
        <div class="code" role="img" aria-label="Code à scanner" v-html="code"></div>
        <label class="field">
          Ou ouvre cette adresse sur le téléphone
          <input :value="link" readonly />
        </label>
      </template>
      <template v-else>
        <p>
          Cet appareil montrera votre famille à tout le monde à la maison, sans compte. On peut y
          dire ce qu'on a fait et demander une récompense, jamais valider.
        </p>
        <button type="button" class="button" @click="prepare">Préparer cet appareil</button>
        <p v-if="failed" role="alert">Ça n'a pas marché. Vérifie la connexion, puis réessaie.</p>
      </template>
    </section>
  </main>
</template>

<style scoped>
.code {
  width: min(18rem, 100%);
  margin-inline: auto;
}
</style>
