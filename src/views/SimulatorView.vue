<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import ForecastChart from '@/components/ForecastChart.vue'
import { balanceOf } from '@/family/rules'
import { borrow, monthlyPart, save } from '@/money/forecast'
import { useIdle } from '@/now'
import router from '@/router'
import { forChildren, session, useFamily } from '@/session'
import { inEuros, inMonths } from '@/words'

const { childId } = defineProps<{ childId: string }>()

const family = await useFamily()
const isTheirs = session.value?.device?.childId === childId
if (!isTheirs && forChildren.value) useIdle(180, () => router.replace({ name: 'dashboard' }))

/** In euros, as on the sliders. It starts from the child's own figures: the page of the child says the same. */
interface Figures {
  price: number
  /** What is in the chest already. */
  start: number
  perMonth: number
  rate: number
  /** The most the interest gives in a month, as the parents decided. */
  cap?: number
}
const pocket = family.value.pockets[childId]
const within = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value))
const own: Figures | undefined = pocket && {
  price: within((pocket.goal?.price ?? 6000) / 100, 10, 1000),
  start: within(balanceOf(family.value, childId).savings / 100, 0, 1000),
  perMonth: within((monthlyPart(pocket) || pocket.amount || 500) / 100, 1, 50),
  rate: within(pocket.rate, 0, 10),
  cap: pocket.cap / 100,
}
const chosen = ref<Figures>(own ?? { price: 60, start: 0, perMonth: 5, rate: 2 })
const EXAMPLES: (Figures & { name: string })[] = [
  ...(own ? [{ name: 'Mon coffre', ...own }] : []),
  { name: 'Un casque', price: 30, start: 0, perMonth: 5, rate: 2 },
  { name: 'Un vélo', price: 250, start: 0, perMonth: 10, rate: 2 },
  { name: 'Une console', price: 500, start: 0, perMonth: 20, rate: 2 },
  { name: 'Sans intérêts', price: 60, start: 0, perMonth: 5, rate: 0 },
  { name: 'Un taux de fou', price: 60, start: 0, perMonth: 5, rate: 10 },
]
const choose = (figures: Figures) => (chosen.value = { ...figures })

const SHOWN = 60
const inCents = (amount: number) => Math.round(amount * 100)
const cents = computed(() => {
  const { price, start, perMonth, rate, cap } = chosen.value
  return {
    price: inCents(price),
    start: inCents(start),
    perMonth: inCents(perMonth),
    rate,
    cap: cap === undefined ? undefined : inCents(cap),
  }
})
const saving = computed(() => save(cents.value) ?? [])
/** One borrows what is missing. */
const missing = computed(() => Math.max(0, cents.value.price - cents.value.start))
const loan = computed(() => borrow({ ...cents.value, price: missing.value }))
/** The interest stops growing with the chest. */
const isCapped = computed(
  () =>
    cents.value.cap !== undefined &&
    (cents.value.price * chosen.value.rate) / 100 > cents.value.cap,
)
const length = computed(() =>
  Math.min(SHOWN, Math.max(6, saving.value.length, loan.value?.length ?? 0)),
)
/** Both charts have the same scale, or they could not be compared. */
const highest = computed(() =>
  Math.max(
    cents.value.price,
    ...[...saving.value.slice(0, SHOWN), ...(loan.value ?? []).slice(0, SHOWN)].map(
      ({ paid, interest }) => paid + interest,
    ),
  ),
)
const saved = computed(() => saving.value.at(-1) ?? { paid: 0, interest: 0 })
const cost = computed(() => loan.value?.at(-1)?.interest ?? 0)
</script>

