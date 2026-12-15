import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { ASSUMED, OBLIGATION, validateSupport, validateWaymarks } from '../scripts/validate-data.js'

const waymarks = JSON.parse(readFileSync('public/data/waymarks.json', 'utf8'))
const support = JSON.parse(readFileSync('public/data/support.json', 'utf8'))
const valid = () => structuredClone(waymarks)

describe('waymarks.json (design §3.4)', () => {
  it('is valid', () => {
    expect(validateWaymarks(waymarks)).toEqual([])
  })

  it('has an at-home form for every waymark, in every language', () => {
    for (const w of waymarks.waymarks) {
      for (const lang of ['en', 'ja', 'id']) expect(w.outwardAtHome?.[lang]?.trim(), `${w.id} ${lang}`).toBeTruthy()
    }
    const data = valid()
    delete data.waymarks[0].outwardAtHome.id
    expect(validateWaymarks(data).join('\n')).toMatch(/outwardAtHome\.id is required/)
  })

  it('refuses obligations and assumed circumstances in outward strands (design §4.1)', () => {
    const data = valid()
    data.waymarks[0].outward.en = 'You should call your mother today.'
    const errors = validateWaymarks(data).join('\n')
    expect(errors).toMatch(/obligation/)
    expect(errors).toMatch(/assumes/)
    expect(OBLIGATION.test('If it feels right, offer someone a cup of tea.')).toBe(false)
    expect(ASSUMED.test('Greet someone you often pass.')).toBe(false)
  })

  it('refuses unknown moods, fields and duplicate ids', () => {
    const data = valid()
    data.waymarks[1].mood = 'heroic'
    data.waymarks[2].points = 10
    data.waymarks[3].id = data.waymarks[4].id
    const errors = validateWaymarks(data).join('\n')
    expect(errors).toMatch(/mood must be one of/)
    expect(errors).toMatch(/"points" is not allowed/)
    expect(errors).toMatch(/duplicate id/)
  })

  it('offers every tone', () => {
    const moods = new Set(waymarks.waymarks.map((w) => w.mood))
    expect([...moods].sort()).toEqual(['neighborly', 'recentering', 'restorative', 'service'])
  })
})

describe('support.json (design §2.3)', () => {
  it('passes the same checks as Engawa’s', () => {
    expect(validateSupport(support).errors).toEqual([])
  })
})
