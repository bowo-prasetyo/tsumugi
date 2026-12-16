// The Tsumugi mark (docs/BRAND.md §2), as numbers. Every drawing of the mark
// is made from this file: BrandMark.vue draws it in the app header, and
// scripts/build-brand.js writes the SVG sources from it (tests/brand.test.js
// checks that they are up to date).
//
// An itomaki (糸巻き), a thread reel, seen from the side. Two flanges hold the
// wound thread; the thread is wound in alternating wraps of the two strands,
// inward (ink) and outward (murasaki); its loose end runs out past the reel's
// edge to the right. Straight edges only, no circles, no crossings.

// The palette (docs/BRAND.md §3). tests/brand.test.js checks that
// src/styles/sanctuary.css and the manifest use the same values.
export const PALETTE = {
  washi: '#f7f4eb',
  kinari: '#ece6d6',
  sumi: '#1a1b1e',
  murasaki: '#634b7f',
  fuji: '#c3b0db',
  kokiMurasaki: '#362545',
  usuMurasaki: '#cfc4d8', // muted text on Koki-murasaki (social card)
  bengara: '#8a3324',
}

// Sutherland–Hodgman: clip a convex polygon to an axis-aligned rectangle.
function clip(points, [x0, y0, x1, y1]) {
  const edges = [
    [(p) => p[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]],
    [(p) => p[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]],
  ]
  let out = points
  for (const [inside, cross] of edges) {
    const input = out
    out = []
    input.forEach((cur, i) => {
      const prev = input[(i + input.length - 1) % input.length]
      if (inside(cur)) {
        if (!inside(prev)) out.push(cross(prev, cur))
        out.push(cur)
      } else if (inside(prev)) out.push(cross(prev, cur))
    })
  }
  return out
}

const num = (n) => String(Math.round(n * 100) / 100)
const pathOf = (points) =>
  'M' +
  points
    .map(([x, y]) => `${num(x)} ${num(y)}`)
    .filter((p, i, all) => p !== all[(i + all.length - 1) % all.length])
    .join('L') +
  'Z'

// The full mark, for 24 px and up.
export const FULL = {
  flange: { x: 8, w: 38, h: 6, top: 6, bottom: 52, r: 2 },
  wound: { x0: 13, x1: 41, y0: 14, y1: 50 }, // 2-unit gap (ma) under and over the flanges
  wrap: { thickness: 7, gap: 2, rise: 10 }, // each wrap rises 10 units across the reel
  end: { y: 43.5, x1: 58, width: 3 }, // the loose end
}

// The small-size mark, for 16 to 23 px: wider flanges, three wraps, thicker
// end, bigger gaps, so the twist still reads as two colours.
export const SMALL = {
  flange: { x: 6, w: 42, h: 8, top: 4, bottom: 52, r: 2.5 },
  wound: { x0: 12, x1: 42, y0: 15, y1: 49 },
  wrap: { thickness: 9, gap: 3, rise: 10 },
  end: { y: 43.5, x1: 58, width: 5 },
}

// The shapes of the mark: [{ part, d }] with part 'reel' | 'inward' | 'outward' | 'end'.
// Wraps are counted up from the bottom; the lowest is the outward strand, the
// wrap the loose end unwinds from.
export function shapes(g = FULL) {
  const { flange, wound, wrap, end } = g
  const list = [
    { part: 'reel', rect: { x: flange.x, y: flange.top, width: flange.w, height: flange.h, rx: flange.r } },
    { part: 'reel', rect: { x: flange.x, y: flange.bottom, width: flange.w, height: flange.h, rx: flange.r } },
  ]
  const box = [wound.x0, wound.y0, wound.x1, wound.y1]
  for (let j = 0; ; j++) {
    const yl = wound.y1 - j * (wrap.thickness + wrap.gap) // the wrap's top edge at the left
    const band = [
      [wound.x0, yl],
      [wound.x1, yl - wrap.rise],
      [wound.x1, yl - wrap.rise + wrap.thickness],
      [wound.x0, yl + wrap.thickness],
    ]
    if (yl + wrap.thickness <= wound.y0) break
    const visible = clip(band, box)
    if (visible.length >= 3) list.push({ part: j % 2 ? 'inward' : 'outward', d: pathOf(visible) })
  }
  list.push({ part: 'end', line: { x0: wound.x1, x1: end.x1, y: end.y, width: end.width } })
  return list
}

// SVG markup for the mark in the given colours.
export function markup(colours, g = FULL) {
  return shapes(g)
    .map((s) => {
      const fill = s.part === 'reel' || s.part === 'inward' ? colours.ink : colours.murasaki
      if (s.rect) {
        const { x, y, width, height, rx } = s.rect
        return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${rx}" fill="${fill}"/>`
      }
      if (s.line) {
        const { x0, x1, y, width } = s.line
        return `<path d="M${x0} ${y}H${x1}" stroke="${fill}" stroke-width="${width}" stroke-linecap="round"/>`
      }
      return `<path d="${s.d}" fill="${fill}"/>`
    })
    .join('')
}
