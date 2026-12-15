import 'fake-indexeddb/auto'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { openDB } from 'idb'
import {
  DB_NAME,
  addCard,
  addCompass,
  addThread,
  clearThreads,
  closeDb,
  deleteDatabase,
  getPinnedCompass,
  getThread,
  importCards,
  importCompass,
  importThreads,
  listCards,
  listCompass,
  listThreads,
  normalizeCompass,
  pinCompass,
  removeCard,
  removeCompass,
  removeThread,
  unpinCompass,
  updateCard,
  updateCompass,
  updateThread,
} from '../src/services/storage.js'

beforeEach(async () => {
  await deleteDatabase()
})
afterAll(closeDb)

const pinnedIds = async () => (await listCompass()).filter((c) => c.pinned).map((c) => c.id)

describe('the tsumugi database', () => {
  it('is at version 2, with the threads, compass and waymarks stores', async () => {
    await listThreads()
    await closeDb()
    const db = await openDB(DB_NAME)
    try {
      expect(db.version).toBe(2)
      expect([...db.objectStoreNames].sort()).toEqual(['compass', 'threads', 'waymarks'])
    } finally {
      db.close()
    }
  })

  it('upgrades a Phase 1 (version 1) database without touching its records', async () => {
    await closeDb()
    const old = await openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore('threads', { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
        db.createObjectStore('compass', { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
      },
    })
    await old.put('threads', { schemaVersion: 1, id: 't1', createdAt: 1, updatedAt: 1, waymarkId: null, inwardNote: 'kept', outwardStep: '', reflection: '', locale: 'en' })
    await old.put('compass', { schemaVersion: 1, id: 'c1', createdAt: 1, updatedAt: 1, text: 'kept too', pinned: true, locale: 'en' })
    old.close()

    expect((await listThreads()).map((e) => e.inwardNote)).toEqual(['kept'])
    expect(await getPinnedCompass()).toMatchObject({ id: 'c1', text: 'kept too' })
    expect(await listCards()).toEqual([])
  })
})

describe('thread entries', () => {
  it('adds, lists newest first, updates and removes', async () => {
    const first = await addThread({ inwardNote: '  rushing  ', waymarkId: 'wm-quiet-listening', locale: 'ja' }, 1000)
    const second = await addThread({ outwardStep: 'asked how their week was' }, 2000)
    expect(first).toMatchObject({ schemaVersion: 2, inwardNote: 'rushing', outwardStep: '', reflection: '', waymarkId: 'wm-quiet-listening', locale: 'ja', createdAt: 1000, updatedAt: 1000 })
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

  it('clears every entry but keeps the compass and own cards', async () => {
    await addThread({ inwardNote: 'a' })
    await addCompass({ text: 'Lean toward patience.' })
    await addCard({ inward: 'q', outward: 'g' })
    await clearThreads()
    expect(await listThreads()).toEqual([])
    expect(await listCompass()).toHaveLength(1)
    expect(await listCards()).toHaveLength(1)
  })
})

describe('compass intentions (design §3.2)', () => {
  it('writes, edits and deletes, keeping the words trimmed and short', async () => {
    const item = await addCompass({ text: '  Let patience at home reach outside.  ', locale: 'id' }, 1000)
    expect(item).toMatchObject({ schemaVersion: 2, text: 'Let patience at home reach outside.', pinned: false, locale: 'id', createdAt: 1000, updatedAt: 1000 })
    const edited = await updateCompass(item.id, 'Lean toward listening.', 2000)
    expect(edited).toMatchObject({ text: 'Lean toward listening.', createdAt: 1000, updatedAt: 2000 })
    await expect(addCompass({ text: '   ' })).rejects.toMatchObject({ reason: 'empty' })
    await expect(addCompass({ text: 'x'.repeat(281) })).rejects.toMatchObject({ reason: 'tooLong' })
    await expect(updateCompass(item.id, '')).rejects.toMatchObject({ reason: 'empty' })
    await removeCompass(item.id)
    expect(await listCompass()).toEqual([])
  })

  it('keeps at most one pinned: pinning a new one releases the old one', async () => {
    const a = await addCompass({ text: 'a', pinned: true }, 1)
    const b = await addCompass({ text: 'b' }, 2)
    expect(await pinnedIds()).toEqual([a.id])
    const c = await addCompass({ text: 'c', pinned: true }, 3)
    expect(await pinnedIds()).toEqual([c.id])
    await pinCompass(b.id)
    expect(await pinnedIds()).toEqual([b.id])
    expect((await getPinnedCompass()).text).toBe('b')
    await pinCompass(b.id) // pinning the pinned one changes nothing
    expect(await pinnedIds()).toEqual([b.id])
    await unpinCompass()
    expect(await pinnedIds()).toEqual([])
    expect(await getPinnedCompass()).toBeNull()
  })

  it('pins atomically: many pins at once still leave exactly one', async () => {
    const items = []
    for (let i = 0; i < 6; i++) items.push(await addCompass({ text: `direction ${i}` }, i))
    await Promise.all(items.map((item) => pinCompass(item.id)))
    expect(await pinnedIds()).toHaveLength(1)
  })

  it('changes nothing when asked to pin an intention that is not there', async () => {
    const a = await addCompass({ text: 'a', pinned: true })
    await expect(pinCompass('missing')).rejects.toThrow()
    expect(await pinnedIds()).toEqual([a.id])
  })

  it('does not count pinning as an edit', async () => {
    const a = await addCompass({ text: 'a' }, 1000)
    await pinCompass(a.id)
    expect((await getPinnedCompass()).updatedAt).toBe(1000)
  })

  it('imports, skipping existing ids, and keeps at most one pinned', async () => {
    const first = await importCompass([
      { id: 'c1', createdAt: 1, text: 'one', pinned: true },
      { id: 'c2', createdAt: 2, text: 'two', pinned: true },
      { id: 'c3', createdAt: 3, text: '' },
    ])
    expect(first).toEqual({ added: 2, skipped: 0, invalid: 1 })
    expect(await pinnedIds()).toEqual(['c1'])
    expect(await importCompass([{ id: 'c1', createdAt: 1, text: 'again' }])).toEqual({ added: 0, skipped: 1, invalid: 0 })
  })

  it('normalizes records', () => {
    expect(normalizeCompass({ id: 'c', createdAt: 1, text: ' x ', pinned: 'yes', locale: 'id' })).toEqual({
      schemaVersion: 2, id: 'c', createdAt: 1, updatedAt: 1, text: 'x', pinned: false, locale: 'id',
    })
    expect(normalizeCompass({ id: 'c', createdAt: 1, text: 'x'.repeat(281) })).toBeNull()
  })
})

describe('own cards (design §3.6)', () => {
  it('adds, lists newest first, edits and deletes', async () => {
    const a = await addCard({ inward: ' What did the week ask of me? ', outward: 'A call on Sunday.', mood: 'neighborly', locale: 'ja' }, 1000)
    const b = await addCard({ inward: 'q', outward: 'g', outwardAtHome: 'smaller', mood: 'nonsense' }, 2000)
    expect(a).toMatchObject({ schemaVersion: 2, inward: 'What did the week ask of me?', outward: 'A call on Sunday.', outwardAtHome: '', mood: 'neighborly', locale: 'ja' })
    expect(a.id).toMatch(/^my-/)
    expect(b.mood).toBeNull()
    expect((await listCards()).map((c) => c.id)).toEqual([b.id, a.id])

    const edited = await updateCard(a.id, { inward: 'q2', outward: 'g2', mood: 'service' }, 3000)
    expect(edited).toMatchObject({ id: a.id, inward: 'q2', outward: 'g2', mood: 'service', createdAt: 1000, updatedAt: 3000, locale: 'ja' })
    await removeCard(b.id)
    expect((await listCards()).map((c) => c.id)).toEqual([a.id])
  })

  it('needs both strands, and keeps each short', async () => {
    await expect(addCard({ inward: '', outward: 'g' })).rejects.toMatchObject({ reason: 'emptyInward' })
    await expect(addCard({ inward: 'q', outward: ' ' })).rejects.toMatchObject({ reason: 'emptyOutward' })
    await expect(addCard({ inward: 'q', outward: 'g', outwardAtHome: 'x'.repeat(281) })).rejects.toMatchObject({ reason: 'tooLong', field: 'outwardAtHome' })
  })

  it('imports, skipping existing ids and refusing ids that are not a visitor’s', async () => {
    const result = await importCards([
      { id: 'my-1', createdAt: 1, inward: 'q', outward: 'g' },
      { id: 'my-1', createdAt: 1, inward: 'again', outward: 'g' },
      { id: 'wm-unspoken-thanks', createdAt: 1, inward: 'q', outward: 'g' },
      { id: 'my-2', createdAt: 1, inward: 'q' },
    ])
    expect(result).toEqual({ added: 1, skipped: 1, invalid: 2 })
  })
})
