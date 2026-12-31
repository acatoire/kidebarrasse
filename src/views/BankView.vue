<script setup lang="ts">
import { computed, reactive, ref, toRaw, watch } from 'vue'

import ChildTabs from '@/components/ChildTabs.vue'
import EuroField from '@/components/EuroField.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import { balanceOf } from '@/family/rules'
import type { Amounts, Line, Pocket, Wish } from '@/family/types'
import { dayOf } from '@/family/week'
import { firstPay, newPocket } from '@/money/dues'
import { useFamily, useStore } from '@/session'
import { inEuros, longDay, WEEKDAYS } from '@/words'

const store = useStore()
const family = await useFamily()
const chosen = ref(family.value.children[0]?.id ?? '')
const balance = computed(() => balanceOf(family.value, chosen.value))

const message = ref('')
async function tryTo(act: () => Promise<void>, done: string) {
  message.value = ''
  try {
    await act()
    message.value = done
  } catch (error) {
    const tooMuch = error instanceof Error && error.message.startsWith('Below zero')
    message.value = tooMuch
      ? "Il n'y a pas assez pour ça."
      : "Ça n'a pas marché. Vérifie ta connexion, puis réessaie."
  }
}

// ── The history

const lines = ref<Line[]>([])
watch(
  [chosen, balance],
  async () => {
    lines.value = await store.history(chosen.value).catch(() => [])
  },
  { immediate: true },
)
const adultName = (id: string) =>
  family.value.adults.find((one) => one.id === id)?.firstName ?? 'un adulte parti'
const signed = (amount: number, words: string) => (amount > 0 ? `+${words}` : words)
/** What moved, in words: from the pocket to the chest, it is one thing. */
function movement({ goBilles, euros, savings }: Line): string {
  const parts = []
  if (goBilles) parts.push(signed(goBilles, `${goBilles} ${family.value.currency}`))
  if (euros) parts.push(signed(euros, inEuros(euros)))
  if (savings) parts.push(`coffre ${signed(savings, inEuros(savings))}`)
  return parts.join(', ')
}

// ── A movement by hand

type Kind = 'gift' | 'purchase' | 'cash' | 'in' | 'out' | 'more' | 'less'
const KINDS: Record<
  Kind,
  { name: string; reason: string; moves: (n: number) => Partial<Amounts> }
> = {
  gift: { name: 'Cadeau, argent reçu', reason: 'Cadeau', moves: (euros) => ({ euros }) },
  purchase: { name: 'Achat', reason: 'Achat', moves: (n) => ({ euros: -n }) },
  cash: { name: 'Donné en liquide', reason: 'Donné en liquide', moves: (n) => ({ euros: -n }) },
  in: {
    name: 'Mettre au coffre',
    reason: 'Mis au coffre',
    moves: (n) => ({ euros: -n, savings: n }),
  },
  out: {
    name: 'Sortir du coffre',
    reason: 'Sorti du coffre',
    moves: (n) => ({ euros: n, savings: -n }),
  },
  more: { name: 'Ajouter des', reason: 'Correction', moves: (goBilles) => ({ goBilles }) },
  less: { name: 'Enlever des', reason: 'Correction', moves: (n) => ({ goBilles: -n }) },
}
const byHand = reactive({ kind: 'gift' as Kind, cents: 0, marbles: 0, reason: '' })
const isMarbles = computed(() => byHand.kind === 'more' || byHand.kind === 'less')
const amount = computed(() => (isMarbles.value ? byHand.marbles : byHand.cents))
const addByHand = () =>
  tryTo(async () => {
    const { moves, reason } = KINDS[byHand.kind]
    await store.move(chosen.value, moves(amount.value), byHand.reason.trim() || reason)
    Object.assign(byHand, { cents: 0, marbles: 0, reason: '' })
  }, "C'est noté.")

// ── Pocket money, chest and wishes

const today = dayOf(new Date())
const NO_WISH: Wish = { name: '', price: 0 }
const MOST_WISHES = 3
function editable(pocket: Pocket) {
  const { nextPay, goal, wishes, ...rest } = structuredClone(toRaw(pocket))
  return {
    ...rest,
    /** 0 for Monday. */
    weekday: nextPay ? (new Date(`${nextPay}T12:00:00`).getDay() + 6) % 7 : 5,
    goal: goal ?? { ...NO_WISH },
    wishes: Array.from({ length: MOST_WISHES }, (_, i) => wishes[i] ?? { ...NO_WISH }),
  }
}
const pocketOf = (childId: string) => family.value.pockets[childId] ?? newPocket(today)
const form = ref(editable(pocketOf(chosen.value)))
watch(chosen, (childId) => {
  form.value = editable(pocketOf(childId))
  message.value = ''
})

const isWish = ({ name, price }: Wish) => name.trim() !== '' && price > 0
const next = computed(() => pocketOf(chosen.value).nextPay)

function savePocket() {
  const { weekday, goal, wishes, ...rest } = form.value
  const before = pocketOf(chosen.value)
  const same =
    before.nextPay !== null &&
    before.pace === rest.pace &&
    (rest.pace === 'week' ? weekday === editable(before).weekday : rest.payDay === before.payDay)
  const date = same ? before.nextPay : firstPay(today, rest.pace, rest.payDay, weekday)
  return tryTo(
    () =>
      store.savePocket(chosen.value, {
        ...rest,
        toChest: Math.min(rest.toChest, rest.amount),
        nextPay: rest.amount > 0 ? date : null,
        // Its own date may have moved since the form was opened
        nextInterest: before.nextInterest,
        goal: isWish(goal) ? { ...goal, name: goal.name.trim() } : null,
        wishes: wishes.filter(isWish).map((wish) => ({ ...wish, name: wish.name.trim() })),
      }),
    "C'est enregistré.",
  )
}

