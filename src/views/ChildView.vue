<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import ChestIcon from '@/components/ChestIcon.vue'
import ChildFlasks from '@/components/ChildFlasks.vue'
import GoalDots from '@/components/GoalDots.vue'
import SeaAnimal from '@/components/SeaAnimal.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import TimerBadge from '@/components/TimerBadge.vue'
import {
  available,
  balanceOf,
  goalsOf,
  isPaused,
  obstacle,
  timesADay,
  timesDone,
} from '@/family/rules'
import type { DailyChore, Report, Reward } from '@/family/types'
import { dayOf, weekOf } from '@/family/week'
import { monthlyPart, save } from '@/money/forecast'
import { ideasAround } from '@/money/wishes'
import { useIdle, useNow } from '@/now'
import router from '@/router'
import { session, unlockedChild, useFamily, useStore } from '@/session'
import { inEuros, inMonths, inThisWeek } from '@/words'

const { childId } = defineProps<{ childId: string }>()

const store = useStore()
const family = await useFamily()
const now = useNow()

const isTheirs = session.value?.device?.childId === childId
const back = () => router.replace({ name: 'dashboard' })
const child = computed(() => family.value.children.find(({ id }) => id === childId))
if (!child.value || (!isTheirs && unlockedChild.value !== childId)) void back()
// On a shared screen, a page left open is a page open to a brother or a sister
if (!isTheirs) useIdle(90, back)

const today = computed(() => dayOf(now.value))
const week = computed(() => weekOf(today.value))
const paused = computed(() => isPaused(family.value, childId, week.value))

/** What this child said and no adult answered yet. */
const said = computed(() =>
  family.value.reports.filter(
    (report) => report.childId === childId && report.status === 'waiting',
  ),
)
const goals = computed(() =>
  goalsOf(family.value, childId).map((chore) => {
    const waiting = said.value.filter(({ choreId }) => choreId === chore.id)
    // What was said yesterday does not keep from saying it again today
    const now = waiting.filter(({ day }) => day === today.value)
    const most = timesADay(chore)
    return {
      ...chore,
      done: timesDone(family.value, childId, chore.id, week.value),
      said: now,
      most,
      note: waiting.length ? answerNote(now, most) : '',
      prize: prize(chore),
    }
  }),
)
/** What the week gives in the end, and how far that is. */
function prize(chore: DailyChore): string {
  const { times, bonus } = chore.steps.at(-1)!
  const left = times - timesDone(family.value, childId, chore.id, week.value)
  const amount = `${bonus} ${family.value.currency}`
  return left > 0 ? `Encore ${left} fois : ${amount}` : `Bravo ! ${amount} de gagnées`
}
function answerNote({ length }: Report[], most: number): string {
  if (length > 1) return `${length} fois : un parent va regarder`
  const more = length > 0 && most > 1
  return `Un parent va regarder${more ? '. Encore ? Touche !' : ''}`
}
const extras = computed(() =>
  family.value.chores
    .flatMap((chore) => (chore.kind === 'extra' && chore.active ? [chore] : []))
    .map((chore) => ({
      ...chore,
      waiting: said.value.find(({ choreId }) => choreId === chore.id)?.id,
    }))
    .sort((a, b) => a.price - b.price),
)

const asked = computed(
  () =>
    new Map(
      family.value.requests
        .filter((request) => request.childId === childId && request.status === 'waiting')
        .map(({ rewardId, id }) => [rewardId, id]),
    ),
)
function note(reward: Reward): string {
  const { price, limit } = reward
  const amount = `${price} ${family.value.currency}`
  if (asked.value.has(reward.id)) return `${amount}, mises de côté : un parent va répondre`
  const no = obstacle(family.value, childId, reward, today.value)
  if (no === 'limit') return limit?.per === 'day' ? "C'est tout pour aujourd'hui" : 'Pas deux fois'
  const missing = price - available(family.value, childId)
  return no === 'price' ? `${amount} : encore ${missing} à gagner` : amount
}
const rewards = computed(() =>
  family.value.rewards
    .filter(({ active }) => active)
    .sort((a, b) => a.price - b.price)
    .map((reward) => ({
      reward,
      note: note(reward),
      waiting: asked.value.get(reward.id),
      possible: obstacle(family.value, childId, reward, today.value) === null,
    })),
)

const failed = ref(false)
async function tryTo(act: () => Promise<void>) {
  failed.value = false
  await act().catch(() => (failed.value = true))
}
/** Says it, or takes it back. */
const toggle = (choreId: string, waiting?: string) =>
  tryTo(() => (waiting ? store.refuse(waiting) : store.report(childId, choreId)))
const want = (rewardId: string, waiting?: string) =>
  tryTo(() => (waiting ? store.refuse(waiting) : store.ask(childId, rewardId)))

const pocket = computed(() => family.value.pockets[childId])
const savings = computed(() => balanceOf(family.value, childId).savings)
const chest = computed(() => {
  if (!pocket.value) return null
  const { goal, rate, cap } = pocket.value
  const perMonth = monthlyPart(pocket.value)
  const months =
    goal && save({ price: goal.price, perMonth, rate, cap, start: savings.value })?.length
  return { goal, rate, perMonth, months }
})
const ideas = computed(() => ideasAround(savings.value))
</script>

