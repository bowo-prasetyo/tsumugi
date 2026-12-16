<script setup>
// Tsumugi's mark (docs/BRAND.md §2): a thread reel, its thread wound from two
// strands, the loose end running outward. Drawn from the same numbers as
// public/icon.svg (src/brand/mark.js). The reel and the inward wraps take the
// text colour (ink by day, Kinari by night); the outward wraps and the loose
// end are always murasaki, in the accent of the theme.
import { shapes } from '../brand/mark.js'

defineProps({
  size: { type: Number, default: 32 },
})

const parts = shapes()
</script>

<template>
  <svg class="brand-mark" :width="size" :height="size" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <template v-for="(s, i) in parts" :key="i">
      <rect v-if="s.rect" :class="s.part" v-bind="s.rect" />
      <path v-else-if="s.line" :class="s.part" :d="`M${s.line.x0} ${s.line.y}H${s.line.x1}`" :stroke-width="s.line.width" stroke-linecap="round" />
      <path v-else :class="s.part" :d="s.d" />
    </template>
  </svg>
</template>

<style scoped>
.brand-mark { flex: none; color: var(--text); }
.reel, .inward { fill: currentColor; }
.outward { fill: var(--accent); }
.end { fill: none; stroke: var(--accent); }
</style>
