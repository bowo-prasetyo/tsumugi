<script setup>
// The Spindle (design §4.1, §4.2): the pinned Compass direction, today's
// paired waymark, a gentle tone filter and another card on request. The same
// card shows all day for the same tone; nothing about drawing cards is stored
// or counted. The visitor's own cards join the deck (§3.6).
import { computed, onMounted, ref, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from '../i18n/index.js'
import { loadDeck, pickWaymark, MOODS } from '../services/waymarks.js'
import { getPinnedCompass } from '../services/storage.js'
import { readPreference, writePreference } from '../services/settings.js'
import WaymarkCard from '../components/WaymarkCard.vue'

const { t } = useI18n()
const waymarks = shallowRef([])
const failed = ref(false)
const loaded = ref(false)
const mood = ref(readPreference('focusMood'))
const turn = ref(0)
const pinned = ref(null)

onMounted(async () => {
  getPinnedCompass()
    .then((item) => (pinned.value = item))
    .catch(() => {})
  const { deck, failed: curatedFailed } = await loadDeck()
  waymarks.value = deck
  failed.value = curatedFailed
  loaded.value = true
})

const waymark = computed(() => pickWaymark(waymarks.value, { mood: mood.value, turn: turn.value }))

function chooseMood(value) {
  if (writePreference('focusMood', value)) mood.value = value
  turn.value = 0
}
</script>

<template>
  <div class="page stack spindle">
    <h1>{{ t('spindle.title') }}</h1>
    <p class="muted">{{ t('spindle.intro') }}</p>

    <aside v-if="pinned" class="compass-note" aria-labelledby="compass-note-title">
      <h2 id="compass-note-title" class="small muted">{{ t('spindle.compass') }}</h2>
      <p :lang="pinned.locale">{{ pinned.text }}</p>
    </aside>

    <fieldset class="choices">
      <legend>{{ t('moods.label') }}</legend>
      <label v-for="name in ['all', ...MOODS, 'own']" :key="name" class="choice">
        <input type="radio" name="mood" :value="name" :checked="mood === name" @change="chooseMood(name)" />
        <span>{{ t(`moods.${name}`) }}</span>
      </label>
    </fieldset>

    <div aria-live="polite">
      <WaymarkCard v-if="waymark" :waymark="waymark" />
      <p v-else-if="loaded && mood === 'own'" class="muted">
        {{ t('spindle.ownEmpty') }} <RouterLink to="/compass">{{ t('spindle.makeOwn') }}</RouterLink>
      </p>
      <p v-else-if="failed" class="muted">{{ t('spindle.loadFailed') }}</p>
      <p v-else-if="loaded" class="muted">{{ t('spindle.empty') }}</p>
    </div>

    <div class="actions">
      <button v-if="waymark" type="button" @click="turn++">{{ t('spindle.another') }}</button>
      <RouterLink v-if="waymark" class="button primary" :to="{ path: '/log', query: { waymark: waymark.id } }">
        {{ t('spindle.write') }}
      </RouterLink>
      <RouterLink v-else-if="failed && mood !== 'own'" class="button" to="/log">{{ t('spindle.writeFree') }}</RouterLink>
    </div>
    <p class="small muted">{{ t('spindle.noDone') }}</p>
    <p class="small"><RouterLink to="/support">{{ t('nav.support') }}</RouterLink></p>
  </div>
</template>

<style scoped>
.spindle { max-width: 52rem; }
.actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
/* The pinned direction: soft, above the card, read before stepping out. */
.compass-note {
  border-left: 3px solid var(--accent);
  padding: 0.25rem 0 0.25rem 1rem;
}
.compass-note h2 { font-family: var(--font-sans); font-weight: 500; letter-spacing: 0.06em; margin: 0 0 0.25rem; }
.compass-note p { font-family: var(--font-serif); font-size: 1.1rem; margin: 0; overflow-wrap: anywhere; }
</style>
