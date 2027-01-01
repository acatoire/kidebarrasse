<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import ChildTabs from '@/components/ChildTabs.vue'
import CodePad from '@/components/CodePad.vue'
import NotificationSettings from '@/components/NotificationSettings.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import { isNewGuest, SWEAR, swearerName } from '@/family/pot'
import { available, isPaused, timesDone } from '@/family/rules'
import type { Chore, Report } from '@/family/types'
import { dayOf, weekOf } from '@/family/week'
import { clearNotifications } from '@/notifications/push'
import { useSeen } from '@/now'
import router from '@/router'
import { lend, session, useFamily, useStore } from '@/session'
import { inEuros, rank } from '@/words'

const store = useStore()
const isReal = session.value?.demo === false
// What they announced is on this page
useSeen(() => void clearNotifications(session.value?.family.id ?? ''))
const family = await useFamily()

const nameOf = (childId: string) =>
  family.value.children.find(({ id }) => id === childId)?.firstName ?? ''

/** What a "yes" would do, once what was said before is accepted too. */
function effect({ childId, day }: Report, chore: Chore, before: Report[]): string {
  const when = day === dayOf(new Date()) ? '' : `, ${weekday(day)}`
  if (chore.kind === 'extra') return `+${chore.price} ${family.value.currency}${when}`
  const first = before.filter(
    (one) => one.childId === childId && one.choreId === chore.id && weekOf(one.day) === weekOf(day),
  ).length
  const next = timesDone(family.value, childId, chore.id, weekOf(day)) + first + 1
  return `${rank(next)} fois sur ${chore.steps.at(-1)?.times}${when}`
}

const weekday = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long' })

const waiting = computed(() => {
  const { chores, pot, reports, requests } = family.value
  return [
    ...reports
      .filter(({ status }) => status === 'waiting')
      .flatMap((report, i, all) => {
        const chore = chores.find(({ id }) => id === report.choreId)
        return chore
          ? [
              {
                id: report.id,
                who: nameOf(report.childId),
                what: chore.name,
                note: effect(report, chore, all.slice(0, i)),
              },
            ]
          : []
      }),
    ...requests
      .filter(({ status }) => status === 'waiting')
      .map(({ id, childId, name, price }) => ({
        id,
        who: nameOf(childId),
        what: name,
        note: `Demande à ${price} ${family.value.currency}`,
      })),
    ...pot
      .filter(({ kind, status }) => kind === 'swear' && status === 'proposed')
      .map((item) => ({
        id: item.id,
        who: swearerName(family.value, item),
        what: item.name,
        note: `+${inEuros(SWEAR)} dans la cagnotte${isNewGuest(family.value, item) ? ', et une nouvelle fiole' : ''}`,
      })),
  ]
})

const toSell = computed(
  () =>
    family.value.pot.filter(({ kind, status }) => kind === 'sale' && status === 'proposed').length,
)

const title = computed(() => {
  const count = waiting.value.length
  if (count === 0) return 'Tout est à jour'
  return count === 1 ? '1 réponse à donner' : `${count} réponses à donner`
})

const chosen = ref(family.value.children[0]?.id ?? '')
/** What comes back every day first, then the extras from the smallest to the biggest. */
const chores = computed(() => {
  const weight = (chore: Chore) => (chore.kind === 'daily' ? 0 : chore.price)
  return family.value.chores
    .filter(
      (chore) => chore.active && (chore.kind === 'extra' || chore.childIds.includes(chosen.value)),
    )
    .sort((a, b) => weight(a) - weight(b))
})

/** What a chore is worth: its price, or how far the goal is from its next bonus, and what that adds. */
function worth(chore: Chore): string {
  if (chore.kind === 'extra') return `+${chore.price}`
  const week = weekOf(dayOf(new Date()))
  if (isPaused(family.value, chosen.value, week)) return 'en pause'
  const done = timesDone(family.value, chosen.value, chore.id, week)
  const next = chore.steps.find(({ times }) => times > done)
  if (!next) return 'objectif atteint'
  const before = chore.steps.filter(({ times }) => times <= done).at(-1)?.bonus ?? 0
  return `${done} sur ${next.times} → +${next.bonus - before}`
}

const message = ref('')
/** Answers need the network: nothing changes on screen when they fail. */
async function tryTo(act: () => Promise<void>, done = '') {
  message.value = done
  try {
    await act()
  } catch (error) {
    const spent = error instanceof Error && error.message.startsWith('Below zero')
    message.value = spent
      ? `Ces ${family.value.currency} sont déjà dépensées.`
      : "Ça n'a pas marché. Vérifie ta connexion, puis réessaie."
  }
}
// ── One more, one less

