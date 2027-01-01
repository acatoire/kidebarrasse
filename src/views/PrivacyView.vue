<script setup lang="ts">
import SeaHeader from '@/components/SeaHeader.vue'
import { contact } from '@/contact'
import { hasPush } from '@/notifications/push'
</script>

<template>
  <SeaHeader>
    <h1>Confidentialité</h1>
  </SeaHeader>
  <main class="page">
    <section class="panel">
      <h2>En deux mots</h2>
      <p>
        L'appli garde le moins possible sur les enfants. Seuls les adultes de la famille le voient,
        et ils peuvent tout effacer. Pas de publicité, pas de mesure d'audience, rien n'est vendu.
      </p>
    </section>
    <section class="panel">
      <h2>Ce qui est gardé</h2>
      <ul>
        <li>
          <strong>Les enfants</strong> : un prénom (un surnom marche aussi), un animal, un code de 3
          chiffres, les tâches, les récompenses demandées, l'argent de poche, le coffre, les envies
          et les objets proposés à la vente.
        </li>
        <li>
          <strong>Les adultes</strong> : le prénom, et ce que Google donne pour se connecter, c'est
          à dire l'adresse e-mail, le nom et la photo du compte. La famille ne voit que le prénom,
          et les gros mots déclarés pour la cagnotte.
        </li>
        <li>
          <strong>Les proches</strong> qui ont une fiole à gros mots : un prénom ou un surnom, et le
          nombre de gros mots.
        </li>
        <li><strong>Les appareils reliés</strong> : un nom et un numéro au hasard.</li>
        <li v-if="hasPush">
          <strong>Les appareils prévenus</strong> : si tu actives les notifications, l'adresse
          technique de ton téléphone ou de ton ordinateur.
        </li>
      </ul>
      <p>
        Jamais demandés : le nom de famille, la date de naissance, une photo, l'adresse ou la
        position d'un enfant.
      </p>
    </section>
    <section class="panel">
      <h2>Pourquoi, et qui le voit</h2>
      <p>
        Ces informations servent à faire marcher l'appli pour la famille, à la demande de ses
        adultes. Les voient : les adultes de la famille, tous avec les mêmes droits, et les
        appareils qu'ils ont reliés. Un enfant n'a pas de compte : c'est un adulte qui décide pour
        lui.
      </p>
    </section>
    <section class="panel">
      <h2>Où, et combien de temps</h2>
      <p>
        Les données de la famille sont à Paris, dans la base Firestore de Google. Les comptes des
        adultes et l'identité des appareils sont gérés par Firebase Authentication, un service de
        Google aux États-Unis. Le site est hébergé par OVH, en France, qui note les adresses des
        visites, comme tout hébergeur.
      </p>
      <p v-if="hasPush">
        Les notifications sont préparées et envoyées par Cloudflare, dont les serveurs sont répartis
        dans le monde : il garde l'adresse technique des appareils prévenus, et rien sur la famille.
        Les messages, comme « Sacha a fini une tâche », passent par le service de ton navigateur
        (Google, Apple, Mozilla ou Microsoft), chiffrés : lui ne peut pas les lire. Désactiver les
        notifications, te déconnecter ou supprimer ton compte efface cette adresse.
      </p>
      <p>
        Tout est gardé jusqu'à ce qu'un adulte l'efface. Retirer un enfant efface ce qui est à lui.
        Effacer la famille efface tout, tout de suite. Le téléphone garde seulement de quoi rester
        connecté.
      </p>
    </section>
    <section class="panel">
      <h2>Tes droits</h2>
      <p>
        Dans les réglages, tu peux tout voir, corriger, effacer la famille et supprimer ton compte.
        Pour le reste, une copie de tes données ou une question, écris à la personne qui en répond :
      </p>
      <p v-if="contact">
        <strong>{{ contact.name }}</strong>,
        <a :href="`mailto:${contact.email}`">{{ contact.email }}</a>.
      </p>
      <p v-else>Cette version sert aux essais : elle n'ouvre pas de vrai compte.</p>
      <p>
        Si la réponse ne te convient pas, tu peux t'adresser à la
        <a href="https://www.cnil.fr/fr/plaintes" rel="noreferrer">CNIL</a>.
      </p>
    </section>
  </main>
</template>

<style scoped>
ul {
  display: grid;
  gap: 0.6rem;
  margin: 0;
  padding-left: 1.2rem;
}
</style>
