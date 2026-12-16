<script setup>
// The Personal Thread Log (design §4.1): write an inward note, an outward
// step, a reflection, or any of them, linked to a waymark or freely; read
// the thread newest first; edit and delete. Behind the optional lock.
import { computed, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '../i18n/index.js'
import { useLogLock } from '../composables/useLogLock.js'
import { addThread, listThreads, removeThread, updateThread } from '../services/storage.js'
import { MAX_FIELD_LENGTH, TEXT_FIELDS, ThreadTextError, dimensionOf } from '../services/threads.js'
import { findWaymark, loadDeck, strand } from '../services/waymarks.js'
import LogLock from '../components/LogLock.vue'
import DataPanel from '../components/DataPanel.vue'
import ForTsugite from '../components/ForTsugite.vue'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const lock = useLogLock()
const unlocked = computed(() => lock.state.status !== 'locked')

const threads = ref([])
const waymarks = shallowRef([])
const draft = reactive({ inwardNote: '', outwardStep: '', reflection: '' })
const message = ref('')
const error = ref('')
const editing = ref(null) // id of the entry being edited
const editDraft = reactive({ inwardNote: '', outwardStep: '', reflection: '' })
const editError = ref('')
const confirming = ref(null) // id of the entry waiting for delete confirmation

const linkedId = computed(() => (typeof route.query.waymark === 'string' ? route.query.waymark : null))
const linked = computed(() => (linkedId.value ? findWaymark(waymarks.value, linkedId.value) : null))
const waymarkQuestion = (id) => {
  const w = findWaymark(waymarks.value, id)
  return w ? strand(w, 'inward', locale.value) : null
}

const HINTS = { inwardNote: 'log.inwardHint', outwardStep: 'log.outwardHint', reflection: 'log.reflectionHint' }

async function refresh() {
  if (unlocked.value) threads.value = await listThreads()
  else threads.value = []
}

onMounted(async () => {
  loadDeck()
    .then(({ deck }) => (waymarks.value = deck))
    .catch(() => {})
  await refresh()
})
watch(unlocked, refresh)

function errorText(e) {
  if (e instanceof ThreadTextError) return t(`log.errors.${e.reason}`, { max: MAX_FIELD_LENGTH })
  return String(e?.message ?? e)
}

async function save() {
  message.value = error.value = ''
  try {
    await addThread({ ...draft, waymarkId: linked.value?.id ?? null, locale: locale.value })
    for (const name of TEXT_FIELDS) draft[name] = ''
    message.value = t('log.saved')
    if (linkedId.value) router.replace({ path: '/log' })
    await refresh()
  } catch (e) {
    error.value = errorText(e)
  }
}

function unlink() {
  router.replace({ path: '/log' })
}

function startEdit(entry) {
  editing.value = entry.id
  editError.value = ''
  for (const name of TEXT_FIELDS) editDraft[name] = entry[name]
}

async function saveEdit(id) {
  editError.value = ''
  try {
    await updateThread(id, { ...editDraft })
    editing.value = null
    await refresh()
  } catch (e) {
    editError.value = errorText(e)
  }
}

async function confirmRemove(id) {
  await removeThread(id)
  confirming.value = null
  await refresh()
}

const dateText = (ms) => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long' }).format(new Date(ms))

function showMessage(text) {
  message.value = text
}
</script>

<template>
  <div class="page stack">
    <h1>{{ t('log.title') }}</h1>
    <p class="muted">{{ t('log.intro') }}</p>
    <p v-if="message" class="notice small" role="status">{{ message }}</p>

    <LogLock v-if="!unlocked" @message="showMessage" @cleared="refresh" />

    <template v-else>
      <section class="panel" aria-labelledby="new-title">
        <h2 id="new-title">{{ t('log.newTitle') }}</h2>
        <div v-if="linked" class="linked">
          <p class="small muted">{{ t('log.fromWaymark') }}</p>
          <p class="question" :lang="waymarkQuestion(linked.id).lang">{{ waymarkQuestion(linked.id).text }}</p>
          <button type="button" class="quiet small" @click="unlink">{{ t('log.unlink') }}</button>
        </div>
        <form class="entry-form" @submit.prevent="save">
          <label v-for="name in TEXT_FIELDS" :key="name" class="field" :class="name">
            <span class="field-label">{{ t(`log.${name}`) }}</span>
            <span class="small muted">{{ t(HINTS[name]) }}</span>
            <textarea v-model="draft[name]" rows="3" :maxlength="MAX_FIELD_LENGTH"></textarea>
          </label>
          <p class="small muted">{{ t('log.othersNote') }}</p>
          <p v-if="error" class="error small" role="alert">{{ error }}</p>
          <div><button type="submit" class="primary">{{ t('log.save') }}</button></div>
        </form>
      </section>

      <section aria-labelledby="list-title">
        <h2 id="list-title">{{ t('log.listTitle') }}</h2>
        <p v-if="!threads.length" class="muted">{{ t('log.empty') }}</p>
        <ol v-else class="thread">
          <li v-for="entry in threads" :key="entry.id" class="entry" :class="dimensionOf(entry)">
            <p class="meta small muted">
              <time :datetime="new Date(entry.createdAt).toISOString()">{{ dateText(entry.createdAt) }}</time>
              · <span class="dimension">{{ t(`dimensions.${dimensionOf(entry)}`) }}</span>
              <template v-if="entry.updatedAt !== entry.createdAt"> · {{ t('log.edited', { date: dateText(entry.updatedAt) }) }}</template>
            </p>
            <p v-if="entry.waymarkId && waymarkQuestion(entry.waymarkId)" class="question small" :lang="waymarkQuestion(entry.waymarkId).lang">
              {{ waymarkQuestion(entry.waymarkId).text }}
            </p>

            <form v-if="editing === entry.id" class="entry-form" @submit.prevent="saveEdit(entry.id)">
              <label v-for="name in TEXT_FIELDS" :key="name" class="field">
                <span class="field-label">{{ t(`log.${name}`) }}</span>
                <textarea v-model="editDraft[name]" rows="3" :maxlength="MAX_FIELD_LENGTH"></textarea>
              </label>
              <p v-if="editError" class="error small" role="alert">{{ editError }}</p>
              <div class="row">
                <button type="submit" class="primary">{{ t('log.saveEdit') }}</button>
                <button type="button" @click="editing = null">{{ t('common.cancel') }}</button>
              </div>
            </form>
            <template v-else>
              <dl class="texts">
                <template v-for="name in TEXT_FIELDS" :key="name">
                  <template v-if="entry[name]">
                    <dt>{{ t(`log.${name}`) }}</dt>
                    <dd :lang="entry.locale">{{ entry[name] }}</dd>
                  </template>
                </template>
              </dl>
              <div v-if="confirming === entry.id" class="row" role="group" :aria-label="t('log.removeConfirm')">
                <p class="small">{{ t('log.removeConfirm') }}</p>
                <button type="button" class="danger" @click="confirmRemove(entry.id)">{{ t('log.removeYes') }}</button>
                <button type="button" @click="confirming = null">{{ t('common.cancel') }}</button>
              </div>
              <div v-else class="row">
                <button type="button" class="quiet" @click="startEdit(entry)">{{ t('log.edit') }}</button>
                <button type="button" class="quiet" @click="confirming = entry.id">{{ t('log.remove') }}</button>
              </div>
            </template>
          </li>
        </ol>
      </section>

      <ForTsugite :threads="threads" @message="showMessage" />
      <LogLock @message="showMessage" />
      <DataPanel @changed="refresh" @message="showMessage" />
    </template>
  </div>
</template>

<style scoped>
.linked { border-left: 3px solid var(--accent); padding-left: 1rem; margin-bottom: 1rem; }
.linked p { margin-bottom: 0.25rem; }
.question { font-family: var(--font-serif); }
.entry-form { display: grid; gap: 1rem; }
.field { display: grid; gap: 0.25rem; }
.field-label { font-weight: 500; }
.field textarea { min-height: 5rem; }
.thread { list-style: none; padding: 0; display: grid; gap: 1rem; }
.entry {
  position: relative;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 1rem 1.25rem 1rem 1.5rem;
  overflow: hidden;
}
/* The strand colours down the left edge: inward, outward, or both together. */
.entry::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 0;
  width: 4px;
  background: var(--strand-in);
}
.entry.outward::before { background: var(--accent); }
.entry.both::before { background: linear-gradient(var(--strand-in) 50%, var(--accent) 50%); }
.meta { margin-bottom: 0.4rem; }
.texts { margin: 0; }
.texts dt { font-size: 0.85rem; color: var(--text-muted); }
.texts dd { margin: 0 0 0.6rem; white-space: pre-wrap; overflow-wrap: anywhere; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; }
.row p { margin: 0; }
</style>
