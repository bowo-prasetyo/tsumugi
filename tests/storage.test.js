import 'fake-indexeddb/auto'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { openDB } from 'idb'
import {
  DB_NAME,
  addThread,
  clearThreads,
  closeDb,
  deleteDatabase,
  getThread,
  importCompass,
  importThreads,
  listCompass,
  listThreads,
  normalizeCompass,
  removeThread,
  updateThread,
} from '../src/services/storage.js'

beforeEach(async () => {
  await deleteDatabase()
})
afterAll(closeDb)

describe('the tsumugi database', () => {
  it('creates both stores in version 1, so Phase 2 needs no migration', async () => {
    await listThreads()
    await closeDb()
    const db = await openDB(DB_NAME)
    expect(db.version).toBe(1)
    expect([...db.objectStoreNames].sort()).toEqual(['compass', 'threads'])
    db.close()
  })
})

describe('thread entries', () => {
  it('adds, lists newest first, updates and removes', async () => {
    const first = await addThread({ inwardNote: '  rushing  ', waymarkId: 'wm-quiet-listening', locale: 'ja' }, 1000)
    const second = await addThread({ outwardStep: 'asked how their week was' }, 2000)
    expect(first).toMatchObject({ schemaVersion: 1, inwardNote: 'rushing', outwardStep: '', reflection: '', waymarkId: 'wm-quiet-listening', locale: 'ja', createdAt: 1000, updatedAt: 1000 })
    expect(first).not.toHaveProperty('dimension')
    expect((await listThreads()).map((e) => e.id)).toEqual([second.id, first.id])

    const edited = await updateThread(first.id, { inwardNote: 'rushing', reflection: 'slowing helped' }, 3000)
    expect(edited).toMatchObject({ reflection: 'slowing helped', createdAt: 1000, updatedAt: 3000, waymarkId: 'wm-quiet-listening' })
    expect(await getThread(first.id)).toEqual(edited)

    await removeThread(second.id)
    expect((await listThreads()).map((e) => e.id)).toEqual([first.id])
  })

  it('refuses an empty or overlong entry with a reason the UI can show', async () => {
    await expect(addThread({ inwardNote: ' ', outwardStep: '' })).rejects.toMatchObject({ reason: 'empty' })
    await expect(addThread({ reflection: 'x'.repeat(2001) })).rejects.toMatchObject({ reason: 'tooLong' })
    const entry = await addThread({ reflection: 'ok' })
    await expect(updateThread(entry.id, {})).rejects.toMatchObject({ reason: 'empty' })
  })

  it('imports new entries, skips existing ids and counts junk', async () => {
    const local = await addThread({ inwardNote: 'local' }, 1000)
    const result = await importThreads([
      { id: local.id, createdAt: 1000, inwardNote: 'older copy' },
      { id: 'imported-1', createdAt: 3000, outwardStep: 'from backup' },
      { id: 'bad', createdAt: 'yesterday', reflection: 'no' },
      { id: 'empty', createdAt: 1 },
      null,
    ])
    expect(result).toEqual({ added: 1, skipped: 1, invalid: 3 })
    expect((await getThread(local.id)).inwardNote).toBe('local') // never overwritten
  })

  it('clears every entry but keeps the compass', async () => {
    await addThread({ inwardNote: 'a' })
    await importCompass([{ id: 'c1', createdAt: 1, text: 'Lean toward patience.' }])
    await clearThreads()
    expect(await listThreads()).toEqual([])
    expect(await listCompass()).toHaveLength(1)
  })
})

describe('compass intentions (kept by backups in Phase 1)', () => {
  it('imports, skipping existing ids, and keeps at most one pinned', async () => {
    const first = await importCompass([
      { id: 'c1', createdAt: 1, text: 'one', pinned: true },
      { id: 'c2', createdAt: 2, text: 'two', pinned: true },
      { id: 'c3', createdAt: 3, text: '' },
    ])
    expect(first).toEqual({ added: 2, skipped: 0, invalid: 1 })
    expect((await listCompass()).filter((c) => c.pinned).map((c) => c.id)).toEqual(['c1'])
    expect(await importCompass([{ id: 'c1', createdAt: 1, text: 'again' }])).toEqual({ added: 0, skipped: 1, invalid: 0 })
  })

  it('normalizes records', () => {
    expect(normalizeCompass({ id: 'c', createdAt: 1, text: ' x ', pinned: 'yes', locale: 'id' })).toEqual({
      schemaVersion: 1, id: 'c', createdAt: 1, updatedAt: 1, text: 'x', pinned: false, locale: 'id',
    })
    expect(normalizeCompass({ id: 'c', createdAt: 1, text: 'x'.repeat(281) })).toBeNull()
  })
})
