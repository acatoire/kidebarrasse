<script setup lang="ts">
import { computed, nextTick, ref, shallowRef } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import {
  HIGHEST_PRICE,
  itemsOf,
  lowestPrice,
  priceOf,
  saveItem,
  withPrice,
  type Kind,
} from '@/family/items'
import { useFamily, useStore } from '@/session'

const store = useStore()
const family = await useFamily()

const KINDS: { kind: Kind; name: string; about: string }[] = [
  { kind: 'reward', name: 'Récompenses', about: 'Ce que ça coûte.' },
  { kind: 'daily', name: 'Au quotidien', about: 'Le grand bonus de la semaine.' },
  { kind: 'extra', name: 'En plus', about: 'Ce que ça rapporte à chaque fois.' },
]
const shown = shallowRef(KINDS[0]!)
const withIdeas = ref(true)

/** The line being looked at, with the price it would have. */
const chosen = ref<{ id: string; price: number } | null>(null)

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
      price: one.id === chosen.value?.id ? chosen.value.price : priceOf(one),
    }))
    .sort((a, b) => a.price - b.price),
)
const highest = computed(() => Math.max(...lines.value.map(({ price }) => price)))

/** How far a line is from the chosen one. */
function gap(price: number): string {
  const far = price - (chosen.value?.price ?? price)
  if (far === 0) return '='
  return far > 0 ? `+${far}` : `−${-far}`
}

const message = ref('')
async function choose(id: string, price: number, line: EventTarget | null) {
  message.value = ''
  chosen.value = chosen.value?.id === id ? null : { id, price }
  // What opens at the bottom may cover it
  await nextTick()
  if (chosen.value && line instanceof HTMLElement) line.scrollIntoView?.({ block: 'nearest' })
}

function setPrice(price: number) {
  if (!chosen.value || !item.value || !Number.isFinite(price)) return
  const least = lowestPrice(item.value)
  chosen.value.price = Math.min(HIGHEST_PRICE, Math.max(least, Math.round(price)))
}
function typePrice(event: Event) {
  const field = event.target as HTMLInputElement
  if (field.value) setPrice(Number(field.value))
  // What was typed may be out of bounds
  field.value = String(chosen.value?.price ?? '')
}

async function save(active: boolean) {
  if (!item.value || !chosen.value) return
  message.value = ''
  try {
    await saveItem(store, { ...withPrice(item.value, chosen.value.price), active })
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
      <TransitionGroup tag="ul" name="line" :style="{ '--lines': lines.length }">
        <li v-for="{ id, name, active, price } in lines" :key="id">
          <button
            type="button"
            :class="{ idea: !active }"
            :aria-pressed="id === chosen?.id"
            :aria-label="`${name} : ${price}${active ? '' : ', idée à ajouter'}`"
            @click="choose(id, price, $event.currentTarget)"
          >
            <span class="bar" :style="{ '--size': price / highest }">
              <AppIcon v-if="!active" name="add" />
              <span>{{ name }}</span>
            </span>
            <small>{{ item && id !== item.id ? gap(price) : '' }}</small>
            <strong>{{ price }}</strong>
          </button>
        </li>
      </TransitionGroup>
    </section>
    <section v-if="item && chosen" class="panel chosen" aria-label="Changer le prix">
      <p v-if="message" class="message" role="alert">{{ message }}</p>
      <h2>{{ item.name }}</h2>
      <div class="price">
        <button
          type="button"
          class="outline"
          aria-label="Un de moins"
          :disabled="chosen.price <= lowestPrice(item)"
          @click="setPrice(chosen.price - 1)"
        >
          −
        </button>
        <input
          type="number"
          aria-label="Prix"
          :min="lowestPrice(item)"
          :max="HIGHEST_PRICE"
          :value="chosen.price"
          @change="typePrice"
        />
        <button
          type="button"
          class="outline"
          aria-label="Un de plus"
          :disabled="chosen.price >= HIGHEST_PRICE"
          @click="setPrice(chosen.price + 1)"
        >
          +
        </button>
        <button v-if="!item.active" type="button" class="button" @click="save(true)">
          Ajouter
        </button>
        <template v-else>
          <button
            type="button"
            class="button"
            :disabled="chosen.price === priceOf(item)"
            @click="save(true)"
          >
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

/* All the lines on one screen: they share what the rest of the page leaves, as long as a finger can hit them */
ul {
  --rest: 21rem;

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
  scroll-margin-bottom: 14rem;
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

.line-move {
  transition: transform 0.2s;
}

@media (prefers-reduced-motion: reduce) {
  .line-move,
  .bar::before {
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

  .kinds button {
    font-size: 0.85rem;
  }

  .chosen {
    gap: 0.5rem;
    bottom: calc(3.9rem + env(safe-area-inset-bottom));
  }
}
</style>
