<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import ChildTabs from '@/components/ChildTabs.vue'
import CodePad from '@/components/CodePad.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import { timesDone } from '@/family/rules'
import type { Chore, Report } from '@/family/types'
import { dayOf, weekOf } from '@/family/week'
import router from '@/router'
import { lend, useFamily, useStore } from '@/session'
import { rank } from '@/words'

const store = useStore()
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
  const { chores, reports, requests } = family.value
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
  ]
})

const toSell = computed(() => family.value.pot.filter(({ status }) => status === 'proposed').length)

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

const message = ref('')
/** Answers need the network: nothing changes on screen when they fail. */
async function tryTo(act: () => Promise<void>, done = '') {
  message.value = done
  try {
    await act()
  } catch {
    message.value = "Ça n'a pas marché. Vérifie ta connexion, puis réessaie."
  }
}
watch(chosen, () => (message.value = ''))
const tick = ({ id, name }: Chore) =>
  tryTo(() => store.tick(chosen.value, id), `${name} : noté pour ${nameOf(chosen.value)}.`)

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
    <section aria-labelledby="tick">
      <h2 id="tick">Je coche moi-même</h2>
      <ChildTabs v-model="chosen" :children="family.children" />
      <div class="chores">
        <button v-for="chore in chores" :key="chore.id" type="button" @click="tick(chore)">
          {{ chore.name }}
        </button>
      </div>
      <p aria-live="polite">{{ message || "Choisis l'enfant, puis la tâche." }}</p>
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

.lend {
  min-height: 3.25rem;
  border: 3px solid var(--mist);
  border-radius: 1.75rem;
  background: none;
  color: #fff;
  font-weight: 700;
}

[aria-live] {
  min-height: 1.5rem;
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
