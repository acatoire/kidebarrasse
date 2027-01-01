<script setup lang="ts">
import { computed } from 'vue'

import { balanceOf, goalsOf, isPaused, timesDone } from '@/family/rules'
import type { Child, Family } from '@/family/types'
import { dayOf, weekOf } from '@/family/week'
import { useNow } from '@/now'
import { inEuros } from '@/words'

import ChestIcon from './ChestIcon.vue'
import ChildFlasks from './ChildFlasks.vue'
import GoalDots from './GoalDots.vue'
import SeaAnimal from './SeaAnimal.vue'
import TimerBadge from './TimerBadge.vue'

const { family, child } = defineProps<{ family: Family; child: Child }>()
const emit = defineEmits<{ open: [] }>()

const now = useNow()
const week = computed(() => weekOf(dayOf(now.value)))
const paused = computed(() => isPaused(family, child.id, week.value))
const goals = computed(() =>
  goalsOf(family, child.id).map(({ id, name, steps }) => ({
    id,
    name,
    steps,
    done: timesDone(family, child.id, id, week.value),
  })),
)
const chest = computed(() => {
  const goal = family.pockets[child.id]?.goal
  return goal && { ...goal, saved: balanceOf(family, child.id).savings }
})
</script>

<template>
  <section :aria-label="child.firstName">
    <button
      type="button"
      class="who"
      :aria-label="`Ouvrir la page de ${child.firstName}`"
      @click="emit('open')"
    >
      <SeaAnimal :animal="child.animal" />
      <span class="name">{{ child.firstName }}</span>
      <TimerBadge :family="family" :child-id="child.id" :now="now">Touche pour ouvrir</TimerBadge>
    </button>
    <ChildFlasks :family="family" :child="child" />
    <div class="week">
      <p v-if="paused">Semaine en pause</p>
      <template v-else>
        <p v-for="{ id, name, done, steps } in goals" :key="id">
          {{ name }} <GoalDots :done="done" :steps="steps" />
        </p>
      </template>
    </div>
    <div v-if="chest" class="chest">
      <ChestIcon />
      <label>
        <span
          ><strong>{{ chest.name }}</strong> {{ inEuros(chest.saved) }} sur
          {{ inEuros(chest.price) }}</span
        >
        <progress :value="chest.saved" :max="chest.price"></progress>
      </label>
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
  gap: 0.4rem;
  padding: 0.8rem 0.5rem;
  border: 0;
  border-radius: 1.75rem;
  background: var(--abyss);
  color: var(--mist);
  font-size: 0.95rem;
}

.who svg {
  width: 84px;
  height: 84px;
  padding: 15px;
  border-radius: 50%;
  background: var(--sky);
}

.name {
  max-width: 100%;
  overflow: hidden;
  color: #fff;
  font-family: var(--title-font);
  font-size: 1.8rem;
  line-height: 1.1;
  text-overflow: ellipsis;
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

/*
 * On a tablet, everything of a child holds in one band, and two children on one screen. The chest goes under the
 * animal. Standing, the goals are under the flasks, in two columns; lying, they are beside them.
 */
@media (width >= 30rem) {
  section {
    --dot-size: 15px;
    --bonus-size: 21px;
    --flask-zoom: 0.9;

    display: grid;
    grid-template:
      'who one two' auto
      'chest one two' 1fr
      'week week week' auto / 9rem minmax(0, 1fr) minmax(0, 1fr);
    align-items: start;
    gap: 0.5rem 1.1rem;
    padding: 0.6rem 1.1rem;
  }

  section > :nth-child(2) {
    grid-area: one;
  }

  section > :nth-child(3) {
    grid-area: two;
  }

  .week {
    grid-area: week;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.3rem 1.75rem;
    font-size: 0.95rem;
    line-height: 1.2;
  }

  .who {
    grid-area: who;
    gap: 0.1rem;
    padding: 0.5rem;
  }

  .who svg {
    width: 64px;
    height: 64px;
    padding: 10px;
  }

  .name {
    font-size: 1.5rem;
  }

  .chest {
    grid-area: chest;
    gap: 0.4rem;
    margin: 0;
    padding: 0.5rem 0.6rem;
    font-size: 0.85rem;
    line-height: 1.25;
  }

  .chest svg {
    align-self: start;
    width: 30px;
  }
}

@media (width >= 60rem) {
  section {
    grid-template:
      'who one two week' auto
      'chest one two week' 1fr / 9rem minmax(0, 1fr) minmax(0, 1fr) minmax(0, 15.5rem);
    align-items: center;
  }

  .who {
    align-self: end;
  }

  .chest {
    align-self: start;
  }

  .week {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (width >= 75rem) {
  section {
    grid-template-columns: 9rem minmax(0, 1fr) minmax(0, 1fr) minmax(0, 19rem);
  }
}

/* High enough for the large ones */
@media (width >= 30rem) and (height >= 62rem) {
  section {
    --flask-zoom: 1;
  }
}

/* On a phone, the name goes beside the animal */
@media (width < 30rem) {
  section {
    gap: 0.75rem 0.5rem;
    padding: 0.75rem 0.6rem;
  }

  .who {
    flex-basis: 100%;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    column-gap: 0.7rem;
    padding: 0.3rem 0.9rem 0.3rem 0.3rem;
    border-radius: 2rem;
    font-size: 0.85rem;
  }

  .who svg {
    width: 48px;
    height: 48px;
    padding: 8px;
  }

  .name {
    justify-self: start;
    font-size: 1.4rem;
  }

  .week {
    gap: 0.35rem;
  }

  .chest {
    flex: 1 1 100%;
    padding: 0.4rem 0.7rem;
  }

  .chest svg {
    width: 42px;
  }
}
</style>
