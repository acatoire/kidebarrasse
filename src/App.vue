<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'

import FamilyBar from '@/components/FamilyBar.vue'
import { session } from '@/session'

const route = useRoute()
/** The family just went away, and the router is about to leave its page: there is nothing to show meanwhile. */
const isOver = computed(
  () => session.value === null && route.meta.needs !== undefined && route.meta.needs !== 'adult',
)
</script>

<template>
  <p class="unseen" aria-live="polite">{{ route.meta.title }}</p>
  <FamilyBar />
  <RouterView v-if="!isOver" v-slot="{ Component }">
    <Suspense>
      <!-- Another family is another page -->
      <component :is="Component" :key="session?.family.id" />
    </Suspense>
  </RouterView>
</template>
