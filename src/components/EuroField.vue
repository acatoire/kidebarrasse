<script setup lang="ts">
import { ref, watch } from 'vue'

/** An amount in cents, typed in euros. */
const cents = defineModel<number>({ required: true })
/** Bare: the label is only said aloud, where the place is small. */
defineProps<{ label: string; bare?: boolean }>()

const show = (value: number) => (value === 0 ? '' : String(value / 100).replace('.', ','))
const read = (value: string) => Math.max(0, Math.round(Number(value.replace(',', '.')) * 100) || 0)

const typed = ref(show(cents.value))
watch(cents, (value) => {
  if (read(typed.value) !== value) typed.value = show(value)
})
watch(typed, (value) => (cents.value = read(value)))
</script>

<template>
  <label class="field">
    <template v-if="!bare">{{ label }}</template>
    <span
      ><input
        v-model="typed"
        inputmode="decimal"
        autocomplete="off"
        placeholder="0"
        :aria-label="bare ? label : undefined"
      />
      €</span
    >
  </label>
</template>

<style scoped>
span {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

input {
  max-width: 8rem;
}
</style>
