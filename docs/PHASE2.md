# Phase 2: Direction & Rhythm

This page records how Phase 2 of [DESIGN.md](DESIGN.md) (§4.2, §7) is built: the decisions made while turning the design into code, and how each exit criterion is checked. Where this page and DESIGN.md differ, this page describes what ships.

## 1. Scope

| In Phase 2 | Later |
|---|---|
| Compass page (`/#/compass`): write, edit, delete and pin directions | Community avenues (Phase 3) |
| The pinned direction above today's card on the Spindle | Tsugite fragment export, `TSUGITE_CONTRACT.md` (Phase 3) |
| The rhythm view: one sentence and a woven line, never numbers | |
| The visitor's own cards: made on the Compass page, joining the deck | |
| Database version 2 (`waymarks` store), backups at schema version 2 | |
| About page: how the Compass differs from Ishizue's stones | |

## 2. The Compass (`src/views/CompassView.vue`, `src/services/storage.js`)

**Writing.** One field, under the question *"Which way do you want your kindness to lean this season?"*, trimmed and capped at 280 characters (`CompassTextError` for empty or too long). **Pin it above today's card** is ticked when nothing is pinned yet, and unticked otherwise, so a second direction does not quietly replace the first.

**At most one pinned, atomically (design §3.2).** `pinCompass(id)` runs in one `readwrite` transaction on the `compass` store: it reads the intention, unpins every other pinned one, and pins this one. Either all of that happens or none of it does. `addCompass({ pinned: true })` and `unpinCompass()` work the same way. Pinning does not change `updatedAt`, which records edits to the words. A pin on an id that is not there aborts the transaction and leaves the old pin in place.

**On the Spindle**, the pinned direction rests between the introduction and the tone choice, under *Your compass*, in the serif face with a purple rule: read before the card, as the design says a direction is read before stepping out. With nothing pinned, nothing is shown.

**Not Ishizue's stones.** The Compass page says it in one line under its introduction, and the About page has a short section (*The compass and Ishizue's stones*): a stone is for steadiness, read in the middle of a loud moment; a compass is for direction, read before stepping out.

**The Compass is not behind the Log lock.** Directions are about the visitor's own care, not about other people, as Ishizue's stones are not locked either. What is locked is anything drawn from the thread: see the rhythm view.

## 3. The rhythm view (`src/services/rhythm.js`, `src/components/ThreadRhythm.vue`)

**"Lately"** means entries from the last six weeks, at most the twelve newest. Each entry's dimension comes from `dimensionOf()` (design §3.1), so the rhythm and the Log always agree.

**One word, then one sentence.** `rhythmOf()` returns:

| Word | When | English sentence |
|---|---|---|
| `none` | nothing written yet | *When you write in your thread, its rhythm will show here.* |
| `quiet` | nothing written lately | *Your thread has been resting lately. Rest is part of a rhythm too.* |
| `woven` | entries holding both strands are the most common | *Lately both strands have been spun together.* |
| `inward` | at least twice as many inward as outward | *Lately your thread has leaned inward: a season of noticing.* |
| `outward` | at least twice as many outward as inward | *Lately your thread has leaned outward: a season of small doings for others.* |
| `alternating` | anything else | *Lately your thread has moved between the two strands, one and then the other.* |

Under it: *This is only noticing. No lean is better than another, and nothing here needs correcting.* No sentence suggests changing the balance.

**Words, not numbers.** No counts, percentages, bars, streaks or dates are shown, and the tests check this in all three languages (§6).

**The woven line.** Two strands, stone-grey and purple, drawn as one twisted line in an SVG (`weave()`). It always has eight sections, whatever the number of entries; each section takes the entry nearest its place in the recent thread, oldest on the left. Sections from entries that held both strands twist tightly (two turns), sections from entries that leaned one way twist loosely (three quarters of a turn), and an empty thread is drawn as a slow, even twist. Because the number of sections is fixed, the picture cannot be counted. It is `aria-hidden`, with no text inside it; the sentence is its text alternative. Nothing moves, so it needs no reduced-motion variant.

