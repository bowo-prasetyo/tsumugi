<script setup>
// The Spindle (design §4.1): today's paired waymark, a gentle tone filter and
// another card on request. The same card shows all day for the same tone;
// nothing about drawing cards is stored or counted.
import { computed, onMounted, ref, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from '../i18n/index.js'
import { loadWaymarks, pickWaymark, MOODS } from '../services/waymarks.js'
import { readPreference, writePreference } from '../services/settings.js'
import WaymarkCard from '../components/WaymarkCard.vue'

const { t } = useI18n()
const waymarks = shallowRef([])
const failed = ref(false)
const loaded = ref(false)
const mood = ref(readPreference('focusMood'))
const turn = ref(0)

onMounted(async () => {
  try {
    waymarks.value = await loadWaymarks()
  } catch {
    failed.value = true
  } finally {
    loaded.value = true
  }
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

    <fieldset class="choices">
      <legend>{{ t('moods.label') }}</legend>
      <label v-for="name in ['all', ...MOODS]" :key="name" class="choice">
        <input type="radio" name="mood" :value="name" :checked="mood === name" @change="chooseMood(name)" />
        <span>{{ t(`moods.${name}`) }}</span>
      </label>
    </fieldset>

    <div aria-live="polite">
      <p v-if="failed" class="muted">{{ t('spindle.loadFailed') }}</p>
      <p v-else-if="loaded && !waymark" class="muted">{{ t('spindle.empty') }}</p>
      <WaymarkCard v-else-if="waymark" :waymark="waymark" />
    </div>

    <div class="actions">
      <button v-if="waymark" type="button" @click="turn++">{{ t('spindle.another') }}</button>
      <RouterLink v-if="waymark" class="button primary" :to="{ path: '/log', query: { waymark: waymark.id } }">
        {{ t('spindle.write') }}
      </RouterLink>
      <RouterLink v-else-if="failed" class="button" to="/log">{{ t('spindle.writeFree') }}</RouterLink>
    </div>
    <p class="small muted">{{ t('spindle.noDone') }}</p>
    <p class="small"><RouterLink to="/support">{{ t('nav.support') }}</RouterLink></p>
  </div>
</template>

<style scoped>
.spindle { max-width: 52rem; }
.actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
</style>
