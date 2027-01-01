<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'

import ChestIcon from '@/components/ChestIcon.vue'
import ChildBand from '@/components/ChildBand.vue'
import CodePad from '@/components/CodePad.vue'
import SeaHeader from '@/components/SeaHeader.vue'
import SwearButton from '@/components/SwearButton.vue'
import WeekDots from '@/components/WeekDots.vue'
import { potOf } from '@/family/pot'
import type { Child } from '@/family/types'
import { dayOf } from '@/family/week'
import { useAwake, useNow } from '@/now'
import router from '@/router'
import { lock, session, unlock, useFamily } from '@/session'
import { inEuros, longDay } from '@/words'

const family = await useFamily()
// Whoever was on their page left it
lock()

const now = useNow()
// A tablet of the house stays on. The phone of a parent sleeps as usual
if (
  session.value?.device ||
  window.matchMedia?.('(pointer: coarse) and (min-width: 48rem)').matches
)
  useAwake()
const pot = computed(() => potOf(family.value))
const waiting = computed(
  () =>
    [...family.value.reports, ...family.value.requests].filter(({ status }) => status === 'waiting')
      .length +
    family.value.pot.filter(({ kind, status }) => kind === 'swear' && status === 'proposed').length,
)

/** A device of one child shows this one only. */
const children = computed(() => {
  const only = session.value?.device?.childId
  return family.value.children.filter(({ id }) => !only || id === only)
})

/** Who has to type their code. */
const asked = shallowRef<Child | null>(null)

const enter = (child: Child, code: string) => {
  if (!unlock(child, code)) return false
  void router.push({ name: 'child', params: { childId: child.id } })
  return true
}
function open(child: Child) {
  if (!enter(child, session.value?.device?.childId ? child.code : '')) asked.value = child
}
</script>

<template>
  <div class="screen">
    <SeaHeader>
      <div class="title">
        <h1>{{ family.name }}</h1>
        <SwearButton class="swear" :family="family" bright />
        <div class="day">
          <p>{{ longDay(dayOf(now)) }}</p>
          <WeekDots :day="dayOf(now)" />
        </div>
        <p v-if="waiting" class="waiting">
          <b>{{ waiting }}</b> {{ waiting > 1 ? 'attendent' : 'attend' }} un parent
        </p>
      </div>
    </SeaHeader>
    <main>
      <ChildBand
        v-for="child in children"
        :key="child.id"
        :family="family"
        :child="child"
        @open="open(child)"
      />
    </main>
    <div class="bottom">
      <RouterLink class="pot" :to="{ name: 'pot' }">
        <ChestIcon open />
        <span>
          <strong>La cagnotte de la famille : {{ inEuros(pot.amount) }}</strong>
          <template v-if="pot.next">
            Encore {{ inEuros(pot.next.price - pot.amount) }} pour : {{ pot.next.name }}
          </template>
          <template v-else>On y met ce qu'on vend d'occasion</template>
        </span>
      </RouterLink>
      <RouterLink class="about" :to="{ name: 'about' }">Comment ça marche ?</RouterLink>
    </div>
    <CodePad
      v-if="asked"
      :title="`Salut ${asked.firstName} !`"
      hint="Tape ton code"
      :length="3"
      :check="(code) => enter(asked!, code)"
      @close="asked = null"
    />
  </div>
</template>

<style scoped>
.screen {
  --water-top: var(--shallow);

  display: flex;
  flex-direction: column;
  /* The bar above it aside */
  min-height: calc(100vh - 3.1rem);
}

.title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1.25rem;
}

/* Its button is at the end of the line, and what it answers under everything */
.swear {
  display: contents;
}

.swear :deep(> button) {
  order: 1;
}

.swear :deep(> p) {
  order: 2;
  flex-basis: 100%;
  text-align: right;
}

.day {
  display: grid;
  gap: 0.25rem;
  font-size: 1.25rem;
}

.waiting {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-left: auto;
  padding: 0.5rem 1.1rem 0.5rem 0.6rem;
  border-radius: 1.5rem;
  background: var(--ink);
  color: #fff;
}

.waiting b {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  background: var(--coral);
  color: var(--ink);
}

main {
  display: flex;
  flex: 1;
  flex-direction: column;
}

main > * {
  flex: 1;
  background: var(--deep);
}

/* Deeper and deeper */
main > :nth-child(3n + 1) {
  background: var(--shallow);
}

main > :nth-child(3n + 2) {
  background: var(--water);
}

.bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.25rem 1rem;
  padding: 0.5rem 1rem;
  background: var(--sand);
  color: var(--wood);
}

.pot {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  text-decoration: none;
}

.about {
  padding-block: 0.4rem;
}

.pot svg {
  flex: none;
  width: 3.6rem;
}

.pot strong {
  display: block;
  font-family: var(--title-font);
  font-size: 1.5rem;
  font-weight: 400;
  line-height: 1.15;
}

/* On a tablet, the children need the room */
@media (30rem <= width < 75rem), (width >= 30rem) and (height < 62rem) {
  .title {
    gap: 0.25rem 1rem;
  }

  h1 {
    font-size: 1.9rem;
  }

  .day {
    gap: 0.1rem;
    font-size: 1.05rem;
  }

  .waiting {
    padding: 0.2rem 0.8rem 0.2rem 0.25rem;
    font-size: 0.95rem;
  }

  .waiting b {
    width: 1.7rem;
    height: 1.7rem;
  }

  .bottom {
    padding-block: 0.3rem;
  }

  .pot svg {
    width: 3rem;
  }

  .pot strong {
    font-size: 1.25rem;
  }
}

/* Two lines: what one touches or has to answer is on the right */
@media (width < 60rem) {
  .title {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .swear :deep(> button) {
    order: 0;
  }

  .swear :deep(> p) {
    grid-column: 1 / -1;
  }
}

@media (width < 30rem) {
  .title {
    column-gap: 0.5rem;
  }

  .swear :deep(> button) {
    padding-inline: 0.75rem;
  }

  .day {
    font-size: 1rem;
  }

  .waiting {
    padding: 0.2rem 0.8rem 0.2rem 0.25rem;
    font-size: 0.9rem;
  }

  .waiting b {
    width: 1.6rem;
    height: 1.6rem;
  }

  .pot svg {
    width: 3.2rem;
  }

  .pot strong {
    font-size: 1.15rem;
  }
}
</style>
