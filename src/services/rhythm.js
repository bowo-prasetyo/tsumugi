// The gentle rhythm view (design §4.2): which way the thread has leaned
// lately, as words and a woven-line picture, never as numbers. Pure
// functions only, so "no counts, no dates" can be tested.
import { dimensionOf } from './threads.js'

/** "Lately" means the last six weeks, and at most the twelve newest entries. */
export const RHYTHM_DAYS = 42
export const RHYTHM_ENTRIES = 12

/** The dimensions of recent entries, oldest first. */
export function recentDimensions(threads, now = Date.now()) {
  const since = now - RHYTHM_DAYS * 86_400_000
  return [...threads]
    .filter((entry) => entry.createdAt >= since && entry.createdAt <= now)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, RHYTHM_ENTRIES)
    .reverse()
    .map(dimensionOf)
}

/**
 * One word for the thread's recent rhythm, which the interface turns into a
 * sentence:
 *   'none'        nothing written yet
 *   'quiet'       nothing written lately
 *   'woven'       entries holding both strands are the most common
 *   'inward'      clearly more inward than outward
 *   'outward'     clearly more outward than inward
 *   'alternating' moving between the two
 * No result is better than another (§4.2: leaning is never wrong).
 */
export function rhythmOf(threads, now = Date.now()) {
  if (!threads.length) return 'none'
  const dims = recentDimensions(threads, now)
  if (!dims.length) return 'quiet'
  const tally = { inward: 0, outward: 0, both: 0 }
  for (const dim of dims) tally[dim]++
  const { inward, outward, both } = tally
  if (both >= inward && both >= outward) return 'woven'
  if (inward > outward && inward >= 2 * outward) return 'inward'
  if (outward > inward && outward >= 2 * inward) return 'outward'
  return 'alternating'
}

/** Turns of the twist per section: tight where both strands met, loose where one led. */
const TURNS = { both: 2, inward: 0.75, outward: 0.75, rest: 0.5 }

/**
 * Two strands drawn as one twisted line (design §4.2): an SVG path for each.
 * The line always has the same number of sections, whatever the number of
 * entries, so the picture cannot be counted. Each section takes the entry
 * nearest its place in the recent thread, oldest on the left.
 */
export function weave(dims, { width = 320, height = 48, sections = 8, steps = 16 } = {}) {
  const mid = height / 2
  const amp = height / 2 - 4
  const sectionWidth = width / sections
  const round = (n) => Math.round(n * 10) / 10
  let phase = 0
  const inward = []
  const outward = []
  for (let s = 0; s < sections; s++) {
    const dim = dims.length ? dims[Math.floor((s * dims.length) / sections)] : 'rest'
    const step = (TURNS[dim] * 2 * Math.PI) / steps
    for (let i = s === 0 ? 0 : 1; i <= steps; i++) {
      const x = round(s * sectionWidth + (i * sectionWidth) / steps)
      const p = phase + i * step
      inward.push(`${x},${round(mid + amp * Math.sin(p))}`)
      outward.push(`${x},${round(mid - amp * Math.sin(p))}`)
    }
    phase += steps * step
  }
  return { inward: `M${inward.join(' L')}`, outward: `M${outward.join(' L')}` }
}
