<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'

const { title, hint, length, check } = defineProps<{
  title: string
  hint: string
  length: number
  /** Whether this is the right code. The pad closes by itself when it is. */
  check: (code: string) => boolean
}>()
const emit = defineEmits<{ close: [] }>()

const code = ref('')
const wrong = ref(false)
const dialog = useTemplateRef('dialog')
onMounted(() => dialog.value?.showModal())

function type(digit: number) {
  wrong.value = false
  code.value += digit
  if (code.value.length < length) return
  if (!check(code.value)) wrong.value = true
  code.value = ''
}
</script>

<template>
  <dialog ref="dialog" :aria-label="title" @close="emit('close')">
    <h2>{{ title }}</h2>
    <p aria-live="polite">{{ wrong ? "Ce n'est pas ça. Essaie encore." : hint }}</p>
    <div class="dots" role="img" :aria-label="`${code.length} chiffres sur ${length}`">
      <i v-for="n in length" :key="n" :class="{ filled: n <= code.length }"></i>
    </div>
    <div class="keys">
      <button v-for="n in 10" :key="n" type="button" @click="type(n % 10)">{{ n % 10 }}</button>
    </div>
    <button type="button" class="outline" @click="dialog?.close()">Fermer</button>
  </dialog>
</template>

<style scoped>
dialog {
  width: min(22rem, 100% - 2rem);
  padding: 1.5rem;
  border: 0;
  border-radius: 1.75rem;
  background: var(--foam);
  color: inherit;
  text-align: center;
}

dialog[open] {
  display: grid;
  justify-items: center;
  gap: 1.1rem;
}

dialog::backdrop {
  background: rgb(7 47 69 / 85%);
}

h2 {
  font-size: 1.9rem;
}

.dots {
  display: flex;
  gap: 0.75rem;
}

i {
  width: 1.7rem;
  height: 1.7rem;
  border: 4px solid var(--water);
  border-radius: 50%;
}

.filled {
  background: var(--water);
}

.keys {
  display: grid;
  grid-template-columns: repeat(3, 4.5rem);
  gap: 0.6rem;
}

.keys button {
  height: 3.6rem;
  border: 0;
  border-radius: 1.1rem;
  background: var(--sky);
  font-family: var(--title-font);
  font-size: 1.7rem;
}

/* The zero, under the eight */
.keys button:last-child {
  grid-column: 2;
}
</style>
