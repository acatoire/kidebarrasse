<script setup lang="ts">
import { computed } from 'vue'

import { available, balanceOf, shownRewards } from '@/family/rules'
import type { Child, Family } from '@/family/types'
import FlaskView from '@/flask/FlaskView.vue'

const { family, child } = defineProps<{ family: Family; child: Child }>()

const wishes = computed(() =>
  (family.pockets[child.id]?.wishes ?? []).map(({ name, price }) => ({
    name,
    price: Math.round(price / 100),
  })),
)
</script>

<template>
  <FlaskView
    content="marbles"
    :unit="family.currency"
    :amount="available(family, child.id)"
    :marks="shownRewards(family, child.id)"
  />
  <FlaskView
    content="coins"
    unit="euros"
    :amount="balanceOf(family, child.id).euros / 100"
    :marks="wishes"
  />
</template>
