// Versioned JSON backup and import, and a Markdown copy of the thread
// (design §3.5). A backup holds the thread, the Compass and the visitor's
// own cards. The Tsugite fragment file arrives in Phase 3 (§4.3).
import { SCHEMA_VERSION } from './storage.js'
import { dimensionOf } from './threads.js'

export const APP = 'tsumugi'

export class BackupError extends Error {
  constructor(reason) {
    super(`Backup cannot be imported: ${reason}`)
    this.name = 'BackupError'
    this.reason = reason // 'notJson' | 'notTsumugi' | 'fragments' | 'newer' | 'unknownVersion'
  }
}

export function toBackupJson({ threads = [], compass = [], waymarks = [] }, now = Date.now()) {
  return JSON.stringify({ app: APP, schemaVersion: SCHEMA_VERSION, exportedAt: now, threads, compass, waymarks }, null, 2)
}

// Each step turns a backup of version N into version N + 1.
const MIGRATIONS = {
  // Version 2 (Phase 2) adds the visitor's own cards (design §3.6). A
  // version 1 backup had none, and its records need no other change.
  1: (backup) => ({ ...backup, waymarks: [] }),
}

export function migrateBackup(data, target = SCHEMA_VERSION, migrations = MIGRATIONS) {
  let backup = data
  while (backup.schemaVersion < target) {
    const step = migrations[backup.schemaVersion]
    if (!step) throw new BackupError('unknownVersion')
    backup = { ...step(backup), schemaVersion: backup.schemaVersion + 1 }
  }
  return backup
}

/**
 * Parse a backup file and return its threads, compass intentions and own
 * cards at the current schema version. A backup from a newer Tsumugi is
 * refused rather than half-imported: a Phase 1 Tsumugi refuses a version 2
 * backup instead of silently leaving out the visitor's own cards.
 */
export function parseBackup(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new BackupError('notJson')
  }
  if (data?.app !== APP) throw new BackupError('notTsumugi')
  // A file made for Tsugite (Phase 3) is not a backup: say so plainly.
  if (data.kind === 'tsugite-fragments') throw new BackupError('fragments')
  if (!Array.isArray(data.threads)) throw new BackupError('notTsumugi')
  if (data.compass != null && !Array.isArray(data.compass)) throw new BackupError('notTsumugi')
  if (data.waymarks != null && !Array.isArray(data.waymarks)) throw new BackupError('notTsumugi')
  if (!Number.isInteger(data.schemaVersion) || data.schemaVersion < 1) throw new BackupError('unknownVersion')
  if (data.schemaVersion > SCHEMA_VERSION) throw new BackupError('newer')
  const current = migrateBackup(data)
  return { threads: current.threads, compass: current.compass ?? [], waymarks: current.waymarks ?? [] }
}

// --- Markdown (design §3.5) --------------------------------------------------

/**
 * The thread as Markdown, oldest first, with the inward and outward strands
 * clearly apart. `labels` carries the words in the visitor's language:
 * { title, exported, waymark, inwardNote, outwardStep, reflection,
 *   dimensions: { inward, outward, both } }. `waymarkText(id)` returns the
 * waymark's inward question, or null.
 */
export function toMarkdown(threads, { labels, locale = 'en', now = Date.now(), waymarkText = () => null }) {
  const date = (ms) => new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(ms))
  const quote = (text) => text.split('\n').map((line) => `> ${line}`.trimEnd()).join('\n')
  const lines = [`# ${labels.title}`, '', `*${labels.exported} ${date(now)}*`, '']
  for (const entry of [...threads].sort((a, b) => a.createdAt - b.createdAt)) {
    lines.push(`## ${date(entry.createdAt)} · ${labels.dimensions[dimensionOf(entry)]}`, '')
    const waymark = entry.waymarkId ? waymarkText(entry.waymarkId) : null
    if (waymark) lines.push(`*${labels.waymark}: ${waymark}*`, '')
    for (const field of ['inwardNote', 'outwardStep', 'reflection']) {
      if (entry[field]) lines.push(`**${labels[field]}**`, '', quote(entry[field]), '')
    }
  }
  return `${lines.join('\n').trimEnd()}\n`
}

// --- Files -------------------------------------------------------------------

const day = (now) => {
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function backupFileName(now = new Date()) {
  return `tsumugi-backup-${day(now)}.json`
}

export function markdownFileName(now = new Date()) {
  return `tsumugi-thread-${day(now)}.md`
}

/** Offer a file download in the browser. */
export function downloadFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
