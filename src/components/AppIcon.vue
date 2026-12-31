<script lang="ts">
// The pages of the menu, then what can be done with a line
const ICONS = {
  // A tick: answers to give, chores to tick
  parent: 'M20 12a8 8 0 1 1-4.5-7.2M8.5 11.5l3 3L20.5 5.5',
  // A flask, half full
  dashboard:
    'M9 3h6M10 3v3.2C7.6 7.1 6 9.2 6 11.8V19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-7.2c0-2.6-1.6-4.7-4-5.6V3M6 14h12',
  // A treasure chest
  pot: 'M4 11V9.5A4.5 4.5 0 0 1 8.5 5h7A4.5 4.5 0 0 1 20 9.5V11M4 11h16v8H4zM10.5 11v3h3v-3',
  // Stacks of coins
  bank: 'M4 19h7M4 15.5h7M4 12h7M4 12v7M11 12v7M13 19h7M13 15.5h7M13 12h7M13 8.5h7M13 5h7M13 5v14M20 5v14',
  // A list to pick from
  catalogue: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  // Sliders
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  edit: 'M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16zM13.5 6.5l4 4',
  remove: 'M6 6l12 12M18 6L6 18',
  add: 'M12 5v14M5 12h14',
}
export type IconName = keyof typeof ICONS
</script>

<script setup lang="ts">
defineProps<{ name: IconName }>()
</script>

<template>
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <path :d="ICONS[name]" />
  </svg>
</template>

<style scoped>
svg {
  flex: none;
  width: 1.35rem;
  height: 1.35rem;
  fill: none;
  stroke: currentcolor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