**Locked.** While the Thread Log is locked, the rhythm section says only that the thread is locked, with a link to *Your thread*, and draws nothing.

## 4. The visitor's own cards (`src/services/cards.js`, `src/components/OwnCards.vue`)

**Where they live.** A new `waymarks` store (design §3.6). The design had hoped Phase 2 would need no migration; the visitor's cards need a store of their own, so the database moves to **version 2**. The upgrade only creates the new store; threads and directions are untouched (`storage.test.js` opens a Phase 1 database and checks).

**Making one**, on the Compass page under *Your own cards*: an inward question and an outward gesture (both needed, since a card is a pair), a smaller way if the visitor likes, and a tone or *Leave open*. Each part is capped at 280 characters. The words are kept in the language they were written in (`locale`), and shown with that `lang`, whatever language the interface is in.

**In the deck.** `loadDeck()` puts the visitor's cards after the curated ones, in the deck's shape (`toDeckCard()`: `own: true`, `lang`, plain-string strands). So:

* *Any* draws from both; a tone draws the visitor's cards that have that tone; the new tone **Your own** (`tsumugi:focusMood` = `"own"`) draws only theirs. With none made yet, *Your own* says so and links to the Compass page.
* The card is marked *Your card*. **A smaller way** appears only if the visitor wrote one.
* **Write about this** links the Log entry to the card (`waymarkId: "my-…"`), and the Log shows its question like any other.
* If the curated file cannot be loaded, the visitor's own cards still are.

**Editing and deleting.** Editing keeps the id, so linked entries keep their question. Deleting asks once, and says that entries written from the card stay. Those entries then show no question.

**No writing rules.** The curated deck's rules (no obligation words, no assumed relations) are for words Tsumugi puts in front of people. A visitor's own words are theirs, and are not checked.

## 5. Data (`src/services/exporter.js`, `src/components/DataPanel.vue`, `src/services/clear.js`)

* **Backup:** `{ app: "tsumugi", schemaVersion: 2, exportedAt, threads, compass, waymarks }`. Every record written now carries `schemaVersion: 2`.
* **Import** accepts version 1 and 2. A version 1 backup is migrated forward with `waymarks: []`; its records are normalized to version 2. Own cards are skipped when their id is already here, and refused when their id does not start with `my-`. The import message adds up threads, directions and cards.
* **A Phase 1 Tsumugi refuses a version 2 backup** as *from a newer version* instead of importing it without the visitor's cards. Since the site updates itself, this would only meet someone with an old tab open.
* **Markdown** still holds the thread only. An entry linked to one of the visitor's cards shows that card's question.
* **Forgot the passcode?** still deletes only the thread; directions and cards stay.
* **Clear all Tsumugi data** already deleted the whole `tsumugi` database; its text now names the compass and the visitor's own cards.

## 6. Exit criteria (design §7)

| Criterion | How it is checked |
|---|---|
| Pinning a Compass intention updates atomically (one transaction, at most one pinned) | `tests/storage.test.js`: pinning moves the pin; six pins at once leave exactly one; a pin on a missing id changes nothing; imports keep at most one. `tests/compass.test.js`: the Pin button moves the pin, and only one button shows as pressed |
| The rhythm view shows no counts, percentages, streaks or dates | `tests/rhythm.test.js`: every rhythm has a sentence in every language without digits or placeholders, none suggests correcting the balance, and the woven line has the same number of points for any number of entries. `tests/compass.test.js`: the rendered section has no digits in en, ja or id, no `progress`, `meter` or `time` element, and an `aria-hidden` picture with no text; nothing is shown while the Log is locked |
| The About page explains how the Compass differs from Ishizue's stones | `tests/compass.test.js`, in all three languages; also said on the Compass page |
| Still zero external requests; Phase 1 criteria hold | All Phase 1 tests still pass; a Playwright run of the built app (Compass, own card, four entries, Spindle, backup) recorded no request outside the app's origin and no console errors, and the backup was version 2 with the card in it |

The Japanese and Indonesian text added in this phase should be reviewed by a fluent speaker. The font subset has been rebuilt for it (`npm run fonts`).
