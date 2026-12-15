<script setup>
// The paired waymark card (design §4.1): the inward strand and the outward
// strand side by side, with the outward gesture's smaller, at-home form one
// tap away. No "done" state, no checkbox: nothing here is ticked off.
import { computed, ref, watch } from 'vue'
import { useI18n } from '../i18n/index.js'
import { localized } from '../services/data.js'

const props = defineProps({
  waymark: { type: Object, required: true },
})

const { t, locale } = useI18n()
const showSmaller = ref(false)
// A new card starts with the smaller way closed.
watch(() => props.waymark.id, () => (showSmaller.value = false))

const inward = computed(() => localized(props.waymark.inward, locale.value))
const outward = computed(() => localized(props.waymark.outward, locale.value))
const atHome = computed(() => localized(props.waymark.outwardAtHome, locale.value))
const smallerId = computed(() => `smaller-${props.waymark.id}`)
</script>

<template>
  <article class="card" :aria-label="t('spindle.title')">
    <section class="strand inward" aria-labelledby="strand-in">
      <h2 id="strand-in" class="label">{{ t('spindle.inward') }}</h2>
      <p class="words" :lang="inward.lang">{{ inward.text }}</p>
    </section>
    <section class="strand outward" aria-labelledby="strand-out">
      <h2 id="strand-out" class="label">{{ t('spindle.outward') }}</h2>
      <p class="words" :lang="outward.lang">{{ outward.text }}</p>
      <button
        type="button"
        class="quiet smaller-toggle"
        :aria-expanded="showSmaller ? 'true' : 'false'"
        :aria-controls="smallerId"
        @click="showSmaller = !showSmaller"
      >
        {{ showSmaller ? t('spindle.smallerHide') : t('spindle.smaller') }}
      </button>
      <div v-show="showSmaller" :id="smallerId" class="smaller">
        <p class="small muted">{{ t('spindle.smallerIntro') }}</p>
        <p :lang="atHome.lang">{{ atHome.text }}</p>
      </div>
    </section>
  </article>
</template>

<style scoped>
.card {
  display: grid;
  gap: 1rem;
}
@media (min-width: 40rem) {
  .card { grid-template-columns: 1fr 1fr; }
}
.strand {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 1.25rem 1.5rem;
  border-top-width: 4px;
}
.inward { border-top-color: var(--strand-in); }
.outward { border-top-color: var(--accent); }
.label {
  font-family: var(--font-sans);
  font-size: 0.85rem;
  font-weight: 500;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  margin-bottom: 0.5rem;
}
.words {
  font-family: var(--font-serif);
  font-size: 1.2rem;
  line-height: 1.7;
}
.smaller-toggle { padding-inline: 0; }
.smaller {
  border-top: 1px dashed var(--line);
  margin-top: 0.75rem;
  padding-top: 0.75rem;
}
.smaller p { margin-bottom: 0.4rem; }
</style>
