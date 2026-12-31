<script setup lang="ts">
defineProps<{ open?: boolean }>()
</script>

<template>
  <svg v-if="open" aria-hidden="true" viewBox="0 0 150 124">
    <path fill="#6e4324" d="M14 52L24 14C26 7 32 4 40 4h70c8 0 14 3 16 10l10 38z" />
    <path fill="#4a2a14" d="M30 46l7-26c1-4 4-6 8-6h60c4 0 7 2 8 6l7 26z" />
    <g fill="#f7c64e" stroke="#c98500" stroke-width="4">
      <circle cx="40" cy="50" r="13" />
      <circle cx="64" cy="43" r="13" />
      <circle cx="88" cy="44" r="13" />
      <circle cx="111" cy="50" r="13" />
    </g>
    <path fill="#a36a3a" d="M10 54h130v58c0 4-3 8-8 8H18c-5 0-8-4-8-8z" />
    <path stroke="#f2b632" stroke-width="9" d="M32 54v66M118 54v66" />
    <path stroke="#5e3719" stroke-width="5" d="M10 54h130" />
    <rect x="63" y="58" width="24" height="26" rx="5" fill="#f2b632" />
    <circle cx="75" cy="69" r="4" fill="#5e3719" />
    <path stroke="#5e3719" stroke-width="4" stroke-linecap="round" d="M75 70v8" />
  </svg>
  <svg v-else aria-hidden="true" viewBox="0 0 84 64">
    <path fill="#a36a3a" d="M6 28C6 12 16 4 28 4h28c12 0 22 8 22 24z" />
    <path fill="#8a5530" d="M6 28h72v32H6z" />
    <path stroke="#f2b632" stroke-width="6" d="M18 5v55M66 5v55" />
    <path stroke="#5e3719" stroke-width="4" d="M6 28h72" />
    <rect x="33" y="21" width="18" height="21" rx="4" fill="#f2b632" />
    <circle cx="42" cy="30" r="3" fill="#5e3719" />
    <path stroke="#5e3719" stroke-width="3" stroke-linecap="round" d="M42 31v6" />
  </svg>
</template>
