<script setup>
// The Guiding Compass (design §3.2, §4.2): short directions for the
// visitor's care, one of them pinned above today's card; the gentle rhythm
// of the thread; and the visitor's own cards. Pinning is one IndexedDB
// transaction, so at most one direction is ever pinned.
import { computed, onMounted, ref } from 'vue'
import { useI18n } from '../i18n/index.js'
import { addCompass, CompassTextError, listCompass, MAX_COMPASS_LENGTH, pinCompass, removeCompass, unpinCompass, updateCompass } from '../services/storage.js'
import ThreadRhythm from '../components/ThreadRhythm.vue'
import OwnCards from '../components/OwnCards.vue'

const { t, locale } = useI18n()
const items = ref([])
const text = ref('')
const pinNew = ref(true)
const error = ref('')
const message = ref('')
const editing = ref(null)
const editText = ref('')
const editError = ref('')
const confirming = ref(null)

const pinned = computed(() => items.value.find((c) => c.pinned) ?? null)

async function refresh() {
  items.value = await listCompass()
  // Offer to pin a new direction only when none is pinned yet.
  pinNew.value = !pinned.value
}
onMounted(refresh)

const errorText = (e) => (e instanceof CompassTextError ? t(`compass.errors.${e.reason}`, { max: MAX_COMPASS_LENGTH }) : String(e?.message ?? e))

async function save() {
  error.value = message.value = ''
  try {
    await addCompass({ text: text.value, pinned: pinNew.value, locale: locale.value })
    text.value = ''
    message.value = t('compass.saved')
    await refresh()
  } catch (e) {
    error.value = errorText(e)
  }
}

async function togglePin(item) {
  if (item.pinned) await unpinCompass()
  else await pinCompass(item.id)
  await refresh()
}

function startEdit(item) {
  editing.value = item.id
  editText.value = item.text
  editError.value = ''
}

async function saveEdit(id) {
  editError.value = ''
  try {
    await updateCompass(id, editText.value)
    editing.value = null
    await refresh()
  } catch (e) {
    editError.value = errorText(e)
  }
}

async function confirmRemove(id) {
  await removeCompass(id)
  confirming.value = null
  await refresh()
}

function showMessage(value) {
  message.value = value
}
</script>

<template>
  <div class="page stack">
    <h1>{{ t('compass.title') }}</h1>
    <p class="muted">{{ t('compass.intro') }}</p>
    <p class="small muted">{{ t('compass.notStone') }}</p>
    <p v-if="message" class="notice small" role="status">{{ message }}</p>

    <section class="pinned" aria-labelledby="pinned-title">
      <h2 id="pinned-title" class="small muted">{{ t('compass.pinnedTitle') }}</h2>
      <p v-if="pinned" class="direction" :lang="pinned.locale">{{ pinned.text }}</p>
      <p v-else class="muted">{{ t('compass.nonePinned') }}</p>
    </section>

    <section class="panel" aria-labelledby="new-direction-title">
      <h2 id="new-direction-title">{{ t('compass.newTitle') }}</h2>
      <form class="direction-form" @submit.prevent="save">
        <label class="field">
          <span class="field-label">{{ t('compass.prompt') }}</span>
          <span class="small muted">{{ t('compass.hint') }}</span>
          <textarea v-model="text" rows="2" :maxlength="MAX_COMPASS_LENGTH"></textarea>
        </label>
        <label class="check">
          <input v-model="pinNew" type="checkbox" />
          <span>{{ t('compass.pinNew') }}</span>
        </label>
        <p v-if="error" class="error small" role="alert">{{ error }}</p>
        <div><button type="submit" class="primary">{{ t('compass.save') }}</button></div>
      </form>
    </section>

    <section aria-labelledby="directions-title">
      <h2 id="directions-title">{{ t('compass.listTitle') }}</h2>
      <p v-if="!items.length" class="muted">{{ t('compass.empty') }}</p>
      <ul v-else class="directions">
        <li v-for="item in items" :key="item.id" class="item" :class="{ pinned: item.pinned }">
          <form v-if="editing === item.id" class="direction-form" @submit.prevent="saveEdit(item.id)">
            <label class="field">
              <span class="visually-hidden">{{ t('compass.prompt') }}</span>
              <textarea v-model="editText" rows="2" :maxlength="MAX_COMPASS_LENGTH"></textarea>
            </label>
            <p v-if="editError" class="error small" role="alert">{{ editError }}</p>
            <div class="row">
              <button type="submit" class="primary">{{ t('common.save') }}</button>
              <button type="button" @click="editing = null">{{ t('common.cancel') }}</button>
            </div>
          </form>
          <template v-else>
            <p v-if="item.pinned" class="small muted mark">{{ t('compass.pinnedMark') }}</p>
            <p class="direction" :lang="item.locale">{{ item.text }}</p>
            <div v-if="confirming === item.id" class="row" role="group" :aria-label="t('compass.removeConfirm')">
              <p class="small">{{ t('compass.removeConfirm') }}</p>
              <button type="button" class="danger" @click="confirmRemove(item.id)">{{ t('common.removeYes') }}</button>
              <button type="button" @click="confirming = null">{{ t('common.cancel') }}</button>
            </div>
            <div v-else class="row">
              <button type="button" class="quiet" :aria-pressed="item.pinned ? 'true' : 'false'" @click="togglePin(item)">
                {{ item.pinned ? t('compass.unpin') : t('compass.pin') }}
              </button>
              <button type="button" class="quiet" @click="startEdit(item)">{{ t('common.edit') }}</button>
              <button type="button" class="quiet" @click="confirming = item.id">{{ t('common.remove') }}</button>
            </div>
          </template>
        </li>
      </ul>
    </section>

    <ThreadRhythm />
    <OwnCards @message="showMessage" />
  </div>
</template>

<style scoped>
.pinned { border-left: 3px solid var(--accent); padding: 0.25rem 0 0.25rem 1rem; }
.pinned h2 { font-family: var(--font-sans); font-weight: 500; letter-spacing: 0.06em; margin: 0 0 0.25rem; }
.pinned p { margin: 0; }
.direction { font-family: var(--font-serif); font-size: 1.1rem; line-height: 1.7; overflow-wrap: anywhere; }
.direction-form { display: grid; gap: 1rem; }
.field { display: grid; gap: 0.25rem; }
.field-label { font-weight: 500; }
.check { display: inline-flex; align-items: center; gap: 0.5rem; min-height: var(--touch); }
.directions { list-style: none; padding: 0; display: grid; gap: 1rem; }
.item { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 1rem 1.25rem; }
.item.pinned { border-left: 4px solid var(--accent); }
.item .mark { margin: 0 0 0.25rem; letter-spacing: 0.04em; }
.item .direction { margin-bottom: 0.5rem; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; }
.row p { margin: 0; flex-basis: 100%; }
</style>
