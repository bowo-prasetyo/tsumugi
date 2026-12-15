// Static data files in public/data, read from the app root on every language
// page (design §2.5), so ./ja/ never asks for ./ja/data/.
import { dataUrl } from '../i18n/pages.js'

export { dataUrl }

export async function loadData(name, fetcher = globalThis.fetch) {
  const response = await fetcher(dataUrl(name))
  if (!response.ok) throw new Error(`Could not load ${name} (${response.status})`)
  return response.json()
}

/**
 * A localized text field, falling back to English. Returns { text, lang }.
 * A plain string (a visitor's own card, design §3.6) is in `lang`.
 */
export function localized(field, locale, lang = 'en') {
  if (typeof field === 'string') return { text: field, lang }
  if (field?.[locale]) return { text: field[locale], lang: locale }
  return { text: field?.en ?? '', lang: 'en' }
}
