<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import { pushState, readPushState, turnOff, turnOn } from '@/notifications/push'

/** `offer` only shows what there is to do, until one says no. */
const { offer = false } = defineProps<{ offer?: boolean }>()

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
onMounted(readPushState)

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
      Cet appareil refuse les notifications de Kidébarrasse. Autorise-les dans les réglages du
      navigateur.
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
    </div>
    <p v-if="failed" role="alert">Ça n'a pas marché. Vérifie ta connexion, puis réessaie.</p>
  </section>
</template>

<style scoped>
.answers {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
