<script setup lang="ts">
import SeaHeader from '@/components/SeaHeader.vue'
import SignInButton from '@/components/SignInButton.vue'
import { hasAccounts, startDemo } from '@/session'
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
    <section v-if="hasAccounts" class="panel">
      <h2>Ma famille</h2>
      <p>
        Un adulte se connecte, crée sa famille et invite les autres adultes. Les enfants n'ont pas
        besoin de compte.
      </p>
      <SignInButton />
    </section>
    <section class="panel">
      <h2>Juste essayer</h2>
      <p>Une famille inventée, sans compte. Rien n'est enregistré.</p>
      <button type="button" class="button dark" @click="startDemo">Essayer</button>
    </section>
  </main>
</template>

<style scoped>
.lead {
  color: #fff;
  font-size: 1.2rem;
}
</style>
