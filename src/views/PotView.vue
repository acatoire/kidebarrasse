<script setup lang="ts">
import { computed, reactive, ref } from 'vue'

import ChildTabs from '@/components/ChildTabs.vue'
import EuroField from '@/components/EuroField.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import SwearButton from '@/components/SwearButton.vue'
import SwearFlasks from '@/components/SwearFlasks.vue'
import WishFields from '@/components/WishFields.vue'
import { POT, potOf, SWEAR, swearerName } from '@/family/pot'
import type { PotItem } from '@/family/types'
import { dayOf, monthOf } from '@/family/week'
import FlaskView from '@/flask/FlaskView.vue'
import { newPocket } from '@/money/dues'
import { filled, toFill } from '@/money/wishes'
import { useIdle } from '@/now'
import router from '@/router'
import { forChildren, session, useFamily, useStore } from '@/session'
import { inEuros, longDay } from '@/words'

const store = useStore()
const family = await useFamily()
if (forChildren.value) useIdle(180, () => router.replace({ name: 'dashboard' }))

const pot = computed(() => potOf(family.value))
const marks = computed(() =>
  pot.value.wishes.map(({ name, price }) => ({ name, price: Math.round(price / 100) })),
)
const nameOf = (childId: string | null) =>
  family.value.children.find(({ id }) => id === childId)?.firstName

const month = monthOf(dayOf(new Date()))
function removeFlask(name: string) {
  const sure = `Retirer la fiole de ${name} ? Ce qu'il y a dans la cagnotte y reste.`
  if (confirm(sure)) void tryTo(() => store.removeGuest(name), `${name} n'a plus de fiole.`)
}

const proposed = computed(() =>
  family.value.pot.filter(({ kind, status }) => kind === 'sale' && status === 'proposed'),
)
const settled = computed(() => family.value.pot.filter(({ status }) => status === 'done'))

/** The child it comes from, if one is known. */
function credit({ kind, childId }: PotItem): string {
  const name = nameOf(childId)
  if (!name) return ''
  return kind === 'swear' ? `, entendu par ${name}` : `, une idée de ${name}`
}

const message = ref('')
async function tryTo(act: () => Promise<void>, done: string): Promise<boolean> {
  message.value = ''
  try {
    await act()
    message.value = done
    return true
  } catch (error) {
    const tooMuch = error instanceof Error && error.message.startsWith('Below zero')
    message.value = tooMuch
      ? "Il n'y a pas assez dans la cagnotte."
      : "Ça n'a pas marché. Vérifie la connexion, puis réessaie."
    return false
  }
}

// ── What a child proposes

const only = session.value?.device?.childId
const who = ref(only ?? family.value.children[0]?.id ?? '')
const idea = ref('')
async function propose() {
  const name = idea.value.trim()
  if (name && (await tryTo(() => store.propose(who.value, name), 'Un parent va s’en occuper.'))) {
    idea.value = ''
  }
}

// ── What an adult notes

/** For how much, by proposal. In cents. */
const prices = reactive<Record<string, number>>({})
const sold = (item: PotItem) =>
  tryTo(
    () => store.sell(item, prices[item.id] ?? 0),
    `Vendu : ${item.name}. C'est dans la cagnotte !`,
  )

const byHand = reactive({ kind: 'sale' as 'sale' | 'spending', name: '', amount: 0 })
async function note() {
  const { kind, amount } = byHand
  const name = byHand.name.trim()
  const act = () =>
    kind === 'sale' ? store.sell({ name, childId: null }, amount) : store.spend(name, amount)
  if (await tryTo(act, "C'est noté.")) Object.assign(byHand, { name: '', amount: 0 })
}

const wishes = ref(toFill(pot.value.wishes))
const saveWishes = () =>
  tryTo(
    () =>
      store.savePocket(POT, {
        ...(family.value.pockets[POT] ?? newPocket(dayOf(new Date()))),
        wishes: filled(wishes.value),
      }),
    "C'est enregistré.",
  )
</script>

