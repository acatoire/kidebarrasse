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
    <div v-if="session.demo" class="family">
      <span>Famille inventée<span class="more">, rien n'est enregistré</span></span>
      <button type="button" @click="leaveDemo">Quitter l'essai</button>
    </div>
    <div v-else-if="adult && adult.families.length > 1" class="family">
      <select aria-label="Famille" :value="session.family.id" @change="choose">
        <option v-for="{ id, name } in adult.families" :key="id" :value="id">{{ name }}</option>
      </select>
    </div>
    <RouterLink :to="{ name: 'parent' }">Parent</RouterLink>
    <RouterLink :to="{ name: 'dashboard' }" aria-label="Écran commun"
      >Écran<span class="more">&nbsp;commun</span></RouterLink
    >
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

.family {
  display: flex;
  align-items: center;
  gap: 1.1rem;
  min-width: 0;
}

a,
nav button {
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

/* On a phone, the family on a line, and all the pages on the next */
@media (width < 30rem) {
  nav {
    justify-content: space-between;
    gap: 0 0.3rem;
    padding: 0 0.75rem;
    font-size: 0.86rem;
  }

  .family {
    flex-basis: 100%;
    justify-content: space-between;
    margin-bottom: -0.6rem;
  }

  .more {
    display: none;
  }

  a,
  nav button {
    min-height: 2.75rem;
  }
}

@media (width < 23.5rem) {
  nav {
    font-size: 0.8rem;
  }
}
</style>
