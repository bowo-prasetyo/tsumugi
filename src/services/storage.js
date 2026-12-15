// Thread entries and Compass intentions in the "tsumugi" IndexedDB database
// (design §3). Nothing here ever leaves the device.
//
// Engawa ("engawa"), Tsugite ("tsugite") and Ishizue ("ishizue") share this
// origin's IndexedDB: this module opens, upgrades and deletes only DB_NAME
// (design §2.2).
//
// Version 1 creates both stores, although the Compass arrives in Phase 2, so
// Phase 2 needs no migration (design §3). Phase 1 only imports and exports
// Compass records, so a backup keeps them.
import { openDB, deleteDB } from 'idb'
import { cleanTexts, normalizeThread, LOCALES } from './threads.js'

export const DB_NAME = 'tsumugi'
export const DB_VERSION = 1
export const SCHEMA_VERSION = 1
export const MAX_COMPASS_LENGTH = 280
const THREADS = 'threads'
const COMPASS = 'compass'

let dbPromise = null

function db() {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(database, oldVersion) {
      if (oldVersion < 1) {
        database.createObjectStore(THREADS, { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
        database.createObjectStore(COMPASS, { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
      }
    },
    blocking() {
      // Another tab is upgrading or deleting the database: step aside.
      closeDb()
    },
  })
  return dbPromise
}

export async function closeDb() {
  const pending = dbPromise
  dbPromise = null
  if (pending) (await pending.catch(() => null))?.close()
}

/** Delete Tsumugi's database, and only it. */
export async function deleteDatabase() {
  await closeDb()
  await deleteDB(DB_NAME)
}

// --- Thread entries (design §3.1) -------------------------------------------

/** All thread entries, newest first. */
export async function listThreads() {
  const all = await (await db()).getAllFromIndex(THREADS, 'createdAt')
  return all.reverse()
}

export async function getThread(id) {
  return (await (await db()).get(THREADS, id)) ?? null
}

export async function addThread({ waymarkId = null, locale = 'en', ...fields }, now = Date.now()) {
  const texts = cleanTexts(fields)
  const entry = normalizeThread({ id: globalThis.crypto.randomUUID(), createdAt: now, waymarkId, locale, ...texts }, SCHEMA_VERSION)
  await (await db()).put(THREADS, entry)
  return entry
}

/** Replace an entry's three texts. The waymark link and dates stay. */
export async function updateThread(id, fields, now = Date.now()) {
  const texts = cleanTexts(fields)
  const tx = (await db()).transaction(THREADS, 'readwrite')
  const entry = await tx.store.get(id)
  if (!entry) throw new Error('No such entry')
  const updated = { ...entry, ...texts, updatedAt: now }
  await tx.store.put(updated)
  await tx.done
  return updated
}

export async function removeThread(id) {
  await (await db()).delete(THREADS, id)
}

/**
 * Add entries from a backup. Entries whose id already exists are skipped,
 * not overwritten (design §3.5); unusable records are counted as invalid.
 */
export async function importThreads(records) {
  const tx = (await db()).transaction(THREADS, 'readwrite')
  const ids = new Set(await tx.store.getAllKeys())
  const result = { added: 0, skipped: 0, invalid: 0 }
  for (const raw of Array.isArray(records) ? records : []) {
    const entry = normalizeThread(raw, SCHEMA_VERSION)
    if (!entry) result.invalid++
    else if (ids.has(entry.id)) result.skipped++
    else {
      ids.add(entry.id)
      await tx.store.put(entry)
      result.added++
    }
  }
  await tx.done
  return result
}

// --- Compass intentions (design §3.2; written in Phase 2) -------------------

/** Validate and normalize a compass record; returns null when it is not usable. */
export function normalizeCompass(raw) {
  if (raw == null || typeof raw !== 'object') return null
  const { id, createdAt, updatedAt, text } = raw
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) return null
  if (typeof text !== 'string' || text.trim() === '' || text.trim().length > MAX_COMPASS_LENGTH) return null
  if (!Number.isFinite(createdAt) || createdAt < 0) return null
  if (updatedAt != null && !Number.isFinite(updatedAt)) return null
  return {
    schemaVersion: SCHEMA_VERSION,
    id,
    createdAt,
    updatedAt: updatedAt ?? createdAt,
    text: text.trim(),
    pinned: raw.pinned === true,
    locale: LOCALES.includes(raw.locale) ? raw.locale : 'en',
  }
}

/** All compass intentions, newest first. */
export async function listCompass() {
  const all = await (await db()).getAllFromIndex(COMPASS, 'createdAt')
  return all.reverse()
}

/**
 * Add intentions from a backup, skipping existing ids. An imported pin is
 * kept only when nothing is pinned yet, so at most one stays pinned (§3.2).
 */
export async function importCompass(records) {
  const tx = (await db()).transaction(COMPASS, 'readwrite')
  const existing = await tx.store.getAll()
  const ids = new Set(existing.map((c) => c.id))
  let pinned = existing.some((c) => c.pinned)
  const result = { added: 0, skipped: 0, invalid: 0 }
  for (const raw of Array.isArray(records) ? records : []) {
    const item = normalizeCompass(raw)
    if (!item) {
      result.invalid++
      continue
    }
    if (ids.has(item.id)) {
      result.skipped++
      continue
    }
    if (item.pinned) {
      if (pinned) item.pinned = false
      else pinned = true
    }
    ids.add(item.id)
    await tx.store.put(item)
    result.added++
  }
  await tx.done
  return result
}

/** Delete every thread entry (when a forgotten passcode is reset, design §4.1). Compass stays. */
export async function clearThreads() {
  await (await db()).clear(THREADS)
}
