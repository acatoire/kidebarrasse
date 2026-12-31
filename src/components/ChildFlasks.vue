<script setup lang="ts">
import { computed } from 'vue'

import { available, balanceOf } from '@/family/rules'
import type { Child, Family } from '@/family/types'
import { threeOf } from '@/flask/fill'
import FlaskView from '@/flask/FlaskView.vue'

const { family, child } = defineProps<{ family: Family; child: Child }>()

const rewards = computed(() => threeOf(family.rewards.filter(({ active }) => active)))
const wishes = computed(() =>
  threeOf(family.pockets[child.id]?.wishes ?? []).map(({ name, price }) => ({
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
    :marks="rewards"
  />
  <FlaskView
    content="coins"
    unit="euros"
    :amount="balanceOf(family, child.id).euros / 100"
    :marks="wishes"
  />
</template>
