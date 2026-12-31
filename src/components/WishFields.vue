<script setup lang="ts">
import type { Wish } from '@/family/types'

import EuroField from './EuroField.vue'

const wishes = defineModel<Wish[]>({ required: true })
</script>

<template>
  <fieldset v-for="(wish, i) in wishes" :key="i">
    <legend>Envie {{ i + 1 }}</legend>
    <label class="field">
      Quoi
      <input v-model="wish.name" maxlength="40" />
    </label>
    <EuroField v-model="wish.price" label="Prix" />
  </fieldset>
</template>
