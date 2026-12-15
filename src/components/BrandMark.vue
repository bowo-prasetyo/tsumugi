<script setup>
// Tsumugi's mark (docs/BRAND.md §2): two strands twisting into one spun
// thread. The same drawing as public/icon.svg. The inward strand and the
// thread take the text colour (ink by day, Kinari by night); the outward
// strand is always murasaki, in the accent of the theme.
defineProps({
  size: { type: Number, default: 32 },
})
</script>

<template>
  <svg class="brand-mark" :width="size" :height="size" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <g fill="none" stroke-width="4.5" stroke-linecap="round">
      <path class="inward" d="M14 4C14 17 42 17 42 27" />
      <path class="outward" d="M42 4C42 17 14 17 14 27C14 36 26 36 26 44" />
      <path class="inward" d="M42 27C42 36 26 36 26 44C26 54 36 58 56 58" />
    </g>
  </svg>
</template>

<style scoped>
.brand-mark { flex: none; color: var(--text); }
.inward { stroke: currentColor; }
.outward { stroke: var(--accent); }
</style>