/** Quick taps count one after the other. */
let last: Promise<void> = Promise.resolve()
function adjust(goBilles: 1 | -1) {
  const childId = chosen.value
  trouble.value = ''
  const done = `${goBilles > 0 ? '+' : '−'}1 ${family.value.currency} pour ${nameOf(childId)}.`
  last = last.then(() => tryTo(() => store.move(childId, { goBilles }, 'À la main'), done))
}

// ── When it goes wrong

const TROUBLES = ['Bêtise', 'Crise', 'Mauvaise note']
/** What happened, until one says how much it costs. */
const trouble = ref('')
/** What can be taken: never what is set aside for a reward. */
const left = computed(() => available(family.value, chosen.value))
function takeAway(amount: number) {
  const reason = trouble.value
  trouble.value = ''
  return tryTo(
    () => store.move(chosen.value, { goBilles: -amount }, reason),
    `${reason} : −${amount} ${family.value.currency} pour ${nameOf(chosen.value)}.`,
  )
}

watch(chosen, () => {
  message.value = ''
  latest.value = ''
  trouble.value = ''
})
/** What was just noted, to take it back. */
const latest = ref('')
async function tick({ id, name }: Chore) {
  latest.value = ''
  await tryTo(
    async () => {
      latest.value = await store.tick(chosen.value, id)
    },
    `${name} : noté pour ${nameOf(chosen.value)}.`,
  )
}

/** What counts today for this child, the last one first. */
const noted = computed(() => {
  const { chores, reports } = family.value
  const day = dayOf(new Date())
  return reports
    .filter((one) => one.childId === chosen.value && one.status === 'confirmed' && one.day === day)
    .map(({ id, choreId }) => ({ id, name: chores.find((one) => one.id === choreId)?.name ?? '' }))
    .reverse()
})
async function undo(id: string) {
  const name = noted.value.find((one) => one.id === id)?.name
  latest.value = ''
  await tryTo(() => store.undo(id), `${name} : annulé pour ${nameOf(chosen.value)}.`)
}

/** The code to take the phone back is chosen each time: nobody has to remember an old one. */
const lending = ref(false)
function lendWith(code: string) {
  lend(code)
  void router.push({ name: 'dashboard' })
  return true
}
</script>

<template>
  <SeaHeader>
    <h1>{{ title }}</h1>
  </SeaHeader>
  <main>
    <section v-if="waiting.length" aria-label="À valider">
      <ul>
        <li v-for="{ id, who, what, note } in waiting" :key="id">
          <p>
            <strong>{{ who }} :</strong> {{ what }}
            <small>{{ note }}</small>
          </p>
          <button
            type="button"
            class="no"
            :aria-label="`Non : ${who}, ${what}`"
            @click="tryTo(() => store.refuse(id))"
          >
            Non
          </button>
          <button
            type="button"
            class="button"
            :aria-label="`Oui : ${who}, ${what}`"
            @click="tryTo(() => store.accept([id]))"
          >
            Oui
          </button>
        </li>
      </ul>
      <button
        v-if="waiting.length > 1"
        type="button"
        class="button dark"
        @click="tryTo(() => store.accept(waiting.map(({ id }) => id)))"
      >
        Oui à tout
      </button>
    </section>
    <RouterLink v-if="toSell" class="button dark" :to="{ name: 'pot' }">
      {{ toSell === 1 ? '1 objet proposé' : `${toSell} objets proposés` }} à la vente
    </RouterLink>
    <NotificationSettings v-if="isReal" offer />
    <section aria-labelledby="tick">
      <h2 id="tick">Je coche moi-même</h2>
      <ChildTabs v-model="chosen" :children="family.children" />
      <div class="byhand" role="group" :aria-label="`${family.currency} de ${nameOf(chosen)}`">
        <span><strong>{{ left }}</strong> {{ family.currency }}</span>
        <button type="button" class="outline" :disabled="left < 1" @click="adjust(-1)">−1</button>
        <button type="button" class="outline" @click="adjust(1)">+1</button>
      </div>
      <div class="chores">
        <button v-for="chore in chores" :key="chore.id" type="button" @click="tick(chore)">
          {{ chore.name }} <small>{{ worth(chore) }}</small>
        </button>
      </div>
      <div class="said" aria-live="polite">
        <span v-if="message">{{ message }}</span>
        <button v-if="latest" type="button" class="outline" @click="undo(latest)">Annuler</button>
      </div>
      <details v-if="noted.length">
        <summary>Noté aujourd'hui pour {{ nameOf(chosen) }} : {{ noted.length }}</summary>
        <ul>
          <li v-for="{ id, name } in noted" :key="id">
            <p>{{ name }}</p>
            <button
              type="button"
              class="outline icon"
              :aria-label="`Annuler : ${name}`"
              title="Annuler"
              @click="undo(id)"
            >
              <AppIcon name="remove" />
            </button>
          </li>
        </ul>
      </details>
      <h3>Ça s'est mal passé ?</h3>
      <div class="troubles">
        <button
          v-for="name in TROUBLES"
          :key="name"
          type="button"
          :aria-pressed="name === trouble"
          @click="((trouble = name === trouble ? '' : name), (message = ''))"
        >
          {{ name }}
        </button>
      </div>
      <div v-if="trouble" class="amounts" role="group" aria-label="Combien enlever">
        <span>{{ family.currency }} à enlever</span>
        <button
          v-for="n in [1, 3, 5]"
          :key="n"
          type="button"
          class="button"
          :disabled="n > left"
          @click="takeAway(n)"
        >
          −{{ n }}
        </button>
      </div>
      <p v-if="trouble && left < 5">
        {{ nameOf(chosen) }} n'a que {{ left }} {{ family.currency }} de libre.
      </p>
    </section>
    <button type="button" class="lend" @click="lending = true">
      Prêter mon téléphone à un enfant
    </button>
    <CodePad
      v-if="lending"
      title="Prêter le téléphone"
      hint="Choisis 4 chiffres : il les faudra pour reprendre la main"
      :length="4"
      :check="lendWith"
      @close="lending = false"
    />
  </main>
