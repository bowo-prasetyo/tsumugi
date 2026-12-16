// The brand (docs/BRAND.md): every drawing of the mark comes from
// src/brand/mark.js, and every colour from its PALETTE.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { FULL, SMALL, PALETTE, markup, shapes } from '../src/brand/mark.js'
import BrandMark from '../src/components/BrandMark.vue'

const read = (path) => readFileSync(path, 'utf8')
const day = { ink: PALETTE.sumi, murasaki: PALETTE.murasaki }
const night = { ink: PALETTE.kinari, murasaki: PALETTE.fuji }

describe('the mark', () => {
  it('is a reel, alternating wraps of both strands, and one loose end', () => {
    for (const g of [FULL, SMALL]) {
      const parts = shapes(g).map((s) => s.part)
      expect(parts.filter((p) => p === 'reel')).toHaveLength(2)
      expect(parts.filter((p) => p === 'end')).toHaveLength(1)
      const wraps = parts.filter((p) => p === 'inward' || p === 'outward')
      expect(wraps.length).toBeGreaterThanOrEqual(3)
      wraps.forEach((p, i) => expect(p).toBe(i % 2 ? 'inward' : 'outward'))
      // The loose end unwinds from the lowest wrap, which is the outward strand.
      expect(wraps[0]).toBe('outward')
    }
  })

  it('stays inside the 64-unit grid, with the end running past the reel', () => {
    for (const g of [FULL, SMALL]) {
      const end = shapes(g).find((s) => s.part === 'end').line
      expect(end.x1 + end.width / 2).toBeLessThanOrEqual(64)
      expect(end.x1).toBeGreaterThan(g.flange.x + g.flange.w)
      for (const s of shapes(g).filter((s) => s.d)) {
        for (const n of s.d.match(/-?[\d.]+/g).map(Number)) {
          expect(n).toBeGreaterThanOrEqual(0)
          expect(n).toBeLessThanOrEqual(64)
        }
      }
    }
  })

  it('has no circles or curves anywhere (docs/BRAND.md §1)', () => {
    for (const file of ['public/icon.svg', 'public/favicon.svg', 'docs/brand/mark.svg', 'docs/brand/mark-reversed.svg']) {
      const svg = read(file)
      expect(svg).not.toMatch(/<circle|<ellipse/)
      for (const d of svg.match(/ d="[^"]*"/g)) expect(d).not.toMatch(/[CcSsQqTtAa]/)
    }
  })

  it('is drawn in the header from the same shapes', () => {
    const svg = mount(BrandMark).find('svg')
    expect(svg.findAll('rect')).toHaveLength(2)
    const ds = svg.findAll('path').map((p) => p.attributes('d'))
    for (const s of shapes().filter((s) => s.d)) expect(ds).toContain(s.d)
    expect(svg.findAll('.outward, .end').length).toBe(shapes().filter((s) => s.part === 'outward' || s.part === 'end').length)
  })
})

describe('the generated sources are up to date (npm run brand)', () => {
  it.each([
    ['public/icon.svg', markup(night)],
    ['public/favicon.svg', markup(night, SMALL)],
    ['docs/brand/mark.svg', markup(day)],
    ['docs/brand/mark-reversed.svg', markup(night)],
    ['docs/brand/social-preview.svg', markup(night)],
    ['docs/brand/lockup.svg', markup(day)],
    ['docs/brand/lockup-reversed.svg', markup(night)],
  ])('%s', (file, shapesMarkup) => {
    expect(read(file)).toContain(shapesMarkup)
  })

  it('sets the icon tile in Koki-murasaki', () => {
    expect(read('public/icon.svg')).toContain(`fill="${PALETTE.kokiMurasaki}"`)
    expect(read('public/favicon.svg')).toContain(`fill="${PALETTE.kokiMurasaki}"`)
  })
})

describe('the palette', () => {
  const css = read('src/styles/sanctuary.css')
  const token = (name) => css.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))[1]

  it('matches the theme tokens', () => {
    expect(token('washi')).toBe(PALETTE.washi)
    expect(token('kinari')).toBe(PALETTE.kinari)
    expect(token('sumi')).toBe(PALETTE.sumi)
    expect(token('bengara')).toBe(PALETTE.bengara)
    expect(token('murasaki')).toBe(PALETTE.murasaki)
    expect(token('fuji')).toBe(PALETTE.fuji)
    expect(token('koki-murasaki')).toBe(PALETTE.kokiMurasaki)
  })

  it('gives the installed app a Koki-murasaki title bar', () => {
    expect(read('vite.config.js')).toContain(`theme_color: '${PALETTE.kokiMurasaki}'`)
  })

  // WCAG 2.2 relative luminance and contrast.
  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }

  it.each([
    ['murasaki on washi', PALETTE.murasaki, PALETTE.washi, 4.5],
    ['murasaki on kinari', PALETTE.murasaki, PALETTE.kinari, 4.5],
    ['fuji on sumi', PALETTE.fuji, PALETTE.sumi, 4.5],
    ['fuji on the raised night surface', PALETTE.fuji, '#2d3035', 4.5],
    ['kinari on koki-murasaki', PALETTE.kinari, PALETTE.kokiMurasaki, 7],
    ['fuji on koki-murasaki', PALETTE.fuji, PALETTE.kokiMurasaki, 4.5],
    ['usu-murasaki on koki-murasaki', PALETTE.usuMurasaki, PALETTE.kokiMurasaki, 4.5],
  ])('%s meets its contrast', (_, a, b, min) => {
    expect(contrast(a, b)).toBeGreaterThanOrEqual(min)
  })
})