<template>
  <template v-if="child">
    <SeaHeader>
      <div class="title">
        <SeaAnimal :animal="child.animal" />
        <h1>{{ child.firstName }}</h1>
        <TimerBadge :family="family" :child-id="childId" :now="now" />
        <RouterLink v-if="!isTheirs" class="button dark" :to="{ name: 'dashboard' }" replace>
          J'ai fini, on referme
        </RouterLink>
      </div>
    </SeaHeader>
    <main>
      <p v-if="failed" role="alert">Ça n'a pas marché. Il faut peut-être Internet.</p>
      <div class="column">
        <div class="flasks">
          <ChildFlasks :family="family" :child="child" />
        </div>
        <section v-if="chest" class="chest" aria-label="Mon coffre">
          <ChestIcon open />
          <div>
            <template v-if="chest.goal">
              <h2>{{ inEuros(savings) }} pour : {{ chest.goal.name }}</h2>
              <progress
                :value="savings"
                :max="chest.goal.price"
                aria-label="Ce qu'il y a dans le coffre"
              ></progress>
              <p>
                Il faut {{ inEuros(chest.goal.price) }}.
                <template v-if="savings >= chest.goal.price"
                  >Tu y es ! Parles-en à un parent.</template
                >
                <template v-else-if="chest.months">
                  Si ça continue comme ça, tu l'as dans
                  <strong>{{ inMonths(chest.months) }}</strong>.
                </template>
              </p>
            </template>
            <template v-else>
              <h2>{{ inEuros(savings) }} dans ton coffre</h2>
              <p>Choisis avec un parent ce que tu veux t'offrir avec. Par exemple :</p>
              <ul class="ideas">
                <li v-for="{ name, price, reached } in ideas" :key="name" :class="{ reached }">
                  <span>{{ name }}</span>
                  <span class="unseen">{{ reached ? ', tu as assez, ' : ', pas encore, ' }}</span>
                  <span>{{ inEuros(price) }}</span>
                </li>
              </ul>
              <small>En blanc : tu as déjà assez. Les prix sont à peu près.</small>
            </template>
            <p v-if="chest.perMonth || chest.rate">
              Chaque mois,
              <template v-if="chest.perMonth"
                >{{ inEuros(chest.perMonth) }} tombent dedans tout seuls</template
              >
              <template v-if="chest.perMonth && chest.rate"> et </template>
              <template v-if="chest.rate"
                >tes parents ajoutent {{ chest.rate.toLocaleString('fr-FR') }} %
                d'intérêts</template
              >.
            </p>
            <RouterLink class="button wood" :to="{ name: 'simulator', params: { childId } }">
              Jouer au simulateur
            </RouterLink>
          </div>
        </section>
      </div>
      <div class="column">
        <section class="panel">
          <h2>J'ai fait…</h2>
          <p v-if="paused">Cette semaine est en pause : les objectifs ne comptent pas.</p>
          <p v-else-if="goals.length">
            Les gros ronds donnent des {{ family.currency }}.
            <strong>{{ inThisWeek(today) }}</strong>
          </p>
          <!-- Once a day, a second tap takes it back. More often, it says it again: another button takes it back -->
          <div v-for="goal in goals" :key="goal.id" class="goal">
            <button
              type="button"
              :class="{ said: goal.said.length }"
              :aria-pressed="goal.most === 1 ? goal.said.length > 0 : undefined"
              :disabled="goal.most > 1 && goal.said.length >= goal.most"
              @click="toggle(goal.id, goal.most === 1 ? goal.said[0]?.id : undefined)"
            >
              <span
                ><strong>{{ goal.name }}</strong><small v-if="!paused">{{ goal.prize }}</small
                ><small v-if="goal.note" class="answer">{{ goal.note }}</small></span
              >
              <GoalDots class="dots" :done="goal.done" :steps="goal.steps" worth />
            </button>
            <button
              v-if="goal.most > 1 && goal.said.length"
              type="button"
              class="outline back"
              :aria-label="`Annuler : ${goal.name}`"
              title="Annuler"
              @click="toggle(goal.id, goal.said.at(-1)?.id)"
            >
              <AppIcon name="remove" />
            </button>
          </div>
          <template v-if="extras.length">
            <h3>En plus, ça rapporte à chaque fois</h3>
            <div class="extras">
              <button
                v-for="{ id, name, price, waiting } in extras"
                :key="id"
                type="button"
                :aria-pressed="Boolean(waiting)"
                @click="toggle(id, waiting)"
              >
                {{ name }} <strong>{{ waiting ? 'attend un parent' : `+${price}` }}</strong>
              </button>
            </div>
          </template>
        </section>
        <section class="panel">
          <h2>Je voudrais…</h2>
          <ul>
            <li v-for="{ reward, note: text, waiting, possible } in rewards" :key="reward.id">
              <span><strong>{{ reward.name }}</strong><small>{{ text }}</small></span>
              <button
                v-if="waiting || possible"
                type="button"
                :class="waiting ? 'outline' : 'button'"
                :aria-label="`${waiting ? 'Annuler' : 'Demander'} : ${reward.name}`"
                @click="want(reward.id, waiting)"
              >
                {{ waiting ? 'Annuler' : 'Demander' }}
              </button>
            </li>
          </ul>
        </section>
      </div>
    </main>
    <div class="sand"></div>
  </template>
