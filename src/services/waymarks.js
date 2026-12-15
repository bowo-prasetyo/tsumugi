// The curated deck of paired waymarks (design §3.4, §4.1): an inward question,
// an outward gesture, and a smaller, at-home form of that gesture.
import { loadData } from './data.js'
import { MOODS } from './settings.js'

export { MOODS }

export async function loadWaymarks(fetcher) {
  const data = await loadData('waymarks.json', fetcher)
  return Array.isArray(data?.waymarks) ? data.waymarks : []
}

/** Waymarks of one mood, or all of them for 'all'. */
export function filterByMood(waymarks, mood = 'all') {
  return mood === 'all' ? waymarks : waymarks.filter((w) => w.mood === mood)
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
