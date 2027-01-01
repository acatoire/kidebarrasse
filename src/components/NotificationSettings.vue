<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import { pushState, turnOff, turnOn, usePushState } from '@/notifications/push'

/** `offer` only shows what there is to do, until one says no. `help` is for the page that explains how. */
const { offer = false, help = false } = defineProps<{ offer?: boolean; help?: boolean }>()

const DECLINED = 'kidebarrasse:no-notifications'
const declined = ref(localStorage.getItem(DECLINED) !== null)
function decline() {
  localStorage.setItem(DECLINED, 'true')
  declined.value = true
}

const isShown = computed(() =>
  offer
    ? !declined.value && ['off', 'install'].includes(pushState.value)
    : pushState.value !== 'unknown',
)

const busy = ref(false)
const failed = ref(false)
usePushState()

async function change(act: () => Promise<void>) {
  busy.value = true
  failed.value = false
  try {
    await act()
  } catch {
    failed.value = true
  }
  busy.value = false
}
</script>

<template>
  <section v-if="isShown" class="panel" aria-labelledby="notifications">
    <h2 id="notifications">Notifications</h2>
    <p v-if="pushState === 'on'">
      Cet appareil te prévient quand un enfant a fini une tâche ou demande quelque chose.
    </p>
    <p v-else-if="pushState === 'off'">
      Cet appareil peut te prévenir quand un enfant a fini une tâche ou demande quelque chose, même
      l'appli fermée.
    </p>
    <p v-else-if="pushState === 'install'">
      Pour les recevoir sur un iPhone, ajoute d'abord Kidébarrasse à l'écran d'accueil : touche
      Partager, puis « Sur l'écran d'accueil ». Ouvre-la ensuite depuis cet écran.
    </p>
    <p v-else-if="pushState === 'refused'">
      Cet appareil bloque les notifications de Kidébarrasse. Il faut les autoriser dans ses
      réglages.
    </p>
    <p v-else>Ce navigateur ne permet pas les notifications.</p>
    <div class="answers">
      <button
        v-if="pushState === 'off'"
        type="button"
        class="button"
        :disabled="busy"
        @click="change(turnOn)"
      >
        Activer sur cet appareil
      </button>
      <button
        v-if="pushState === 'on'"
        type="button"
        class="outline"
        :disabled="busy"
        @click="change(turnOff)"
      >
        Désactiver
      </button>
      <button v-if="offer" type="button" class="outline" @click="decline">Non merci</button>
      <RouterLink v-if="!help && !offer" class="how" :to="{ name: 'notification-help' }">
        {{ pushState === 'on' ? 'Rien ne sonne ?' : 'Comment faire ?' }}
      </RouterLink>
    </div>
    <p v-if="failed" role="alert">
      Ça n'a pas marché. Vérifie ta connexion, puis réessaie.
      <RouterLink v-if="offer" :to="{ name: 'notification-help' }">Comment faire ?</RouterLink>
    </p>
  </section>
</template>

<style scoped>
.answers {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}

.how {
  padding-block: 0.4rem;
}
</style>
