<script setup lang="ts">
import SeaHeader from '@/components/SeaHeader.vue'
</script>

<template>
  <SeaHeader>
    <h1>Kidébarrasse</h1>
  </SeaHeader>
  <main>
    <p>
      Les enfants aident à la maison, gagnent des goBilles et apprennent à gérer leur argent de
      poche.
    </p>
    <p>L'appli est en construction.</p>
  </main>
</template>

<style scoped>
h1 {
  font-size: 2.6rem;
}

main {
  display: grid;
  gap: 1rem;
  max-width: 40rem;
  padding: 1.5rem;
  color: #fff;
  font-size: 1.25rem;
}
</style>
