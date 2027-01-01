<script setup lang="ts">
import { computed } from 'vue'

import { FULL, lookOf, pileOf, spread, valueOf, type Content } from './fill'

const props = defineProps<{
  content: Content
  amount: number
  /** What the amount is counted in: goBilles, euros. */
  unit: string
  /** What the child can get, at the height of its price. */
  marks: { name: string; price: number }[]
}>()

/** What a full flask is worth: the biggest thing next to it, or what is there already. */
const goal = computed(() => {
  const biggest = Math.max(...props.marks.map(({ price }) => price), 0)
  return Math.max(props.amount, biggest || 50)
})
const value = computed(() => valueOf(props.content, goal.value))
const pile = computed(() => pileOf(props.content, goal.value / value.value))

const pieces = computed(() => {
  // 0.3 / 0.1 is a little less than 3
  const count = Math.max(0, Math.floor(props.amount / value.value + 1e-9))
  return Array.from({ length: count }, (_, i) => {
    const { left, bottom } = pile.value.place(i)
    return { look: lookOf(props.content, i), left: `${left}px`, bottom: `${bottom}px` }
  })
})

const LABEL = { height: 34, gap: 37, top: 207 }
const labels = computed(() => {
  const heights = props.marks.map(({ price }) => 6 + (price / goal.value) * FULL)
  const placed = spread(heights, LABEL.gap, LABEL.top)
  return props.marks.map((mark, i) => ({
    ...mark,
    reached: props.amount >= mark.price,
    bottom: `${placed[i]! - LABEL.height / 2}px`,
  }))
})
</script>

<template>
  <div class="flask">
    <div class="inside">
      <p>
        <strong>{{ Math.floor(amount).toLocaleString('fr-FR') }}</strong>
        {{ unit }}
        <small v-if="content === 'coins'">
          1 pièce = {{ value < 1 ? `${Math.round(value * 100)} c` : `${value} €` }}
        </small>
        <small v-else-if="value > 1">1 bille = {{ value }}</small>
      </p>
      <div class="glass" aria-hidden="true">
        <div class="cork"></div>
        <div class="neck"></div>
        <div class="body" :style="{ '--width': `${pile.width}px`, '--row': `${pile.row}px` }">
          <span
            v-for="({ look, left, bottom }, i) in pieces"
            :key="i"
            :class="[content, `look-${look}`]"
            :style="{ left, bottom }"
          ></span>
        </div>
      </div>
      <ul>
        <li
          v-for="{ name, price, reached, bottom } in labels"
          :key="name"
          :class="{ reached }"
          :style="{ bottom }"
        >
          <span>{{ name }}</span>
          <span>{{ price }}<template v-if="content === 'coins'"> €</template></span>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
/* It looks at its own width: it may be one of two on a phone, or alone on a page */
.flask {
  /* On the shared screen, both share the band with the rest */
  flex: 3 1 330px;
  container-type: inline-size;
  min-width: 0;
  color: #fff;
}

