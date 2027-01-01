<script setup lang="ts">
import { computed, ref } from 'vue'

import type { Month } from '@/money/forecast'
import { inEuros } from '@/words'

const {
  months,
  price,
  length,
  highest,
  priceName = 'Le prix',
  paidName,
  interestName,
} = defineProps<{
  months: Month[]
  /** The line to reach, or to compare with. In cents, like the rest. */
  price: number
  /** How many months the chart shows, to put two of them side by side. */
  length: number
  highest: number
  /** What the line is. */
  priceName?: string
  paidName: string
  interestName: string
}>()

const HEIGHT = 240
/** A round amount that fits in this one at most five times. */
function roundStep(amount: number): number {
  for (let power = 100; ; power *= 10) {
    const found = [1, 2, 5].map((n) => n * power).find((n) => amount / n <= 5)
    if (found) return found
  }
}
const step = computed(() => roundStep(highest * 1.08))
const top = computed(() => Math.ceil((highest * 1.08) / step.value) * step.value)
const height = (amount: number) => Math.round((amount / top.value) * HEIGHT)

const ticks = computed(() =>
  Array.from({ length: Math.round(top.value / step.value) + 1 }, (_, i) => i * step.value),
)
const monthStep = computed(() => (length <= 8 ? 1 : length <= 16 ? 2 : length <= 30 ? 6 : 12))
const monthTicks = computed(() =>
  Array.from({ length }, (_, i) => i + 1).filter((month) => month % monthStep.value === 0),
)

const bars = computed(() =>
  Array.from({ length }, (_, i) => {
    const month = months[i]
    if (!month) return null
    const interest = height(month.interest)
    return { interest, paid: Math.max(0, height(month.paid) - (interest ? 2 : 0)) }
  }),
)

const pointed = ref<number | null>(null)
const read = computed(() => {
  const last = Math.min(months.length, length) - 1
  const index = Math.min(pointed.value ?? last, last)
  const month = months[index]
  return month && { number: index + 1, ...month }
})
</script>

<template>
  <figure>
    <p class="legend">
      <span class="paid">{{ paidName }}</span>
      <span class="interest">{{ interestName }}</span>
    </p>
    <div class="chart" aria-hidden="true" @mouseleave="pointed = null">
      <div
        v-for="tick in ticks"
        :key="tick"
        class="tick"
        :style="{ bottom: `${height(tick) + 28}px` }"
      >
        <span>{{ inEuros(tick) }}</span>
      </div>
      <div class="bars">
        <div v-for="(bar, i) in bars" :key="i" @mouseenter="pointed = i" @click="pointed = i">
          <template v-if="bar">
            <i v-if="bar.interest" class="interest" :style="{ height: `${bar.interest}px` }"></i>
            <i class="paid" :style="{ height: `${bar.paid}px` }"></i>
          </template>
        </div>
      </div>
      <div class="price" :style="{ bottom: `${height(price) + 28}px` }">
        <span>{{ priceName }} : {{ inEuros(price) }}</span>
      </div>
      <span
        v-for="month in monthTicks"
        :key="month"
        class="month"
        :style="{ left: `calc(3.6rem + (100% - 3.6rem) * ${(month - 0.5) / length})` }"
        >{{ month }}{{ month === monthStep ? ' mois' : '' }}</span
      >
    </div>
    <figcaption v-if="read">
      Au mois {{ read.number }} : {{ inEuros(read.paid) }} et
      {{ inEuros(read.interest) }} d'intérêts, donc {{ inEuros(read.paid + read.interest) }}.
    </figcaption>
  </figure>
</template>

<style scoped>
figure {
  --paid: #b87400;
  --interest: #0074b0;

  margin: 0;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
  margin-bottom: 1rem;
  font-size: 0.95rem;
}

.legend span::before {
  display: inline-block;
  width: 0.9rem;
  height: 0.9rem;
  margin-right: 0.45rem;
  border-radius: 4px;
  content: '';
  vertical-align: -0.1rem;
}

.legend .paid::before,
i.paid {
  background: var(--paid);
}

.legend .interest::before,
i.interest {
  background: var(--interest);
}

.chart {
  position: relative;
  height: 280px;
  font-size: 0.85rem;
}

.tick {
  position: absolute;
  right: 0;
  left: 3.6rem;
  height: 1px;
  background: #e6ddc8;
}

.tick span {
  position: absolute;
  right: calc(100% + 0.5rem);
  transform: translateY(-50%);
  white-space: nowrap;
}

.bars {
  position: absolute;
  inset: 0 0 28px 3.6rem;
  display: flex;
  align-items: flex-end;
}

.bars div {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
  min-width: 0;
  height: 100%;
}

.bars div:hover {
  background: #f3ead3;
}

i {
  width: 76%;
  max-width: 24px;
}

/* The top of each column */
i:first-child {
  border-radius: 4px 4px 0 0;
}

.price {
  position: absolute;
  right: 0;
  left: 3.6rem;
  border-top: 1.5px dashed currentcolor;
  pointer-events: none;
}

.price span {
  position: absolute;
  bottom: 3px;
  left: 0;
  padding-inline: 0.35rem;
  background: #fffdf6;
  font-weight: 700;
}

.month {
  position: absolute;
  bottom: 0;
  transform: translateX(-50%);
  white-space: nowrap;
}

figcaption {
  min-height: 3rem;
  margin-top: 0.6rem;
}
</style>
