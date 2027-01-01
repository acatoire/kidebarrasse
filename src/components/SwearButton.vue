<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import { SWEAR } from '@/family/pot'
import type { Member } from '@/family/types'
import { session, useStore } from '@/session'

/** For the children: an adult swore, and it costs them something for the family pot. */
defineProps<{ adults: Member[] }>()

const store = useStore()
const dialog = useTemplateRef('dialog')
const message = ref('')

async function hear({ id, firstName }: Member) {
  dialog.value?.close()
  try {
    await store.hearSwear(id, session.value?.device?.childId ?? null)
    message.value = `${firstName} : c'est noté ! Un parent va confirmer.`
  } catch {
    message.value = "Ça n'a pas marché. Il faut peut-être Internet."
  }
}
</script>

<template>
  <div class="swear">
    <button type="button" class="button dark" @click="((message = ''), dialog?.showModal())">
      <span aria-hidden="true">#@!</span> Un gros mot !
    </button>
    <p aria-live="polite">{{ message }}</p>
    <dialog ref="dialog" aria-label="Qui a dit un gros mot ?">
      <h2>Qui a dit un gros mot ?</h2>
      <p>C'est {{ SWEAR }} centimes pour la cagnotte !</p>
      <div class="names">
        <button
          v-for="adult in adults"
          :key="adult.id"
          type="button"
          class="button"
          @click="hear(adult)"
        >
          {{ adult.firstName }}
        </button>
      </div>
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
</style>
