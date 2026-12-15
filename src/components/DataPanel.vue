<script setup>
// Local ownership (design §4.1): versioned JSON backup and import, Markdown
// copy, a request to keep the data, and "Clear all Tsumugi data" (§2.2).
import { onMounted, ref } from 'vue'
import { useI18n } from '../i18n/index.js'
import { useLogLock } from '../composables/useLogLock.js'
import { importCompass, importThreads, listCompass, listThreads } from '../services/storage.js'
import { BackupError, backupFileName, downloadFile, markdownFileName, parseBackup, toBackupJson, toMarkdown } from '../services/exporter.js'
import { findWaymark, loadWaymarks } from '../services/waymarks.js'
import { localized } from '../services/data.js'
import { clearAllTsumugiData } from '../services/clear.js'

const emit = defineEmits(['changed', 'message'])
const { t, locale } = useI18n()
const lock = useLogLock()
const fileInput = ref(null)
const importResult = ref('')
const importError = ref('')
const persistState = ref(null) // null, 'persisted', 'declined' or 'unsupported'
const confirmingClear = ref(false)

onMounted(async () => {
  if (await globalThis.navigator?.storage?.persisted?.().catch(() => false)) persistState.value = 'persisted'
})

async function exportJson() {
  const content = toBackupJson({ threads: await listThreads(), compass: await listCompass() })
  downloadFile(backupFileName(), content, 'application/json')
  emit('message', t('data.exported'))
}

async function exportMarkdown() {
  const waymarks = await loadWaymarks().catch(() => [])
  const labels = {
    title: t('data.markdown.title'),
    exported: t('data.markdown.exported'),
    waymark: t('data.markdown.waymark'),
    inwardNote: t('log.inwardNote'),
    outwardStep: t('log.outwardStep'),
    reflection: t('log.reflection'),
    dimensions: { inward: t('dimensions.inward'), outward: t('dimensions.outward'), both: t('dimensions.both') },
  }
  const waymarkText = (id) => {
    const w = findWaymark(waymarks, id)
    return w ? localized(w.inward, locale.value).text : null
  }
  const content = toMarkdown(await listThreads(), { labels, locale: locale.value, waymarkText })
  downloadFile(markdownFileName(), content, 'text/markdown')
  emit('message', t('data.exported'))
}

async function importFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  importResult.value = importError.value = ''
  try {
    const backup = parseBackup(await file.text())
    const threads = await importThreads(backup.threads)
    const compass = await importCompass(backup.compass)
    importResult.value = t('data.imported', {
      added: threads.added + compass.added,
      skipped: threads.skipped + compass.skipped,
      invalid: threads.invalid + compass.invalid,
    })
    emit('changed')
  } catch (e) {
    importError.value = e instanceof BackupError ? t(`data.importErrors.${e.reason}`) : String(e?.message ?? e)
  }
}

async function requestPersist() {
  const storage = globalThis.navigator?.storage
  if (!storage?.persist) {
    persistState.value = 'unsupported'
    return
  }
  persistState.value = (await storage.persist().catch(() => false)) ? 'persisted' : 'declined'
}

async function clearAll() {
  const { storageBlocked } = await clearAllTsumugiData()
  lock.reset()
  confirmingClear.value = false
  emit('changed')
  emit('message', storageBlocked ? t('data.clearedBlocked') : t('data.cleared'))
}
</script>

<template>
  <section class="panel stack-tight" aria-labelledby="data-title">
    <h2 id="data-title">{{ t('data.title') }}</h2>
    <p>{{ t('data.intro') }}</p>
    <p class="small muted">{{ t('data.othersWarning') }}</p>
    <div class="row">
      <button type="button" @click="exportJson">{{ t('data.export') }}</button>
      <button type="button" @click="exportMarkdown">{{ t('data.exportMarkdown') }}</button>
      <button type="button" @click="fileInput?.click()">{{ t('data.import') }}</button>
      <input ref="fileInput" type="file" accept="application/json,.json" class="visually-hidden" tabindex="-1" aria-hidden="true" @change="importFile" />
    </div>
    <p v-if="importResult" class="notice small" role="status">{{ importResult }}</p>
    <p v-if="importError" class="error small" role="alert">{{ importError }}</p>

    <h3>{{ t('data.persistTitle') }}</h3>
    <p class="small">{{ t('data.persistIntro') }}</p>
    <p v-if="persistState === 'persisted'" class="notice small" role="status">{{ t('data.persisted') }}</p>
    <template v-else>
      <div><button type="button" @click="requestPersist">{{ t('data.persist') }}</button></div>
      <p v-if="persistState === 'declined'" class="small" role="status">{{ t('data.persistDeclined') }}</p>
      <p v-if="persistState === 'unsupported'" class="small" role="status">{{ t('data.persistUnsupported') }}</p>
    </template>
    <p class="small muted">{{ t('data.persistShared') }}</p>

    <h3>{{ t('data.clearTitle') }}</h3>
    <p class="small">{{ t('data.clearIntro') }}</p>
    <div v-if="confirmingClear" class="row" role="group" :aria-label="t('data.clearTitle')">
      <p class="small">{{ t('data.clearConfirm') }}</p>
      <button type="button" class="danger" @click="clearAll">{{ t('data.clearYes') }}</button>
      <button type="button" @click="confirmingClear = false">{{ t('common.cancel') }}</button>
    </div>
    <div v-else><button type="button" class="danger" @click="confirmingClear = true">{{ t('data.clear') }}</button></div>
  </section>
</template>

<style scoped>
.stack-tight > * + * { margin-top: 0.75rem; }
.stack-tight h3 { margin-top: 1.5rem; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; }
.row p { margin: 0; flex-basis: 100%; }
</style>