.inside {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

p {
  flex: none;
  width: 5rem;
  text-align: right;
}

strong {
  display: block;
  font-family: var(--title-font);
  font-size: 3rem;
  font-weight: 400;
  line-height: 1;
}

small {
  display: block;
  color: var(--mist);
  font-size: 0.85rem;
  white-space: nowrap;
}

.glass {
  position: relative;
  flex: none;
  width: 80px;
  height: 224px;
}

.cork,
.neck,
.body {
  position: absolute;
}

.cork {
  top: 0;
  left: 21px;
  width: 38px;
  height: 17px;
  border-radius: 6px 6px 3px 3px;
  background: #b98048;
}

.neck {
  top: 12px;
  left: 15px;
  width: 50px;
  height: 18px;
  border: 4px solid var(--mist);
  border-bottom: 0;
  border-radius: 7px 7px 0 0;
}

.body {
  inset: 26px 0 0;
  overflow: hidden;
  border: 4px solid var(--mist);
  border-radius: 22px 22px 13px 13px;
  background: var(--abyss);
}

.body span {
  position: absolute;
}

.marbles {
  width: var(--width);
  height: var(--width);
  border-radius: 50%;
  background: var(--glass);
  box-shadow:
    inset -3px -3px 5px rgb(8 41 59 / 38%),
    inset 3px 3px 3px rgb(255 255 255 / 60%);
}

/* The head of a small fish. Each look leans its own way, and some face the other side: the light stays where it is */
.marbles::before {
  position: absolute;
  inset: 0;
  background: url('./fish.svg');
  transform: var(--turn);
  content: '';
}

.marbles.look-0 {
  --glass: #f26a4b;
  --turn: none;
}

.marbles.look-1 {
  --glass: #5cc6cc;
  --turn: scaleX(-1) rotate(-8deg);
}

.marbles.look-2 {
  --glass: #93d47f;
  --turn: rotate(12deg);
}

.marbles.look-3 {
  --glass: #c7a0ea;
  --turn: scaleX(-1) rotate(6deg);
}

.marbles.look-4 {
  --glass: #f8f1dc;
  --turn: rotate(-14deg);
}

/* Seen from the edge. Nobody stacks coins perfectly: each look is a little to one side */
.coins {
  width: calc(var(--width) * 0.9);
  height: var(--row);
  margin-left: calc(var(--width) * 0.05);
  border: solid #dda02a;
  border-width: 0 2px;
  border-bottom: 1px solid #a85f00;
  border-radius: 2px;
  background: #f7c64e;
}

.coins.look-1,
.coins.look-4 {
  margin-left: calc(var(--width) * 0.1);
}

.coins.look-2 {
  margin-left: 0;
}

ul {
  position: relative;
  flex: 1;
  min-width: 0;
  max-width: 17.5rem;
  height: 224px;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  position: absolute;
  right: 0;
  left: 11px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  height: 34px;
  padding: 0 8px;
  border: 2px solid #a6d3da;
  border-radius: 17px;
  font-size: 0.94rem;
  font-weight: 700;
  white-space: nowrap;
}

/* A long name is cut, never its price */
li span:first-child {
  overflow: hidden;
  text-overflow: ellipsis;
}

li span:last-child {
  flex: none;
}

/* From the glass to the label */
li::before {
  position: absolute;
  right: 100%;
  width: 14px;
  height: 4px;
  margin-right: 7px;
  border-radius: 2px;
  background: #a6d3da;
  content: '';
}

li.reached {
  border-color: var(--foam);
  background: var(--foam);
  color: var(--ink);
}

li.reached::before {
  background: var(--foam);
}

/* Narrow: the amount goes above, for the names to have room */
@container (width < 23rem) {
  .inside {
    flex-wrap: wrap;
    gap: 0.35rem 0.25rem;
    align-content: start;
  }

  p {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    width: 100%;
    column-gap: 0.35rem;
    align-content: start;
    text-align: left;
  }

  strong {
    font-size: 1.9rem;
  }

  small {
    margin-left: 0.4rem;
    font-size: 0.8rem;
  }
}

/* Smaller where the page says so: many children on a low screen */
.glass,
ul {
  zoom: var(--flask-zoom, 1);
}

/* On a phone, the glass and its names are smaller too */
@media (width < 30rem) {
  .flask {
    flex: 1 1 9rem;
  }

  .glass,
  ul {
    zoom: 0.75;
  }

  /* Two side by side stay level, with or without the worth of a coin */
  p {
    min-height: 3.2rem;
  }

  small {
    flex-basis: 100%;
    margin-left: 0;
  }

  li {
    left: 5px;
    gap: 3px;
    padding: 0 5px;
    font-size: 16px;
    letter-spacing: -0.01em;
  }

  li::before {
    width: 8px;
    margin-right: 5px;
  }
}
</style>
