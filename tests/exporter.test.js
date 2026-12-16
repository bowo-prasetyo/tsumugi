import 'fake-indexeddb/auto'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import {
  BackupError,
  backupFileName,
  markdownFileName,
  migrateBackup,
  parseBackup,
  toBackupJson,
  toMarkdown,
} from '../src/services/exporter.js'
import { addCard, addThread, closeDb, deleteDatabase, importCards, importCompass, importThreads, listCards, listCompass, listThreads } from '../src/services/storage.js'

beforeEach(async () => {
  await deleteDatabase()
})
afterAll(closeDb)

const reason = (text) => {
  try {
    parseBackup(text)
  } catch (e) {
    expect(e).toBeInstanceOf(BackupError)
    return e.reason
  }
  return null
}

describe('backup and import (design §3.5)', () => {
  it('round-trips threads, compass intentions and own cards through a versioned file', async () => {
    const card = await addCard({ inward: 'What did the week ask of me?', outward: 'Call someone on Sunday.', locale: 'en' }, 800)
    await addThread({ inwardNote: 'Rushing through conversations.', outwardStep: 'Put the phone away at dinner.', waymarkId: 'wm-quiet-listening' }, 1000)
    await addThread({ reflection: '内側を緩めると、人のそばにいやすくなる。', locale: 'ja', waymarkId: card.id }, 2000)
    await importCompass([{ id: 'c1', createdAt: 500, text: 'Let honesty at home guide patience outside.', pinned: true }])
    const before = { threads: await listThreads(), compass: await listCompass(), waymarks: await listCards() }
    const file = toBackupJson(before, 5000)
    expect(JSON.parse(file)).toMatchObject({ app: 'tsumugi', schemaVersion: 2, exportedAt: 5000 })

    await deleteDatabase()
    const backup = parseBackup(file)
    expect(await importThreads(backup.threads)).toEqual({ added: 2, skipped: 0, invalid: 0 })
    expect(await importCompass(backup.compass)).toEqual({ added: 1, skipped: 0, invalid: 0 })
    expect(await importCards(backup.waymarks)).toEqual({ added: 1, skipped: 0, invalid: 0 })
    expect({ threads: await listThreads(), compass: await listCompass(), waymarks: await listCards() }).toEqual(before)

    // Importing the same file again adds nothing.
    expect(await importThreads(parseBackup(file).threads)).toEqual({ added: 0, skipped: 2, invalid: 0 })
  })

  it('accepts a backup without compass intentions or cards', () => {
    expect(parseBackup(JSON.stringify({ app: 'tsumugi', schemaVersion: 2, threads: [] }))).toEqual({ threads: [], compass: [], waymarks: [] })
  })

  it('brings a Phase 1 (version 1) backup forward, with no cards', async () => {
    const v1 = {
      app: 'tsumugi',
      schemaVersion: 1,
      exportedAt: 1,
      threads: [{ schemaVersion: 1, id: 't1', createdAt: 1, updatedAt: 1, waymarkId: null, inwardNote: 'old', outwardStep: '', reflection: '', locale: 'en' }],
      compass: [{ schemaVersion: 1, id: 'c1', createdAt: 1, updatedAt: 1, text: 'lean kind', pinned: true, locale: 'en' }],
    }
    const backup = parseBackup(JSON.stringify(v1))
    expect(backup.waymarks).toEqual([])
    await importThreads(backup.threads)
    await importCompass(backup.compass)
    expect((await listThreads())[0]).toMatchObject({ schemaVersion: 2, id: 't1', inwardNote: 'old' })
    expect((await listCompass())[0]).toMatchObject({ schemaVersion: 2, id: 'c1', pinned: true })
  })

  it('refuses files that are not Tsumugi backups, with a reason', () => {
    expect(reason('not json')).toBe('notJson')
    expect(reason('{"threads": []}')).toBe('notTsumugi')
    expect(reason(JSON.stringify({ app: 'ishizue', schemaVersion: 1, stones: [] }))).toBe('notTsumugi')
    expect(reason(JSON.stringify({ app: 'tsumugi', schemaVersion: 1, threads: {} }))).toBe('notTsumugi')
    expect(reason(JSON.stringify({ app: 'tsumugi', schemaVersion: 1, threads: [], compass: 'x' }))).toBe('notTsumugi')
    expect(reason(JSON.stringify({ app: 'tsumugi', schemaVersion: 2, threads: [], waymarks: {} }))).toBe('notTsumugi')
    expect(reason(JSON.stringify({ app: 'tsumugi', schemaVersion: 0, threads: [] }))).toBe('unknownVersion')
    expect(reason(JSON.stringify({ app: 'tsumugi', kind: 'tsugite-fragments', schemaVersion: 1, fragments: [] }))).toBe('fragments')
  })

  it('refuses a backup from a newer Tsumugi instead of half-importing it', () => {
    expect(reason(JSON.stringify({ app: 'tsumugi', schemaVersion: 3, threads: [{ id: 'a' }] }))).toBe('newer')
  })

  it('migrates older backups step by step', () => {
    const migrations = {
      1: (b) => ({ ...b, threads: b.threads.map((e) => ({ ...e, tag: 'v2' })) }),
      2: (b) => ({ ...b, threads: b.threads.map((e) => ({ ...e, tag: `${e.tag}+v3` })) }),
    }
    const out = migrateBackup({ app: 'tsumugi', schemaVersion: 1, threads: [{ id: 'a' }] }, 3, migrations)
    expect(out).toMatchObject({ schemaVersion: 3, threads: [{ id: 'a', tag: 'v2+v3' }] })
    expect(() => migrateBackup({ schemaVersion: 1, threads: [] }, 2, {})).toThrow(BackupError)
  })

  it('names files by local date', () => {
    expect(backupFileName(new Date(2026, 11, 3))).toBe('tsumugi-backup-2026-12-03.json')
    expect(markdownFileName(new Date(2026, 11, 3))).toBe('tsumugi-thread-2026-12-03.md')
  })
})