<template>
  <SeaHeader>
    <h1>La cagnotte de la famille</h1>
  </SeaHeader>
  <main>
    <p v-if="message" class="message" role="status">{{ message }}</p>
    <div class="column">
      <FlaskView
        content="coins"
        unit="euros"
        :amount="pot.amount / 100"
        :marks="marks"
        class="flask"
      />
      <section class="sand">
        <h2 v-if="pot.next">
          Encore {{ inEuros(pot.next.price - pot.amount) }} pour : {{ pot.next.name }}
        </h2>
        <h2 v-else>Pour toute la famille</h2>
        <p>
          Ce dont on ne se sert plus peut servir à quelqu'un d'autre. On le vend d'occasion, et
          l'argent va ici : il est à tous les enfants, pour en profiter ensemble.
        </p>
      </section>
      <section class="panel" aria-labelledby="swears">
        <h2 id="swears">Les fioles à gros mots</h2>
        <p>
          Quelqu'un dit un gros mot ? Dis-le ! Il met {{ SWEAR }} centimes dans la cagnotte. Voici
          les fioles de ce mois-ci.
        </p>
        <SwearFlasks
          :family="family"
          :since="month"
          :can-remove="!forChildren"
          @remove="removeFlask"
        />
        <SwearButton :family="family" />
      </section>
      <section class="panel" aria-labelledby="settled">
        <h2 id="settled">Entré et sorti</h2>
        <p v-if="settled.length === 0">Rien pour l'instant.</p>
        <ul v-else>
          <li v-for="item in settled" :key="item.id">
            <span
              ><strong
                >{{ item.name
                }}{{ item.kind === 'swear' ? ` : ${swearerName(family, item)}` : '' }}</strong
              ><small>{{ longDay(item.day) }}{{ credit(item) }}</small></span
            >
            <strong>{{ item.kind === 'spending' ? '-' : '+' }}{{ inEuros(item.amount) }}</strong>
          </li>
        </ul>
      </section>
      <form v-if="!forChildren" class="panel wishes" @submit.prevent="saveWishes">
        <h2>Nos envies</h2>
        <p>Ce qu'on pourrait s'offrir tous ensemble. Elles sont dessinées à côté de la fiole.</p>
        <WishFields v-model="wishes" />
        <button class="button">Enregistrer</button>
      </form>
    </div>
    <div class="column">
      <form class="panel" @submit.prevent="propose">
        <h2>Ça, je n'en ai plus besoin</h2>
        <ChildTabs v-if="!only" v-model="who" :children="family.children" />
        <label class="field">
          Qu'est-ce qu'on pourrait vendre ?
          <input v-model="idea" required maxlength="60" placeholder="Mes rollers trop petits" />
        </label>
        <button class="button">Proposer</button>
      </form>
      <section v-if="proposed.length" class="panel" aria-labelledby="proposed">
        <h2 id="proposed">À vendre</h2>
        <ul>
          <li v-for="item in proposed" :key="item.id" class="proposal">
            <span
              ><strong>{{ item.name }}</strong
              ><small>{{
                nameOf(item.childId) ? `Proposé par ${nameOf(item.childId)}` : ''
              }}</small>
            </span>
            <form v-if="!forChildren" @submit.prevent="sold(item)">
              <EuroField
                :model-value="prices[item.id] ?? 0"
                label="Vendu à"
                @update:model-value="(cents) => (prices[item.id] = cents)"
              />
              <button
                class="button"
                :disabled="!prices[item.id]"
                :aria-label="`Vendu : ${item.name}`"
              >
                Vendu
              </button>
            </form>
            <button
              type="button"
              class="outline"
              :aria-label="`On garde : ${item.name}`"
              @click="tryTo(() => store.keep(item.id), `On garde : ${item.name}.`)"
            >
              On garde
            </button>
          </li>
        </ul>
      </section>
      <template v-if="!forChildren">
        <form class="panel" @submit.prevent="note">
          <h2>Noter pour la cagnotte</h2>
          <label class="field">
            Quoi
            <select v-model="byHand.kind">
              <option value="sale">On a vendu</option>
              <option value="spending">On a dépensé</option>
            </select>
          </label>
          <label class="field">
            {{ byHand.kind === 'sale' ? 'Ce qui est vendu' : 'Pour quoi' }}
            <input v-model="byHand.name" required maxlength="60" />
          </label>
          <EuroField v-model="byHand.amount" label="Combien" />
          <button class="button" :disabled="!(byHand.amount > 0)">Noter</button>
        </form>
      </template>
    </div>
  </main>
</template>

<style scoped>
main {
  display: flex;
  flex-wrap: wrap;
  gap: 1.75rem;
  max-width: 75rem;
  margin-inline: auto;
  padding: 1rem 1.25rem 2rem;
}

.message {
  flex-basis: 100%;
}

.column {
  container-type: inline-size;
  display: flex;
  flex: 1 1 26rem;
  flex-direction: column;
  gap: 1.5rem;
  min-width: 0;
}

.flask {
  flex: none;
}

/* The star of this page, where its names still have room */
@container (width >= 33rem) {
  .flask {
    zoom: 1.35;
  }
}

.sand {
  display: grid;
  gap: 0.6rem;
  padding: 1.25rem 1.5rem;
  border-radius: 1.75rem;
  background: var(--sand);
  color: var(--wood);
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
  min-height: 3.5rem;
  padding-block: 0.4rem;
  border-top: 2px solid #cfe3e3;
}

.proposal {
  flex-wrap: wrap;
  align-items: end;
  padding-block: 0.8rem;
}

.proposal > span {
  flex: 1 1 100%;
}

.proposal form {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.6rem;
}

small {
  display: block;
  color: var(--ink-soft);
  font-size: 0.95rem;
  font-weight: 400;
}

@media (width < 30rem) {
  main {
    gap: 0.9rem;
    padding: 0.5rem 0.75rem 1.25rem;
  }

  /* One column: what is set once comes last. A column that may wrap measures the flask wrong */
  main {
    flex-flow: column nowrap;
  }

  .column {
    display: contents;
  }

  .wishes {
    order: 1;
  }

  .sand {
    padding: 0.9rem;
    border-radius: 1.1rem;
  }
}
</style>