</template>

<style scoped>
.title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}

.title svg {
  width: 3.5rem;
  height: 3.5rem;
}

.title .button {
  margin-left: auto;
}

h3 {
  margin: 0.4rem 0 0;
  font-size: 1.1rem;
}

main {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 1.75rem;
  padding: 1rem 1.25rem 2rem;
}

[role='alert'] {
  flex-basis: 100%;
  color: #fff;
}

.column {
  display: flex;
  flex: 1 1 30rem;
  flex-direction: column;
  gap: 1.5rem;
  min-width: 0;
}

.flasks {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(19.5rem, 100%), 1fr));
  gap: 1.5rem 0.75rem;
}

.chest {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  align-content: center;
  gap: 1.25rem 1.75rem;
  padding: 1.5rem;
  border-radius: 1.75rem;
  background: var(--sand);
  color: var(--wood);
}

.chest svg {
  flex: none;
  width: 10rem;
}

.chest div {
  display: grid;
  flex: 1 1 16rem;
  justify-items: start;
  gap: 0.7rem;
  min-width: 0;
}

.chest progress {
  height: 20px;
}

/* Like the names next to a flask: full once there is enough */
.ideas {
  display: grid;
  gap: 0.35rem;
  width: 100%;
  max-width: 24rem;
}

.ideas li {
  min-height: 2.1rem;
  padding: 0.1rem 0.9rem;
  border: 2px solid var(--wood);
  border-radius: 1.1rem;
  font-weight: 700;
}

.ideas .reached {
  border-color: #fff;
  background: #fff;
}

.chest small {
  color: inherit;
}

.wood {
  background: var(--wood);
  color: #fff;
}

.goal {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.goal button:first-child {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem 1rem;
  min-height: 3.6rem;
  padding: 0.5rem 1rem;
  border: 3px solid var(--water);
  border-radius: 1.25rem;
  background: #fff;
  /* Once it cannot be said again, it still reads the same */
  color: inherit;
  text-align: left;
}

.dots {
  --dot: var(--water);
  --dot-filled: var(--water);
}

.back {
  display: grid;
  flex: none;
  place-items: center;
  width: 2.75rem;
  min-height: 2.75rem;
  padding: 0;
  border-radius: 50%;
}

.goal .said:first-child {
  border-color: var(--coral);
  background: #fde6df;
}

.extras {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.extras button {
  min-height: 3rem;
  padding: 0.3rem 0.9rem;
  border: 3px solid var(--water);
  border-radius: 1.5rem;
  background: #fff;
}

.extras [aria-pressed='true'] {
  border-color: var(--coral);
  background: #fde6df;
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
  min-height: 3.75rem;
  padding-block: 0.4rem;
  border-top: 2px solid #cfe3e3;
}

small {
  display: block;
  color: var(--ink-soft);
  font-size: 0.95rem;
  font-weight: 400;
}

.sand {
  height: 2rem;
  background: var(--sand);
}

/* On a computer: room for both flasks side by side, and what one has stays in sight next to a long list */
@media (width >= 84rem) {
  .column:first-of-type {
    position: sticky;
    top: 1rem;
    flex: 3 1 0;
  }

  .column:last-of-type {
    flex: 2 1 0;
  }
}

@media (width < 30rem) {
  main {
    gap: 0.9rem;
    padding: 0.5rem 0.75rem 1.25rem;
  }

  .column {
    flex-basis: 100%;
    gap: 0.9rem;
  }

  .title svg {
    width: 2.6rem;
    height: 2.6rem;
  }

  .title .button {
    min-height: 2.75rem;
    padding-inline: 0.9rem;
    font-size: 0.9rem;
  }

  .flasks {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem;
  }

  /* The chest beside its words */
  .chest {
    flex-wrap: nowrap;
    gap: 0.9rem;
    padding: 0.9rem;
    border-radius: 1.1rem;
  }

  .chest svg {
    width: 5rem;
  }

  .chest div {
    flex: 1;
    gap: 0.45rem;
  }

  /* Its name, then what it gives beside how far it is */
  .goal button:first-child {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.1rem 0.5rem;
    min-height: 2.9rem;
    padding: 0.35rem 0.8rem;
  }

  .goal button > span:first-child {
    display: contents;
  }

  .goal strong,
  .goal .answer {
    grid-column: 1 / -1;
  }

  .goal .answer {
    order: 1;
  }

  .ideas li {
    min-height: 1.9rem;
    padding: 0 0.7rem;
  }

  .extras button {
    min-height: 2.75rem;
    padding: 0.2rem 0.75rem;
  }

  li {
    min-height: 3rem;
    padding-block: 0.25rem;
  }
}
</style>
