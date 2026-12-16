<script setup>
// Community & nature avenues (design §4.3): a timeless guide to low-barrier
// ways into everyday shared life, each with a question to carry along and a
// way to take part from home or online. Nothing to sign up for, nothing
// fetched from elsewhere, nothing ticked off.
import { computed, onMounted, ref, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from '../i18n/index.js'
import { loadAvenues, SETTINGS } from '../services/avenues.js'
import { localized } from '../services/data.js'

const { t, locale } = useI18n()
const avenues = shallowRef([])
const failed = ref(false)

onMounted(async () => {
  try {
    avenues.value = await loadAvenues()
  } catch {
    failed.value = true
  }
})

const groups = computed(() =>
  SETTINGS.map((setting) => ({ setting, items: avenues.value.filter((a) => a.setting === setting) })).filter((g) => g.items.length),
)
const text = (field) => localized(field, locale.value)
</script>

<template>
  <div class="page stack avenues">
    <h1>{{ t('avenues.title') }}</h1>
    <p class="muted">{{ t('avenues.intro') }}</p>
    <p class="small muted">{{ t('avenues.safety') }}</p>
    <p v-if="failed" class="muted">{{ t('avenues.loadFailed') }}</p>

    <section v-for="group in groups" :key="group.setting" :aria-labelledby="`setting-${group.setting}`">
      <h2 :id="`setting-${group.setting}`">{{ t(`avenues.settings.${group.setting}`) }}</h2>
      <ul class="list">
        <li v-for="avenue in group.items" :key="avenue.id" class="avenue">
          <h3 :lang="text(avenue.title).lang">{{ text(avenue.title).text }}</h3>
          <p :lang="text(avenue.invitation).lang">{{ text(avenue.invitation).text }}</p>
          <div class="carry">
            <p class="label">{{ t('avenues.carry') }}</p>
            <p class="question" :lang="text(avenue.carry).lang">{{ text(avenue.carry).text }}</p>
          </div>
          <div class="at-home">
            <p class="label">{{ t('avenues.atHome') }}</p>
            <p :lang="text(avenue.atHome).lang">{{ text(avenue.atHome).text }}</p>
          </div>
        </li>
      </ul>
    </section>

    <p class="small muted">{{ t('avenues.noDone') }} <RouterLink to="/log">{{ t('avenues.write') }}</RouterLink></p>
  </div>
</template>

<style scoped>
.avenues { max-width: 46rem; }
.list { list-style: none; padding: 0; display: grid; gap: 1rem; }
.avenue {
  background: var(--surface);
  border: 1px solid var(--line);
  border-left: 4px solid var(--accent);
  border-radius: var(--radius);
  padding: 1rem 1.25rem;
}
.avenue h3 { font-family: var(--font-serif); margin: 0 0 0.5rem; }
.avenue p { margin: 0 0 0.5rem; }
.label { font-size: 0.85rem; color: var(--text-muted); letter-spacing: 0.04em; margin-bottom: 0.15rem !important; }
.carry .question { font-family: var(--font-serif); font-size: 1.05rem; }
.carry { border-top: 1px solid var(--line); padding-top: 0.6rem; }
.at-home { border-top: 1px dashed var(--line); padding-top: 0.6rem; }
.at-home p:last-child, .carry p:last-child { margin-bottom: 0; }
</style>
