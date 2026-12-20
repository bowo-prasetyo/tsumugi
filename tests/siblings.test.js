// Links to the sibling apps (design §2.4, §2.5): on the About page, in the
// visitor's language where the sibling has a page for it.
import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '../src/router.js'
import AboutView from '../src/views/AboutView.vue'
import { instrumentsUrl, siblingUrl } from '../src/services/siblings.js'
import { locale } from '../src/i18n/index.js'

async function mountAbout() {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push('/about')
  await router.isReady()
  const wrapper = mount(AboutView, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

afterEach(() => {
  locale.value = 'en'
})

describe('sibling links', () => {
  it('point to each app on the shared site, in a language page where there is one', () => {
    expect(siblingUrl('engawa')).toBe('https://bowo-prasetyo.github.io/engawa/')
    expect(siblingUrl('engawa', 'ja')).toBe('https://bowo-prasetyo.github.io/engawa/ja/')
    expect(siblingUrl('tsugite', 'id')).toBe('https://bowo-prasetyo.github.io/tsugite/id/')
    expect(siblingUrl('tsugite', 'fr')).toBe('https://bowo-prasetyo.github.io/tsugite/')
    expect(siblingUrl('ishizue', 'ja')).toBe('https://bowo-prasetyo.github.io/ishizue/ja/')
    expect(siblingUrl('tsumugi', 'id')).toBe('https://bowo-prasetyo.github.io/tsumugi/id/')
    expect(siblingUrl('shikii', 'ja')).toBe('https://bowo-prasetyo.github.io/shikii/ja/')
    expect(siblingUrl('shikii', 'en')).toBe('https://bowo-prasetyo.github.io/shikii/')
  })

  it.each([
    ['en', ''],
    ['ja', 'ja/'],
    ['id', 'id/'],
  ])('About names all four siblings with a link each (%s)', async (lang, page) => {
    locale.value = lang
    const w = await mountAbout()
    const links = w.findAll('.siblings a')
    expect(links.map((a) => a.attributes('href'))).toEqual([
      `https://bowo-prasetyo.github.io/engawa/${page}`,
      `https://bowo-prasetyo.github.io/tsugite/${page}`,
      `https://bowo-prasetyo.github.io/ishizue/${page}`,
      `https://bowo-prasetyo.github.io/shikii/${page}`,
    ])
    // Plain navigation: nothing opens a new window or reaches into the page.
    for (const a of links) expect(a.attributes('target')).toBeUndefined()
    expect(w.text()).toContain(lang === 'ja' ? '縁側' : 'Engawa')
    expect(w.text()).toContain('敷居')
  })

  it('link to Instruments in the visitor language, with no parameters', () => {
    expect(instrumentsUrl()).toBe('https://bowo-prasetyo.github.io/projects/')
    expect(instrumentsUrl('en')).toBe('https://bowo-prasetyo.github.io/projects/')
    expect(instrumentsUrl('id')).toBe('https://bowo-prasetyo.github.io/projects/id/')
    expect(instrumentsUrl('ja')).toBe('https://bowo-prasetyo.github.io/projects/ja/')
    expect(instrumentsUrl('fr')).toBe('https://bowo-prasetyo.github.io/projects/')
  })
})
