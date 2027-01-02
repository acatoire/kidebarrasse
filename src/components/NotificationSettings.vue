<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import { pushState, tryOut, turnOff, turnOn, usePushState } from '@/notifications/push'

/** `offer` only shows what there is to do, until one says no. `help` is for the page that explains how. */
const { offer = false, help = false } = defineProps<{ offer?: boolean; help?: boolean }>()

const DECLINED = 'kidebarrasse:no-notifications'
const declined = ref(localStorage.getItem(DECLINED) !== null)
function decline() {
  localStorage.setItem(DECLINED, 'true')
  declined.value = true
}

const message = ref('')
const isShown = computed(() =>
  offer
    ? !declined.value && (['off', 'install'].includes(pushState.value) || message.value !== '')
    : pushState.value !== 'unknown',
)

const busy = ref(false)
usePushState()

/** Does it, and says how it went. */
async function change(act: () => Promise<string>) {
  busy.value = true
  message.value = ''
  try {
    message.value = await act()
  } catch {
    message.value = "Ça n'a pas marché. Vérifie ta connexion, puis réessaie."
  }
  busy.value = false
}
const allow = () =>
  change(async () =>
    (await turnOn())
      ? ''
      : "Le navigateur n'a pas donné l'autorisation. S'il ne t'a rien demandé, il est bloqué dans les paramètres du téléphone.",
  )
const test = () =>
  change(async () => {
    await tryOut()
    return 'Envoyé ! Ça doit sonner dans quelques secondes.'
  })
const stop = () =>
  change(async () => {
    await turnOff()
    return ''
  })
</script>

<template>
  <section v-if="isShown" class="panel" aria-labelledby="notifications">
    <h2 id="notifications">{{ help ? 'Sur cet appareil' : 'Notifications' }}</h2>
    <p v-if="pushState === 'on'">
      C'est activé : cet appareil te prévient quand un enfant a fini une tâche ou demande quelque
      chose.
    </p>
    <p v-else-if="pushState === 'off' && help">
      Touche le bouton : le navigateur te demande l'autorisation. Réponds <b>Autoriser</b>.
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
      Cet appareil bloque les notifications de Kidébarrasse.
      {{
        help
          ? 'Suis les étapes plus bas : le bouton pour les activer apparaîtra ici tout seul.'
          : 'Il faut les autoriser dans ses réglages.'
      }}
    </p>
    <p v-else>Ce navigateur ne permet pas les notifications.</p>
    <div class="answers">
      <button
        v-if="pushState === 'off'"
        type="button"
        class="button"
        :disabled="busy"
        @click="allow"
      >
        Activer sur cet appareil
      </button>
      <template v-if="pushState === 'on' && !offer">
        <button type="button" class="button" :disabled="busy" @click="test">
          M'envoyer un essai
        </button>
        <button type="button" class="outline" :disabled="busy" @click="stop">Désactiver</button>
      </template>
      <button v-if="offer" type="button" class="outline" @click="decline">Non merci</button>
      <RouterLink
        v-if="!help && (!offer || message)"
        class="how"
        :to="{ name: 'notification-help' }"
      >
        {{ pushState === 'on' ? 'Rien ne sonne ?' : 'Comment faire ?' }}
      </RouterLink>
    </div>
    <p role="status" class="told">{{ message }}</p>
  </section>
</template>

<style scoped>
.answers {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}

.answers:empty,
.told:empty {
  display: none;
}

.told {
  font-weight: 700;
}

.how {
  padding-block: 0.4rem;
}
</style>
