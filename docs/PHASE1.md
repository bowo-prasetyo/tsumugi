# Phase 1: The Two Strands

This page records how Phase 1 of [DESIGN.md](DESIGN.md) (§4.1, §7) is built: the decisions made while turning the design into code, and how each exit criterion is checked. Where this page and DESIGN.md differ, this page describes what ships.

## 1. Scope

| In Phase 1 | Later |
|---|---|
| The Spindle (`/#/`): today's paired waymark, tone filter, another card, the smaller at-home way | Pinned Compass intention on the Spindle (Phase 2) |
| Thread Log (`/#/log`): write, read, edit, delete; linked to a card or free | Compass page, rhythm view, custom waymarks (Phase 2) |
| Optional Log lock | Community avenues (Phase 3) |
| Versioned JSON backup and import (threads **and** compass), Markdown export, keep-data request, clear all | Tsugite fragment export, `TSUGITE_CONTRACT.md` (Phase 3) |
| Support page from Engawa's `support.json`; About page with sibling links | |
| `en`, `ja`, `id`, each with its own page (`./`, `./ja/`, `./id/`); washi and sumi themes; offline PWA | |

## 2. The Spindle (`src/views/SpindleView.vue`, `src/components/WaymarkCard.vue`)

**Today's card.** `pickWaymark()` (`src/services/waymarks.js`) hashes the visitor's local date and the chosen tone, so the same card shows all day and a different one tomorrow. **Another card** steps through the rest of the tone's deck in order, so every card can be reached. Nothing about drawing cards is stored.

**Two strands side by side** (stacked on narrow screens): the inward question under a stone-grey rule, the outward gesture under a murasaki rule, matching the two strands wound on the mark's reel. **A smaller way** opens the at-home form under the gesture (`aria-expanded`, closed again for each new card).

**No "done".** There is no checkbox, counter or history of cards. The only action is **Write about this**, which opens the Log with the card linked (`/#/log?waymark=wm-…`).

**Tone** (`tsumugi:focusMood`) is remembered. If the deck cannot be loaded, the page says so and offers **Write freely**.

## 3. The Thread Log (`src/views/LogView.vue`)

**Writing.** Three optional fields: inward note, outward step, reflection. At least one must have words (`cleanTexts()` in `src/services/threads.js`); each is capped at 2000 characters. A note under the fields says that nobody needs to be named. If the Log was opened from a card, its inward question is shown with **Write without the card** to unlink it.

**Dimension** is derived by `dimensionOf()`, never stored (design §3.1): the inward strand is the inward note or the reflection, the outward strand is the outward step. Each entry shows it in words ("Inward", "Outward", "Both strands") and as the colour of its left edge.

**Reading.** Newest first, with the date, the card's question if linked, and "edited" when changed. **Edit** replaces the three texts in place (the card link and the creation date stay); **Delete** asks once.

## 4. The lock (`src/services/lock.js`, `src/composables/useLogLock.js`, `src/components/LogLock.vue`)

* A passcode of at least 4 characters. Only `{ salt, hash, iterations }` is stored, under `tsumugi:logLock`: PBKDF2-SHA-256, 200 000 iterations, 16-byte random salt.
* Whether the Log is unlocked lives only in memory. A reload, a new tab, **Lock now**, or ten minutes with the tab hidden locks it again.
* While locked, the Log page shows only the unlock form: no entries, no form, no export.
* **Forgot the passcode?** deletes every thread entry and removes the lock, after a confirmation. Compass records and settings stay.
* The copy says plainly that this is a screen, not encryption, and that backups are not locked.
* While the Log is unlocked, a new release waits for the visitor instead of reloading (`src/main.js`, `src/services/updates.js`).

## 5. Data (`src/services/storage.js`, `exporter.js`, `clear.js`, `scripts/validate-data.js`)

* IndexedDB `tsumugi`, version 1, with **both** `threads` and `compass` stores (design §3). Phase 1 writes only threads, but imports and exports compass records, so a backup made by a later version loses nothing here.
* **Backup:** `{ app: "tsumugi", schemaVersion: 1, exportedAt, threads, compass }`, named `tsumugi-backup-YYYY-MM-DD.json`. Import skips existing ids, counts unreadable records, refuses newer versions, and recognises a Tsugite fragment file with its own message.
* **Markdown:** oldest first, one heading per entry with its date and dimension, the card's question in italics, each strand in its own quoted block (so visitor text can never become a heading). Named `tsumugi-thread-YYYY-MM-DD.md`.
* Before either export the panel says the files may mention other people.
* **Keep this data** calls `navigator.storage.persist()` and says that the request covers the whole shared origin.
* **Clear all Tsumugi data** deletes the `tsumugi` database, every `tsumugi:` key (the lock included) and `tsumugi-` data caches, never the offline app shell.
* **waymarks.json** is validated in CI: ids, the four tones (each used at least once), `inward`, `outward` and `outwardAtHome` in every language, lengths, and, in English, no obligation words (*should*, *must*, *make sure*…) and no assumed relations (*your mother*, *your boss*, *your neighbours*…) in the outward strands.

## 6. Language pages (`scripts/locale-pages.js`, `src/i18n/pages.js`)

Adapted from Engawa (design §2.5). The build writes `index.html`, `ja/index.html` and `id/index.html` with their own `lang`, title, description and `<noscript>`, canonical and `hreflang` links, Open Graph tags, and `sitemap.xml`. A language page always shows its language; the root shows the saved choice, then the browser's. Switching language moves the address with `history.replaceState`. The service worker is registered at the app root with scope `/tsumugi/`, so it covers all three pages.

## 7. Exit criteria (design §7)

| Criterion | How it is checked |
|---|---|
| Zero external network requests | `tests/csp.test.js` (policy, no cross-origin fetches in `src/`, policy on every built page); a Playwright run of the built app recorded no request outside the app's origin |
| Works offline after first visit, on every language page | Precache covers all three pages; checked with Playwright by loading `/tsumugi/id/` with the network off |
| Export/import round trip and migration | `tests/exporter.test.js` |
| `dimensionOf()` | `tests/threads.test.js` |
| Every waymark has `outwardAtHome` in every locale | `tests/data.test.js`, `npm run validate:data` |
| Language pages | `tests/pages.test.js` |
| Clearing Tsumugi leaves Engawa, Tsugite and Ishizue untouched | `tests/isolation.test.js` |
| `support.json` parity with Engawa | `npm run validate:upstream` in `validate.yml` and `deploy.yml` |
| Isolation tests and sibling links in the three sibling repos (§2.4) | **Not in this repository**: separate small PRs in Engawa, Tsugite and Ishizue |
