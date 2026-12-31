<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'

import router from '@/router'
import { adult, forChildren, isLent, leaveDemo, openFamily, session, takeBack } from '@/session'

import CodePad from './CodePad.vue'

const choose = (event: Event) => openFamily((event.target as HTMLSelectElement).value)

const asking = ref(false)
function check(code: string) {
  if (!takeBack(code)) return false
  void router.push({ name: 'parent' })
  return true
}
</script>

<template>
  <nav v-if="isLent" aria-label="Famille">
    <button type="button" @click="asking = true">Rendre le téléphone</button>
    <CodePad
      v-if="asking"
      title="Pour les parents"
      hint="Le code choisi en prêtant le téléphone"
      :length="4"
      :check="check"
      @close="asking = false"
    />
  </nav>
  <nav v-else-if="session?.device" aria-label="Appareil">
    <RouterLink :to="{ name: 'dashboard' }">Accueil</RouterLink>
    <RouterLink :to="{ name: 'device' }">Cet appareil</RouterLink>
  </nav>
  <nav v-else-if="session && !forChildren" aria-label="Famille">
    <template v-if="session.demo">
      <span>Famille inventée, rien n'est enregistré</span>
      <button type="button" @click="leaveDemo">Quitter l'essai</button>
    </template>
    <select
      v-else-if="adult && adult.families.length > 1"
      aria-label="Famille"
      :value="session.family.id"
      @change="choose"
    >
      <option v-for="{ id, name } in adult.families" :key="id" :value="id">{{ name }}</option>
    </select>
    <RouterLink :to="{ name: 'parent' }">Parent</RouterLink>
    <RouterLink :to="{ name: 'dashboard' }">Écran commun</RouterLink>
    <RouterLink :to="{ name: 'pot' }">Cagnotte</RouterLink>
    <RouterLink :to="{ name: 'bank' }">Banque</RouterLink>
    <RouterLink :to="{ name: 'catalogue' }">Catalogue</RouterLink>
    <RouterLink :to="{ name: 'settings' }">Réglages</RouterLink>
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
nav > button {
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
