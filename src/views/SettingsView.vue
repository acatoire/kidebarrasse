<script setup lang="ts">
import { computed, ref, toRaw } from 'vue'
import { RouterLink } from 'vue-router'

import ChildrenFields from '@/components/ChildrenFields.vue'
import InviteAdult from '@/components/InviteAdult.vue'
import NotificationSettings from '@/components/NotificationSettings.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import { isPaused } from '@/family/rules'
import { addDays, dayOf, weekOf } from '@/family/week'
import { hasPush } from '@/notifications/push'
import {
  adult,
  deleteAccount,
  quitFamily,
  session,
  signOut,
  unlinkDevice,
  useFamily,
  useStore,
} from '@/session'

const store = useStore()
const family = await useFamily()
const isReal = computed(() => session.value?.demo === false)

const message = ref('')
const busy = ref(false)
async function tryTo(act: () => Promise<unknown>, done = '') {
  message.value = ''
  busy.value = true
  try {
    await act()
    message.value = done
  } catch {
    message.value = "Ça n'a pas marché. Vérifie ta connexion, puis réessaie."
  } finally {
    busy.value = false
  }
}

// ── The family

const form = ref({
  name: family.value.name,
  currency: family.value.currency,
  children: structuredClone(toRaw(family.value).children),
})
function save() {
  const { name, currency, children } = form.value
  const kept = new Set(children.map(({ id }) => id))
  const gone = family.value.children.filter(({ id }) => !kept.has(id))
  const names = gone.map(({ firstName }) => firstName).join(', ')
  const sure = `Retirer ${names} efface aussi ses tâches, ses ${family.value.currency} et son argent de poche. On ne peut pas revenir en arrière. Continuer ?`
  if (gone.length > 0 && !window.confirm(sure)) return
  return tryTo(
    () =>
      store.saveFamily({
        name: name.trim(),
        currency: currency.trim(),
        children: children.map((child) => ({
          ...toRaw(child),
          firstName: child.firstName.trim(),
        })),
      }),
    "C'est enregistré.",
  )
}

// ── Pauses

const monday = weekOf(dayOf(new Date()))
const weeks = [
  { name: 'Cette semaine', week: monday },
  { name: 'La semaine prochaine', week: addDays(monday, 7) },
]
const pause = (childId: string, week: string, event: Event) =>
  tryTo(() => store.pause(childId, week, (event.target as HTMLInputElement).checked))

// ── Leaving. This page is closed meanwhile

const tellFailure = () =>
  window.alert("Ça n'a pas marché jusqu'au bout. Vérifie ta connexion, puis recommence.")

const alone = computed(() => family.value.adults.length < 2)
function leave() {
  const sure = alone.value
    ? 'Tu es le seul adulte : la famille sera effacée avec tout ce qu’elle contient. Continuer ?'
    : 'Quitter cette famille ? Les autres adultes la gardent.'
  if (window.confirm(sure)) quitFamily('leave').catch(tellFailure)
}
function erase() {
  const typed = window.prompt(
    `Tout sera effacé, pour tous les adultes, sans retour possible. Pour confirmer, tape le nom de la famille : ${family.value.name}`,
  )
  if (typed?.trim() === family.value.name) {
    quitFamily('erase').catch(tellFailure)
  }
}
function erased() {
  const sure =
    'Supprimer ton compte ? Les familles où tu es le seul adulte seront effacées. On ne peut pas revenir en arrière.'
  if (window.confirm(sure)) deleteAccount().catch(tellFailure)
}
</script>

<template>
  <SeaHeader>
    <h1>Réglages</h1>
  </SeaHeader>
  <main class="page">
    <p v-if="message" class="message" role="status">{{ message }}</p>
    <form class="panel" @submit.prevent="save">
      <h2>La famille</h2>
      <label class="field">
        Son nom
        <input v-model="form.name" required maxlength="40" />
      </label>
      <label class="field">
        Le nom de votre monnaie
        <input v-model="form.currency" required maxlength="20" />
      </label>
      <ChildrenFields v-model="form.children" with-code />
      <button class="button" :disabled="busy">Enregistrer</button>
    </form>

    <section class="panel">
      <h2>Mettre en pause</h2>
      <p>
        Vacances, maladie, semaine chez l'autre parent : les objectifs ne comptent pas, et l'enfant
        ne perd rien.
      </p>
      <fieldset v-for="{ name, week } in weeks" :key="week">
        <legend>{{ name }}</legend>
        <label v-for="child in family.children" :key="child.id" class="choice">
          <input
            type="checkbox"
            :checked="isPaused(family, child.id, week)"
            @change="pause(child.id, week, $event)"
          />
          {{ child.firstName }}
        </label>
      </fieldset>
    </section>

    <template v-if="isReal">
      <NotificationSettings v-if="hasPush" />

      <section class="panel">
        <h2>Les adultes</h2>
        <p>Tous ont les mêmes droits.</p>
        <ul>
          <li v-for="{ id, firstName } in family.adults" :key="id">
            {{ firstName }}{{ id === adult?.id ? ' (toi)' : '' }}
          </li>
        </ul>
        <InviteAdult :family-name="family.name" />
      </section>

      <section class="panel">
        <h2>Les appareils</h2>
        <p>
          Une vieille tablette ou l'ordinateur du salon peut montrer la famille, sans compte. Ouvre
          Kidébarrasse dessus, touche « Préparer cet appareil », puis scanne le code affiché avec ce
          téléphone.
        </p>
        <ul>
          <li v-for="{ id, name, childId } in family.devices" :key="id">
            <span
              >{{ name }},
              {{
                family.children.find((child) => child.id === childId)?.firstName ??
                'tous les enfants'
              }}</span
            >
            <button
              type="button"
              class="outline"
              :aria-label="`Retirer : ${name}`"
              @click="tryTo(() => unlinkDevice(id))"
            >
              Retirer
            </button>
          </li>
        </ul>
      </section>

      <section class="panel">
        <h2>Mon compte</h2>
        <RouterLink class="button dark" :to="{ name: 'new-family' }">Nouvelle famille</RouterLink>
        <button type="button" class="outline" @click="signOut">Se déconnecter</button>
        <button type="button" class="outline" :disabled="busy" @click="leave">
          Quitter cette famille
        </button>
        <button type="button" class="outline" :disabled="busy" @click="erase">
          Effacer cette famille
        </button>
        <button type="button" class="outline" :disabled="busy" @click="erased">
          Supprimer mon compte
        </button>
      </section>
    </template>
    <p class="links">
      <RouterLink class="light" :to="{ name: 'about' }">Comment ça marche ?</RouterLink>
      <RouterLink class="light" :to="{ name: 'privacy' }">Confidentialité</RouterLink>
    </p>
  </main>
</template>

<style scoped>
fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.5rem;
  margin: 0;
  padding: 0.4rem 1rem 0.6rem;
  border: 3px solid #cfe3e3;
  border-radius: 1.1rem;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-height: 3rem;
  border-top: 2px solid #cfe3e3;
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
}

.light {
  display: inline-block;
  padding-block: 0.4rem;
  color: #fff;
}
</style>
