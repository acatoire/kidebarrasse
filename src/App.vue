<script setup lang="ts">
import { RouterView } from 'vue-router'

import FamilyBar from '@/components/FamilyBar.vue'
import { session } from '@/session'
</script>

<template>
  <FamilyBar />
  <RouterView v-slot="{ Component }">
    <Suspense>
      <!-- Another family is another page -->
      <component :is="Component" :key="session?.family.id" />
    </Suspense>
  </RouterView>
</template>
