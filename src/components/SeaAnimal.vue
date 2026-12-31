<script setup lang="ts">
import type { Animal } from '@/family/types'

defineProps<{ animal: Animal }>()
</script>

<template>
  <svg v-if="animal === 'octopus'" aria-hidden="true" viewBox="0 0 50 50">
    <path
      fill="#f26a4b"
      d="M9 24C9 12 16 5 25 5s16 7 16 19v8c0 4 4 4 4 8s-6 5-8 0c-1 6-7 6-8 0-1 6-7 6-8 0-1 6-7 6-8 0-2 5-8 4-8 0s4-4 4-8z"
    />
    <g fill="#fff">
      <circle cx="19" cy="21" r="4.5" />
      <circle cx="31" cy="21" r="4.5" />
    </g>
    <g fill="#08293b">
      <circle cx="20" cy="22" r="2.2" />
      <circle cx="30" cy="22" r="2.2" />
    </g>
    <path
      fill="none"
      stroke="#08293b"
      stroke-width="2.2"
      stroke-linecap="round"
      d="M21 30q4 4 8 0"
    />
  </svg>
  <svg v-else-if="animal === 'whale'" aria-hidden="true" viewBox="0 0 52 50">
    <path
      fill="#2a7fb8"
      d="M4 29c0-10 8-16 18-16 11 0 15 8 21 8 0-5-3-6-4-10 4 0 6 2 7 5 1-3 3-4 5-4 0 11-3 28-24 28C12 40 4 36 4 29z"
    />
    <path fill="#ddf1f0" d="M7 33c6 3 16 4 25 2-4 4-9 5-14 5-6 0-9-3-11-7z" />
    <circle cx="14" cy="25" r="2.6" fill="#08293b" />
    <path
      fill="none"
      stroke="#2a7fb8"
      stroke-width="2.4"
      stroke-linecap="round"
      d="M20 9c0-4-4-5-6-3M20 9c0-4 4-5 6-3"
    />
  </svg>
  <svg v-else aria-hidden="true" viewBox="0 0 54 46">
    <g fill="#d9503a">
      <path
        d="M12 20C4 19 2 10 7 5c0 4 3 5 6 5 1 4 1 7-1 10zM42 20c8-1 10-10 5-15 0 4-3 5-6 5-1 4-1 7 1 10z"
      />
      <ellipse cx="27" cy="28" rx="18" ry="13" />
    </g>
    <path
      stroke="#d9503a"
      stroke-width="3"
      stroke-linecap="round"
      d="M11 34l-6 6M16 38l-4 6M43 34l6 6M38 38l4 6M21 16v-5M33 16v-5"
    />
    <g fill="#fff">
      <circle cx="21" cy="10" r="4" />
      <circle cx="33" cy="10" r="4" />
    </g>
    <g fill="#08293b">
      <circle cx="22" cy="10" r="2" />
      <circle cx="32" cy="10" r="2" />
    </g>
    <path
      fill="none"
      stroke="#08293b"
      stroke-width="2.2"
      stroke-linecap="round"
      d="M22 31q5 4 10 0"
    />
  </svg>
</template>
