<script setup>
// The visitor's own cards (design §3.6, §4.2): their own inward question and
// outward gesture, for something that comes round again. They join the deck
// on the Spindle. Their words are kept in the language they were written in.
import { onMounted, reactive, ref } from 'vue'
import { useI18n } from '../i18n/index.js'
import { addCard, listCards, removeCard, updateCard } from '../services/storage.js'
import { CardTextError, MAX_CARD_LENGTH } from '../services/cards.js'
import { MOODS } from '../services/settings.js'

const emit = defineEmits(['message'])
const { t, locale } = useI18n()
const FIELDS = [
  { name: 'inward', hint: 'cards.inwardHint' },
  { name: 'outward', hint: 'cards.outwardHint' },
  { name: 'outwardAtHome', label: 'cards.atHome', hint: 'cards.atHomeHint' },
]
const empty = () => ({ inward: '', outward: '', outwardAtHome: '', mood: '' })

const cards = ref([])
const draft = reactive(empty())
const error = ref('')
const editing = ref(null)
const editDraft = reactive(empty())
const editError = ref('')
const confirming = ref(null)

async function refresh() {
  cards.value = await listCards()
}
onMounted(refresh)

const errorText = (e) => (e instanceof CardTextError ? t(`cards.errors.${e.reason}`, { max: MAX_CARD_LENGTH }) : String(e?.message ?? e))

async function save() {
  error.value = ''
  try {
    await addCard({ ...draft, locale: locale.value })
    Object.assign(draft, empty())
    emit('message', t('cards.saved'))
    await refresh()
  } catch (e) {
    error.value = errorText(e)
  }
}

function startEdit(card) {
  editing.value = card.id
  editError.value = ''
  Object.assign(editDraft, { inward: card.inward, outward: card.outward, outwardAtHome: card.outwardAtHome, mood: card.mood ?? '' })
}

async function saveEdit(id) {
  editError.value = ''
  try {
    await updateCard(id, { ...editDraft })
    editing.value = null
    await refresh()
  } catch (e) {
    editError.value = errorText(e)
  }
}

async function confirmRemove(id) {
  await removeCard(id)
  confirming.value = null
  await refresh()
}

const label = (field) => t(field.label ?? `cards.${field.name}`)
</script>

<template>
  <section class="panel" aria-labelledby="cards-title">
    <h2 id="cards-title">{{ t('cards.title') }}</h2>
    <p>{{ t('cards.intro') }}</p>

    <h3>{{ t('cards.newTitle') }}</h3>
    <form class="card-form" @submit.prevent="save">
      <label v-for="field in FIELDS" :key="field.name" class="field">
        <span class="field-label">{{ label(field) }}</span>
        <span class="small muted">{{ t(field.hint) }}</span>
        <textarea v-model="draft[field.name]" rows="2" :maxlength="MAX_CARD_LENGTH"></textarea>
      </label>
      <label class="field">
        <span class="field-label">{{ t('cards.mood') }}</span>
        <select v-model="draft.mood">
          <option value="">{{ t('cards.moodOpen') }}</option>
          <option v-for="name in MOODS" :key="name" :value="name">{{ t(`moods.${name}`) }}</option>
        </select>
      </label>
      <p v-if="error" class="error small" role="alert">{{ error }}</p>
      <div><button type="submit" class="primary">{{ t('cards.save') }}</button></div>
    </form>

    <h3>{{ t('cards.listTitle') }}</h3>
    <p v-if="!cards.length" class="muted">{{ t('cards.empty') }}</p>
    <ul v-else class="cards">
      <li v-for="card in cards" :key="card.id" class="own-card">
        <form v-if="editing === card.id" class="card-form" @submit.prevent="saveEdit(card.id)">
          <label v-for="field in FIELDS" :key="field.name" class="field">
            <span class="field-label">{{ label(field) }}</span>
            <textarea v-model="editDraft[field.name]" rows="2" :maxlength="MAX_CARD_LENGTH"></textarea>
          </label>
          <label class="field">
            <span class="field-label">{{ t('cards.mood') }}</span>
            <select v-model="editDraft.mood">
              <option value="">{{ t('cards.moodOpen') }}</option>
              <option v-for="name in MOODS" :key="name" :value="name">{{ t(`moods.${name}`) }}</option>
            </select>
          </label>
          <p v-if="editError" class="error small" role="alert">{{ editError }}</p>
          <div class="row">
            <button type="submit" class="primary">{{ t('common.save') }}</button>
            <button type="button" @click="editing = null">{{ t('common.cancel') }}</button>
          </div>
        </form>
        <template v-else>
          <dl class="texts" :lang="card.locale">
            <template v-for="field in FIELDS" :key="field.name">
              <template v-if="card[field.name]">
                <dt>{{ label(field) }}</dt>
                <dd>{{ card[field.name] }}</dd>
              </template>
            </template>
          </dl>
          <p v-if="card.mood" class="small muted">{{ t('cards.mood') }}: {{ t(`moods.${card.mood}`) }}</p>
          <div v-if="confirming === card.id" class="row" role="group" :aria-label="t('cards.removeConfirm')">
            <p class="small">{{ t('cards.removeConfirm') }}</p>
            <button type="button" class="danger" @click="confirmRemove(card.id)">{{ t('common.removeYes') }}</button>
            <button type="button" @click="confirming = null">{{ t('common.cancel') }}</button>
          </div>
          <div v-else class="row">
            <button type="button" class="quiet" @click="startEdit(card)">{{ t('common.edit') }}</button>
            <button type="button" class="quiet" @click="confirming = card.id">{{ t('common.remove') }}</button>
          </div>
        </template>
      </li>
    </ul>
  </section>
</template>

<style scoped>
h3 { margin-top: 1.5rem; }
.card-form { display: grid; gap: 1rem; }
.field { display: grid; gap: 0.25rem; }
.field-label { font-weight: 500; }
.field select { justify-self: start; }
.cards { list-style: none; padding: 0; display: grid; gap: 1rem; }
.own-card { border: 1px solid var(--line); border-radius: var(--radius); padding: 1rem 1.25rem; background: var(--bg); }
.texts { margin: 0; }
.texts dt { font-size: 0.85rem; color: var(--text-muted); }
.texts dd { margin: 0 0 0.6rem; font-family: var(--font-serif); white-space: pre-wrap; overflow-wrap: anywhere; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; }
.row p { margin: 0; flex-basis: 100%; }
</style>
