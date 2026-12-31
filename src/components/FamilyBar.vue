<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { adult, leaveDemo, openFamily, session, signOut } from '@/session'

const choose = (event: Event) => openFamily((event.target as HTMLSelectElement).value)
</script>

<template>
  <nav v-if="session || adult" aria-label="Famille">
    <template v-if="session">
      <span v-if="session.demo">Famille inventée, rien n'est enregistré</span>
      <select
        v-else-if="adult && adult.families.length > 1"
        aria-label="Famille"
        :value="session.family.id"
        @change="choose"
      >
        <option v-for="{ id, name } in adult.families" :key="id" :value="id">{{ name }}</option>
      </select>
      <strong v-else>{{ session.family.name }}</strong>
      <RouterLink :to="{ name: 'parent' }">Parent</RouterLink>
      <RouterLink :to="{ name: 'dashboard' }">Écran commun</RouterLink>
      <RouterLink v-if="!session.demo" :to="{ name: 'invite' }">Inviter</RouterLink>
    </template>
    <button v-if="session?.demo" type="button" @click="leaveDemo">Quitter l'essai</button>
    <template v-else>
      <RouterLink :to="{ name: 'new-family' }">Nouvelle famille</RouterLink>
      <button type="button" @click="signOut">Se déconnecter</button>
    </template>
  </nav>
</template>

<style scoped>
nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 1.1rem;
  padding: 0.25rem 1.25rem;
  background: var(--ink);
  color: #fff;
  font-size: 0.95rem;
}

a,
button {
  display: inline-flex;
  align-items: center;
  min-height: 2.6rem;
  padding: 0;
  border: 0;
  background: none;
  color: #fff;
  text-decoration: underline;
}

a[aria-current] {
  font-weight: 700;
  text-decoration: none;
}

select {
  min-height: 2.4rem;
  max-width: 100%;
  padding: 0 0.6rem;
  border: 0;
  border-radius: 0.6rem;
  background: var(--sky);
  color: var(--ink);
  font: inherit;
  font-weight: 700;
}
</style>
