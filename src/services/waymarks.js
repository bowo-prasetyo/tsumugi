// The deck of paired waymarks (design §3.4, §4.1): an inward question, an
// outward gesture, and a smaller, at-home form of that gesture. The curated
// cards come from waymarks.json; the visitor's own cards (§3.6) from the
// `waymarks` store, and join the deck after the curated ones.
import { loadData, localized } from './data.js'
import { MOODS } from './settings.js'
import { listCards } from './storage.js'
import { toDeckCard } from './cards.js'

export { MOODS }

export async function loadWaymarks(fetcher) {
  const data = await loadData('waymarks.json', fetcher)
  return Array.isArray(data?.waymarks) ? data.waymarks : []
}

/**
 * The whole deck: curated cards, then the visitor's own. If the curated file
 * cannot be loaded, the visitor's own cards are still there; `failed` says so.
 */
export async function loadDeck(fetcher) {
  const [curated, own] = await Promise.allSettled([loadWaymarks(fetcher), listCards()])
  return {
    deck: [...(curated.status === 'fulfilled' ? curated.value : []), ...(own.status === 'fulfilled' ? own.value.map(toDeckCard) : [])],
    failed: curated.status === 'rejected',
  }
}

/** Waymarks of one mood, all of them for 'all', or the visitor's own for 'own'. */
export function filterByMood(waymarks, mood = 'all') {
  if (mood === 'all') return waymarks
  if (mood === 'own') return waymarks.filter((w) => w.own)
  return waymarks.filter((w) => w.mood === mood)
}

/** One strand of a waymark in the visitor's language: { text, lang }. */
export function strand(waymark, field, locale) {
  return localized(waymark?.[field], locale, waymark?.lang)
}

/** The visitor's local date, as YYYY-MM-DD. */
export function localDay(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** A small, stable hash of a string (FNV-1a). */
function hash(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

/**
 * Today's waymark: the same card all day for the same filter, so the Spindle
 * is calm to come back to. `turn` steps through the others when the visitor
 * draws another card. Nothing about this is stored.
 */
export function pickWaymark(waymarks, { day = localDay(), mood = 'all', turn = 0 } = {}) {
  const deck = filterByMood(waymarks, mood)
  if (!deck.length) return null
  const start = hash(`${day}|${mood}`) % deck.length
  return deck[(start + turn) % deck.length]
}

export function findWaymark(waymarks, id) {
  return waymarks.find((w) => w.id === id) ?? null
}