describe('Markdown export', () => {
  const labels = {
    title: 'Tsumugi · my thread',
    exported: 'Saved on',
    waymark: 'Card',
    inwardNote: 'Inward note',
    outwardStep: 'Outward step',
    reflection: 'Reflection',
    dimensions: { inward: 'Inward', outward: 'Outward', both: 'Both strands' },
  }
  const day = (d) => Date.UTC(2026, 11, d, 12)

  it('lists entries oldest first, with the strands clearly apart', () => {
    const md = toMarkdown(
      [
        { id: 'b', createdAt: day(2), outwardStep: 'Carried a neighbour’s bags.', inwardNote: '', reflection: '' },
        { id: 'a', createdAt: day(1), inwardNote: 'Rushing.\nAgain.', outwardStep: 'Listened.', reflection: 'Slowing helped.', waymarkId: 'wm-x' },
      ],
      { labels, locale: 'en', now: day(3), waymarkText: (id) => (id === 'wm-x' ? 'Have I been rushing?' : null) },
    )
    expect(md).toBe(
      [
        '# Tsumugi · my thread',
        '',
        '*Saved on December 3, 2026*',
        '',
        '## December 1, 2026 · Both strands',
        '',
        '*Card: Have I been rushing?*',
        '',
        '**Inward note**',
        '',
        '> Rushing.',
        '> Again.',
        '',
        '**Outward step**',
        '',
        '> Listened.',
        '',
        '**Reflection**',
        '',
        '> Slowing helped.',
        '',
        '## December 2, 2026 · Outward',
        '',
        '**Outward step**',
        '',
        '> Carried a neighbour’s bags.',
        '',
      ].join('\n'),
    )
  })

  it('keeps visitor text from turning into headings', () => {
    const md = toMarkdown([{ id: 'a', createdAt: day(1), reflection: '# not a heading' }], { labels, now: day(1) })
    expect(md).toContain('> # not a heading')
    expect(md.match(/^# /gm)).toHaveLength(1)
  })
})
