<script setup lang="ts">
import { computed, ref } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import ItemForm, { type Item } from '@/components/ItemForm.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import { baseChores, baseRewards } from '@/family/catalogue'
import { crowded } from '@/family/rules'
import type { Chore, Reward } from '@/family/types'
import { useFamily, useStore } from '@/session'

const store = useStore()
const family = await useFamily()

type Kind = Item['kind']
const KINDS: Record<Kind, { title: string; about: string; add: string }> = {
  daily: {
    title: 'Au quotidien',
    about: "Attendu tous les jours : seul l'objectif de la semaine rapporte un bonus.",
    add: 'Inventer une tâche du quotidien',
  },
  extra: {
    title: 'En plus',
    about: 'Ça rapporte à chaque fois.',
    add: 'Inventer une tâche en plus',
  },
  reward: {
    title: 'Récompenses',
    about: "Ce qu'on peut demander.",
    add: 'Inventer une récompense',
  },
}

const asItem = (it: Chore | Reward): Item => ('kind' in it ? it : { ...it, kind: 'reward' })
const mine = computed(() => [...family.value.chores, ...family.value.rewards].map(asItem))
const base = computed(() => {
  const known = new Set(mine.value.map(({ id }) => id))
  return [...baseChores(family.value.children.map(({ id }) => id)), ...baseRewards()]
    .map(asItem)
    .filter(({ id }) => !known.has(id))
})

const price = (item: Item) => (item.kind === 'daily' ? (item.steps.at(-1)?.bonus ?? 0) : item.price)
const sections = computed(() =>
  (Object.keys(KINDS) as Kind[]).map((kind) => {
    const of = (items: Item[]) =>
      items.filter((item) => item.kind === kind).sort((a, b) => price(a) - price(b))
    return {
      kind,
      ...KINDS[kind],
      on: of(mine.value.filter(({ active }) => active)),
      off: of([...mine.value.filter(({ active }) => !active), ...base.value]),
    }
  }),
)

function describe(item: Item): string {
  if (item.kind === 'daily') {
    return item.steps.map(({ times, bonus }) => `${times} fois : +${bonus}`).join(', ')
  }
  if (item.kind === 'extra') return `+${item.price}`
  const limit = item.limit
    ? `, ${item.limit.times} par ${item.limit.per === 'day' ? 'jour' : 'semaine'}`
    : ''
  return `${item.price} ${family.value.currency}${limit}`
}

const message = ref('')
async function save(item: Item) {
  message.value = ''
  try {
    if (item.kind === 'reward') {
      const { id, name, active, price: cost, minutes, limit } = item
      await store.saveReward({ id, name, active, price: cost, minutes, limit })
    } else await store.saveChore(item)
    editing.value = null
  } catch {
    message.value = "Ça n'a pas marché. Vérifie ta connexion, puis réessaie."
  }
}

/** What is being changed, or made up. */
const editing = ref<Item | null>(null)
function invent(kind: Kind) {
  const common = { id: crypto.randomUUID(), name: '', active: true }
  const childIds = family.value.children.map(({ id }) => id)
  const steps = [
    { times: 3, bonus: 4 },
    { times: 5, bonus: 10 },
  ]
  editing.value = {
    daily: { ...common, kind: 'daily' as const, childIds, steps, occasions: null },
    extra: { ...common, kind: 'extra' as const, price: 5 },
    reward: { ...common, kind: 'reward' as const, price: 10, minutes: null, limit: null },
  }[kind]
}
const isNew = computed(() => !mine.value.some(({ id }) => id === editing.value?.id))
</script>

<template>
  <SeaHeader>
    <h1>Catalogue</h1>
  </SeaHeader>
  <main class="page">
    <p v-if="message" class="message" role="alert">{{ message }}</p>
    <section v-if="crowded(family).length" class="panel warning" aria-label="Attention">
      <p v-for="{ chore, needed } in crowded(family)" :key="chore.id">
        <strong>{{ chore.name }}</strong> : il faudrait {{ needed }} occasions pour que chacun
        atteigne son objectif, et la semaine n'en a que {{ chore.occasions }}. Baisse l'objectif, ou
        confie la tâche à moins d'enfants.
      </p>
    </section>
    <section v-for="{ kind, title, about, add, on, off } in sections" :key="kind" class="panel">
      <h2>{{ title }}</h2>
      <p>{{ about }}</p>
      <template v-for="item in on" :key="item.id">
        <ItemForm
          v-if="editing?.id === item.id"
          :item="editing"
          :children="family.children"
          @save="save"
          @cancel="editing = null"
        />
        <div v-else class="item">
          <span><strong>{{ item.name }}</strong><small>{{ describe(item) }}</small></span>
          <button
            type="button"
            class="outline icon"
            :aria-label="`Changer : ${item.name}`"
            title="Changer"
            @click="editing = item"
          >
            <AppIcon name="edit" />
          </button>
          <button
            type="button"
            class="outline icon"
            :aria-label="`Retirer : ${item.name}`"
            title="Retirer"
            @click="save({ ...item, active: false })"
          >
            <AppIcon name="remove" />
          </button>
        </div>
      </template>
      <ItemForm
        v-if="editing && isNew && editing.kind === kind"
        :item="editing"
        :children="family.children"
        @save="save"
        @cancel="editing = null"
      />
      <button v-else type="button" class="button dark" @click="invent(kind)">{{ add }}</button>
      <details v-if="off.length">
        <summary>{{ off.length }} idées à ajouter</summary>
        <div v-for="item in off" :key="item.id" class="item">
          <span><strong>{{ item.name }}</strong><small>{{ describe(item) }}</small></span>
          <button
            type="button"
            class="button icon"
            :aria-label="`Ajouter : ${item.name}`"
            title="Ajouter"
            @click="save({ ...item, active: true })"
          >
            <AppIcon name="add" />
          </button>
        </div>
      </details>
    </section>
  </main>
</template>

<style scoped>
.item {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding-block: 0.35rem;
  border-top: 2px solid #cfe3e3;
}

.item span {
  flex: 1;
  min-width: 0;
}

.icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 2.75rem;
  min-height: 2.75rem;
  padding: 0;
  border-radius: 50%;
}

small {
  display: block;
  color: var(--ink-soft);
  font-size: 0.95rem;
}

summary {
  min-height: 2.75rem;
  padding-block: 0.6rem;
  font-weight: 700;
  cursor: pointer;
}
</style>
