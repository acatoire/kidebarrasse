<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import NotificationSettings from '@/components/NotificationSettings.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import { browserOf, placeOf, type Place } from '@/notifications/place'
import { hasPush } from '@/notifications/push'
import router from '@/router'
import { adult, forChildren, nextPage, session } from '@/session'

// How to allow the notifications, and above all how to allow them again: once refused, only the settings of the browser
// or of the phone can. The names of the menus are those of Google's and Apple's own help, in French

const { userAgent, maxTouchPoints } = navigator
const here = placeOf({
  userAgent,
  maxTouchPoints,
  isInstalled: Boolean(window.matchMedia?.('(display-mode: standalone)').matches),
})
const browser = browserOf(userAgent, 'brave' in navigator)
const phoneBrowser = here === 'android' ? browser : 'ton navigateur'
/** As the phone lists it. */
const site = location.host

const NAMES: Record<Place, string> = {
  android: 'Sur Android, dans le navigateur',
  installed: "Sur Android, avec l'icône Kidébarrasse",
  iphone: 'Sur iPhone ou iPad',
  computer: 'Sur un ordinateur',
}
/** The one that is needed comes first, and open. */
const places = computed(() => {
  const all = Object.keys(NAMES) as Place[]
  return [here, ...all.filter((place) => place !== here)]
})

/** Back to where one was, or to the start for someone who opened the link. */
const leave = () =>
  router.options.history.state.back ? router.back() : void router.push({ name: nextPage.value })
</script>

