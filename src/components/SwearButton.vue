<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'

import { SWEAR, swearerNamed, swearFlasks } from '@/family/pot'
import type { Family, Swearer } from '@/family/types'
import { session, useStore } from '@/session'

/** For the children: someone swore, and it costs them something for the family pot. `bright` is seen from afar. */
const { family, bright = false } = defineProps<{ family: Family; bright?: boolean }>()

const store = useStore()
const dialog = useTemplateRef('dialog')
const message = ref('')
const typed = ref('')
const people = computed(() => swearFlasks(family, ''))

async function hear(name: string, who: Swearer) {
  dialog.value?.close()
  typed.value = ''
  const isKnown = people.value.some((one) => one.name === name)
  try {
    await store.hearSwear(who, session.value?.device?.childId ?? null)
    message.value = isKnown
      ? `${name} : c'est noté ! Un parent va confirmer.`
      : `${name} : c'est noté ! Un parent va créer sa fiole.`
  } catch {
    message.value = "Ça n'a pas marché. Il faut peut-être Internet."
  }
}
function hearSomeone() {
  const name = typed.value.trim()
  if (!name) return
  const who = swearerNamed(family, name)
  const known = people.value.find((one) => JSON.stringify(one.who) === JSON.stringify(who))
  void hear(known?.name ?? name, who)
}
</script>

<template>
  <div class="swear">
    <button
      type="button"
      class="button"
      :class="{ dark: !bright }"
      @click="((message = ''), dialog?.showModal())"
    >
      <span aria-hidden="true">#@!</span> Un gros mot !
    </button>
    <p aria-live="polite">{{ message }}</p>
    <dialog ref="dialog" aria-label="Qui a dit un gros mot ?">
      <h2>Qui a dit un gros mot ?</h2>
      <p>C'est {{ SWEAR }} centimes pour la cagnotte !</p>
      <div class="names">
        <button
          v-for="{ name, who } in people"
          :key="name"
          type="button"
          class="button"
          @click="hear(name, who)"
        >
          {{ name }}
        </button>
      </div>
      <form @submit.prevent="hearSomeone">
        <label class="field">
          Quelqu'un d'autre ?
          <input v-model="typed" maxlength="30" placeholder="Tonton Marc" />
        </label>
        <button class="button" :disabled="!typed.trim()">Ajouter</button>
      </form>
      <button type="button" class="outline" @click="dialog?.close()">Personne, fermer</button>
    </dialog>
  </div>
</template>

<style scoped>
.swear {
  display: grid;
  justify-items: center;
  gap: 0.4rem;
  text-align: center;
}

.swear > p:empty {
  display: none;
}

/* What is said, without saying it */
.button span {
  margin-right: 0.3rem;
  padding: 0.05rem 0.5rem;
  border-radius: 0.8rem;
  background: #fff;
  color: var(--ink);
  font-size: 0.85em;
}

.names {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.6rem;
}

form {
  display: flex;
  align-items: end;
  gap: 0.5rem;
  width: 100%;
}

form .field {
  flex: 1;
  min-width: 0;
  text-align: left;
}
</style>
