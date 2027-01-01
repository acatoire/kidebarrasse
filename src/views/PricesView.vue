<script setup lang="ts">
import { computed, nextTick, ref, shallowRef } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import {
  boundsOf,
  byPrices,
  itemsOf,
  pricesOf,
  saveItem,
  withPrices,
  type Kind,
} from '@/family/items'
import { useFamily, useStore } from '@/session'

const store = useStore()
const family = await useFamily()

const KINDS: { kind: Kind; name: string; about: string }[] = [
  { kind: 'reward', name: 'Récompenses', about: 'Ce que ça coûte.' },
  { kind: 'daily', name: 'Au quotidien', about: 'Bonus de la semaine.' },
  { kind: 'extra', name: 'En plus', about: 'Ce que ça rapporte à chaque fois.' },
]
const shown = shallowRef(KINDS[0]!)
const withIdeas = ref(true)

/** The line being looked at, with the prices it would have. */
const chosen = ref<{ id: string; prices: number[] } | null>(null)

const items = computed(() =>
  itemsOf(family.value).filter(
    ({ kind, active }) => kind === shown.value.kind && (active || withIdeas.value),
  ),
)
const item = computed(() => items.value.find(({ id }) => id === chosen.value?.id))
/** The lines move while a price changes: one sees at once where it falls. */
const lines = computed(() =>
  items.value
    .map((one) => ({
      ...one,
      prices: one.id === chosen.value?.id ? chosen.value.prices : pricesOf(one),
    }))
    .sort((a, b) => byPrices(a.prices, b.prices)),
)
const highest = computed(() => Math.max(...lines.value.map(({ prices }) => prices.at(-1) ?? 0)))

/** What is written at the end of a line. A goal shows its small bonus too, if it has one. */
function columns(prices: number[]): (number | undefined)[] {
  if (shown.value.kind !== 'daily') return prices
  return [prices.length > 1 ? prices[0] : undefined, prices.at(-1)]
}
const bonusName = (i: number, all: number[]) =>
  i === 0 && all.length > 1 ? 'Petit bonus' : 'Grand bonus'
const inWords = (prices: number[]) =>
  shown.value.kind === 'daily'
    ? prices.map((price, i) => `${bonusName(i, prices).toLowerCase()} ${price}`).join(', ')
    : prices.join()

/** How far a line is from the chosen one, column by column. */
function gap(prices: number[], i: number): string {
  const price = columns(prices)[i]
  const other = chosen.value && columns(chosen.value.prices)[i]
  if (price === undefined || other === undefined || other === null) return ''
  if (price === other) return '='
  return price > other ? `+${price - other}` : `−${other - price}`
}

const message = ref('')
async function choose(id: string, prices: number[], line: EventTarget | null) {
  message.value = ''
  chosen.value = chosen.value?.id === id ? null : { id, prices: [...prices] }
  // What opens at the bottom may cover it
  await nextTick()
  if (chosen.value && line instanceof HTMLElement) line.scrollIntoView?.({ block: 'nearest' })
}

/** One field for each price, with its bounds. */
const fields = computed(() => {
  const { prices } = chosen.value ?? { prices: [] }
  const one = item.value
  return prices.map((price, i) => ({
    price,
    ...boundsOf(prices, i),
    ...(one?.kind === 'daily'
      ? { name: bonusName(i, prices), times: one.steps[i]?.times }
      : { name: 'Prix', times: undefined }),
  }))
})
const changed = computed(
  () => item.value && pricesOf(item.value).some((price, i) => price !== chosen.value?.prices[i]),
)

function setPrice(i: number, price: number) {
  if (!chosen.value || !Number.isFinite(price)) return
  const { min, max } = boundsOf(chosen.value.prices, i)
  chosen.value.prices[i] = Math.min(max, Math.max(min, Math.round(price)))
}
function typePrice(i: number, event: Event) {
  const field = event.target as HTMLInputElement
  if (field.value) setPrice(i, Number(field.value))
  // What was typed may be out of bounds
  field.value = String(chosen.value?.prices[i] ?? '')
}

