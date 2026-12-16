import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { filterByMood, findWaymark, localDay, pickWaymark, strand } from '../src/services/waymarks.js'
import { toDeckCard } from '../src/services/cards.js'

const { waymarks } = JSON.parse(readFileSync('public/data/waymarks.json', 'utf8'))

describe('choosing a waymark (design §4.1)', () => {
  it('shows the same card all day, and another on another day', () => {
    const a = pickWaymark(waymarks, { day: '2026-12-15' })
    expect(pickWaymark(waymarks, { day: '2026-12-15' })).toBe(a)
    const days = ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']
    expect(days.some((day) => pickWaymark(waymarks, { day }) !== a)).toBe(true)
  })

  it('steps through every card in the tone when drawing another', () => {
    const deck = filterByMood(waymarks, 'service')
    const seen = new Set(deck.map((_, turn) => pickWaymark(waymarks, { day: '2026-12-15', mood: 'service', turn }).id))
    expect(seen.size).toBe(deck.length)
    for (const id of seen) expect(findWaymark(waymarks, id).mood).toBe('service')
  })

  it('has nothing to show for an empty deck', () => {
    expect(pickWaymark([], {})).toBeNull()
    expect(pickWaymark(waymarks, { mood: 'unknown' })).toBeNull()
  })

  it('uses the visitor’s local date', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
  })
})

describe('the visitor’s own cards in the deck (design §3.6)', () => {
  const own = toDeckCard({ id: 'my-1', mood: null, inward: '今週は何を求めていた？', outward: '日曜に電話する。', outwardAtHome: '', locale: 'ja' })

  it('takes the deck’s shape, marked as the visitor’s, in the language it was written in', () => {
    expect(own).toEqual({ id: 'my-1', mood: null, own: true, lang: 'ja', inward: '今週は何を求めていた？', outward: '日曜に電話する。', outwardAtHome: null })
    expect(strand(own, 'inward', 'en')).toEqual({ text: '今週は何を求めていた？', lang: 'ja' })
    expect(strand(waymarks[0], 'inward', 'id')).toEqual({ text: waymarks[0].inward.id, lang: 'id' })
  })

  it('joins “Any”, its own tone, and “Your own”', () => {
    const toned = { ...own, id: 'my-2', mood: 'service' }
    const deck = [...waymarks, own, toned]
    expect(filterByMood(deck, 'all')).toHaveLength(waymarks.length + 2)
    expect(filterByMood(deck, 'own').map((w) => w.id)).toEqual(['my-1', 'my-2'])
    expect(filterByMood(deck, 'service')).toContain(toned)
    expect(filterByMood(deck, 'service')).not.toContain(own)
    expect(pickWaymark(deck, { mood: 'own', day: '2026-12-15' }).own).toBe(true)
    expect(findWaymark(deck, 'my-2')).toBe(toned)
  })
})
