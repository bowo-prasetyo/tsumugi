#!/usr/bin/env node
// Validates the data in public/data (design §2.3, §3.4, §4.3, docs/PHASE1.md §5,
// docs/PHASE3.md).
//   npm run validate:data       waymarks.json, avenues.json and support.json
//   npm run validate:upstream   also checks that support.json still matches
//                               Engawa's, which is the source of truth, and that
//                               the Tsugite example file still matches Tsugite's
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

export const LANGUAGES = ['en', 'ja', 'id']
export const SUPPORT_MAX_AGE_DAYS = 183
export const MOODS = ['restorative', 'neighborly', 'service', 'recentering']
export const WAYMARK_MAX = { inward: 160, outward: 200, outwardAtHome: 160 }
export const ENGAWA_SUPPORT_URL = 'https://raw.githubusercontent.com/bowo-prasetyo/engawa/main/public/data/support.json'
export const SETTINGS = ['nearby', 'outdoors', 'learning', 'giving']
export const AVENUE_MAX = { title: 60, invitation: 260, carry: 120, atHome: 200 }
export const TSUGITE_FIXTURE_URL = 'https://raw.githubusercontent.com/bowo-prasetyo/tsugite/main/tests/fixtures/tsumugi-for-tsugite.json'

const isNonEmpty = (v) => typeof v === 'string' && v.trim().length > 0
const isHttpsUrl = (v) => {
  try {
    return new URL(v).protocol === 'https:'
  } catch {
    return false
  }
}
const isIsoDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))

function checkIds(items, file, errors) {
  const seen = new Set()
  items.forEach((item, i) => {
    if (!isNonEmpty(item?.id) || !/^[a-z0-9-]+$/.test(item.id)) errors.push(`${file}[${i}]: id must be lowercase letters, digits and dashes`)
    else if (seen.has(item.id)) errors.push(`${file}[${i}]: duplicate id "${item.id}"`)
    else seen.add(item.id)
  })
}