</template>

<style scoped>
main {
  display: grid;
  gap: 0.9rem;
  max-width: 34rem;
  margin-inline: auto;
  padding: 0.5rem 0.9rem 1.5rem;
}

section {
  display: grid;
  gap: 0.75rem;
  padding: 0.9rem 1rem 1rem;
  border-radius: 1.5rem;
  background: var(--foam);
}

h1 {
  max-width: 34rem;
  margin-inline: auto;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 4.25rem;
  padding-block: 0.4rem;
  border-bottom: 2px solid #cfe3e3;
}

li p {
  flex: 1;
  min-width: 0;
}

small {
  display: block;
  color: var(--ink-soft);
  font-size: 1rem;
}

.no {
  min-height: 3rem;
  border: 3px solid var(--water);
  border-radius: 1.5rem;
  background: #fff;
  font-weight: 700;
}

.no,
li .button {
  min-width: 3.25rem;
  padding-inline: 0.6rem;
}

.chores {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
}

.chores button {
  min-height: 3.5rem;
  padding: 0.25rem 0.6rem;
  border: 0;
  border-radius: 1.1rem;
  background: var(--sky);
  line-height: 1.2;
}

.chores small {
  margin-top: 0.1rem;
  font-size: 0.85rem;
  font-weight: 700;
}

h3 {
  margin: 0.3rem 0 0;
  font-size: 1.1rem;
}

.troubles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
}

.troubles button {
  min-height: 3rem;
  padding: 0.25rem;
  border: 3px solid var(--coral);
  border-radius: 1.1rem;
  background: #fff;
  line-height: 1.1;
}

.troubles [aria-pressed='true'] {
  background: #fde6df;
  font-weight: 700;
}

.said {
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

details li {
  min-height: 3.2rem;
}

.icon {
  display: grid;
  place-items: center;
  width: 2.75rem;
  min-height: 2.75rem;
  padding: 0;
  border-radius: 50%;
}

.byhand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.byhand span {
  flex: 1;
}

.byhand strong {
  font-family: var(--title-font);
  font-size: 1.6rem;
  font-weight: 400;
}

.byhand button {
  min-width: 3.5rem;
  padding-inline: 0.5rem;
}

.byhand button:disabled {
  color: inherit;
  opacity: 0.4;
}

.amounts {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.amounts span {
  flex: 1;
}

.amounts .button {
  min-width: 3.5rem;
  padding-inline: 0.5rem;
}

.lend {
  min-height: 3.25rem;
  border: 3px solid var(--mist);
  border-radius: 1.75rem;
  background: none;
  color: #fff;
  font-weight: 700;
}

@media (width < 30rem) {
  main {
    gap: 0.7rem;
    padding: 0.25rem 0.75rem 1.25rem;
  }

  section {
    gap: 0.6rem;
    padding: 0.6rem 0.8rem 0.8rem;
    border-radius: 1.1rem;
  }

  li {
    min-height: 3.4rem;
    padding-block: 0.25rem;
  }

  .chores button {
    min-height: 2.9rem;
    border-radius: 0.9rem;
  }

  .lend {
    min-height: 2.9rem;
  }
}
</style>
