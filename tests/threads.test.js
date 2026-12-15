import { describe, expect, it } from 'vitest'
import { MAX_FIELD_LENGTH, ThreadTextError, cleanTexts, dimensionOf, normalizeThread } from '../src/services/threads.js'

describe('dimensionOf (design §3.1)', () => {
  it.each([
    [{ inwardNote: 'noticed' }, 'inward'],
    [{ reflection: 'thought about it' }, 'inward'],
    [{ inwardNote: 'noticed', reflection: 'and' }, 'inward'],
    [{ outwardStep: 'helped' }, 'outward'],
    [{ inwardNote: 'noticed', outwardStep: 'helped' }, 'both'],
    [{ outwardStep: 'helped', reflection: 'it felt right' }, 'both'],
    [{ inwardNote: 'a', outwardStep: 'b', reflection: 'c' }, 'both'],
    [{ inwardNote: '   ', outwardStep: 'helped' }, 'outward'],
  ])('%j is %s', (entry, dimension) => {
    expect(dimensionOf(entry)).toBe(dimension)
  })

  it('follows an edit, because it is never stored', () => {
    const entry = { inwardNote: 'noticed', outwardStep: 'helped' }
    expect(dimensionOf(entry)).toBe('both')
    entry.outwardStep = ''
    expect(dimensionOf(entry)).toBe('inward')
  })
})

describe('entry texts', () => {
  it('trims, and needs at least one of the three', () => {
    expect(cleanTexts({ inwardNote: '  a  ' })).toEqual({ inwardNote: 'a', outwardStep: '', reflection: '' })
    expect(() => cleanTexts({ inwardNote: ' ', outwardStep: '' })).toThrow(expect.objectContaining({ reason: 'empty' }))
    expect(() => cleanTexts({})).toThrow(ThreadTextError)
  })

  it('caps each part', () => {
    expect(() => cleanTexts({ reflection: 'x'.repeat(MAX_FIELD_LENGTH + 1) })).toThrow(
      expect.objectContaining({ reason: 'tooLong', field: 'reflection' }),
    )
    expect(cleanTexts({ reflection: 'x'.repeat(MAX_FIELD_LENGTH) }).reflection).toHaveLength(MAX_FIELD_LENGTH)
  })

  it('normalizes records and drops unknown fields, including a stored dimension', () => {
    expect(
      normalizeThread({ id: 'a', createdAt: 5, inwardNote: ' hi ', dimension: 'outward', locale: 'fr', waymarkId: 7, extra: 1 }),
    ).toEqual({ schemaVersion: 1, id: 'a', createdAt: 5, updatedAt: 5, waymarkId: null, inwardNote: 'hi', outwardStep: '', reflection: '', locale: 'en' })
    expect(normalizeThread({ id: 'a', createdAt: 5 })).toBeNull()
    expect(normalizeThread({ id: '', createdAt: 5, reflection: 'x' })).toBeNull()
    expect(normalizeThread({ id: 'a', createdAt: 'today', reflection: 'x' })).toBeNull()
    expect(normalizeThread(null)).toBeNull()
  })
})
