// The gentle rhythm view (design §4.2): words, not numbers.
import { describe, expect, it } from 'vitest'
import { RHYTHM_DAYS, RHYTHM_ENTRIES, recentDimensions, rhythmOf, weave } from '../src/services/rhythm.js'
import { messages } from '../src/i18n/index.js'

const NOW = Date.UTC(2026, 11, 15, 12)
const DAY = 86_400_000
const IN = { inwardNote: 'noticed' }
const OUT = { outwardStep: 'helped' }
const BOTH = { inwardNote: 'noticed', outwardStep: 'helped' }
/** Entries written one a day, oldest first, ending yesterday. */
const thread = (...kinds) => kinds.map((kind, i) => ({ id: `t${i}`, createdAt: NOW - (kinds.length - i) * DAY, ...kind }))

describe('rhythmOf', () => {
  it('has a word for a thread not yet begun, and one for a resting thread', () => {
    expect(rhythmOf([], NOW)).toBe('none')
    expect(rhythmOf([{ id: 'old', createdAt: NOW - (RHYTHM_DAYS + 1) * DAY, ...IN }], NOW)).toBe('quiet')
  })

  it('names the lean, whichever way it goes', () => {
    expect(rhythmOf(thread(IN), NOW)).toBe('inward')
    expect(rhythmOf(thread(IN, IN, OUT), NOW)).toBe('inward')
    expect(rhythmOf(thread(OUT), NOW)).toBe('outward')
    expect(rhythmOf(thread(OUT, IN, OUT, OUT), NOW)).toBe('outward')
    expect(rhythmOf(thread(BOTH), NOW)).toBe('woven')
    expect(rhythmOf(thread(BOTH, IN, BOTH, OUT), NOW)).toBe('woven')
    expect(rhythmOf(thread(IN, OUT), NOW)).toBe('alternating')
    expect(rhythmOf(thread(IN, OUT, IN, OUT, IN), NOW)).toBe('alternating')
  })

  it('counts a reflection alone as inward, as dimensionOf does', () => {
    expect(rhythmOf(thread({ reflection: 'slowing helped' }), NOW)).toBe('inward')
  })

  it('looks only at the newest entries', () => {
    const old = thread(...Array(RHYTHM_ENTRIES).fill(OUT))
    const recent = Array.from({ length: RHYTHM_ENTRIES }, (_, i) => ({ id: `n${i}`, createdAt: NOW - i * 60_000, ...IN }))
    expect(rhythmOf([...old, ...recent], NOW)).toBe('inward')
    expect(recentDimensions([...old, ...recent], NOW)).toHaveLength(RHYTHM_ENTRIES)
  })
})

describe('the rhythm in words', () => {
  it('has a sentence for every rhythm in every language, with no numbers', () => {
    for (const [code, dict] of Object.entries(messages)) {
      for (const word of ['none', 'quiet', 'inward', 'outward', 'woven', 'alternating']) {
        const sentence = dict.rhythm.sentences[word]
        expect(sentence, `${code}:${word}`).toBeTruthy()
        expect(sentence, `${code}:${word}`).not.toMatch(/[0-9０-９%％{]|一回|二回|回目|kali/)
      }
    }
  })

  it('never suggests correcting the balance (English)', () => {
    const text = Object.values(messages.en.rhythm.sentences).join(' ') + ' ' + messages.en.rhythm.note
    expect(text).not.toMatch(/\b(should|try to|more|less|balance|too (much|little)|again)\b/i)
  })
})

describe('the woven line', () => {
  const sections = (d) => d.split(' L').length

  it('always has the same number of points, however many entries there are', () => {
    const lengths = [[], ['inward'], ['both', 'inward'], Array(12).fill('outward')].map((dims) => sections(weave(dims).inward))
    expect(new Set(lengths).size).toBe(1)
  })

  it('twists tighter where both strands met', () => {
    const crossings = (dims) => {
      const { inward, outward } = weave(dims)
      const ys = (d) => d.slice(1).split(' L').map((p) => Number(p.split(',')[1]))
      const a = ys(inward)
      const b = ys(outward)
      let n = 0
      for (let i = 1; i < a.length; i++) if (Math.sign(a[i] - b[i]) !== Math.sign(a[i - 1] - b[i - 1])) n++
      return n
    }
    expect(crossings(['both'])).toBeGreaterThan(crossings(['inward']))
    expect(crossings(['inward'])).toBe(crossings(['outward']))
  })

  it('stays inside its box', () => {
    for (const d of Object.values(weave(['both', 'inward', 'outward']))) {
      for (const point of d.slice(1).split(' L')) {
        const [x, y] = point.split(',').map(Number)
        expect(x).toBeGreaterThanOrEqual(0)
        expect(x).toBeLessThanOrEqual(320)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThanOrEqual(48)
      }
    }
  })
})
