// Small preferences live in localStorage under the "tsumugi:" prefix, so they
// can be read synchronously before the first render (design §3.3).
// Engawa ("engawa:"), Tsugite ("tsugite:") and Ishizue ("ishizue:") share
// this origin's localStorage: never touch a key without this prefix (design §2.2).
export const PREFIX = 'tsumugi:'

export const MOODS = ['restorative', 'neighborly', 'service', 'recentering']

/** Allowed values and defaults for every preference (design §3.3). */
export const PREFERENCES = {
  locale: { values: ['en', 'ja', 'id'], fallback: null },
  theme: { values: ['system', 'washi', 'sumi'], fallback: 'system' },
  // 'own' shows only the visitor's own cards (design §4.2).
  focusMood: { values: ['all', ...MOODS, 'own'], fallback: 'all' },
}

function store() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null // storage can throw when blocked by browser privacy settings
  }
}

export function readSetting(key, fallback = null) {
  try {
    const raw = store()?.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writeSetting(key, value) {
  try {
    store()?.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    return false // quota or privacy mode
  }
}

export function removeSetting(key) {
  try {
    store()?.removeItem(PREFIX + key)
  } catch {
    // ignore: nothing to remove when storage is blocked
  }
}

/** A known preference, or its default when the stored value is missing or unknown. */
export function readPreference(key) {
  const { values, fallback } = PREFERENCES[key]
  const value = readSetting(key, fallback)
  return values.includes(value) ? value : fallback
}

export function writePreference(key, value) {
  if (!PREFERENCES[key].values.includes(value)) return false
  writeSetting(key, value)
  return true
}
