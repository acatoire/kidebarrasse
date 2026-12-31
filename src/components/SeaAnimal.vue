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
  <svg v-else-if="animal === 'crab'" aria-hidden="true" viewBox="0 0 54 46">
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
  <svg v-else-if="animal === 'turtle'" aria-hidden="true" viewBox="0 0 54 46">
    <g fill="#8fc26a">
      <ellipse cx="46" cy="20" rx="7" ry="6" />
      <path
        d="M12 32c-5 2-7 7-5 10 4 0 8-3 10-7zM36 33c0 5 3 9 7 9 2-4 0-9-3-11zM10 24l-7-3 6-2z"
      />
    </g>
    <path fill="#3f8f5b" d="M8 28C8 15 16 8 25 8s17 7 17 20c0 5-34 5-34 0z" />
    <path
      fill="none"
      stroke="#2c6b42"
      stroke-width="2.4"
      d="M18 31l3-9 9 0 4 9M21 22l-4-8M30 22l3-9"
    />
    <circle cx="47" cy="18" r="1.8" fill="#08293b" />
    <path
      fill="none"
      stroke="#08293b"
      stroke-width="1.8"
      stroke-linecap="round"
      d="M47 23q3 1 4-1"
    />
  </svg>
  <svg v-else-if="animal === 'fish'" aria-hidden="true" viewBox="0 0 54 46">
    <path fill="#f2a532" d="M36 23l14-11c2 7 2 15 0 22z" />
    <ellipse cx="22" cy="23" rx="19" ry="13" fill="#f7c64e" />
    <path fill="#f2a532" d="M20 10c4-5 10-6 14-4-1 4-4 7-7 7zM22 36c3 4 8 5 11 3-1-4-4-6-7-6z" />
    <path fill="none" stroke="#fff" stroke-width="4" d="M25 11q5 12 0 24" />
    <circle cx="13" cy="20" r="4.2" fill="#fff" />
    <circle cx="12.4" cy="20.6" r="2.1" fill="#08293b" />
    <path fill="none" stroke="#08293b" stroke-width="2" stroke-linecap="round" d="M7 28q3 2 6 0" />
  </svg>
  <svg v-else aria-hidden="true" viewBox="0 0 50 48">
    <path
      fill="#e58ac0"
      stroke="#e58ac0"
      stroke-width="5"
      stroke-linejoin="round"
      d="M25 5l5.6 13.2L45 19.4 34 28.8l3.4 14L25 35.4 12.6 42.8l3.4-14L5 19.4l14.4-1.2z"
    />
    <g fill="#fff">
      <circle cx="20.5" cy="23" r="3.8" />
      <circle cx="29.5" cy="23" r="3.8" />
    </g>
    <g fill="#08293b">
      <circle cx="21" cy="23.8" r="1.9" />
      <circle cx="29" cy="23.8" r="1.9" />
    </g>
    <path
      fill="none"
      stroke="#08293b"
      stroke-width="2"
      stroke-linecap="round"
      d="M22 29.5q3 2.6 6 0"
    />
  </svg>
</template>
