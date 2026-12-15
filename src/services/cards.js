// The visitor's own cards (design §3.6, §4.2): their own paired prompts, kept
// alongside the curated deck. Same shape as a curated waymark (§3.4), except
// that the words are in one language, the one the visitor wrote them in, the
// tone may be left open, and the smaller, at-home way is optional.
// Pure functions only, so the rules can be tested without a database.
import { MOODS } from './settings.js'
import { LOCALES } from './threads.js'

export const MAX_CARD_LENGTH = 280
export const CARD_FIELDS = ['inward', 'outward', 'outwardAtHome']
/** Every id of a visitor's card starts with this, so it never meets a curated id ("wm-…"). */
export const CARD_PREFIX = 'my-'

export class CardTextError extends Error {
  constructor(reason, field = null) {
    super(`Card is ${reason}`)
    this.name = 'CardTextError'
    this.reason = reason // 'emptyInward' | 'emptyOutward' | 'tooLong'
    this.field = field
  }
}

const clean = (value) => (typeof value === 'string' ? value.trim() : '')

/**
 * Trim and check a card's words and tone. A card is a pair, so both the
 * inward question and the outward gesture are needed; the smaller way may
 * be left empty. Returns { mood, inward, outward, outwardAtHome }.
 */
export function cleanCard(fields = {}) {
  const out = {}
  for (const name of CARD_FIELDS) {
    const value = clean(fields[name])
    if (value.length > MAX_CARD_LENGTH) throw new CardTextError('tooLong', name)
    out[name] = value
  }
  if (out.inward === '') throw new CardTextError('emptyInward', 'inward')
  if (out.outward === '') throw new CardTextError('emptyOutward', 'outward')
  return { mood: MOODS.includes(fields.mood) ? fields.mood : null, ...out }
}

/** Validate and normalize a stored or imported card; returns null when it is not usable. */
export function normalizeCard(raw, schemaVersion) {
  if (raw == null || typeof raw !== 'object') return null
  const { id, createdAt, updatedAt } = raw
  if (typeof id !== 'string' || !id.startsWith(CARD_PREFIX) || id.length > 100) return null
  if (!Number.isFinite(createdAt) || createdAt < 0) return null
  if (updatedAt != null && !Number.isFinite(updatedAt)) return null
  let words
  try {
    words = cleanCard(raw)
  } catch {
    return null
  }
  return {
    schemaVersion,
    id,
    createdAt,
    updatedAt: updatedAt ?? createdAt,
    ...words,
    locale: LOCALES.includes(raw.locale) ? raw.locale : 'en',
  }
}

/**
 * A stored card in the deck's shape, so the Spindle, the card and the Log
 * treat it like any other. Its words are plain strings in `lang`.
 */
export function toDeckCard(card) {
  return {
    id: card.id,
    mood: card.mood,
    own: true,
    lang: card.locale,
    inward: card.inward,
    outward: card.outward,
    outwardAtHome: card.outwardAtHome || null,
  }
}
