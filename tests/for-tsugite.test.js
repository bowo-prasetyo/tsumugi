// The "For Tsugite" section of the Thread Log (design §4.3).
import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '../src/router.js'
import LogView from '../src/views/LogView.vue'
import { locale } from '../src/i18n/index.js'
import { addThread, closeDb, deleteDatabase } from '../src/services/storage.js'
import { setPasscode } from '../src/services/lock.js'
import { useLogLock } from '../src/composables/useLogLock.js'

const DATA = JSON.parse(readFileSync('public/data/waymarks.json', 'utf8'))
let saved = null

async function mountLog() {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push('/log')
  await router.isReady()
  const wrapper = mount(LogView, { global: { plugins: [router] }, attachTo: document.body })
  await settle()
  return wrapper
}
async function settle() {
  for (let i = 0; i < 6; i++) {
    await flushPromises()
    await new Promise((r) => setTimeout(r, 10))
  }
}
const section = (w) => w.find('.for-tsugite')
const button = (w, text) => w.findAll('button').find((b) => b.text().startsWith(text))

beforeEach(async () => {
  localStorage.clear() // test setup only
  useLogLock().refresh()
  locale.value = 'en'
  await deleteDatabase()
  saved = null
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => structuredClone(DATA) })))
  URL.createObjectURL = vi.fn((blob) => {
    saved = blob
    return 'blob:tsumugi-test'
  })
  URL.revokeObjectURL = vi.fn()
  HTMLAnchorElement.prototype.click = vi.fn() // no navigation in jsdom
})
afterEach(async () => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
  await closeDb()
})

describe('For Tsugite', () => {
  it('saves only the ticked entries, each with the words chosen', async () => {
    const a = await addThread({ inwardNote: 'Noticed I was rushing.', outwardStep: 'Listened at lunch.', reflection: 'Slowing helped.' }, 1000)
    const b = await addThread({ outwardStep: 'Carried a bag upstairs.' }, 2000)
    await addThread({ inwardNote: 'Not this one.' }, 3000)
    const w = await mountLog()
    await button(section(w), 'Choose entries').trigger('click')
    const entries = section(w).findAll('.choice-entry')
    expect(entries).toHaveLength(3)
    // Newest first, as in the thread: b is second, a third.
    await entries[1].find('input[type="checkbox"]').setValue(true)
    await entries[2].find('input[type="checkbox"]').setValue(true)
    // The reflection is offered first; choose the outward step instead.
    expect(entries[2].find('input[value="reflection"]').element.checked).toBe(true)
    await entries[2].find('input[value="outward"]').setValue(true)
    await entries[2].find('input[value="outward"]').trigger('change')
    expect(button(section(w), 'Save for Tsugite').text()).toBe('Save for Tsugite (2)')
    await button(section(w), 'Save for Tsugite').trigger('click')
    await settle()

    const file = JSON.parse(await saved.text())
    expect(file).toMatchObject({ app: 'tsumugi', kind: 'tsugite-fragments', schemaVersion: 1 })
    expect(file.fragments.map((f) => [f.source.threadId, f.source.strand, f.text])).toEqual([
      [b.id, 'outward', 'Carried a bag upstairs.'],
      [a.id, 'outward', 'Listened at lunch.'],
    ])
    expect(JSON.stringify(file)).not.toContain('Not this one.')
    expect(JSON.stringify(file)).not.toContain('Slowing helped.')
    expect(section(w).find('[role="status"]').text()).toContain('Import a backup')
    const link = document.querySelector('a[download]') ?? null
    expect(link).toBeNull() // the temporary link is removed again
  })

  it('cannot tick an entry whose words are all too long, and says why', async () => {
    await addThread({ reflection: 'x'.repeat(300) }, 1000)
    await addThread({ reflection: 'y'.repeat(300), inwardNote: 'Short enough.' }, 2000)
    const w = await mountLog()
    await button(section(w), 'Choose entries').trigger('click')
    const [mixed, long] = section(w).findAll('.choice-entry')
    expect(long.find('input[type="checkbox"]').attributes('disabled')).toBeDefined()
    expect(long.text()).toContain('Too long to send')
    await mixed.find('input[type="checkbox"]').setValue(true)
    expect(mixed.find('input[value="inward"]').element.checked).toBe(true)
    expect(mixed.find('input[value="reflection"]').attributes('disabled')).toBeDefined()
    expect(mixed.text()).toContain('over 280 characters')
  })

  it('does nothing until something is chosen', async () => {
    await addThread({ inwardNote: 'a' })
    const w = await mountLog()
    await button(section(w), 'Choose entries').trigger('click')
    expect(button(section(w), 'Save for Tsugite').attributes('disabled')).toBeDefined()
  })

  it('warns that the words may mention other people, and links to Tsugite in the visitor’s language', async () => {
    await addThread({ inwardNote: 'a' })
    locale.value = 'id'
    const w = await mountLog()
    expect(section(w).find('a').attributes('href')).toBe('https://bowo-prasetyo.github.io/tsugite/id/')
    locale.value = 'en'
    await flushPromises()
    await button(section(w), 'Choose entries').trigger('click')
    expect(section(w).text()).toContain('may mention other people')
  })

  it('is hidden while the Log is locked', async () => {
    await addThread({ inwardNote: 'private' })
    await setPasscode('1234', 1000)
    useLogLock().refresh()
    const w = await mountLog()
    expect(section(w).exists()).toBe(false)
  })
})
