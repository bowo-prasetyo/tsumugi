import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { messages } from '../src/i18n/index.js'

const glyphs = JSON.parse(readFileSync('src/assets/fonts/glyphs.json', 'utf8'))
const available = new Set([...glyphs.covered, ...glyphs.missingFromFont])

function strings(node) {
  if (typeof node === 'string') return [node]
  return Object.values(node).flatMap(strings)
}

describe('self-hosted font subset', () => {
  it('covers every character in the UI strings, curated waymarks, avenues and helpline names', () => {
    const { waymarks } = JSON.parse(readFileSync('public/data/waymarks.json', 'utf8'))
    const { avenues } = JSON.parse(readFileSync('public/data/avenues.json', 'utf8'))
    const support = JSON.parse(readFileSync('public/data/support.json', 'utf8'))
    const text = [
      ...strings(messages),
      ...waymarks.flatMap((w) => [w.inward, w.outward, w.outwardAtHome].flatMap((f) => Object.values(f))),
      ...avenues.flatMap((a) => [a.title, a.invitation, a.carry, a.atHome].flatMap((f) => Object.values(f))),
      ...support.flatMap((s) => Object.values(s.name)),
    ].join('')
    const missing = [...new Set(text)].filter((c) => !/\s/.test(c) && !available.has(c))
    expect(missing.join(''), 'Run `npm run fonts` to rebuild the font subset').toBe('')
  })

  it('ships the font license', () => {
    expect(readdirSync('src/assets/fonts')).toContain('OFL.txt')
  })
})
