<script setup lang="ts">
import { computed } from 'vue'

import { available, balance, isPaused, timesDone } from '@/family/rules'
import type { Child, DailyChore, Family } from '@/family/types'
import { dayOf, weekOf } from '@/family/week'
import { threeOf } from '@/flask/fill'
import FlaskView from '@/flask/FlaskView.vue'
import { inEuros } from '@/words'

import GoalDots from './GoalDots.vue'
import SeaAnimal from './SeaAnimal.vue'

const props = defineProps<{ family: Family; child: Child }>()

const week = computed(() => weekOf(dayOf(new Date())))
const paused = computed(() => isPaused(props.family, props.child.id, week.value))
const isTheirs = ({ childId }: { childId: string }) => childId === props.child.id

const goals = computed(() =>
  props.family.chores
    .filter((chore): chore is DailyChore => chore.kind === 'daily')
    .filter(({ childIds }) => childIds.includes(props.child.id))
    .map(({ id, name, steps }) => ({
      id,
      name,
      steps,
      done: timesDone(props.family, props.child.id, id, week.value),
    })),
)

const rewards = computed(() => threeOf(props.family.rewards))
const wishes = computed(() =>
  threeOf(props.family.wishes.filter(isTheirs)).map(({ name, price }) => ({
    name,
    price: price / 100,
  })),
)
const chests = computed(() => props.family.chests.filter(isTheirs))
</script>

<template>
  <section :aria-label="child.firstName">
    <div class="who">
      <SeaAnimal :animal="child.animal" />
      <h2>{{ child.firstName }}</h2>
    </div>
    <FlaskView
      class="flask"
      content="marbles"
      unit="goBilles"
      :amount="available(family, child.id)"
      :marks="rewards"
    />
    <FlaskView
      class="flask"
      content="coins"
      unit="euros"
      :amount="balance(family.euros, child.id) / 100"
      :marks="wishes"
    />
    <div class="week">
      <p v-if="paused">Semaine en pause</p>
      <template v-else>
        <p v-for="{ id, name, done, steps } in goals" :key="id">
          {{ name }} <GoalDots :done="done" :steps="steps" />
        </p>
      </template>
      <div v-for="{ name, saved, price } in chests" :key="name" class="chest">
        <svg aria-hidden="true" viewBox="0 0 84 64">
          <path fill="#a36a3a" d="M6 28C6 12 16 4 28 4h28c12 0 22 8 22 24z" />
          <path fill="#8a5530" d="M6 28h72v32H6z" />
          <path stroke="#f2b632" stroke-width="6" d="M18 5v55M66 5v55" />
          <path stroke="#5e3719" stroke-width="4" d="M6 28h72" />
          <rect x="33" y="21" width="18" height="21" rx="4" fill="#f2b632" />
          <circle cx="42" cy="30" r="3" fill="#5e3719" />
          <path stroke="#5e3719" stroke-width="3" stroke-linecap="round" d="M42 31v6" />
        </svg>
        <label>
          <span><strong>{{ name }}</strong> {{ inEuros(saved) }} sur {{ inEuros(price) }}</span>
          <progress :value="saved" :max="price"></progress>
        </label>
      </div>
    </div>
  </section>
</template>

<style scoped>
section {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.25rem 1.4rem;
  padding: 0.9rem 1.5rem;
  color: #fff;
}

.who {
  display: grid;
  flex: 0 0 9rem;
  justify-items: center;
  gap: 0.5rem;
  padding: 0.9rem 0.6rem;
  border-radius: 1.75rem;
  background: var(--abyss);
}

.who svg {
  width: 84px;
  height: 84px;
  padding: 15px;
  border-radius: 50%;
  background: var(--sky);
}

h2 {
  font-size: 2rem;
}

.flask {
  flex: 3 1 330px;
  min-width: 0;
}

.week {
  display: grid;
  flex: 1 1 300px;
  gap: 0.6rem;
  min-width: 0;
}

.week p {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.chest {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.25rem;
  padding: 0.6rem 0.9rem;
  border-radius: 1.25rem;
  background: var(--sand);
  color: var(--wood);
}

.chest svg {
  flex: none;
  width: 58px;
}

.chest label {
  display: grid;
  flex: 1;
  gap: 0.35rem;
  min-width: 0;
}

.chest label span {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  column-gap: 0.6rem;
}

progress {
  width: 100%;
  height: 12px;
  overflow: hidden;
  border: 0;
  border-radius: 6px;
  background: #f8ebc8;
  appearance: none;
}

progress::-webkit-progress-bar {
  background: #f8ebc8;
}

progress::-webkit-progress-value {
  background: #a85f00;
}

progress::-moz-progress-bar {
  background: #a85f00;
}
</style>