<template>
  <header>
    <div>
      <h1>Le simulateur</h1>
      <p>Ici, on est sur la plage : on joue, et aucune vraie pièce ne bouge.</p>
    </div>
    <RouterLink class="button dark" :to="{ name: 'child', params: { childId } }" replace>
      Retour à ma page
    </RouterLink>
  </header>
  <svg aria-hidden="true" viewBox="0 0 1360 44" preserveAspectRatio="none">
    <path
      fill="#ddf1f0"
      d="M0 0H1360V12C1280 26 1210 26 1133 12S983 -2 907 12 757 26 680 12 530 -2 453 12 303 26 227 12 77 -2 0 12Z"
    />
    <path
      fill="#f4e3b5"
      d="M0 34C110 14 230 20 340 32S570 46 680 32 910 16 1020 30 1250 46 1360 28V44H0Z"
    />
  </svg>
  <main>
    <section class="settings" aria-label="Mes réglages">
      <label>
        <span>Ce que je veux coûte <strong>{{ inEuros(cents.price) }}</strong></span>
        <input v-model.number="chosen.price" type="range" min="10" max="1000" step="10" />
      </label>
      <label>
        <span>J'ai déjà <strong>{{ inEuros(cents.start) }}</strong></span>
        <input v-model.number="chosen.start" type="range" min="0" max="1000" step="10" />
      </label>
      <label>
        <span>Je mets chaque mois <strong>{{ inEuros(cents.perMonth) }}</strong></span>
        <input v-model.number="chosen.perMonth" type="range" min="1" max="50" step="1" />
      </label>
      <label>
        <span>Taux par mois <strong>{{ chosen.rate }} %</strong></span>
        <input v-model.number="chosen.rate" type="range" min="0" max="10" step="1" />
      </label>
    </section>
    <p class="examples">
      Essaie :
      <button
        v-for="example in EXAMPLES"
        :key="example.name"
        type="button"
        @click="choose(example)"
      >
        {{ example.name }}
      </button>
    </p>
    <div class="both">
      <section>
        <h2>J'attends et j'épargne</h2>
        <p>
          <template v-if="missing === 0"><strong>Je l'ai déjà !</strong></template>
          <template v-else>
            <strong>Je l'ai dans {{ inMonths(saving.length) }}.</strong><br />
            Je mets {{ inEuros(saved.paid - cents.start)
            }}<template v-if="cents.start"> en plus de mes {{ inEuros(cents.start) }}</template
            ><template v-if="saved.interest">
              et les intérêts ajoutent {{ inEuros(saved.interest) }}</template
            >.
          </template>
          <small v-if="isCapped && cents.cap !== undefined">
            Mes parents ajoutent au plus {{ inEuros(cents.cap) }} par mois.
          </small>
        </p>
        <ForecastChart
          v-if="missing"
          :months="saving"
          :price="cents.price"
          :length="length"
          :highest="highest"
          paid-name="Mon argent"
          interest-name="Les intérêts que je gagne"
        />
      </section>
      <section>
        <h2>J'emprunte</h2>
        <p v-if="loan">
          <strong>Je l'ai tout de suite.</strong><br />
          <template v-if="missing === 0">Pas besoin d'emprunter.</template>
          <template v-else>
            J'emprunte {{ inEuros(missing) }}, et je rends {{ inEuros(missing + cost) }} en
            {{ inMonths(loan.length)
            }}{{ cost ? ` : ${inEuros(cost)} de plus` : ', rien de plus' }}.
          </template>
        </p>
        <p v-else>
          <strong>Je l'ai tout de suite.</strong><br />
          Mais je n'ai jamais fini de rembourser.
        </p>
        <ForecastChart
          v-if="loan && missing"
          :months="loan"
          :price="missing"
          :length="length"
          :highest="highest"
          price-name="Ce qui manque"
          paid-name="Ce que je rends"
          interest-name="Les intérêts que je paie"
        />
        <div v-else-if="!loan" class="whirl">
          <svg aria-hidden="true" viewBox="0 0 120 120">
            <path
              fill="none"
              stroke="#0074b0"
              stroke-width="7"
              stroke-linecap="round"
              d="M60 60c0-5 7-5 8 1 1 9-12 13-18 5-7-10 3-25 17-23 18 2 24 24 12 37-15 16-43 11-51-10-9-24 9-50 35-51 32-1 53 30 43 60"
            />
          </svg>
          <p>
            <strong>C'est un tourbillon !</strong><br />
            Le premier mois, {{ inEuros((missing * chosen.rate) / 100) }} d'intérêts s'ajoutent, et
            je ne rends que {{ inEuros(cents.perMonth) }}. La dette ne descend jamais.
          </p>
        </div>
      </section>
    </div>
    <p v-if="missing" class="verdict">
      Attendre prend {{ inMonths(saving.length) }}. Ne pas attendre coûte
      {{ loan ? (cost ? inEuros(cost) : 'zéro euro') : 'bien trop cher' }}.
    </p>
  </main>
</template>

<style scoped>
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 2rem;
  padding: 1.25rem 1.5rem 0.6rem;
  background: var(--sky);
}

/* Between the sky and the sand, so that nobody takes it for the bank, under the water */
header + svg {
  display: block;
  width: 100%;
  height: 2.75rem;
  margin-top: -1px;
  background: #7cc4cc;
}

main {
  display: grid;
  gap: 1.25rem;
  min-height: calc(100vh - 9rem);
  align-content: start;
  padding: 0.5rem 1.5rem 2rem;
  background: #f4e3b5;
  color: #2e1c0c;
}

.settings {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr));
  gap: 0.75rem 2rem;
}

.settings label span {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
}

.settings strong {
  font-family: var(--title-font);
  font-size: 1.9rem;
  font-weight: 400;
}

.settings input {
  width: 100%;
  height: 2.75rem;
  margin: 0;
  accent-color: var(--coral);
}

.examples {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}

.examples button {
  min-height: 2.9rem;
  padding: 0 1.1rem;
  border: 3px solid currentcolor;
  border-radius: 1.5rem;
  background: #fffdf6;
  font-weight: 700;
}

.both {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(26rem, 100%), 1fr));
  gap: 1.25rem;
}

.both section {
  display: grid;
  gap: 0.9rem;
  align-content: start;
  min-width: 0;
  padding: 1.25rem 1.4rem;
  border-radius: 1.75rem;
  background: #fffdf6;
}

.whirl {
  display: grid;
  justify-items: center;
  gap: 1rem;
  padding: 1.5rem;
  border-radius: 1.25rem;
  background: #fde6df;
  text-align: center;
}

.whirl svg {
  width: 7rem;
}

.verdict {
  padding: 1.1rem 1.5rem;
  border-radius: 1.75rem;
  background: #2e1c0c;
  color: #fff;
  font-family: var(--title-font);
  font-size: 1.5rem;
}
</style>
