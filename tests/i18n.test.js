import { afterEach, describe, expect, it } from 'vitest'
import { messages, detectLocale, format, locale, t, applyDocumentLang } from '../src/i18n/index.js'
import { PREFERENCES } from '../src/services/settings.js'

function leaves(node, prefix = '') {
  if (typeof node === 'string') return [{ path: prefix, value: node }]
  if (Array.isArray(node)) return node.flatMap((value, index) => leaves(value, `${prefix}[${index}]`))
  if (node && typeof node === 'object') {
    return Object.entries(node).flatMap(([key, value]) => leaves(value, prefix ? `${prefix}.${key}` : key))
  }
  return [{ path: prefix, value: node }]
}

const originalLocale = locale.value
afterEach(() => {
  locale.value = originalLocale
  applyDocumentLang()
})

describe('i18n', () => {
  it('every language has the same string paths as English', () => {
    const english = leaves(messages.en).map(({ path }) => path).sort()
    for (const [code, dict] of Object.entries(messages)) {
      expect(leaves(dict).map(({ path }) => path).sort(), `language ${code}`).toEqual(english)
    }
  })

  it('every string is non-empty and keeps the English placeholders', () => {
    const placeholders = (value) => (value.match(/\{\w+\}/g) ?? []).sort().join('|')
    const english = new Map(leaves(messages.en).map(({ path, value }) => [path, value]))
    for (const [code, dict] of Object.entries(messages)) {
      for (const { path, value } of leaves(dict)) {
        expect(typeof value, `${code}:${path} must be a string`).toBe('string')
        expect(value.trim(), `${code}:${path} must not be empty`).not.toBe('')
        expect(placeholders(value), `${code}:${path} placeholders`).toBe(placeholders(english.get(path)))
      }
    }
  })

  it('has a label for every preference value the views offer', () => {
    for (const name of PREFERENCES.theme.values) expect(messages.en.settings.themes[name]).toBeTruthy()
    for (const name of PREFERENCES.focusMood.values) expect(messages.en.moods[name]).toBeTruthy()
    for (const name of ['inward', 'outward', 'both']) expect(messages.en.dimensions[name]).toBeTruthy()
  })

  it('keeps health claims out of the interface (design §1.2)', () => {
    const banned = /down-?regulat|vagal|vagus|nervous system|heart rate|cortisol|\bcures?\b|treats? (anxiety|depression)|heals? (you|your)/i
    for (const [code, dict] of Object.entries(messages)) {
      for (const { path, value } of leaves(dict)) expect(value, `${code}:${path}`).not.toMatch(banned)
    }
  })

  it('detects a supported locale from browser preferences', () => {
    expect(detectLocale(['ja-JP', 'en-US'])).toBe('ja')
    expect(detectLocale(['fr-FR', 'id-ID'])).toBe('id')
    expect(detectLocale(['fr-FR'])).toBe('en')
  })

  it('formats placeholders and leaves unknown ones alone', () => {
    expect(format('{n} / {max}', { n: 3, max: 280 })).toBe('3 / 280')
    expect(format('Hello {name}', {})).toBe('Hello {name}')
  })

  it('keeps the document language in step with the chosen locale', () => {
    locale.value = 'ja'
    applyDocumentLang()
    expect(document.documentElement.lang).toBe('ja')
    expect(t('nav.support')).toBe(messages.ja.nav.support)
  })
})

describe('guilt-free copy (design §1.3)', () => {
  it('never counts, scores or nags in English', () => {
    const banned = /\bstreaks?\b|\byour (score|points|progress)\b|\bbadges?\b|\blevel up|you should|\bmust\b|don['’]t forget|you missed/i
    for (const { path, value } of leaves(messages.en)) expect(value, path).not.toMatch(banned)
  })
})
