// Community & nature avenues (design §4.3): a static, timeless guide, read
// from public/data/avenues.json. Validated by scripts/validate-data.js.
import { loadData } from './data.js'

export const SETTINGS = ['nearby', 'outdoors', 'learning', 'giving']

export async function loadAvenues(fetcher) {
  const data = await loadData('avenues.json', fetcher)
  return Array.isArray(data?.avenues) ? data.avenues : []
}
