<script setup lang="ts">
/** Stays: it remains in sight, and the page goes under its waves. */
defineProps<{ stays?: boolean }>()
</script>

<template>
  <div :class="{ stays }">
    <header>
      <slot />
    </header>
    <svg aria-hidden="true" viewBox="0 0 1360 44" preserveAspectRatio="none">
      <path
        class="far"
        d="M0 26C80 6 150 6 227 26S377 46 453 26 603 6 680 26 830 46 907 26 1057 6 1133 26 1283 46 1360 26V44H0Z"
      />
      <path
        class="near"
        d="M0 36C80 26 150 26 227 36S377 46 453 36 603 26 680 36 830 46 907 36 1057 26 1133 36 1283 46 1360 36V46H0Z"
      />
    </svg>
  </div>
</template>

<style scoped>
.stays {
  position: sticky;
  top: 0;
  z-index: 1;
}

header {
  padding: 1.5rem 1.5rem 0.5rem;
  background: var(--sky);
}

svg {
  display: block;
  width: 100%;
  height: 2.75rem;
  /* No hairline between the two on some screens: the water goes a little further down than the drawing */
  margin-block: -1px;
  overflow: visible;
  background: var(--sky);
}

.far {
  fill: #7cc4cc;
}

.near {
  fill: var(--water-top, var(--water));
}

/* A tablet lying down is not high: the page needs it more than the sky */
@media (width >= 30rem) and (height < 62rem) {
  header {
    padding: 0.7rem 1.25rem 0;
  }

  svg {
    height: 1.8rem;
  }
}

@media (width < 30rem) {
  header {
    padding: 0.7rem 1rem 0;
  }

  svg {
    height: 1.5rem;
  }
}
</style>
