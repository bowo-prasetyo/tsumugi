// Theme preference, reflected on <html> so CSS can follow it (design §3.3).
import { ref, watchEffect } from 'vue'
import { PREFERENCES, readPreference, writePreference } from '../services/settings.js'

const theme = ref(readPreference('theme'))

watchEffect(() => {
  const root = globalThis.document?.documentElement
  if (!root) return
  // "system" follows prefers-color-scheme.
  if (theme.value === 'system') root.removeAttribute('data-theme')
  else root.dataset.theme = theme.value
})

export function usePreferences() {
  return {
    theme,
    THEMES: PREFERENCES.theme.values,
    setTheme(value) {
      if (writePreference('theme', value)) theme.value = value
    },
  }
}
