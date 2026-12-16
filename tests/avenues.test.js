// Community & nature avenues (design §4.3): the data rules and the page.
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { ASSUMED, OBLIGATION, SETTINGS, checkTsugiteFixture, validateAvenues } from '../scripts/validate-data.js'
import { routes } from '../src/router.js'
import AvenuesView from '../src/views/AvenuesView.vue'
import { locale, messages } from '../src/i18n/index.js'

const data = JSON.parse(readFileSync('public/data/avenues.json', 'utf8'))
const valid = () => structuredClone(data)

describe('avenues.json', () => {
  it('is valid, and uses every setting', () => {
    expect(validateAvenues(data)).toEqual([])
    expect(new Set(data.avenues.map((a) => a.setting))).toEqual(new Set(SETTINGS))
  })

  it('has an at-home or online form for every avenue, in every language', () => {
    for (const a of data.avenues) {
      for (const lang of ['en', 'ja', 'id']) expect(a.atHome?.[lang]?.trim(), `${a.id} ${lang}`).toBeTruthy()
    }
    const broken = valid()
    delete broken.avenues[0].atHome.ja
    expect(validateAvenues(broken).join('\n')).toMatch(/atHome\.ja is required/)
  })

  it('follows the rules for outward words (design §4.1)', () => {
    for (const a of data.avenues) {
      for (const field of ['invitation', 'atHome']) {
        expect(a[field].en, `${a.id} ${field}`).not.toMatch(OBLIGATION)
        expect(a[field].en, `${a.id} ${field}`).not.toMatch(ASSUMED)
      }
    }
    const broken = valid()
    broken.avenues[0].invitation.en = 'You must buy a ticket and bring your family.'
    const errors = validateAvenues(broken).join('\n')
    expect(errors).toMatch(/obligation/)
    expect(errors).toMatch(/assumes/)
    expect(errors).toMatch(/spending money/)
  })

  it('refuses unknown settings, fields, ids and links', () => {
    const broken = valid()
    broken.avenues[0].setting = 'online-only'
    broken.avenues[1].url = 'https://example.org'
    broken.avenues[2].id = 'cleanup'
    const errors = validateAvenues(broken).join('\n')
    expect(errors).toMatch(/setting must be one of/)
    expect(errors).toMatch(/"url" is not allowed/)
    expect(errors).toMatch(/must start with "av-"/)
  })

  it('names no organisation, place or date, so it stays timeless', () => {
    const english = data.avenues.flatMap((a) => [a.title.en, a.invitation.en, a.carry.en, a.atHome.en]).join(' ')
    expect(english).not.toMatch(/https?:|www\.|\.org|\.com|\b(19|20)\d\d\b|\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/)
  })
})

describe('the example file shared with Tsugite', () => {
  const local = readFileSync('tests/fixtures/tsumugi-for-tsugite.json', 'utf8')

  it('is checked byte for byte against Tsugite’s copy', async () => {
    const ok = vi.fn(async () => ({ ok: true, text: async () => local }))
    expect(await checkTsugiteFixture(local, ok)).toEqual([])
    const changed = vi.fn(async () => ({ ok: true, text: async () => local.replace('"en"', '"ja"') }))
    expect((await checkTsugiteFixture(local, changed)).join('')).toMatch(/differs from Tsugite/)
    expect(changed.mock.calls[0][0]).toBe('https://raw.githubusercontent.com/bowo-prasetyo/tsugite/main/tests/fixtures/tsumugi-for-tsugite.json')
  })
})

describe('the Avenues page', () => {
  beforeEach(() => {
    locale.value = 'en'
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => structuredClone(data) })))
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  async function mountPage() {
    const router = createRouter({ history: createMemoryHistory(), routes })
    router.push('/avenues')
    await router.isReady()
    const wrapper = mount(AvenuesView, { global: { plugins: [router] }, attachTo: document.body })
    for (let i = 0; i < 4; i++) await flushPromises()
    return wrapper
  }

  it('shows every avenue, grouped, with its question and its way from home', async () => {
    const wrapper = await mountPage()
    expect(wrapper.findAll('.avenue')).toHaveLength(data.avenues.length)
    expect(wrapper.findAll('h2').map((h) => h.text())).toEqual(SETTINGS.map((s) => messages.en.avenues.settings[s]))
    const first = wrapper.find('.avenue')
    expect(first.find('.carry').text()).toContain(data.avenues.find((a) => a.setting === 'nearby').carry.en)
    expect(first.find('.at-home').text()).toContain('From home or online')
    expect(wrapper.text()).toContain(messages.en.avenues.safety)
  })

  it('has nothing to tick, sign up for or follow out', async () => {
    const wrapper = await mountPage()
    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.findAll('a').every((a) => !/^https?:/.test(a.attributes('href')))).toBe(true)
  })

  it('shows the avenues in the visitor’s language', async () => {
    locale.value = 'ja'
    const wrapper = await mountPage()
    const title = wrapper.find('.avenue h3')
    expect(title.attributes('lang')).toBe('ja')
    expect(data.avenues.some((a) => a.title.ja === title.text())).toBe(true)
  })

  it('says so when the guide cannot load', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 503 })))
    const wrapper = await mountPage()
    expect(wrapper.text()).toContain('could not be loaded')
  })
})
