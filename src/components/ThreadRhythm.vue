<script setup>
// The gentle rhythm view (design §4.2): one sentence about which way the
// thread has leaned lately, and a woven line drawn from it. Words, not
// numbers: no counts, percentages, bars or dates. While the Log is locked,
// nothing about the thread is shown here either.
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from '../i18n/index.js'
import { useLogLock } from '../composables/useLogLock.js'
import { listThreads } from '../services/storage.js'
import { recentDimensions, rhythmOf, weave } from '../services/rhythm.js'

const { t } = useI18n()
const lock = useLogLock()
const locked = computed(() => lock.state.status === 'locked')
const threads = ref(null)

async function refresh() {
  threads.value = locked.value ? null : await listThreads().catch(() => [])
}
onMounted(refresh)
watch(locked, refresh)

const now = Date.now()
const rhythm = computed(() => (threads.value ? rhythmOf(threads.value, now) : null))
const paths = computed(() => weave(threads.value ? recentDimensions(threads.value, now) : []))
</script>

<template>
  <section class="panel rhythm" aria-labelledby="rhythm-title">
    <h2 id="rhythm-title">{{ t('rhythm.title') }}</h2>
    <p v-if="locked" class="muted">
      {{ t('rhythm.locked') }} <RouterLink to="/log">{{ t('nav.log') }}</RouterLink>
    </p>
    <template v-else-if="rhythm">
      <p class="sentence">{{ t(`rhythm.sentences.${rhythm}`) }}</p>
      <svg class="weave" viewBox="0 0 320 48" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path class="in" :d="paths.inward" />
        <path class="out" :d="paths.outward" />
      </svg>
      <p class="small muted">{{ t('rhythm.note') }}</p>
    </template>
  </section>
</template>

<style scoped>
.sentence { font-family: var(--font-serif); font-size: 1.15rem; line-height: 1.7; }
.weave { display: block; width: 100%; height: 3rem; margin: 0.5rem 0 0.75rem; overflow: visible; }
.weave path { fill: none; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.weave .in { stroke: var(--strand-in); }
.weave .out { stroke: var(--accent); }
</style>