<template>
  <SeaHeader>
    <div class="title">
      <h1>Être prévenu</h1>
      <button type="button" class="button dark" @click="leave">Retour</button>
    </div>
  </SeaHeader>
  <main class="page">
    <template v-if="hasPush">
      <NotificationSettings v-if="adult && !forChildren" help />
      <section v-else class="panel">
        <h2>Sur cet appareil</h2>
        <p>Connecte-toi comme parent : un bouton pour les activer apparaîtra ici.</p>
        <RouterLink v-if="!session" class="button" :to="{ name: 'home' }">Me connecter</RouterLink>
      </section>
    </template>

    <section class="panel">
      <h2>Si c'est bloqué</h2>
      <p>
        Si tu as répondu non une fois, l'appli n'a plus le droit de te redemander. Il faut d'abord
        la débloquer dans les réglages : ça prend une minute.
      </p>

      <details v-for="place in places" :key="place" :open="place === here">
        <summary>{{ NAMES[place] }}</summary>

        <template v-if="place === 'android'">
          <ol>
            <li>
              Ouvre Kidébarrasse. Touche l'icône
              <span class="icon" aria-label="avec deux curseurs" role="img">
                <AppIcon name="settings" />
              </span>
              à gauche de l'adresse, tout en haut.
            </li>
            <li>
              Touche <b>Autorisations</b>, puis <b>Réinitialiser les autorisations</b>. Si tu vois
              <b>Notifications</b>, tu peux aussi choisir <b>Autoriser</b>.
            </li>
            <li>Reviens ici, et touche <b>Activer sur cet appareil</b>.</li>
            <li>Le navigateur te redemande. Réponds <b>Autoriser</b>.</li>
          </ol>
          <p>
            Tu ne trouves pas l'icône ? Passe par le menu <b>⋮</b> du navigateur, puis
            <b>Commandes du site</b> ou <b>Paramètres des sites</b>.
          </p>
          <h3>Il ne te demande rien, ou c'est toujours bloqué ?</h3>
          <p>C'est Android qui bloque. Il a son propre interrupteur pour chaque site.</p>
          <ol>
            <li>
              Ouvre les <b>Paramètres</b> du téléphone, puis <b>Notifications</b> et
              <b>Notifications des applis</b>.
            </li>
            <li>Touche {{ phoneBrowser }}, et vérifie que ses notifications sont activées.</li>
            <li>Plus bas, sous <b>Sites</b>, touche <b>{{ site }}</b>.</li>
            <li>Active <b>Afficher les notifications</b>, comme ici :</li>
          </ol>
          <div class="screen" aria-hidden="true">
            <p>{{ site }}</p>
            <div>Afficher les notifications <i></i></div>
          </div>
          <p>
            Si Android te laisse choisir, prends <b>Par défaut</b> : en <b>Silencieux</b>, rien ne
            sonne. Puis reviens ici, et touche <b>Activer sur cet appareil</b>.
          </p>
        </template>

        <template v-else-if="place === 'installed'">
          <ol>
            <li>Garde le doigt appuyé sur l'icône de Kidébarrasse, sur l'écran d'accueil.</li>
            <li>Touche <b>Infos sur l'appli</b>, ou le petit <b>i</b>.</li>
            <li>Touche <b>Notifications</b>, et active-les.</li>
            <li>Rouvre Kidébarrasse, et touche <b>Activer sur cet appareil</b>.</li>
          </ol>
        </template>

        <template v-else-if="place === 'iphone'">
          <p>Sur iPhone, seule une appli de l'écran d'accueil peut te prévenir.</p>
          <ol>
            <li>Ouvre Kidébarrasse dans <b>Safari</b>.</li>
            <li>Touche <b>Partager</b>, puis <b>Sur l'écran d'accueil</b>, et <b>Ajouter</b>.</li>
            <li>Ouvre Kidébarrasse avec sa nouvelle icône, et connecte-toi.</li>
            <li>Sur la page Parent, touche <b>Activer sur cet appareil</b>.</li>
          </ol>
          <p>
            <strong>Tu avais refusé ?</strong> Ouvre <b>Réglages</b>, puis <b>Notifications</b>,
            <b>Kidébarrasse</b>, et autorise-les.
          </p>
        </template>

        <template v-else>
          <ol>
            <li>Ouvre Kidébarrasse, et clique sur l'icône à gauche de l'adresse.</li>
            <li>Active <b>Notifications</b>.</li>
            <li>Recharge la page, et clique sur <b>Activer sur cet appareil</b>.</li>
          </ol>
          <p>
            <strong>Avec Brave</strong>, il faut aussi ouvrir ses <b>Paramètres</b>, puis
            <b>Confidentialité et sécurité</b>, et activer
            <b>Utiliser les services de Google de messagerie push</b>.
          </p>
        </template>
      </details>
    </section>

    <section class="panel">
      <h2>C'est activé, mais rien ne sonne</h2>
      <ul>
        <li>
          Touche <b>M'envoyer un essai</b>, en haut de cette page, puis ferme l'appli : la
          notification doit arriver en quelques secondes.
        </li>
        <li>
          Ton téléphone ne sonne pas pour ce qui se passe <b>sur lui</b> : il faut qu'un enfant
          touche une tâche sur la tablette, ou sur le téléphone d'un autre parent.
        </li>
        <li>
          Il sonne pour la première chose. Les suivantes s'ajoutent en silence, sauf si un enfant
          demande une récompense.
        </li>
        <li>Regarde s'il est en silencieux, ou en mode <b>Ne pas déranger</b>.</li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
}

ol,
ul {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding-left: 1.4rem;
}

details {
  border-top: 2px solid #cfe3e3;
}

details p,
details ol {
  margin-bottom: 0.75rem;
}

h3 {
  margin: 0.5rem 0;
  font-size: 1.05rem;
}

/* The screen of Android, with its switch on */
.screen {
  display: grid;
  gap: 0.75rem;
  max-width: 21rem;
  margin: 0.25rem auto 1rem;
  padding: 1rem;
  border-radius: 1.25rem;
  background: #141b1c;
  color: #dfe5e6;
}

.screen p {
  margin: 0;
  font-size: 1.05rem;
  overflow-wrap: anywhere;
}

.screen div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.9rem 1rem;
  border-radius: 2rem;
  background: #265a60;
  color: #c3f2f7;
  font-size: 0.95rem;
  font-weight: 700;
}

.screen i {
  position: relative;
  flex: none;
  width: 3rem;
  height: 1.75rem;
  border-radius: 1rem;
  background: #9fe3ea;
}

.screen i::after {
  position: absolute;
  top: 0.2rem;
  right: 0.2rem;
  width: 1.35rem;
  height: 1.35rem;
  border-radius: 50%;
  background: #0d4a50;
  content: '';
}

/* As the browser draws it */
.icon {
  display: inline-grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  background: var(--sky);
  vertical-align: middle;
}

.icon :deep(svg) {
  width: 1.2rem;
  height: 1.2rem;
}
</style>
