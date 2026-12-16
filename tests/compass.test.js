// The Compass page, the pinned direction on the Spindle, the rhythm view and
// the visitor's own cards, mounted (design §4.2, §7 Phase 2 exit criteria).
import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '../src/router.js'
import CompassView from '../src/views/CompassView.vue'
import SpindleView from '../src/views/SpindleView.vue'
import LogView from '../src/views/LogView.vue'
import AboutView from '../src/views/AboutView.vue'
import { locale, messages } from '../src/i18n/index.js'
import { addCard, addCompass, addThread, closeDb, deleteDatabase, listCards, listCompass, listThreads } from '../src/services/storage.js'
import { setPasscode } from '../src/services/lock.js'
import { useLogLock } from '../src/composables/useLogLock.js'

const DATA = JSON.parse(readFileSync('public/data/waymarks.json', 'utf8'))

async function mountAt(component, path) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(path)
  await router.isReady()
  const wrapper = mount(component, { global: { plugins: [router] }, attachTo: document.body })
  await settle()
  return { wrapper, router }
}

async function settle() {
  for (let i = 0; i < 6; i++) {
    await flushPromises()
    await new Promise((r) => setTimeout(r, 10))
  }
}

const button = (wrapper, text) => wrapper.findAll('button').find((b) => b.text() === text)

beforeEach(async () => {
  localStorage.clear() // test setup only
  useLogLock().refresh()
  locale.value = 'en'
  await deleteDatabase()
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => structuredClone(DATA) })))
})
afterEach(async () => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
  await closeDb()
})

describe('the Compass page', () => {
  it('writes a direction, pins it, and shows it pinned', async () => {
    const { wrapper } = await mountAt(CompassView, '/compass')
    expect(wrapper.text()).toContain('Nothing is pinned')
    await wrapper.find('.direction-form textarea').setValue('Let patience at home reach outside.')
    expect(wrapper.find('.direction-form input[type="checkbox"]').element.checked).toBe(true)
    await wrapper.find('.direction-form').trigger('submit')
    await settle()
    expect(wrapper.find('.pinned .direction').text()).toBe('Let patience at home reach outside.')
    // A second direction is not pinned unless asked.
    expect(wrapper.find('.direction-form input[type="checkbox"]').element.checked).toBe(false)
    await wrapper.find('.direction-form textarea').setValue('Lean toward listening.')
    await wrapper.find('.direction-form').trigger('submit')
    await settle()
    expect((await listCompass()).filter((c) => c.pinned).map((c) => c.text)).toEqual(['Let patience at home reach outside.'])
  })

  it('moves the pin with one press, keeping only one pinned', async () => {
    await addCompass({ text: 'first', pinned: true }, 1)
    await addCompass({ text: 'second' }, 2)
    const { wrapper } = await mountAt(CompassView, '/compass')
    const second = wrapper.findAll('.item').find((li) => li.text().includes('second'))
    await second.findAll('button').find((b) => b.text() === 'Pin').trigger('click')
    await settle()
    expect((await listCompass()).filter((c) => c.pinned).map((c) => c.text)).toEqual(['second'])
    expect(wrapper.find('.pinned .direction').text()).toBe('second')
    expect(wrapper.findAll('[aria-pressed="true"]')).toHaveLength(1)
  })

  it('asks for a few words', async () => {
    const { wrapper } = await mountAt(CompassView, '/compass')
    await wrapper.find('.direction-form').trigger('submit')
    await settle()
    expect(wrapper.find('[role="alert"]').text()).toBe('Write a few words first.')
  })

  it('says how a compass differs from Ishizue’s stones', async () => {
    const { wrapper } = await mountAt(CompassView, '/compass')
    expect(wrapper.text()).toContain(messages.en.compass.notStone)
  })
})

describe('the rhythm view (design §4.2)', () => {
  const rhythmText = (wrapper) => wrapper.find('.rhythm').text()

  it('says which way the thread leaned, in words only', async () => {
    const now = Date.now()
    for (let i = 0; i < 5; i++) await addThread({ inwardNote: `noticing ${i}` }, now - i * 3_600_000)
    await addThread({ outwardStep: 'helped' }, now - 10 * 3_600_000)
    const { wrapper } = await mountAt(CompassView, '/compass')
    expect(rhythmText(wrapper)).toContain('Lately your thread has leaned inward')
    // No counts, percentages, bars or dates.
    expect(rhythmText(wrapper)).not.toMatch(/\d|%/)
    expect(wrapper.find('.rhythm progress, .rhythm meter, .rhythm time').exists()).toBe(false)
    const svg = wrapper.find('.rhythm svg')
    expect(svg.attributes('aria-hidden')).toBe('true')
    expect(svg.find('text, title').exists()).toBe(false)
  })

  it('has no numbers in any language, whatever the thread', async () => {
    const now = Date.now()
    await addThread({ inwardNote: 'a', outwardStep: 'b' }, now - 1000)
    for (const code of ['en', 'ja', 'id']) {
      locale.value = code
      const { wrapper } = await mountAt(CompassView, '/compass')
      expect(rhythmText(wrapper), code).toContain(messages[code].rhythm.sentences.woven)
      expect(rhythmText(wrapper), code).not.toMatch(/[0-9０-９%％]/)
      wrapper.unmount()
    }
  })

  it('shows nothing of the thread while the Log is locked', async () => {
    await addThread({ inwardNote: 'a private note' })
    await setPasscode('1234', 1000)
    useLogLock().refresh()
    const { wrapper } = await mountAt(CompassView, '/compass')
    expect(rhythmText(wrapper)).toContain('Your thread is locked')
    expect(rhythmText(wrapper)).not.toContain('Lately')
    expect(wrapper.find('.rhythm svg').exists()).toBe(false)
  })
})

