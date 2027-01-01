<script setup lang="ts">
import { RouterLink } from 'vue-router'

import ChestIcon from '@/components/ChestIcon.vue'
import GoalDots from '@/components/GoalDots.vue'
import SeaAnimal from '@/components/SeaAnimal.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import { MONTH_GOAL } from '@/family/balance'
import { baseChores, baseRewards } from '@/family/catalogue'
import { SWEAR } from '@/family/pot'
import type { DailyChore } from '@/family/types'
import FlaskView from '@/flask/FlaskView.vue'
import { hasPush } from '@/notifications/push'
import router from '@/router'
import { hasAccounts, nextPage, session } from '@/session'

// The whole idea of the app, for a child who reads alone: short sentences, one thing at a time. The details are for the
// parents, at the end. It follows docs/specification.md

const chores = baseChores([])
const table = chores.find((one): one is DailyChore => one.kind === 'daily' && one.id === 'table')!
const car = chores.find(({ id }) => id === 'car')!
const carPrice = car.kind === 'extra' ? car.price : 0
const rewardsOf = (...ids: string[]) =>
  baseRewards()
    .filter(({ id }) => ids.includes(id))
    .sort((a, b) => a.price - b.price)
const small = rewardsOf('film', 'camping', 'pyjama')
const big = rewardsOf('film', 'console', 'camping', 'pyjama', 'zoo')

const euros = [
  { name: 'Manga', price: 7 },
  { name: 'Petit Lego', price: 15 },
  { name: 'Casque audio', price: 30 },
]

/** Back to where one was, or to the start for someone who opened the link. */
const leave = () =>
  router.options.history.state.back ? router.back() : void router.push({ name: nextPage.value })
</script>

