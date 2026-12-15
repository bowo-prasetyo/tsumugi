// The Spindle and the Thread Log, mounted (design §4.1).
import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '../src/router.js'
import SpindleView from '../src/views/SpindleView.vue'
import LogView from '../src/views/LogView.vue'
import { locale } from '../src/i18n/index.js'
import { addThread, closeDb, deleteDatabase, listThreads } from '../src/services/storage.js'
import { setPasscode } from '../src/services/lock.js'
import { useLogLock } from '../src/composables/useLogLock.js'

const DATA = JSON.parse(readFileSync('public/data/waymarks.json', 'utf8'))

async function mountAt(component, path) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(path)
  await router.isReady()
  const wrapper = mount(component, { global: { plugins: [router] }, attachTo: document.body })
  await vi.waitFor(async () => {
    await flushPromises()
  })
  return { wrapper, router }
}

const settle = async () => {
  for (let i = 0; i < 5; i++) {
    await flushPromises()
    await new Promise((r) => setTimeout(r, 10))
  }
}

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

describe('the Spindle', () => {
  it('pairs an inward and an outward strand, with no tick box', async () => {
    const { wrapper } = await mountAt(SpindleView, '/')
    await settle()
    const strands = wrapper.findAll('.strand')
    expect(strands).toHaveLength(2)
    expect(strands[0].find('h2').text()).toBe('Inward strand')
    expect(strands[1].find('h2').text()).toBe('Outward strand')
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('There is nothing to tick off')
  })

  it('opens the smaller, at-home way on request', async () => {
    const { wrapper } = await mountAt(SpindleView, '/')
    await settle()
    const toggle = wrapper.find('.smaller-toggle')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('.smaller').isVisible()).toBe(false)
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('.smaller').isVisible()).toBe(true)
    const shown = wrapper.find('.outward .words').text()
    const waymark = DATA.waymarks.find((w) => w.outward.en === shown)
    expect(wrapper.find('.smaller').text()).toContain(waymark.outwardAtHome.en)
  })

  it('filters by tone, remembers it, and draws another card', async () => {
    const { wrapper } = await mountAt(SpindleView, '/')
    await settle()
    await wrapper.find('input[value="service"]').setValue(true)
    await wrapper.find('input[value="service"]').trigger('change')
    const first = wrapper.find('.inward .words').text()
    expect(DATA.waymarks.find((w) => w.inward.en === first).mood).toBe('service')
    expect(JSON.parse(localStorage.getItem('tsumugi:focusMood'))).toBe('service')
    await wrapper.findAll('button').find((b) => b.text() === 'Another card').trigger('click')
    const second = wrapper.find('.inward .words').text()
    expect(second).not.toBe(first)
    expect(DATA.waymarks.find((w) => w.inward.en === second).mood).toBe('service')
  })

  it('links to the log with the card', async () => {
    const { wrapper } = await mountAt(SpindleView, '/')
    await settle()
    const first = wrapper.find('.inward .words').text()
    const id = DATA.waymarks.find((w) => w.inward.en === first).id
    expect(wrapper.find('a.primary').attributes('href')).toBe(`/log?waymark=${id}`)
  })

  it('shows the cards in the visitor’s language', async () => {
    locale.value = 'id'
    const { wrapper } = await mountAt(SpindleView, '/')
    await settle()
    const text = wrapper.find('.inward .words')
    expect(text.attributes('lang')).toBe('id')
    expect(DATA.waymarks.some((w) => w.inward.id === text.text())).toBe(true)
  })

  it('still offers a way to write when the deck cannot load', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 503 })))
    const { wrapper } = await mountAt(SpindleView, '/')
    await settle()
    expect(wrapper.text()).toContain('could not be loaded')
    expect(wrapper.find('a[href="/log"]').exists()).toBe(true)
  })
})

describe('the Thread Log', () => {
  it('writes an entry linked to the card, then shows it with its dimension', async () => {
    const id = DATA.waymarks[6].id // wm-quiet-listening
    const { wrapper, router } = await mountAt(LogView, `/log?waymark=${id}`)
    await settle()
    expect(wrapper.find('.linked').text()).toContain(DATA.waymarks[6].inward.en)
    const fields = wrapper.findAll('.entry-form textarea')
    await fields[0].setValue('Rushing through conversations.')
    await fields[1].setValue('Put the phone away at dinner.')
    await wrapper.find('.entry-form').trigger('submit')
    await settle()
    const [entry] = await listThreads()
    expect(entry).toMatchObject({ waymarkId: id, inwardNote: 'Rushing through conversations.', outwardStep: 'Put the phone away at dinner.', reflection: '' })
    expect(router.currentRoute.value.query.waymark).toBeUndefined()
    expect(wrapper.find('.entry.both').exists()).toBe(true)
    expect(wrapper.find('.entry .dimension').text()).toBe('Both strands')
  })

  it('asks for at least a few words', async () => {
    const { wrapper } = await mountAt(LogView, '/log')
    await settle()
    await wrapper.find('.entry-form').trigger('submit')
    await settle()
    expect(wrapper.find('[role="alert"]').text()).toBe('Write a few words in at least one of the three.')
    expect(await listThreads()).toEqual([])
  })

  it('edits and deletes, after a confirmation', async () => {
    await addThread({ inwardNote: 'first words' })
    const { wrapper } = await mountAt(LogView, '/log')
    await settle()
    await wrapper.findAll('.entry button').find((b) => b.text() === 'Edit').trigger('click')
    await wrapper.find('.entry textarea').setValue('better words')
    await wrapper.find('.entry form').trigger('submit')
    await settle()
    expect((await listThreads())[0].inwardNote).toBe('better words')
    await wrapper.findAll('.entry button').find((b) => b.text() === 'Delete').trigger('click')
    expect(await listThreads()).toHaveLength(1) // not yet
    await wrapper.findAll('.entry button').find((b) => b.text() === 'Yes, delete').trigger('click')
    await settle()
    expect(await listThreads()).toEqual([])
  })

  it('shows nothing of the thread while locked', async () => {
    await addThread({ inwardNote: 'a private note about someone' })
    await setPasscode('1234', 1000)
    useLogLock().refresh()
    const { wrapper } = await mountAt(LogView, '/log')
    await settle()
    expect(wrapper.text()).not.toContain('a private note')
    expect(wrapper.find('.entry-form').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Save a backup')
    await wrapper.find('input[type="password"]').setValue('1234')
    await wrapper.find('form').trigger('submit')
    await settle()
    expect(wrapper.text()).toContain('a private note')
  })

  it('warns that exports may mention other people', async () => {
    const { wrapper } = await mountAt(LogView, '/log')
    await settle()
    expect(wrapper.text()).toContain('may mention other people')
  })
})