async function save(active: boolean) {
  if (!item.value || !chosen.value) return
  message.value = ''
  try {
    await saveItem(store, { ...withPrices(item.value, chosen.value.prices), active })
    chosen.value = null
  } catch {
    message.value = "Ça n'a pas marché. Vérifie ta connexion, puis réessaie."
  }
}
</script>

<template>
  <SeaHeader>
    <div class="top">
      <h1>Les prix</h1>
      <label class="choice"><input v-model="withIdeas" type="checkbox" /> Avec les idées</label>
    </div>
  </SeaHeader>
  <main class="page">
    <div class="kinds" role="group" aria-label="Quoi comparer">
      <button
        v-for="one in KINDS"
        :key="one.kind"
        type="button"
        :aria-pressed="one === shown"
        @click="((shown = one), (chosen = null))"
      >
        {{ one.name }}
      </button>
    </div>
    <section class="panel" :aria-label="shown.name">
      <p>{{ shown.about }} Touche pour voir les écarts.</p>
      <div v-if="shown.kind === 'daily'" class="heads" aria-hidden="true">
        <span>Petit</span><span>Grand</span>
      </div>
      <TransitionGroup
        tag="ul"
        name="line"
        :class="{ goals: shown.kind === 'daily' }"
        :style="{ '--lines': lines.length }"
      >
        <li v-for="{ id, name, active, prices } in lines" :key="id">
          <button
            type="button"
            :class="{ idea: !active }"
            :aria-pressed="id === chosen?.id"
            :aria-label="`${name} : ${inWords(prices)}${active ? '' : ', idée à ajouter'}`"
            @click="choose(id, prices, $event.currentTarget)"
          >
            <span class="bar" :style="{ '--size': (prices.at(-1) ?? 0) / highest }">
              <AppIcon v-if="!active" name="add" />
              <span>{{ name }}</span>
              <i v-if="prices.length > 1" :style="{ '--size': (prices[0] ?? 0) / highest }" />
            </span>
            <template v-for="(price, i) in columns(prices)" :key="i">
              <small>{{ id === chosen?.id ? '' : gap(prices, i) }}</small>
              <strong>{{ price }}</strong>
            </template>
          </button>
        </li>
      </TransitionGroup>
    </section>
    <section v-if="item && chosen" class="panel chosen" aria-label="Changer le prix">
      <p v-if="message" class="message" role="alert">{{ message }}</p>
      <h2>{{ item.name }}</h2>
      <div class="price">
        <div
          v-for="({ name, times, price, min, max }, i) in fields"
          :key="i"
          class="step"
          :class="{ named: times }"
        >
          <span v-if="times">{{ name }}, {{ times }} fois</span>
          <button
            type="button"
            class="outline"
            :aria-label="`${name} : un de moins`"
            :disabled="price <= min"
            @click="setPrice(i, price - 1)"
          >
            −
          </button>
          <input
            type="number"
            :aria-label="name"
            :min="min"
            :max="max"
            :value="price"
            @change="typePrice(i, $event)"
          />
          <button
            type="button"
            class="outline"
            :aria-label="`${name} : un de plus`"
            :disabled="price >= max"
            @click="setPrice(i, price + 1)"
          >
            +
          </button>
        </div>
        <button v-if="!item.active" type="button" class="button" @click="save(true)">
          Ajouter
        </button>
        <template v-else>
          <button type="button" class="button" :disabled="!changed" @click="save(true)">
            Enregistrer
          </button>
          <button type="button" class="quiet" @click="save(false)">Retirer</button>
        </template>
      </div>
    </section>
  </main>
</template>

<style scoped>
.top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 1rem;
  max-width: 36rem;
  margin-inline: auto;
}

.kinds {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.4rem;
}

.kinds button {
  min-height: 2.6rem;
  padding: 0 0.25rem;
  border: 3px solid var(--sky);
  border-radius: 1.4rem;
  background: none;
  color: #fff;
  font-size: 0.95rem;
  font-weight: 700;
}

.kinds [aria-pressed='true'] {
  background: var(--sky);
  color: var(--ink);
}

section > p:not(.message) {
  color: var(--ink-soft);
  font-size: 0.85rem;
}

