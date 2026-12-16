// The file Tsumugi gives Tsugite (design §4.3, docs/TSUGITE_CONTRACT.md).
// Tsugite keeps the same example file in tests/fixtures and reads it in its
// own tsumugi-bridge test; `npm run validate:upstream` checks that the two
// copies are byte-identical. If this shape changes, change both repositories.
import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  MAX_FRAGMENT_LENGTH, MAX_THREAD_ID_LENGTH, STRAND_FIELDS, TSUGITE_KIND, TSUGITE_SCHEMA_VERSION,
  defaultStrand, parseBackup, strandStates, threadToFragment, toTsugiteFragments, tsugiteFileName,
} from '../src/services/exporter.js'
import { normalizeThread } from '../src/services/threads.js'

const exampleText = readFileSync('tests/fixtures/tsumugi-for-tsugite.json', 'utf8')
const example = JSON.parse(exampleText)

// Thread entries as Tsumugi stores them, matching the example file. Each has
// other texts too, which must not travel.
const others = { inward: 'Private inward words.', outward: 'Private outward words.', reflection: 'Private reflection.' }
const choices = example.fragments.map((f) => {
  const texts = Object.fromEntries(Object.entries(STRAND_FIELDS).map(([strand, field]) => [field, strand === f.source.strand ? f.text : others[strand]]))
  const entry = normalizeThread({ id: f.source.threadId, createdAt: f.createdAt, updatedAt: f.createdAt + 5000, waymarkId: 'wm-quiet-listening', locale: f.locale, ...texts }, 2)
  return { entry, strand: f.source.strand }
})

// Tsugite's limits on what it reads (its src/services/storage.js, tsumugiBridge.js).
const TSUGITE = { maxId: 100, maxText: 6000, maxLocale: 10, maxSourceType: 40 }

describe('Tsugite contract', () => {
  it('writes exactly the example file for the same entries and choices', () => {
    // In any order: the file is always newest first.
    const file = toTsugiteFragments([...choices].reverse(), example.exportedAt)
    expect(JSON.parse(file)).toEqual(example)
    // Same keys in the same order, too.
    expect(JSON.stringify(JSON.parse(file))).toBe(JSON.stringify(example))
  })

  it('has the agreed envelope', () => {
    const file = JSON.parse(toTsugiteFragments(choices))
    expect(Object.keys(file).sort()).toEqual(['app', 'exportedAt', 'fragments', 'kind', 'schemaVersion'])
    expect(file.app).toBe('tsumugi')
    expect(TSUGITE_KIND).toBe('tsugite-fragments')
    expect(file.kind).toBe(TSUGITE_KIND)
    expect(TSUGITE_SCHEMA_VERSION).toBe(1)
    expect(file.schemaVersion).toBe(1)
    expect(Number.isFinite(file.exportedAt)).toBe(true)
  })

  it('sends only the chosen text, and nothing else about the entry', () => {
    for (const { entry, strand } of choices) {
      const fragment = threadToFragment(entry, strand)
      expect(Object.keys(fragment).sort()).toEqual(['createdAt', 'kind', 'locale', 'source', 'text'])
      expect(Object.keys(fragment.source).sort()).toEqual(['strand', 'threadId', 'type'])
      expect(fragment).toMatchObject({ kind: 'line', source: { type: 'tsumugi', threadId: entry.id, strand } })
      const json = JSON.stringify(fragment)
      for (const word of Object.values(others)) expect(json).not.toContain(word)
      expect(json).not.toContain('wm-quiet-listening')
      expect(json).not.toContain(String(entry.updatedAt))
    }
  })

  it('stays inside what Tsugite reads', () => {
    expect(MAX_FRAGMENT_LENGTH).toBeLessThanOrEqual(TSUGITE.maxText)
    expect('tsumugi'.length).toBeLessThanOrEqual(TSUGITE.maxSourceType)
    expect(`tsumugi-${'x'.repeat(MAX_THREAD_ID_LENGTH)}`.length).toBe(TSUGITE.maxId)
    for (const f of JSON.parse(toTsugiteFragments(choices)).fragments) {
      expect(f.text.trim()).toBe(f.text)
      expect(f.text.length).toBeGreaterThan(0)
      expect(f.text.length).toBeLessThanOrEqual(MAX_FRAGMENT_LENGTH)
      expect(`tsumugi-${f.source.threadId}`.length).toBeLessThanOrEqual(TSUGITE.maxId)
      expect(['en', 'ja', 'id']).toContain(f.locale)
      expect(Number.isFinite(f.createdAt) && f.createdAt >= 0).toBe(true)
    }
  })

  it('gives entries ids short enough for Tsugite', async () => {
    const { addThread, closeDb, deleteDatabase } = await import('../src/services/storage.js')
    const entry = await addThread({ reflection: 'Steady.' })
    expect(entry.id.length).toBeLessThanOrEqual(MAX_THREAD_ID_LENGTH)
    await closeDb()
    await deleteDatabase()
  })

  it('names the file so it is not mistaken for a backup, and refuses it as one', () => {
    expect(tsugiteFileName(new Date(2026, 11, 15))).toBe('tsumugi-for-tsugite-2026-12-15.json')
    expect(() => parseBackup(exampleText)).toThrow(expect.objectContaining({ reason: 'fragments' }))
  })
})

describe('choosing what travels (design §4.3)', () => {
  const entry = (fields, id = '0b7e4c2a-1d3f-4a5b-8c6d-7e8f9a0b1c2d') => ({ id, createdAt: 1, locale: 'en', inwardNote: '', outwardStep: '', reflection: '', ...fields })

  it('defaults to the reflection, else the inward note, else the outward step', () => {
    expect(defaultStrand(entry({ inwardNote: 'a', outwardStep: 'b', reflection: 'c' }))).toBe('reflection')
    expect(defaultStrand(entry({ inwardNote: 'a', outwardStep: 'b' }))).toBe('inward')
    expect(defaultStrand(entry({ outwardStep: 'b' }))).toBe('outward')
  })

  it('cannot send a text over 280 characters, and says so', () => {
    const long = 'x'.repeat(281)
    expect(strandStates(entry({ reflection: long, inwardNote: 'short' }))).toEqual({ inward: 'ok', outward: 'empty', reflection: 'tooLong' })
    expect(defaultStrand(entry({ reflection: long, inwardNote: 'short' }))).toBe('inward')
    expect(defaultStrand(entry({ reflection: long }))).toBeNull()
    expect(strandStates(entry({ reflection: 'x'.repeat(280) })).reflection).toBe('ok')
    expect(() => threadToFragment(entry({ reflection: long }), 'reflection')).toThrow()
    expect(() => threadToFragment(entry({ reflection: 'a' }), 'outward')).toThrow()
  })

  it('cannot send anything from an entry whose id is too long for Tsugite', () => {
    expect(defaultStrand(entry({ reflection: 'a' }, 'x'.repeat(93)))).toBeNull()
    expect(defaultStrand(entry({ reflection: 'a' }, 'x'.repeat(92)))).toBe('reflection')
  })

  it('trims the words it sends', () => {
    expect(threadToFragment(entry({ inwardNote: '  noticed  ' }), 'inward').text).toBe('noticed')
  })
})