<template>
  <SeaHeader>
    <div class="title">
      <h1>Comment ça marche&nbsp;?</h1>
      <button type="button" class="button dark" @click="leave">Retour</button>
    </div>
  </SeaHeader>
  <main class="page">
    <p class="lead">
      Tu aides à la maison, tu gagnes des goBilles, et tu choisis ta récompense&nbsp;!
    </p>

    <section class="panel">
      <h2><SeaAnimal animal="octopus" /> 1. Tu aides</h2>
      <p>Ouvre ta page, et touche ce que tu as fait. Un parent regarde, et dit oui.</p>
      <div class="goal">
        <strong>{{ table.name }}</strong>
        <GoalDots :done="3" :steps="table.steps" worth />
      </div>
      <p>
        À chaque fois, un rond se remplit. Les gros ronds donnent des goBilles&nbsp;:
        {{ table.steps[0]?.bonus }} au premier, {{ table.steps.at(-1)?.bonus }} en tout au dernier.
      </p>
      <p>Le lundi, on recommence&nbsp;!</p>
    </section>

    <section class="panel">
      <h2><SeaAnimal animal="fish" /> 2. Tu gagnes des goBilles</h2>
      <p>Ce sont des billes avec une tête de poisson. Elles tombent dans ta fiole.</p>
      <div class="sea">
        <FlaskView content="marbles" unit="goBilles" :amount="21" :marks="small" />
      </div>
      <p>
        Tu réussis tous tes objectifs pendant un mois&nbsp;?
        <strong>Ça fait {{ MONTH_GOAL }} goBilles&nbsp;: une soirée pyjama&nbsp;!</strong>
      </p>
      <p>Une grosse bêtise ou une crise peut t'en faire perdre quelques-unes.</p>
      <p>Tu en veux plus&nbsp;? Lave la voiture&nbsp;: +{{ carPrice }} d'un coup.</p>
    </section>

    <section class="panel">
      <h2><SeaAnimal animal="crab" /> 3. Tu choisis ta récompense</h2>
      <ul class="rewards">
        <li v-for="{ id, name, price } in big" :key="id">
          {{ name }} <strong>{{ price }}</strong>
        </li>
      </ul>
      <p>Une petite tout de suite, ou une grande plus tard&nbsp;? C'est toi qui choisis.</p>
      <p>
        Touche «&nbsp;Demander&nbsp;», et un parent te répond. S'il dit non, tes goBilles reviennent
        dans ta fiole.
      </p>
    </section>

    <section class="panel">
      <h2><SeaAnimal animal="turtle" /> 4. Tu as aussi de vrais euros</h2>
      <p>C'est ton argent de poche. Tes parents le gardent, et l'appli compte les pièces.</p>
      <div class="sea"><FlaskView content="coins" unit="euros" :amount="18" :marks="euros" /></div>
      <p>Une goBille n'est pas un euro&nbsp;: on ne les échange pas.</p>
    </section>

    <section class="panel sand">
      <h2><SeaAnimal animal="starfish" /> 5. Tu remplis ton coffre</h2>
      <div class="chest">
        <ChestIcon open />
        <p>Tu rêves d'un vélo&nbsp;? Mets des euros de côté dans ton coffre.</p>
      </div>
      <p>
        Chaque mois, tes parents peuvent en ajouter un peu. Ça s'appelle des
        <strong>intérêts</strong>. Plus ton coffre est plein, plus ils ajoutent.
      </p>
      <p>Joue avec le simulateur, pour voir dans combien de temps tu l'auras.</p>
    </section>

    <section class="panel">
      <h2><SeaAnimal animal="whale" /> 6. Toute la famille a une cagnotte</h2>
      <p>
        Un jouet ne te sert plus&nbsp;? Propose de le vendre. L'argent va dans la cagnotte, pour
        faire quelque chose tous ensemble.
      </p>
      <p>
        Un adulte dit un gros mot&nbsp;? Touche le bouton, et il met {{ SWEAR }} centimes dans la
        cagnotte&nbsp;! Même tata ou tonton peut avoir sa fiole à gros mots.
      </p>
    </section>

    <section class="panel">
      <h2>Pour les parents</h2>
      <details>
        <summary>Qui décide&nbsp;?</summary>
        <p>
          Toujours un adulte. Rien n'est gagné ni dépensé sans votre oui. Tous les adultes de la
          famille ont les mêmes droits.
        </p>
      </details>
      <details>
        <summary>Et quand ça se passe mal&nbsp;?</summary>
        <p>
          Sur la page Parent, vous pouvez enlever 1, 3 ou 5 goBilles pour une bêtise, une crise ou
          une mauvaise note. La fiole ne descend jamais sous zéro. Dites à l'enfant pourquoi&nbsp;:
          l'appli garde la raison dans l'historique de la Banque, mais ne la lui montre pas.
        </p>
      </details>
      <details>
        <summary>Qui a besoin d'un compte&nbsp;?</summary>
        <p>
          Un adulte, avec son compte Google. Il crée la famille et invite les autres adultes. Les
          enfants n'ont pas de compte&nbsp;: un prénom ou un surnom suffit.
        </p>
        <p>
          Ils utilisent une tablette de la maison, reliée une fois pour toutes, ou votre téléphone
          quand vous le leur prêtez. Un code de 3 chiffres peut protéger la page de chacun.
        </p>
      </details>
      <details>
        <summary>Au quotidien, ou en plus&nbsp;?</summary>
        <p>
          <strong>Au quotidien</strong>&nbsp;: ce qu'on attend toutes les semaines. Une fois ne
          rapporte rien, c'est l'objectif de la semaine qui compte. Le petit bonus arrive en chemin,
          et le grand le remplace.
        </p>
        <p>
          <strong>En plus</strong>&nbsp;: les coups de main. Ils rapportent leur prix à chaque fois.
        </p>
      </details>
      <details>
        <summary>Combien ça doit rapporter&nbsp;?</summary>
        <p>
          Un repère&nbsp;: {{ MONTH_GOAL }} goBilles pour un mois où tous les objectifs sont
          atteints. C'est le prix d'une soirée pyjama. Camper dans le salon en coûte 20, donc deux
          semaines. Le zoo en coûte 80, donc deux mois.
        </p>
        <p>
          Dans le catalogue, «&nbsp;Comparer tous les prix&nbsp;» montre ce que le mois rapporte à
          chaque enfant, et équilibre les bonus pour vous.
        </p>
      </details>
      <details>
        <summary>Pourquoi des goBilles et des euros&nbsp;?</summary>
        <p>
          Les goBilles se gagnent en aidant, et se dépensent en récompenses. Les euros sont l'argent
          de poche&nbsp;: ils tombent chaque semaine ou chaque mois, même sans aider. L'un ne
          devient jamais l'autre.
        </p>
        <p>
          L'appli ne touche à aucun vrai argent. Elle note ce que vous gardez pour chaque enfant.
        </p>
      </details>
      <details>
        <summary>Comment le coffre grandit-il&nbsp;?</summary>
        <p>
          Vous choisissez la part de l'argent de poche qui y va toute seule, et les intérêts de
          chaque mois, avec un maximum. C'est vous qui les payez.
        </p>
        <p>
          Dans le simulateur, l'enfant compare&nbsp;: attendre et épargner, ou emprunter et payer
          plus. Les prêts n'existent que là, pour jouer.
        </p>
      </details>
      <details>
        <summary>Et pendant les vacances, ou la garde alternée&nbsp;?</summary>
        <p>
          Mettez la semaine en pause dans les réglages&nbsp;: les objectifs ne comptent pas, et
          l'enfant ne perd rien.
        </p>
      </details>
      <details v-if="hasPush">
        <summary>Peut-on être prévenu&nbsp;?</summary>
        <p>
          Oui, chaque parent sur son téléphone, quand un enfant a fini une tâche ou demande quelque
          chose. Ça s'active sur la page Parent.
          <RouterLink :to="{ name: 'notification-help' }">Comment faire</RouterLink>
        </p>
      </details>
      <details>
        <summary>Que deviennent nos données&nbsp;?</summary>
        <p>
          Seuls les adultes de la famille et les appareils qu'ils ont reliés les voient. Pas de
          publicité, rien n'est vendu, et tout s'efface.
          <RouterLink :to="{ name: 'privacy' }">Tout lire</RouterLink>
        </p>
      </details>
    </section>

    <section v-if="!session" class="panel">
      <h2>On essaie&nbsp;?</h2>
      <RouterLink class="button" :to="{ name: 'trial' }">Essayer sans compte</RouterLink>
      <RouterLink v-if="hasAccounts" class="button dark" :to="{ name: 'home' }">
        Créer ma famille
      </RouterLink>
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

.lead {
  color: #fff;
  font-size: 1.3rem;
  font-weight: 700;
}

h2 {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

h2 svg {
  flex: none;
  width: 2.6rem;
  height: 2.6rem;
}

.panel > p {
  font-size: 1.1rem;
}

.goal {
  --dot: var(--water);
  --dot-filled: var(--water);

  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem 1rem;
  padding: 0.6rem 1rem;
  border: 3px solid var(--water);
  border-radius: 1.25rem;
  background: #fff;
}

/* The flask is drawn for the dark of the sea */
.sea {
  display: flex;
  padding: 0.9rem;
  border-radius: 1.1rem;
  background: var(--water);
}

.rewards {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.rewards li {
  padding: 0.4rem 0.9rem;
  border-radius: 1.3rem;
  background: var(--water);
  color: #fff;
}

.sand {
  background: var(--sand);
  color: var(--wood);
}

.chest {
  display: flex;
  align-items: center;
  gap: 1rem;
  font-size: 1.1rem;
}

.chest svg {
  flex: none;
  width: 6rem;
}

details p {
  margin-bottom: 0.6rem;
}
</style>
