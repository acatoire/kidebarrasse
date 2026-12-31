<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <nav aria-label="Famille inventée">
    <span>Famille inventée, rien n'est enregistré</span>
    <RouterLink :to="{ name: 'parent' }">Téléphone du parent</RouterLink>
    <RouterLink :to="{ name: 'dashboard' }">Écran commun</RouterLink>
  </nav>
</template>

<style scoped>
nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 1.25rem;
  padding: 0.25rem 1.5rem;
  background: var(--ink);
  color: var(--mist);
  font-size: 1rem;
}

a {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: #fff;
  font-weight: 700;
}

a[aria-current] {
  text-decoration: none;
}
</style>
