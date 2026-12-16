<script setup>
// For Tsugite (design §4.3, docs/TSUGITE_CONTRACT.md): choose entries, and
// which one of each entry's texts travels, then save a file to bring into
// Tsugite. Nothing is sent anywhere: the visitor carries the file. Lives
// inside the Log, so it is behind the Log lock like the rest of the thread.
import { computed, reactive, ref } from 'vue'
import { useI18n } from '../i18n/index.js'
import { STRAND_FIELDS, MAX_FRAGMENT_LENGTH, defaultStrand, downloadFile, strandStates, toTsugiteFragments, tsugiteFileName } from '../services/exporter.js'
import { siblingUrl } from '../services/siblings.js'

const props = defineProps({ threads: { type: Array, required: true } })
const emit = defineEmits(['message'])
const { t, locale } = useI18n()

const open = ref(false)
// entry id → the chosen strand, for ticked entries only
const chosen = reactive({})
const saved = ref(false)

const rows = computed(() =>
  props.threads.map((entry) => ({ entry, states: strandStates(entry), fallback: defaultStrand(entry) })),
)
const choices = computed(() => rows.value.filter(({ entry }) => chosen[entry.id]).map(({ entry }) => ({ entry, strand: chosen[entry.id] })))

function toggle(row, on) {
  if (on && row.fallback) chosen[row.entry.id] = row.fallback
  else delete chosen[row.entry.id]
  saved.value = false
}

function choose(id, strand) {
  chosen[id] = strand
  saved.value = false
}

function save() {
  if (!choices.value.length) return
  downloadFile(tsugiteFileName(), toTsugiteFragments(choices.value), 'application/json')
  saved.value = true
  emit('message', t('tsugite.saved'))
}

const preview = (text) => (text.length > 140 ? `${text.slice(0, 140).trimEnd()}…` : text)
const dateText = (ms) => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long' }).format(new Date(ms))
const STRANDS = Object.keys(STRAND_FIELDS)
const FIELD_LABEL = { inward: 'log.inwardNote', outward: 'log.outwardStep', reflection: 'log.reflection' }
</script>

<template>
  <section class="panel for-tsugite" aria-labelledby="tsugite-title">
    <h2 id="tsugite-title">{{ t('tsugite.title') }}</h2>
    <p>{{ t('tsugite.intro') }} <a :href="siblingUrl('tsugite', locale)">{{ t('tsugite.link') }}</a></p>
    <p class="small muted">{{ t('tsugite.what') }}</p>
    <div v-if="!open">
      <button type="button" :disabled="!threads.length" @click="open = true">{{ t('tsugite.choose') }}</button>
      <p v-if="!threads.length" class="small muted">{{ t('tsugite.empty') }}</p>
    </div>

    <template v-else>
      <ol class="choices-list">
        <li v-for="row in rows" :key="row.entry.id" class="choice-entry" :class="{ on: chosen[row.entry.id] }">
          <label class="tick">
            <input
              type="checkbox"
              :checked="!!chosen[row.entry.id]"
              :disabled="!row.fallback"
              @change="toggle(row, $event.target.checked)"
            />
            <time :datetime="new Date(row.entry.createdAt).toISOString()">{{ dateText(row.entry.createdAt) }}</time>
          </label>
          <p v-if="!row.fallback" class="small muted">{{ t('tsugite.tooLong', { max: MAX_FRAGMENT_LENGTH }) }}</p>

          <fieldset v-if="chosen[row.entry.id]" class="strands">
            <legend class="small muted">{{ t('tsugite.whichWords') }}</legend>
            <template v-for="strand in STRANDS" :key="strand">
              <label v-if="row.states[strand] !== 'empty'" class="strand-choice" :class="{ disabled: row.states[strand] !== 'ok' }">
                <input
                  type="radio"
                  :name="`strand-${row.entry.id}`"
                  :value="strand"
                  :checked="chosen[row.entry.id] === strand"
                  :disabled="row.states[strand] !== 'ok'"
                  @change="choose(row.entry.id, strand)"
                />
                <span>
                  <span class="strand-name">{{ t(FIELD_LABEL[strand]) }}</span>
                  <span v-if="row.states[strand] === 'tooLong'" class="small muted"> · {{ t('tsugite.strandTooLong', { max: MAX_FRAGMENT_LENGTH }) }}</span>
                  <span class="strand-text" :lang="row.entry.locale">{{ preview(row.entry[STRAND_FIELDS[strand]]) }}</span>
                </span>
              </label>
            </template>
          </fieldset>
          <p v-else-if="row.fallback" class="strand-text muted" :lang="row.entry.locale">{{ preview(row.entry[STRAND_FIELDS[row.fallback]]) }}</p>
        </li>
      </ol>
      <p class="small muted">{{ t('data.othersWarning') }}</p>
      <div class="row">
        <button type="button" class="primary" :disabled="!choices.length" @click="save">{{ t('tsugite.save', { n: choices.length }) }}</button>
        <button type="button" @click="open = false">{{ t('common.cancel') }}</button>
      </div>
      <p v-if="saved" class="notice small" role="status">{{ t('tsugite.next') }}</p>
    </template>
  </section>
</template>

<style scoped>
.for-tsugite > * + * { margin-top: 0.75rem; }
.choices-list { list-style: none; padding: 0; display: grid; gap: 0.75rem; }
.choice-entry { border: 1px solid var(--line); border-radius: var(--radius); padding: 0.75rem 1rem; background: var(--bg); }
.choice-entry.on { border-color: var(--accent); }
.choice-entry p { margin: 0.25rem 0 0; }
.tick { display: inline-flex; align-items: center; gap: 0.5rem; min-height: var(--touch); font-weight: 500; }
.strands { border: 0; padding: 0; margin: 0.25rem 0 0; display: grid; gap: 0.5rem; }
.strands legend { padding: 0; margin-bottom: 0.25rem; }
.strand-choice { display: flex; gap: 0.5rem; align-items: flex-start; }
.strand-choice input { margin-top: 0.3rem; }
.strand-choice.disabled { opacity: 0.7; }
.strand-name { font-size: 0.85rem; color: var(--text-muted); }
.strand-text { display: block; font-family: var(--font-serif); white-space: pre-wrap; overflow-wrap: anywhere; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; }
</style>