describe('the pinned direction on the Spindle', () => {
  it('rests above today’s card, and only when one is pinned', async () => {
    const { wrapper: before } = await mountAt(SpindleView, '/')
    expect(before.find('.compass-note').exists()).toBe(false)
    before.unmount()
    await addCompass({ text: 'Lean toward listening.', pinned: true, locale: 'en' })
    const { wrapper } = await mountAt(SpindleView, '/')
    expect(wrapper.find('.compass-note').text()).toContain('Lean toward listening.')
    const html = wrapper.html()
    expect(html.indexOf('compass-note')).toBeLessThan(html.indexOf('class="card'))
  })
})

describe('own cards (design §3.6)', () => {
  it('are made on the Compass page and join the deck', async () => {
    const { wrapper } = await mountAt(CompassView, '/compass')
    const form = wrapper.findAll('.card-form')[0]
    const [inward, outward] = form.findAll('textarea')
    await inward.setValue('What did the week ask of me?')
    await form.trigger('submit')
    await settle()
    expect(wrapper.find('.card-form [role="alert"]').text()).toBe('Write the outward gesture.')
    await outward.setValue('Call someone on Sunday.')
    await form.find('select').setValue('neighborly')
    await form.trigger('submit')
    await settle()
    expect(await listCards()).toMatchObject([{ inward: 'What did the week ask of me?', outward: 'Call someone on Sunday.', outwardAtHome: '', mood: 'neighborly', locale: 'en' }])
    expect(wrapper.find('.own-card').text()).toContain('Call someone on Sunday.')
  })

  it('show on the Spindle under “Your own”, marked as the visitor’s, without a smaller way unless written', async () => {
    const card = await addCard({ inward: 'What did the week ask of me?', outward: 'Call someone on Sunday.', locale: 'en' })
    const { wrapper } = await mountAt(SpindleView, '/')
    await wrapper.find('input[value="own"]').setValue(true)
    await wrapper.find('input[value="own"]').trigger('change')
    expect(wrapper.find('.inward .words').text()).toBe('What did the week ask of me?')
    expect(wrapper.find('.card').text()).toContain('Your card')
    expect(wrapper.find('.smaller-toggle').exists()).toBe(false)
    expect(wrapper.find('a.primary').attributes('href')).toBe(`/log?waymark=${card.id}`)
  })

  it('“Your own” with no cards points to where they are made', async () => {
    localStorage.setItem('tsumugi:focusMood', JSON.stringify('own'))
    const { wrapper } = await mountAt(SpindleView, '/')
    expect(wrapper.text()).toContain('You have not made a card of your own yet.')
    expect(wrapper.find('a[href="/compass"]').exists()).toBe(true)
  })

  it('link from the Log like any other card', async () => {
    const card = await addCard({ inward: 'What did the week ask of me?', outward: 'Call someone on Sunday.' })
    const { wrapper } = await mountAt(LogView, `/log?waymark=${card.id}`)
    expect(wrapper.find('.linked').text()).toContain('What did the week ask of me?')
    await wrapper.find('.entry-form textarea').setValue('A quiet week.')
    await wrapper.find('.entry-form').trigger('submit')
    await settle()
    expect((await listThreads())[0].waymarkId).toBe(card.id)
    expect(wrapper.find('.entry .question').text()).toBe('What did the week ask of me?')
  })

  it('can be deleted after a confirmation, leaving the thread', async () => {
    const card = await addCard({ inward: 'q', outward: 'g' })
    await addThread({ inwardNote: 'written from it', waymarkId: card.id })
    const { wrapper } = await mountAt(CompassView, '/compass')
    await button(wrapper.find('.own-card'), 'Delete').trigger('click')
    expect(wrapper.find('.own-card').text()).toContain('Entries in your thread written from it stay.')
    await button(wrapper.find('.own-card'), 'Yes, delete').trigger('click')
    await settle()
    expect(await listCards()).toEqual([])
    expect(await listThreads()).toHaveLength(1)
  })
})

describe('the About page (Phase 2 exit criterion)', () => {
  it('explains how the Compass differs from Ishizue’s stones, in every language', async () => {
    for (const code of ['en', 'ja', 'id']) {
      locale.value = code
      const { wrapper } = await mountAt(AboutView, '/about')
      expect(wrapper.text(), code).toContain(messages[code].about.compass)
      expect(messages[code].about.compass, code).toMatch(/Ishizue|礎/)
      wrapper.unmount()
    }
  })
})
