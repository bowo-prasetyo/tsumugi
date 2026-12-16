# Phase 3: Stepping Outward

This page records how Phase 3 of [DESIGN.md](DESIGN.md) (§4.3, §7) is built: the decisions made while turning the design into code, and how each exit criterion is checked. Where this page and DESIGN.md differ, this page describes what ships.

## 1. Scope

| In Phase 3 |
|---|
| Avenues (`/#/avenues`): a curated, timeless guide to everyday ways into community and nature (`public/data/avenues.json`) |
| For Tsugite: chosen words from the thread, saved as a file for Tsugite ([TSUGITE_CONTRACT.md](TSUGITE_CONTRACT.md)) |
| `npm run validate:upstream` also checks the example file shared with Tsugite |

Tsugite's side, its `tsumugiBridge.js`, `docs/TSUMUGI_BRIDGE.md` and `tests/tsumugi-bridge.test.js`, shipped first, in Tsugite's pull request #17, as the design requires.

## 2. Avenues (`src/views/AvenuesView.vue`, `src/services/avenues.js`, `public/data/avenues.json`)

**Ten avenues in four settings:** *Nearby* (local gatherings, a shared clean-up, shared meals), *Outdoors* (a walk where others walk, community gardens), *Learning together* (the library and its notice board, repair and skill sharing, conversation groups) and *Giving a hand* (an hour of help, passing things on).

**Each avenue has four parts**, in English, Japanese and Indonesian:

| Field | What it is | Limit |
|---|---|---|
| `title` | a short name | 60 |
| `invitation` | what it is, as an invitation | 260 |
| `carry` | a reflection question to carry along | 120 |
| `atHome` | a way to take part from home or online | 200 |

**Timeless and low-barrier.** No organisations, places, links, dates or prices are named, so the guide never goes out of date and never sends anyone elsewhere. The page has no links outside the app and nothing to sign up for or tick off.

**The rules for outward words apply** (design §4.1), checked by `validateAvenues()` in `scripts/validate-data.js` and in CI:
* every avenue has `atHome` in every language;
* no obligation words (*should*, *must*, *make sure*…) and no assumed relations (*your family*, *your neighbours*…) in the English invitation or at-home form;
* no spending money (*buy*, *pay*, *fee*, *ticket*);
* ids start with `av-`, settings are one of the four, every setting is used, and no other fields are allowed.

**On the page**, avenues are grouped by setting. Each shows its invitation, *To carry along* with the question in the serif face, and *From home or online* with the smaller way, always visible. A line near the top says: *Go only where, when and with whom it feels safe.* The page ends with *Nothing here is ticked off* and a link to write in the thread. Avenues are not linked from thread entries; the visitor writes about them freely.

## 3. For Tsugite (`src/components/ForTsugite.vue`, `src/services/exporter.js`)

**Where.** A section in *Your thread*, between the thread and the lock. So it is behind the Log lock with everything else drawn from the thread.

**Choosing.** *Choose entries* opens a list of the thread, newest first.
* Ticking an entry chooses its default strand: the reflection if there is one, else the inward note, else the outward step (`defaultStrand()`).
* Under a ticked entry, its texts are offered as radio buttons, each with the start of its words, so the visitor can choose another.
* A text over 280 characters is shown but cannot be chosen ("over 280 characters"). An entry with no text short enough cannot be ticked, and says why.
* The button says how many entries are chosen: *Save for Tsugite (2)*. It is disabled until something is chosen.

**Saving.** `toTsugiteFragments()` writes the file in the contract's shape, newest first, and offers it as `tsumugi-for-tsugite-YYYY-MM-DD.json`. Above the button is the same warning as before a backup: the words may mention other people. After saving, the section says what to do in Tsugite: *Settings → Import a backup*.

**Nothing is sent.** No request is made; the visitor carries the file. The section links to Tsugite in the visitor's language.

## 4. The shared example file

`tests/fixtures/tsumugi-for-tsugite.json` was written on Tsugite's side, which shipped first, and copied here byte for byte. It has three entries, one per strand, in English, Japanese and Indonesian.
* `tests/tsugite-contract.test.js` builds thread entries that hold the example's words plus other, private texts. It checks that `toTsugiteFragments()` writes exactly the example file, in any input order, with the same keys in the same order, and that none of the other texts, the linked card or the edit time appear.
* `checkTsugiteFixture()` in `scripts/validate-data.js` fetches Tsugite's copy from GitHub and compares the two by SHA-256. It runs with `npm run validate:upstream`, which CI runs on every pull request and deploy, as it already does for `support.json`.

## 5. Exit criteria (design §7)

| Criterion | How it is checked |
|---|---|
| Tsugite's `tsumugiBridge.js`, `docs/TSUMUGI_BRIDGE.md` and `tests/tsumugi-bridge.test.js` have shipped first | Merged and deployed in Tsugite before this pull request |
| `tests/fixtures/tsumugi-for-tsugite.json` is byte-identical in both repositories | `npm run validate:upstream` (`checkTsugiteFixture()`), in CI; `tests/avenues.test.js` tests the check itself |
| `tsugite-contract.test.js` passes here | `npm run check` |
| An exported Thread reflection imports cleanly into Tsugite as a scrap with `kind: "tsumugi"`, id `tsumugi-<threadId>` and `source.type: "tsumugi"`, and importing it twice adds nothing | A Playwright run against both built apps: two entries written in Tsumugi (one reflection, one outward step) and saved with *For Tsugite*, then brought into Tsugite twice. The first import reported "2 new", the second "0 new, 2 already here". Tsugite's database held two scraps with those ids, kinds and sources. No console errors and no requests outside the apps |
| Every avenue has an at-home form, and follows §4.1's rules | `npm run validate:data`, `tests/avenues.test.js` |

The Japanese and Indonesian text added in this phase, including all of `avenues.json`, should be reviewed by a fluent speaker. The font subset now also covers `avenues.json`.