/* Above the two prices of a goal */
.heads {
  display: flex;
  justify-content: flex-end;
  padding-right: 0.4rem;
  color: var(--ink-soft);
  font-size: 0.8rem;
  line-height: 1;
}

.heads span {
  width: 3.4rem;
  text-align: right;
}

/* All the lines on one screen: they share what the rest of the page leaves, as long as a finger can hit them */
ul {
  --rest: 21rem;
  /* What opens at the bottom */
  --below: 14rem;

  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-auto-rows: clamp(1.5rem, calc((100dvh - var(--rest)) / var(--lines)), 2.5rem);
  margin: 0;
  padding: 0;
  list-style: none;
}

li button {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  width: 100%;
  height: 100%;
  padding: 0 0.4rem;
  border: 0;
  border-radius: 0.4rem;
  background: none;
  font-size: 0.9rem;
  line-height: 1.1;
  text-align: left;
  scroll-margin-bottom: var(--below);
}

li [aria-pressed='true'] {
  background: var(--ink);
  color: #fff;
}

.bar {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.2rem;
  min-width: 0;
  height: 100%;
  padding-bottom: 5px;
}

/* Under the name, as long as the price is high */
.bar::before {
  position: absolute;
  bottom: 1px;
  left: 0;
  width: calc(var(--size) * 100%);
  height: 5px;
  border-radius: 0 3px 3px 0;
  background: var(--water);
  content: '';
  transition: width 0.2s;
}

/* Only an outline: the family does not have it yet */
.idea .bar::before {
  border: 1.5px solid var(--water);
  background: none;
}

[aria-pressed='true'] .bar::before {
  border-color: var(--coral);
  background: var(--coral);
}

/* The part of the small bonus */
.bar i {
  position: absolute;
  bottom: 1px;
  left: 0;
  width: calc(var(--size) * 100%);
  height: 5px;
  background: var(--ink);
  transition: width 0.2s;
}

[aria-pressed='true'] .bar i {
  background: var(--sand);
}

.bar span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar svg {
  width: 0.9rem;
  height: 0.9rem;
}

li strong,
li small {
  flex: none;
  min-width: 1.6rem;
  /* Level with the name, which has its bar below */
  padding-bottom: 5px;
  font-size: inherit;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

li small {
  color: var(--ink-soft);
}

/* Two prices: less room for each, and more below to change them */
.goals {
  --rest: 22rem;
  --below: 18.5rem;
}

.goals strong,
.goals small {
  min-width: 1.35rem;
}

.goals small {
  font-size: 0.8rem;
}

.line-move {
  transition: transform 0.2s;
}

@media (prefers-reduced-motion: reduce) {
  .line-move,
  .bar::before,
  .bar i {
    transition: none;
  }
}

/* Under the lines, always in sight */
.chosen {
  position: sticky;
  bottom: 0.5rem;
  box-shadow: 0 0 0 3px var(--ink);
}

.price {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.step {
  display: flex;
  align-items: center;
  gap: inherit;
}

/* A goal has two: one under the other, each with its name */
.step.named {
  flex: 1 1 100%;
}

.step span {
  flex: 1;
}

.price .outline {
  width: 2.75rem;
  min-height: 2.75rem;
  padding: 0;
  font-size: 1.3rem;
  line-height: 1;
}

.price input {
  width: 3.6rem;
  min-height: 2.75rem;
  border: 3px solid var(--water);
  border-radius: 1rem;
  background: #fff;
  color: inherit;
  font: inherit;
  font-weight: 700;
  text-align: center;
  appearance: textfield;
}

.price input::-webkit-inner-spin-button {
  appearance: none;
}

.price .button {
  flex: 1;
}

@media (width < 30rem) {
  .panel {
    gap: 0.3rem;
    padding-block: 0.6rem;
  }

  ul {
    --rest: 18rem;
  }

  .goals {
    --rest: 19.5rem;
  }

  .kinds button {
    font-size: 0.85rem;
  }

  .chosen {
    gap: 0.5rem;
    bottom: calc(3.9rem + env(safe-area-inset-bottom));
  }
}
</style>
