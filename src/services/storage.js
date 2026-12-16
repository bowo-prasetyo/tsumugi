// Thread entries and Compass intentions in the "tsumugi" IndexedDB database
// (design §3). Nothing here ever leaves the device.
//
// Engawa ("engawa"), Tsugite ("tsugite") and Ishizue ("ishizue") share this
// origin's IndexedDB: this module opens, upgrades and deletes only DB_NAME
// (design §2.2).
//
// Version 1 created the `threads` and `compass` stores (design §3).
// Version 2 (Phase 2) adds `waymarks`, the visitor's own cards (§3.6); the
// upgrade only creates the new store, so existing threads and intentions
// are untouched.
import { openDB, deleteDB } from 'idb'
import { cleanTexts, normalizeThread, LOCALES } from './threads.js'
import { cleanCard, normalizeCard } from './cards.js'

export const DB_NAME = 'tsumugi'
export const DB_VERSION = 2
/** Version of every record and backup (design §3.5). 2 adds the visitor's own cards. */
export const SCHEMA_VERSION = 2
export const MAX_COMPASS_LENGTH = 280
const THREADS = 'threads'
const COMPASS = 'compass'
const WAYMARKS = 'waymarks'

let dbPromise = null

function db() {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(database, oldVersion) {
      if (oldVersion < 1) {
        database.createObjectStore(THREADS, { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
        database.createObjectStore(COMPASS, { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
      }
      if (oldVersion < 2) {
        database.createObjectStore(WAYMARKS, { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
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

// --- Compass intentions (design §3.2, §4.2) --------------------------------

export class CompassTextError extends Error {
  constructor(reason) {
    super(`Compass intention is ${reason}`)
    this.name = 'CompassTextError'
    this.reason = reason // 'empty' | 'tooLong'
  }
}

function cleanCompassText(text) {
  const value = typeof text === 'string' ? text.trim() : ''
  if (value === '') throw new CompassTextError('empty')
  if (value.length > MAX_COMPASS_LENGTH) throw new CompassTextError('tooLong')
  return value
}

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

/** The pinned intention, or null. */
export async function getPinnedCompass() {
  return (await listCompass()).find((c) => c.pinned) ?? null
}

/**
 * Unpin every intention except `keepId`, inside the caller's transaction.
 * Pinning does not change `updatedAt`, which records edits to the words.
 */
async function unpinOthers(store, keepId) {
  for (const item of await store.getAll()) {
    if (item.pinned && item.id !== keepId) await store.put({ ...item, pinned: false })
  }
}

/**
 * Write a new intention. When `pinned`, the previous pin is released in the
 * same transaction, so at most one is ever pinned (design §3.2).
 */
export async function addCompass({ text, pinned = false, locale = 'en' }, now = Date.now()) {
  const item = normalizeCompass({ id: globalThis.crypto.randomUUID(), createdAt: now, text: cleanCompassText(text), pinned: pinned === true, locale })
  const tx = (await db()).transaction(COMPASS, 'readwrite')
  if (item.pinned) await unpinOthers(tx.store, item.id)
  await tx.store.put(item)
  await tx.done
  return item
}

/** Replace an intention's words. Its pin and creation date stay. */
export async function updateCompass(id, text, now = Date.now()) {
  const value = cleanCompassText(text)
  const tx = (await db()).transaction(COMPASS, 'readwrite')
  const item = await tx.store.get(id)
  if (!item) throw new Error('No such intention')
  const updated = { ...item, text: value, updatedAt: now }
  await tx.store.put(updated)
  await tx.done
  return updated
}

/**
 * Pin one intention and unpin the one before it, in one IndexedDB
 * transaction (design §3.2): either both changes happen or neither does.
 */
export async function pinCompass(id) {
  const tx = (await db()).transaction(COMPASS, 'readwrite')
  const item = await tx.store.get(id)
  if (!item) {
    tx.abort()
    await tx.done.catch(() => {})
    throw new Error('No such intention')
  }
  await unpinOthers(tx.store, id)
  if (!item.pinned) await tx.store.put({ ...item, pinned: true })
  await tx.done
}

/** Leave no intention pinned. */
export async function unpinCompass() {
  const tx = (await db()).transaction(COMPASS, 'readwrite')
  await unpinOthers(tx.store, null)
  await tx.done
}

export async function removeCompass(id) {
  await (await db()).delete(COMPASS, id)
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

// --- The visitor's own cards (design §3.6, §4.2) ------------------------------

/** The visitor's own cards, newest first. */
export async function listCards() {
  const all = await (await db()).getAllFromIndex(WAYMARKS, 'createdAt')
  return all.reverse()
}

export async function addCard(fields, now = Date.now()) {
  const card = normalizeCard({ ...cleanCard(fields), id: `my-${globalThis.crypto.randomUUID()}`, createdAt: now, locale: fields.locale }, SCHEMA_VERSION)
  await (await db()).put(WAYMARKS, card)
  return card
}

/** Replace a card's words and tone. Its id stays, so thread entries keep their link. */
export async function updateCard(id, fields, now = Date.now()) {
  const cleaned = cleanCard(fields)
  const tx = (await db()).transaction(WAYMARKS, 'readwrite')
  const card = await tx.store.get(id)
  if (!card) throw new Error('No such card')
  const updated = { ...card, ...cleaned, updatedAt: now }
  await tx.store.put(updated)
  await tx.done
  return updated
}

export async function removeCard(id) {
  await (await db()).delete(WAYMARKS, id)
}

/** Add cards from a backup, skipping existing ids. */
export async function importCards(records) {
  const tx = (await db()).transaction(WAYMARKS, 'readwrite')
  const ids = new Set(await tx.store.getAllKeys())
  const result = { added: 0, skipped: 0, invalid: 0 }
  for (const raw of Array.isArray(records) ? records : []) {
    const card = normalizeCard(raw, SCHEMA_VERSION)
    if (!card) result.invalid++
    else if (ids.has(card.id)) result.skipped++
    else {
      ids.add(card.id)
      await tx.store.put(card)
      result.added++
    }
  }
  await tx.done
  return result
}

/** Delete every thread entry (when a forgotten passcode is reset, design §4.1). Compass and cards stay. */
export async function clearThreads() {
  await (await db()).clear(THREADS)
}
