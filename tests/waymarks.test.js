import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { filterByMood, findWaymark, localDay, pickWaymark } from '../src/services/waymarks.js'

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