// Rules for outward waymarks (design §4.1), checked where words can check
// them, in English: invitations, never obligations; and no assumed family,
// partner, job or circumstances.
export const OBLIGATION = /\b(should|must|have to|need to|make sure|don['’]t forget|remember to)\b/i
export const ASSUMED = /\byour (mother|father|mum|mom|dad|parents?|wife|husband|partner|spouse|children|child|kids?|son|daughter|family|boss|colleagues?|friends?|neighbou?rs?)\b/i

const localizedRequired = (field, where, max, errors) => {
  for (const lang of LANGUAGES) {
    const text = field?.[lang]
    if (!isNonEmpty(text)) errors.push(`${where}.${lang} is required`)
    else if (text.length > max) errors.push(`${where}.${lang} is longer than ${max} characters`)
  }
}

/** waymarks.json: the curated paired deck (design §3.4). */
export function validateWaymarks(data) {
  const file = 'waymarks.json'
  const errors = []
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [`${file}: must be an object with schemaVersion and waymarks`]
  if (data.schemaVersion !== 1) errors.push(`${file}: schemaVersion must be 1`)
  const { waymarks } = data
  if (!Array.isArray(waymarks) || waymarks.length === 0) return [...errors, `${file}: waymarks must be a non-empty array`]
  checkIds(waymarks, file, errors)
  waymarks.forEach((w, i) => {
    const where = `${file}[${i}] (${w?.id})`
    if (!/^wm-/.test(w?.id ?? '')) errors.push(`${where}: id must start with "wm-"`)
    for (const key of Object.keys(w ?? {})) {
      if (!['id', 'mood', 'inward', 'outward', 'outwardAtHome'].includes(key)) errors.push(`${where}: "${key}" is not allowed`)
    }
    if (!MOODS.includes(w?.mood)) errors.push(`${where}: mood must be one of ${MOODS.join(', ')}`)
    // Every waymark has an at-home form, in every language (design §3.4).
    for (const field of ['inward', 'outward', 'outwardAtHome']) localizedRequired(w?.[field], `${where}: ${field}`, WAYMARK_MAX[field], errors)
    for (const field of ['outward', 'outwardAtHome']) {
      const en = w?.[field]?.en ?? ''
      if (OBLIGATION.test(en)) errors.push(`${where}: ${field}.en sounds like an obligation ("${en.match(OBLIGATION)[0]}"); invite instead`)
      if (ASSUMED.test(en)) errors.push(`${where}: ${field}.en assumes the visitor has "${en.match(ASSUMED)[0]}"; say "someone" instead`)
    }
  })
  for (const mood of MOODS) {
    if (!waymarks.some((w) => w?.mood === mood)) errors.push(`${file}: no waymark has mood "${mood}"`)
  }
  return errors
}

/**
 * avenues.json: timeless ways into community and nature (design §4.3).
 * Every avenue has an at-home or online form, and its words follow the same
 * rules as outward waymarks (§4.1).
 */
export function validateAvenues(data) {
  const file = 'avenues.json'
  const errors = []
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [`${file}: must be an object with schemaVersion and avenues`]
  if (data.schemaVersion !== 1) errors.push(`${file}: schemaVersion must be 1`)
  const { avenues } = data
  if (!Array.isArray(avenues) || avenues.length === 0) return [...errors, `${file}: avenues must be a non-empty array`]
  checkIds(avenues, file, errors)
  avenues.forEach((a, i) => {
    const where = `${file}[${i}] (${a?.id})`
    if (!/^av-/.test(a?.id ?? '')) errors.push(`${where}: id must start with "av-"`)
    for (const key of Object.keys(a ?? {})) {
      if (!['id', 'setting', ...Object.keys(AVENUE_MAX)].includes(key)) errors.push(`${where}: "${key}" is not allowed`)
    }
    if (!SETTINGS.includes(a?.setting)) errors.push(`${where}: setting must be one of ${SETTINGS.join(', ')}`)
    for (const [field, max] of Object.entries(AVENUE_MAX)) localizedRequired(a?.[field], `${where}: ${field}`, max, errors)
    for (const field of ['invitation', 'atHome']) {
      const en = a?.[field]?.en ?? ''
      if (OBLIGATION.test(en)) errors.push(`${where}: ${field}.en sounds like an obligation ("${en.match(OBLIGATION)[0]}"); invite instead`)
      if (ASSUMED.test(en)) errors.push(`${where}: ${field}.en assumes the visitor has "${en.match(ASSUMED)[0]}"; say "someone" instead`)
    }
    // Low barrier (§4.1): no money required.
    if (/\b(buy|pay|fee|donate money|ticket)\b/i.test(a?.invitation?.en ?? '')) errors.push(`${where}: invitation.en mentions spending money; avenues need none`)
  })
  for (const setting of SETTINGS) {
    if (!avenues.some((a) => a?.setting === setting)) errors.push(`${file}: no avenue has setting "${setting}"`)
  }
  return errors
}

export function validateSupport(entries, today = new Date()) {
  const errors = []
  const warnings = []
  if (!Array.isArray(entries)) return { errors: ['support.json: must be an array'], warnings }
  checkIds(entries, 'support.json', errors)
  entries.forEach((e, i) => {
    const where = `support.json[${i}] (${e.id})`
    if (!/^([A-Z]{2}|INTL)$/.test(e.country ?? '')) errors.push(`${where}: country must be an ISO 3166 code or INTL`)
    if (!Array.isArray(e.languages) || e.languages.length === 0) errors.push(`${where}: languages is required`)
    if (!isNonEmpty(e.name?.en)) errors.push(`${where}: name.en is required`)
    if (typeof e.verified !== 'boolean') errors.push(`${where}: verified must be true or false`)
    if (e.contact?.web != null && !isHttpsUrl(e.contact.web)) errors.push(`${where}: contact.web must be an https URL`)
    if (e.contact?.dial != null && !/^\+?\d{2,15}$/.test(e.contact.dial)) errors.push(`${where}: contact.dial must be digits only (optionally starting with +), e.g. "0120279338"`)
    const phones = e.contact?.phones ?? []
    if (!Array.isArray(phones)) errors.push(`${where}: contact.phones must be an array`)
    else phones.forEach((n, j) => {
      if (!isNonEmpty(n?.phone)) errors.push(`${where}: contact.phones[${j}].phone is required`)
      if (!/^\+?\d{2,15}$/.test(n?.dial ?? '')) errors.push(`${where}: contact.phones[${j}].dial must be digits only (optionally starting with +)`)
      if (!isNonEmpty(n?.label?.en)) errors.push(`${where}: contact.phones[${j}].label.en is required`)
      if (n?.hours != null && !isNonEmpty(n.hours?.en)) errors.push(`${where}: contact.phones[${j}].hours must be an object with at least an "en" text`)
    })
    if (e.hours != null && !isNonEmpty(e.hours?.en)) errors.push(`${where}: hours must be an object with at least an "en" text`)
    if (e.verified !== true) {
      warnings.push(`${where}: not verified yet, so it is hidden in the app`)
      return
    }
    // Verified entries are shown to people who may be in crisis: hold them to a high bar.
    if (!isNonEmpty(e.contact?.phone) && !e.contact?.phones?.length && !isNonEmpty(e.contact?.web)) errors.push(`${where}: a verified entry needs a phone number or website`)
    if (isNonEmpty(e.contact?.phone) && !isNonEmpty(e.contact?.dial)) errors.push(`${where}: a verified phone number needs contact.dial (the digits to call)`)
    if (!isHttpsUrl(e.source)) errors.push(`${where}: a verified entry needs an https source URL`)
    if (!isIsoDate(e.last_verified)) {
      errors.push(`${where}: a verified entry needs last_verified (YYYY-MM-DD)`)
    } else {
      const ageDays = (today - new Date(e.last_verified)) / 86_400_000
      if (ageDays > SUPPORT_MAX_AGE_DAYS) errors.push(`${where}: last verified ${Math.floor(ageDays)} days ago; re-check it (limit ${SUPPORT_MAX_AGE_DAYS})`)
      if (ageDays < -1) errors.push(`${where}: last_verified is in the future`)
    }
  })
  return { errors, warnings }
}

export const sha256 = (text) => createHash('sha256').update(text).digest('hex')

/** Compare our copy of support.json with Engawa's (design §2.3). */
export async function checkUpstream(local, fetcher = globalThis.fetch) {
  const response = await fetcher(ENGAWA_SUPPORT_URL)
  if (!response.ok) return [`could not fetch Engawa's support.json (${response.status})`]
  const upstream = await response.text()
  if (sha256(upstream) === sha256(local)) return []
  return ["public/data/support.json differs from Engawa's, which is the source of truth. Run `npm run sync:support` and commit the result."]
}

/**
 * The example file for Tsugite must be byte-identical in both repositories
 * (design §4.3, §7). Tsugite ships first, so its copy is the reference.
 */
export async function checkTsugiteFixture(local, fetcher = globalThis.fetch) {
  const response = await fetcher(TSUGITE_FIXTURE_URL)
  if (!response.ok) return [`could not fetch Tsugite's tsumugi-for-tsugite.json (${response.status})`]
  if (sha256(await response.text()) === sha256(local)) return []
  return ["tests/fixtures/tsumugi-for-tsugite.json differs from Tsugite's copy. Change the contract on both sides together (docs/TSUGITE_CONTRACT.md)."]
}

async function main() {
  const dataDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data')
  const raw = (name) => readFileSync(join(dataDir, name), 'utf8')
  const errors = [...validateWaymarks(JSON.parse(raw('waymarks.json'))), ...validateAvenues(JSON.parse(raw('avenues.json')))]
  const support = validateSupport(JSON.parse(raw('support.json')))
  errors.push(...support.errors)
  for (const w of support.warnings) console.warn(`warning: ${w}`)
  if (process.argv.includes('--check-upstream')) {
    errors.push(...(await checkUpstream(raw('support.json'))))
    const fixture = readFileSync(join(dataDir, '..', '..', 'tests', 'fixtures', 'tsumugi-for-tsugite.json'), 'utf8')
    errors.push(...(await checkTsugiteFixture(fixture)))
  }
  if (errors.length) {
    for (const e of errors) console.error(`error: ${e}`)
    process.exit(1)
  }
  console.log('Data files are valid.')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
