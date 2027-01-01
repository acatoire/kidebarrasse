<script setup lang="ts">
import { RouterLink } from 'vue-router'

import SeaHeader from '@/components/SeaHeader.vue'
import SignInButton from '@/components/SignInButton.vue'
import { hasAccounts } from '@/session'
</script>

<template>
  <SeaHeader>
    <h1>Kidébarrasse</h1>
  </SeaHeader>
  <main class="page">
    <p class="lead">
      Les enfants aident à la maison, gagnent des goBilles et apprennent à gérer leur argent de
      poche.
    </p>
    <RouterLink class="button dark" :to="{ name: 'about' }">Comment ça marche ?</RouterLink>
    <section class="panel">
      <h2>Essayer sans compte</h2>
      <p>
        Une famille inventée, avec trois enfants. On peut toucher à tout : rien n'est enregistré, et
        tout s'oublie en fermant la page.
      </p>
      <RouterLink class="button" :to="{ name: 'trial' }">Essayer</RouterLink>
    </section>
    <section v-if="hasAccounts" class="panel">
      <h2>Ma famille</h2>
      <p>
        Un adulte se connecte, crée sa famille et invite les autres adultes. Les enfants n'ont pas
        besoin de compte.
      </p>
      <SignInButton />
    </section>
    <section v-if="hasAccounts" class="panel">
      <h2>Une tablette pour la maison</h2>
      <p>
        Elle montre la famille à tout le monde, sans compte. Un adulte la relie avec son téléphone.
      </p>
      <RouterLink class="button dark" :to="{ name: 'device' }">Préparer cet appareil</RouterLink>
    </section>
    <p><RouterLink class="light" :to="{ name: 'privacy' }">Confidentialité</RouterLink></p>
  </main>
</template>

<style scoped>
.lead {
  color: #fff;
  font-size: 1.2rem;
}

.light {
  display: inline-block;
  padding-block: 0.4rem;
  color: #fff;
}
</style>
