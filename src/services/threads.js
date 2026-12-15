// Thread entries (design §3.1): validation and the derived dimension.
// Pure functions only, so the rules can be tested without a database.

export const MAX_FIELD_LENGTH = 2000
export const TEXT_FIELDS = ['inwardNote', 'outwardStep', 'reflection']
export const LOCALES = ['en', 'ja', 'id']

export class ThreadTextError extends Error {
  constructor(reason, field = null) {
    super(`Thread entry is ${reason}`)
    this.name = 'ThreadTextError'
    this.reason = reason // 'empty' | 'tooLong'
    this.field = field
  }
}

const clean = (value) => (typeof value === 'string' ? value.trim() : '')

/**
 * Trim the three texts and check them: at least one must be filled in, and
 * none may be longer than MAX_FIELD_LENGTH. Returns the cleaned texts, with
 * empty ones as ''.
 */
export function cleanTexts(fields = {}) {
  const out = {}
  for (const name of TEXT_FIELDS) {
    const value = clean(fields[name])
    if (value.length > MAX_FIELD_LENGTH) throw new ThreadTextError('tooLong', name)
    out[name] = value
  }
  if (TEXT_FIELDS.every((name) => out[name] === '')) throw new ThreadTextError('empty')
  return out
}

/**
 * Whether an entry leans inward, outward or holds both strands (design §3.1).
 * Derived from which texts are filled in, never stored, so it cannot
 * disagree with the entry after an edit. The inward strand is the inward
 * note or the reflection; the outward strand is the outward step. So a
 * reflection alone is inward, and a reflection on an outward step is both.
 */
export function dimensionOf(entry) {
  const inward = clean(entry?.inwardNote) !== '' || clean(entry?.reflection) !== ''
  const outward = clean(entry?.outwardStep) !== ''
  if (inward && outward) return 'both'
  return outward ? 'outward' : 'inward'
}

/** Validate and normalize a thread record; returns null when it is not usable. */
export function normalizeThread(raw, schemaVersion = 1) {
  if (raw == null || typeof raw !== 'object') return null
  const { id, createdAt, updatedAt } = raw
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) return null
  if (!Number.isFinite(createdAt) || createdAt < 0) return null
  if (updatedAt != null && !Number.isFinite(updatedAt)) return null
  let texts
  try {
    texts = cleanTexts(raw)
  } catch {
    return null
  }
  const waymarkId = typeof raw.waymarkId === 'string' && raw.waymarkId.length <= 100 ? raw.waymarkId : null
  return {
    schemaVersion,
    id,
    createdAt,
    updatedAt: updatedAt ?? createdAt,
    waymarkId,
    ...texts,
    locale: LOCALES.includes(raw.locale) ? raw.locale : 'en',
  }
}
