<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import router from '@/router'
import { adult, forChildren, isLent, leaveDemo, openFamily, session, takeBack } from '@/session'

import AppIcon, { type IconName } from './AppIcon.vue'
import CodePad from './CodePad.vue'

const PAGES: { page: IconName; name: string; short?: string }[] = [
  { page: 'parent', name: 'Parent' },
  { page: 'dashboard', name: 'Écran commun', short: 'Écran' },
  { page: 'pot', name: 'Cagnotte' },
  { page: 'bank', name: 'Banque' },
  { page: 'catalogue', name: 'Catalogue' },
  { page: 'settings', name: 'Réglages' },
]

/** Someone in several families chooses the one on screen. */
const choice = computed(() => {
  const families = adult.value?.families ?? []
  return !session.value?.demo && families.length > 1 ? families : null
})
const choose = (event: Event) => openFamily((event.target as HTMLSelectElement).value)

const asking = ref(false)
function check(code: string) {
  if (!takeBack(code)) return false
  void router.push({ name: 'parent' })
  return true
}
</script>

<template>
  <nav v-if="isLent" class="bar" aria-label="Famille">
    <button type="button" class="link" @click="asking = true">Rendre le téléphone</button>
    <CodePad
      v-if="asking"
      title="Pour les parents"
      hint="Le code choisi en prêtant le téléphone"
      :length="4"
      :check="check"
      @close="asking = false"
    />
  </nav>
  <nav v-else-if="session?.device" class="bar" aria-label="Appareil">
    <RouterLink class="link" :to="{ name: 'dashboard' }">Accueil</RouterLink>
    <RouterLink class="link" :to="{ name: 'about' }">Comment ça marche ?</RouterLink>
    <RouterLink class="link" :to="{ name: 'device' }">Cet appareil</RouterLink>
  </nav>
  <div v-else-if="session && !forChildren" class="bar" :class="{ alone: !session.demo && !choice }">
    <div v-if="session.demo" class="family">
      <span>Famille inventée, rien n'est enregistré</span>
      <button type="button" class="link" @click="leaveDemo">Quitter</button>
    </div>
    <div v-else-if="choice" class="family">
      <select aria-label="Famille" :value="session.family.id" @change="choose">
        <option v-for="{ id, name } in choice" :key="id" :value="id">{{ name }}</option>
      </select>
    </div>
    <nav class="tabs" aria-label="Pages">
      <RouterLink
        v-for="{ page, name, short } in PAGES"
        :key="page"
        :to="{ name: page }"
        :aria-label="name"
      >
        <AppIcon :name="page" />
        <span class="long">{{ name }}</span>
        <span class="short">{{ short ?? name }}</span>
      </RouterLink>
    </nav>
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1.25rem;
  padding: 0.35rem 1.25rem;
  background: var(--ink);
  color: #fff;
  font-size: 0.95rem;
}

.link {
  display: inline-flex;
  align-items: center;
  min-height: 2.6rem;
  padding: 0;
  border: 0;
  background: none;
  color: #fff;
  text-decoration: underline;
}

.family {
  display: flex;
  align-items: center;
  gap: 1.1rem;
  min-width: 0;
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

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.2rem;
}

.tabs a {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.5rem;
  padding: 0 0.8rem;
  border-radius: 1.25rem;
  color: var(--mist);
  text-decoration: none;
}

.tabs [aria-current] {
  background: var(--sky);
  color: var(--ink);
  font-weight: 700;
}

.short {
  display: none;
}

/* On a tablet standing, six pages on one line */
@media (30rem <= width < 60rem) {
  .tabs {
    flex-wrap: nowrap;
  }

  .tabs a {
    padding: 0 0.6rem;
  }

  .long {
    display: none;
  }

  .short {
    display: inline;
  }
}

/* On a phone, the pages are at the bottom, under the thumb. The title of the page says where one is */
@media (width < 30rem) {
  .bar {
    padding: 0 0.9rem;
    font-size: 0.85rem;
  }

  .alone {
    padding: 0;
  }

  .family {
    flex: 1;
    justify-content: space-between;
  }

  .link {
    min-height: 2.75rem;
  }

  .tabs {
    position: fixed;
    inset: auto 0 0;
    z-index: 1;
    flex-wrap: nowrap;
    gap: 0;
    padding: 0.25rem 0.25rem calc(0.25rem + env(safe-area-inset-bottom));
    background: var(--ink);
    box-shadow: 0 -2px 10px rgb(8 41 59 / 35%);
  }

  .tabs a {
    flex: 1 1 0;
    flex-direction: column;
    justify-content: center;
    gap: 0.1rem;
    min-width: 0;
    min-height: 3.1rem;
    padding: 0;
    border-radius: 0.8rem;
    font-size: clamp(0.68rem, 3.1vw, 0.78rem);
  }

  .long {
    display: none;
  }

  .short {
    display: inline;
  }
}
</style>