/** What the rate costs the parents now, and at most. */
const cost = computed(() => {
  const { rate, cap } = form.value
  return {
    now: Math.min(cap, Math.round((balance.value.savings * rate) / 100)),
    most: cap,
  }
})
</script>

<template>
  <SeaHeader>
    <h1>Banque</h1>
  </SeaHeader>
  <main class="page">
    <section class="panel">
      <ChildTabs v-model="chosen" :children="family.children" />
      <dl>
        <div>
          <dt>{{ family.currency }}</dt>
          <dd>{{ balance.goBilles }}</dd>
        </div>
        <div>
          <dt>Euros</dt>
          <dd>{{ inEuros(balance.euros) }}</dd>
        </div>
        <div>
          <dt>Coffre</dt>
          <dd>{{ inEuros(balance.savings) }}</dd>
        </div>
      </dl>
      <p>L'argent reste chez toi : l'appli dit seulement ce que tu gardes pour chaque enfant.</p>
    </section>

    <p v-if="message" class="message" role="status">{{ message }}</p>

    <form class="panel" @submit.prevent="addByHand">
      <h2>Ajouter ou enlever</h2>
      <label class="field">
        Quoi
        <select v-model="byHand.kind">
          <option v-for="({ name }, kind) in KINDS" :key="kind" :value="kind">
            {{ name }}{{ kind === 'more' || kind === 'less' ? ` ${family.currency}` : '' }}
          </option>
        </select>
      </label>
      <label v-if="isMarbles" class="field">
        Combien
        <input v-model.number="byHand.marbles" type="number" min="0" max="1000" />
      </label>
      <EuroField v-else v-model="byHand.cents" label="Combien" />
      <label class="field">
        Un mot (facultatif)
        <input v-model="byHand.reason" maxlength="60" placeholder="Anniversaire, une BD…" />
      </label>
      <button class="button" :disabled="!(amount > 0)">Noter</button>
    </form>

    <form class="panel" @submit.prevent="savePocket">
      <h2>Argent de poche</h2>
      <p v-if="next">Prochain versement : {{ longDay(next) }}.</p>
      <EuroField v-model="form.amount" label="Montant" />
      <label class="field">
        Rythme
        <select v-model="form.pace">
          <option value="month">Tous les mois</option>
          <option value="week">Toutes les semaines</option>
        </select>
      </label>
      <label v-if="form.pace === 'month'" class="field">
        Le jour du mois
        <input v-model.number="form.payDay" type="number" min="1" max="31" required />
      </label>
      <label v-else class="field">
        Le jour de la semaine
        <select v-model.number="form.weekday">
          <option v-for="(name, i) in WEEKDAYS" :key="name" :value="i">{{ name }}</option>
        </select>
      </label>
      <EuroField v-model="form.toChest" label="Dont, directement au coffre" />

      <h2>Le coffre</h2>
      <label class="field">
        Pour acheter quoi
        <input v-model="form.goal.name" maxlength="40" placeholder="Un vélo" />
      </label>
      <EuroField v-model="form.goal.price" label="Son prix" />
      <label class="field">
        Intérêts par mois, en %
        <input v-model.number="form.rate" type="number" min="0" max="10" step="0.5" required />
        <small>
          C'est toi qui les paies. Une vraie banque donne beaucoup moins, et compte à l'année :
          dis-le aux enfants.
        </small>
      </label>
      <EuroField v-model="form.cap" label="Au plus, par mois" />
      <p v-if="form.rate > 0">
        Avec ce qu'il y a dans le coffre, ça te coûte {{ inEuros(cost.now) }} par mois, et jamais
        plus de {{ inEuros(cost.most) }}.
      </p>

      <h2>Ses envies</h2>
      <p>Elles sont dessinées à côté de la fiole de pièces.</p>
      <fieldset v-for="(wish, i) in form.wishes" :key="i">
        <legend>Envie {{ i + 1 }}</legend>
        <label class="field">
          Quoi
          <input v-model="wish.name" maxlength="40" />
        </label>
        <EuroField v-model="wish.price" label="Prix" />
      </fieldset>
      <button class="button">Enregistrer</button>
    </form>

    <section class="panel">
      <h2>Historique</h2>
      <p v-if="lines.length === 0">Rien pour l'instant.</p>
      <ul>
        <li v-for="line in lines" :key="line.id">
          <span
            ><strong>{{ line.reason }}</strong
            ><small>{{ longDay(line.day) }}, par {{ adultName(line.by) }}</small></span
          >
          <span class="amount">{{ movement(line) }}</span>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
dl {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
  margin: 0;
}

dt {
  font-size: 0.95rem;
}

dd {
  margin: 0;
  font-family: var(--title-font);
  font-size: 1.6rem;
}

form h2:not(:first-child) {
  margin-top: 1rem;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  padding-block: 0.5rem;
  border-top: 2px solid #cfe3e3;
}

small {
  display: block;
  color: var(--ink-soft);
  font-size: 0.95rem;
  font-weight: 400;
}

.amount {
  font-weight: 700;
  text-align: right;
}
</style>
