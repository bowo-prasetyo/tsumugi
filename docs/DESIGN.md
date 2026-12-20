# Software Design Document: *Tsumugi* (紡ぎ) — A Quiet Companion for Weaving Inward Reflection and Outward Care

| | |
|---|---|
| **Document version** | 1.3 (Updated as Phase 3 was built) |
| **Status** | Phases 1, 2 and 3 built (see [PHASE1.md](PHASE1.md), [PHASE2.md](PHASE2.md), [PHASE3.md](PHASE3.md)) |
| **Companion projects** | [*Engawa*](https://github.com/bowo-prasetyo/engawa) (縁側), [*Tsugite*](https://github.com/bowo-prasetyo/tsugite) (継手), and [*Ishizue*](https://github.com/bowo-prasetyo/ishizue) (礎) — part of the same open-source sanctuary suite |
| **License** | MPL-2.0 |
| **Target hosting** | GitHub Pages (static, client-only) |
| **Core stack** | Vue 3 (Composition API), Vue Router (hash mode), Vite, IndexedDB, Service Worker (PWA) |

### Changes in 1.3

* Avenues carry four localized fields (`title`, `invitation`, `carry`, `atHome`) in one of four settings, and are validated like outward waymarks (§4.3, [PHASE3.md](PHASE3.md)).
* The example file shared with Tsugite was written on Tsugite's side, which shipped first; `npm run validate:upstream` checks that both copies are byte-identical (§4.3).

### Changes in 1.2

* The visitor's own cards are kept in a new `waymarks` store: the database moves to version 2 and records and backups to schema version 2 (§3, §3.5, §3.6).

### Changes in 1.1

* The home view is the **Spindle** (`SpindleView.vue`), not the "Loom": Tsugite already has a fable *Loom* (`LoomView.vue`, `loom.js`), and *tsumugi* is spinning, not weaving (§1.1, §4.1).
* The Tsugite fragment export now follows the Ishizue pattern exactly: a shared fixture in both repositories, a `TSUMUGI_BRIDGE.md` and `tsumugiBridge.js` on Tsugite's side, Tsugite ships first, and fragments arrive in Tsugite as `kind: "tsumugi"` (Tsugite's own `line` kind means a verse stanza) (§4.3, §7).
* The visitor chooses which part of a Thread entry travels to Tsugite; each fragment is capped at 280 characters (§4.3).
* `dimension` is derived from which fields are filled in, never stored (§3.1).
* Outward waymarks always have a small, at-home form, and an undone gesture is never framed as a failure (§4.1, §6).
* Thread entries mention other people, so the Thread Log offers an optional lock (as Engawa's journal does) and exports carry a plain warning (§4.1, §6).
* The Compass is distinguished from Ishizue's Personal Stones (§3.2).
* The Phase 2 rhythm view is words and a woven-line picture only, never counts (§4.2).
* The sibling-repository work is listed in full: isolation tests, `siblings.js`, About pages, Tsugite's bridge (§2.4).
* Each language has its own page (`./`, `./ja/`, `./id/`) for search engines, built as in Engawa and Tsugite (§2.5).
* The repository structure adds the files every sibling has: `NotFoundView.vue`, `updates.js`, `siblings.js`, brand docs, font subsetting, and the `i18n`, `fonts` and `siblings` tests (§5).
* "Healing without medicine" is reworded so the inspiration cannot be read as anti-medical (§1.2).

---

## 1. Name & Philosophy

### 1.1 Why *Tsumugi* (紡ぎ)?

In Japanese textile craft, ***tsumugi*** refers to drawing raw, separate fibers—such as silk floss or cotton—and spinning them together into a continuous, resilient thread ready to be woven into everyday cloth (such as traditional *tsumugi* pongee fabric, prized for its quiet texture, warmth, and durability in daily wear).

The name captures the core philosophy of the fourth sibling in the sanctuary suite:

1. **Two Strands Spun Into One Thread:** Inward contemplation and outward social participation are not competing paths; they are two dimensions of a single human life. Left alone, raw fibers snap easily—pure withdrawal can drift into isolation, while constant outward busyness without reflection loses its center. Spun together, inward stillness gives clarity, warmth, and direction to outward care.
2. **Wali Songo *Dakwah Kultural* & Whole-Life Care:** Inspired by the Wali Songo's model of weaving spiritual depth directly into everyday community life—through neighborly presence, practical generosity, art, and shared social care—rather than separating inner devotion from service to people around us.

The metaphor is deliberately **spinning, not weaving**. The suite already has a loom: Tsugite's fable loom weaves fragments into tales. Tsumugi comes before the loom; it makes the thread. Its home screen is therefore the **Spindle** (after the *tsumugi-guruma*, the spinning wheel), and Tsumugi never uses "loom" or "weave" as the name of a screen or feature.

Together, the four open-source applications form one cohesive sanctuary:

* ***Engawa* (縁側):** The veranda — where you sit and breathe in unhurried evening stillness.
* ***Tsugite* (継手):** The joinery — where you gather and bind small everyday fragments into creative works.
* ***Ishizue* (礎):** The foundation stone — where you set your weight down and steady yourself in the middle of noise.
* ***Tsumugi* (紡ぎ):** The spun thread — where inward reflection and outward care are twisted into one continuous, livable rhythm.

Of the four, Tsumugi is the only one that faces outward, toward other people. That is the gap it fills.

### 1.2 Inspiration vs. In-App Tone

* **Inspiration (README & documentation):** Drawn from the Wali Songo's integration of contemplative depth with practical social care—care that heals through belonging, service, and reflective awareness, alongside (never instead of) medical and professional help—and from Japanese *tsumugi* textile craft and *ma*. Traditional stories and cultural attributions are described as tradition rather than historical record.
* **In-app content:** Universal, warm, grounded, and non-religious. Visitors of any background can use *Tsumugi* as a private, self-directed companion for balancing reflection and everyday kindness without feeling preached to or categorized.
* **Not a medical or clinical tool:** *Tsumugi* offers gentle self-guided prompts ("waymarks") for reflection and everyday community connection—never medical diagnoses, therapy, or clinical prescriptions. The About page states this plainly and links to real-world human support (`/support.json`).

### 1.3 Core Design Principles

* **Zero-server sovereignty:** No accounts, no cloud database, no analytics, no public social feeds, and no connections between visitors. Everything stays strictly on the visitor's device.
* **Zero-weight, offline-first arrival:** Pure static web app using standard browser capabilities (`IndexedDB`, `localStorage`, Service Worker) with zero AI model downloads and instant startup.
* **Inward and outward paired together:** Prompts and reflections intentionally honor both the inner heart and outward action without turning human kindness into a productivity checklist.
* **Every life can take part:** Outward care is not only for people with free evenings, good health, and friendly neighbors. Every outward waymark has a form that can be done from home, in a few minutes, by someone who is housebound, newly arrived, grieving, or not safe at home (§4.1).
* **A good neighbor on a shared origin:** Hosted on the same GitHub Pages origin as *Engawa*, *Tsugite*, and *Ishizue*, strictly isolating its IndexedDB database, `localStorage` keys, and Cache Storage (§2.2).
* **Unhurried & guilt-free:** No streaks, no numeric "social scores," no counts of good deeds, no push notifications, and no nagging reminders. A waymark that was not acted on is simply set down.
* **Honest & sustainable:** Uses curated, timeless prompts and general community avenues rather than fragile local directories that go stale for a solo open-source maintainer.

---

## 2. System Architecture

Like *Engawa* and *Ishizue*, *Tsumugi* is compiled by Vite into purely static assets hosted on GitHub Pages. It requires no external APIs, no AI runtimes, and no runtime network switches: `index.html` enforces `connect-src 'self'` at all times.

### 2.1 High-Level Architecture

```
+------------------------------------------------------------------------+
|                         Visitor's Web Browser                          |
|                                                                        |
|  index.html  (CSP: connect-src 'self', static & immutable)             |
|  +------------------------------------------------------------------+  |
|  |            Vue 3 SPA + Vue Router (Hash Mode), Vite              |  |
|  |  [Spindle / Today (Home)] | [Thread Log] | [Compass] | [Avenues] |  |
|  +------------------------------------------------------------------+  |
|       |                        |                        |              |
|       v                        v                        v              |
|  +-----------+         +---------------+        +---------------+      |
|  | IndexedDB |         | localStorage  |        | Service       |      |
|  | "tsumugi" |         | "tsumugi:*"   |        | Worker        |      |
|  | database  |         | preferences   |        | (Offline PWA) |      |
|  +-----------+         +---------------+        +---------------+      |
+------------------------------------------------------------------------+
```

### 2.2 Sharing an Origin with *Engawa*, *Tsugite*, and *Ishizue*

GitHub Pages serves all four projects from `https://bowo-prasetyo.github.io` (`/engawa/`, `/tsugite/`, `/ishizue/`, and `/tsumugi/`). Because browsers partition storage **by origin rather than path**, *Tsumugi* enforces strict namespace boundaries:

| Storage | *Tsumugi* uses | Rule |
|---|---|---|
| IndexedDB | database named `tsumugi` | Never open, upgrade, or delete `engawa`, `tsugite`, or `ishizue`. |
| `localStorage` | keys prefixed `tsumugi:` | Never call `localStorage.clear()`; clear by `tsumugi:` prefix only. |
| Cache Storage | caches prefixed `tsumugi-` (PWA plugin `cacheId: "tsumugi"`) | Never delete caches by enumerating `caches.keys()` without filtering by `tsumugi-`. |
| Service Worker | scope `./` (i.e. `/tsumugi/`) | Never register at the origin root. |
| HTTP | — | Never send `Clear-Site-Data`. |

**"Clear all local data"** deletes only the `tsumugi` database, `tsumugi:` keys, and `tsumugi-` caches, with plain confirmation copy.

**Cross-repo isolation tests:**
* `tsumugi/tests/isolation.test.js` seeds *Engawa*-, *Tsugite*-, and *Ishizue*-shaped data (databases, prefixed keys, prefixed caches), runs *Tsumugi*'s clear-all, and asserts that all three neighbors survive intact.
* Small follow-up PRs in *Engawa*, *Tsugite*, and *Ishizue* add `tsumugi` seed entries to their respective `isolation.test.js` suites (§2.4).

### 2.3 Canonical `support.json` Parity

As in *Ishizue*, *Engawa*'s `public/data/support.json` remains the single source of truth for verified human/crisis support contacts:

* `scripts/sync-support.js` copies `support.json` from *Engawa* into `public/data/support.json`.
* `scripts/validate-data.js` and CI (`validate.yml`) verify schema validity and byte parity against *Engawa*'s default branch.

### 2.4 Work in the Sibling Repositories

Adding a fourth app touches the other three. These are small, separate PRs, each in its own repository:

| Repository | Change |
|---|---|
| *Engawa* | `tests/isolation.test.js` seeds `tsumugi` data; `src/services/siblings.js` (or its equivalent) and the About page list Tsumugi, linking to its language pages (§2.5). |
| *Ishizue* | `tests/isolation.test.js` seeds `tsumugi` data; `src/services/siblings.js` adds `tsumugi` to `LANGUAGE_PAGES` as `['ja', 'id']` (§2.5); About page lists Tsumugi. |
| *Tsugite* | `tests/isolation.test.js` seeds `tsumugi` data; `siblings.js` and About page list Tsumugi, linking to its language pages (§2.5); Phase 3 adds the Tsumugi bridge (§4.3). |

Sibling links are plain links the visitor follows, never requests the app makes, so they stay outside the CSP's `connect-src`. Tsumugi's own `src/services/siblings.js` uses absolute addresses (`https://bowo-prasetyo.github.io/<app>/`), so links lead to the real siblings from a fork or local copy.

### 2.5 Language Pages

Tsumugi is one app with client-side language switching, so a crawler would see only English at one address, and the `ja` and `id` versions would never appear in search results. Indonesian matters especially: the Wali Songo inspiration makes Indonesian visitors a core audience. Like *Engawa* and *Tsugite*, Tsumugi therefore gives **every language its own address**, all built from the one `index.html`:

| Address | Language | `<html>` |
|---|---|---|
| `/tsumugi/` | English (also `x-default`) | `lang="en"` |
| `/tsumugi/ja/` | 日本語 | `lang="ja" data-locale="ja"` |
| `/tsumugi/id/` | Bahasa Indonesia | `lang="id" data-locale="id"` |

**Build (`scripts/locale-pages.js`).** A Vite plugin, adapted from Engawa's, writes each page with:
* its own `<title>`, meta description and `<noscript>` text from the language's dictionary (`meta.*` keys in `src/i18n/`);
* a canonical link, `hreflang` links to the other languages and `x-default` to English;
* Open Graph tags (`og:locale` `en_US` / `ja_JP` / `id_ID`, title, description, `social-preview.png`);
* a `sitemap.xml` listing the three pages with their alternates.
* a short introduction inside `<div id="app">` for crawlers that do not run JavaScript: `meta.title` as the one `<h1>`, the About page's opening and "what Tsumugi is, and is not", how it works, and plain links to the sibling apps and the other languages, all in the page's language (`PRERENDER`). The app replaces it when it starts.

**Links crawlers can follow.** The language switcher is a `<select>` and the views are hash routes, so neither gives a crawler a link. The footer of every view (`SiteFooter.vue`), like the introduction, carries plain links to each language's page (with `hreflang`) and to the sibling apps in the page's language. A plain click on a language link switches in place, like the switcher. Below them is a link to Instruments, the page of all Bowo Prasetyo's apps, also in the page's language (`/projects/id/`, `/projects/ja/`, else `/projects/`), with no tracking or query parameters.

Absolute URLs come from `package.json` `"homepage"`, or `TSUMUGI_SITE_URL` for a fork. Without either, the canonical, `hreflang` and Open Graph tags and the sitemap are left out, and everything else still works.

**Which language is shown (`src/i18n/index.js`, `src/i18n/pages.js`):**
1. **A language's own page always shows that language** (`<html data-locale>`), whatever was saved before. A shared or searched `/tsumugi/id/` link is always Indonesian.
2. **The root page** shows the saved `tsumugi:locale`, else the browser's preferred language, else English.
3. **Switching language in the app** saves `tsumugi:locale` and moves the address to that language's page with `history.replaceState`, without a reload, keeping the hash route (`/tsumugi/#/log` → `/tsumugi/id/#/log`).
4. **Data files are found from any page:** `dataUrl(name)` resolves `data/<name>` against the app root, one folder up on a language page, so `waymarks.json` and `support.json` are never fetched from `/tsumugi/ja/data/`.

**Offline.** The service worker is registered at the app root with scope `/tsumugi/`, which already covers `/tsumugi/ja/` and `/tsumugi/id/`. All three pages are precached, so each works offline after the first visit. One worker serves all three, never one per language.

**Siblings.** Each sibling's `siblings.js` lists Tsumugi with language pages `['ja', 'id']`, so its links take a visitor to Tsumugi in their language (§2.4). Tsumugi's own `siblings.js` does the same for Engawa and Tsugite (which have language pages) and links Ishizue at its single page.

---

## 3. Data Model (`tsumugi` IndexedDB & `localStorage`)

Every record and backup carries `schemaVersion` so later phases can migrate data cleanly. The database was created at version 1 with **both** the `threads` and `compass` stores, so the Compass needed no migration. Version 2 (Phase 2) adds a third store, `waymarks`, for the visitor's own cards (§3.6); the upgrade only creates that store and leaves existing records as they are. Records and backups are at schema version 2.

### 3.1 Thread Entries (`threads` store in `tsumugi` IndexedDB)

A private reflection or small outward step recorded by the visitor, capturing how inward awareness and outward action meet.

```json
{
  "schemaVersion": 1,
  "id": "thread-uuid",
  "createdAt": 1797142020000,
  "updatedAt": 1797142020000,
  "waymarkId": "wm-quiet-listening",
  "inwardNote": "Noticed I was rushing through conversations today without really listening.",
  "outwardStep": "Put my phone away during dinner and asked my neighbor how their week has been.",
  "reflection": "Slowing down inside made it much easier to be genuinely present for someone else.",
  "locale": "en"
}
```

* **All three text fields are optional**, but at least one must be non-empty, so there is never pressure to write an essay. Each is trimmed and capped at 2000 characters.
* **`waymarkId`** is `null` for an entry written freely.
* **Dimension is derived, never stored.** `dimensionOf(entry)` returns `"inward"` when only `inwardNote` is filled, `"outward"` when only `outwardStep` is filled, and `"both"` when both are (the inward strand is `inwardNote` or `reflection`, the outward strand is `outwardStep`: so a `reflection` alone counts as `"inward"`, and a reflection on an outward step as `"both"`). Storing it as well would let the two disagree after an edit.
* **Entries often name other people** (a neighbor, a coworker, family). The interface never asks for names, and §6 covers the lock and export warning.

### 3.2 Guiding Compass (`compass` store in `tsumugi` IndexedDB)

Short personal intentions written by the visitor—reminders of the direction they want their daily actions to grow toward.

```json
{
  "schemaVersion": 1,
  "id": "compass-uuid",
  "createdAt": 1797142020000,
  "updatedAt": 1797142020000,
  "text": "Let quiet honesty at home guide how patiently I meet strangers outside.",
  "pinned": true,
  "locale": "en"
}
```

* At most one intention is `pinned` at a time, displayed softly on the Spindle. Pinning is one IndexedDB transaction that unpins the previous intention and pins the new one.
* `text` is trimmed and capped at 280 characters.
* **How the Compass differs from Ishizue's Personal Stones.** Both are short, pinned sentences, so the difference is stated in the interface and the About page: an Ishizue stone is **steadiness**—something to hold when the world is loud, read in the middle of the moment. A Tsumugi compass intention is **direction**—which way the visitor wants their care to go, read before stepping out. The copy and prompts for writing one (e.g. *"Which way do you want your kindness to lean this season?"*) keep that distinction clear.

### 3.3 Preferences (`localStorage` under `tsumugi:*`)

| Key | Values | Default |
|---|---|---|
| `tsumugi:locale` | `"en" \| "ja" \| "id"` | from browser language, else `"en"`; a language page overrides it (§2.5) |
| `tsumugi:theme` | `"system" \| "washi" \| "sumi"` | `"system"` |
| `tsumugi:focusMood` | `"all" \| "restorative" \| "neighborly" \| "service" \| "recentering"` | `"all"` |
| `tsumugi:logLock` | absent, or `{ salt, hash, iterations }`: a salted PBKDF2-SHA-256 hash of the passcode, never the passcode | absent: no lock (§4.1, §6) |

### 3.4 Curated Waymarks (`public/data/waymarks.json`)

```json
{
  "schemaVersion": 1,
  "waymarks": [
    {
      "id": "wm-unspoken-thanks",
      "mood": "neighborly",
      "inward": { "en": "What gratitude have I left unspoken lately?", "ja": "…", "id": "…" },
      "outward": { "en": "Share a brief, sincere note of thanks with someone whose quiet effort often goes unnoticed.", "ja": "…", "id": "…" },
      "outwardAtHome": { "en": "Write that thanks down, even if you never send it.", "ja": "…", "id": "…" }
    }
  ]
}
```

* `mood` is one of `restorative`, `neighborly`, `service`, `recentering`.
* **`outwardAtHome` is required** on every waymark: a smaller form of the gesture that can be done from home, alone, in a few minutes. `validate-data.js` fails the build if it is missing in any locale.

### 3.5 Export Format & Schema Versioning

* JSON backups use `{ "app": "tsumugi", "schemaVersion": N, "exportedAt": ms, "threads": [...], "compass": [...], "waymarks": [...] }`. `waymarks` (the visitor's own cards, §3.6) arrived with version 2; a version 1 backup is brought forward with none. A Phase 1 Tsumugi refuses a version 2 backup as newer, rather than silently leaving the visitor's own cards out.
* Import accepts any version up to the current one and migrates forward; newer schema versions are refused cleanly with a clear message. Duplicate IDs are skipped rather than overwritten.
* Clean Markdown export formats Thread entries chronologically with their inward and outward notes clearly separated.
* The Tsugite fragment file (Phase 3) is a separate shape with its own `kind` and `schemaVersion` (§4.3); it is never mistaken for a backup.

### 3.6 The Visitor's Own Cards (`waymarks` store in `tsumugi` IndexedDB, Phase 2)

```json
{
  "schemaVersion": 2,
  "id": "my-uuid",
  "createdAt": 1797142020000,
  "updatedAt": 1797142020000,
  "mood": "neighborly",
  "inward": "What has the week been asking of me?",
  "outward": "Call someone I have not heard from in a while, on Sunday.",
  "outwardAtHome": "Write them a short message, even if I send it later.",
  "locale": "en"
}
```

* The same shape as a curated waymark (§3.4), except that the words are plain strings in the language the visitor wrote them in (`locale`), not one per language.
* `inward` and `outward` are required (a card is a pair); `outwardAtHome` may be `""`. Each is trimmed and capped at 280 characters.
* `mood` is one of the four tones, or `null` ("leave open").
* Ids start with `my-`, so they never meet a curated id (`wm-…`). A thread entry's `waymarkId` may name one; if the card is deleted, the entry stays and simply shows no question.
* The writing rules for curated outward waymarks (§4.1) are not enforced on the visitor's own words.

---

## 4. Incremental Feature Design

### 4.1 Phase 1: Paired Waymarks & Thread Log (`/#/`) — *The Two Strands*

* **Inspiration:** Spinning inner reflection and outward care together in daily life.
* **Core Experience:**
  * **The Spindle — Today's Paired Waymark (`/#/`):** Presents a calm, unhurried card pairing two gentle prompts side by side:
    1. *Inward Strand:* A brief reflective question (e.g., *"What gratitude have I left unspoken lately?"*).
    2. *Outward Strand:* A small, concrete gesture (e.g., *"Share a brief, sincere note of thanks with someone whose quiet effort often goes unnoticed"*), with its at-home form one tap away (*"A smaller way"*: *"Write that thanks down, even if you never send it."*).
  * **Gentle Mood Filter & Shuffle:** Visitors can filter waymarks by tone (*Restorative*, *Neighborly*, *Small Service*, *Re-centering*) or draw another card without pressure.
  * **No checkboxes on gestures.** A waymark has no "done" state. Visitors can write about it in the Thread Log if they want to; otherwise it is simply set down. Copy never implies that an untried gesture was a failure.
  * **Personal Thread Log (`/#/log`):** Visitors can record an inward note, an outward step, or both—either linked to a Waymark or written freely—and browse past entries in a calm, chronological stream.
  * **Optional Log Lock:** Because entries often mention other people, the Log can be hidden behind a simple local lock, following Engawa's `JournalLock` (`useJournalLock.js`). It is a privacy screen against someone who picks up the device, not encryption, and the copy says so. A passcode (at least 4 characters) is checked against a salted hash; whether the Log is unlocked lives only in memory, so a reload or ten minutes out of sight locks it again. A forgotten passcode cannot be recovered: the visitor can delete the thread and remove the lock, and the waymarks and settings stay.
  * **Local Ownership & Support:** Versioned JSON export/import, Markdown export, `navigator.storage.persist()` request, one-click "Clear all Tsumugi data" (§2.2), and an accessible `/#/support` link backed by synced `support.json`.

#### Writing outward waymarks

The outward strand is where Tsumugi can do the most good and the most harm. Curated waymarks follow these rules, enforced by review and, where possible, by `validate-data.js`:

1. **Small and concrete.** One gesture, minutes not hours, no money required.
2. **Always an at-home form** (`outwardAtHome`, §3.4) that needs no other person to be present or friendly.
3. **No assumed circumstances.** Never assume the visitor has a family, a partner, neighbors they know, a job, good health, or a safe home. "Someone" rather than "your mother".
4. **No obligation language.** Invitations ("you might…", "if it feels right…"), never "you should" or "today, make sure to".
5. **No contact with people who may be unsafe.** Waymarks never suggest reaching out to a specific past relationship, reconnecting with estranged family, or confronting anyone.

### 4.2 Phase 2: Guiding Compass & Gentle Rhythm View (`/#/compass`) — *Direction & Rhythm*

* **Inspiration:** Ensuring outward activity stays anchored in inner meaning, and inward quiet naturally overflows into kindness.
* **Core Experience:**
  * **Personal Compass Intentions:** Visitors write and pin one guiding sentence on the Spindle so daily choices stay connected to deeper values rather than habit or rush.
  * **Non-Judgmental Rhythm View:** A quiet summary of whether recent entries leaned *Inward*, *Outward*, or *Both*, framed purely as gentle awareness ("noticing your rhythm").
    * **Words, not numbers.** A single sentence such as *"Lately your thread has leaned inward."* or *"Lately both strands have been spun together."* No counts, percentages, bars, or dates of last activity.
    * **A woven-line picture.** Optionally, two strands drawn as a single twisted line whose twist tightens where entries were "both" and loosens where they leaned one way. Decorative, `aria-hidden`, with the sentence as its text alternative.
    * **Leaning is never wrong.** An inward season is described as warmly as an outward one; the view never suggests correcting the balance.
  * **Custom Personal Waymarks:** Visitors can save their own recurring paired prompts (for example, a weekly family call paired with a quiet walk) alongside the curated deck in `waymarks.json`. These follow the same shape (§3.4), with `outwardAtHome` optional.

### 4.3 Phase 3: Community Avenues & Suite Interoperability (`/#/avenues`) — *Stepping Outward*

* **Inspiration:** Connecting personal reflection to real-world community life and linking smoothly with the sibling apps.
* **Core Experience:**
  * **Curated Community & Nature Avenues (`avenues.json`):** A static, timeless guide to low-barrier ways of participating in everyday society—such as neighborhood cleanups, local library/community boards, volunteering, shared meals, or quiet walks in public parks—paired with reflection questions to carry along. Each avenue also has an at-home or online form, following §4.1's rules.
  * **Optional Fragment Export to *Tsugite*:** Visitors who also use *Tsugite* can send selected Thread reflections there as a file, so reflections can be woven into vignettes, verses, or keepsake collages while the apps stay decoupled at runtime.

#### The Tsugite contract

This follows the contract Ishizue already keeps with Tsugite (Ishizue's `docs/TSUGITE_CONTRACT.md`, Tsugite's `docs/ISHIZUE_BRIDGE.md`) as closely as possible.

* **A file, never a database read.** Tsugite never opens the `tsumugi` database. In Tsumugi's Thread Log, a **For Tsugite** section lists entries with tick boxes; the visitor saves a file named `tsumugi-for-tsugite-YYYY-MM-DD.json` and brings it in through Tsugite's *Settings → Import a backup*.
* **The visitor chooses the words.** A Thread entry has up to three texts. For each ticked entry, the visitor chooses which one travels—*inward note*, *outward step*, or *reflection* (default: the reflection if present, else the inward note, else the outward step). One entry becomes one fragment.
* **The file:**

```json
{
  "app": "tsumugi",
  "kind": "tsugite-fragments",
  "schemaVersion": 1,
  "exportedAt": 1797206400000,
  "fragments": [
    {
      "kind": "line",
      "text": "Slowing down inside made it much easier to be genuinely present for someone else.",
      "locale": "en",
      "createdAt": 1797142020000,
      "source": { "type": "tsumugi", "threadId": "0b7e4c2a-1d3f-4a5b-8c6d-7e8f9a0b1c2d", "strand": "reflection" }
    }
  ]
}
```

| Field | Tsumugi promises |
|---|---|
| `app` | `"tsumugi"`, as in a backup |
| `kind` | `"tsugite-fragments"`; a backup has no `kind` and carries `threads` instead |
| `schemaVersion` | `1`, separate from the backup's schema version |
| `exportedAt` | milliseconds since the epoch |
| `fragments` | only the entries the visitor ticked, newest first |
| `fragments[].kind` | `"line"`: one piece of text, as in Ishizue's file |
| `fragments[].text` | the chosen text, trimmed, 1 to 280 characters; longer texts cannot be ticked, and the interface says why |
| `fragments[].locale` | `en`, `ja` or `id` |
| `fragments[].createdAt` | the day the entry was written |
| `fragments[].source` | `{ "type": "tsumugi", "threadId": "<uuid>", "strand": "inward" \| "outward" \| "reflection" }`; thread ids are 36-character UUIDs, and never longer than 92 characters, so Tsugite's id `tsumugi-<threadId>` stays within its 100 |

* **Not sent:** the other texts of the entry, the linked waymark, when it was edited, and anything else about the visitor.
* **On Tsugite's side** each fragment becomes a scrap with `kind: "tsumugi"` and a *From Tsumugi* tag. Tsugite's own `line` kind means a verse stanza, which is why the scrap does not keep that name. The scrap id is `tsumugi-<threadId>`, so bringing the same entry in twice does nothing.
* **One example file in both repositories:** `tests/fixtures/tsumugi-for-tsugite.json`.
  * Here, `tests/tsugite-contract.test.js` checks that `toTsugiteFragments()` writes exactly that file for the same entries, pins its keys, and checks the limits.
  * In Tsugite, `tests/tsumugi-bridge.test.js` reads the same file through `src/services/tsumugiBridge.js` and checks the scraps it makes.
* **The contract lives on two pages:** `docs/TSUGITE_CONTRACT.md` here and `docs/TSUMUGI_BRIDGE.md` in Tsugite. When one changes, change the other and the fixture in both.
* **Order of changes:** Tsugite learns to read the file first and ships; only then does Tsumugi start writing it.

---

## 5. Repository Structure

```text
tsumugi/
├── index.html                    # strict CSP: connect-src 'self'
├── vite.config.js                # relative base, CSP plugin, PWA plugin (cacheId "tsumugi")
├── package.json
├── docs/
│   ├── DESIGN.md                 # this document
│   ├── BRAND.md                  # mark, palette, lockup; consistent with the siblings
│   ├── brand/                    # mark, lockup (each also reversed), palette.svg, social-preview.svg
│   └── TSUGITE_CONTRACT.md       # Phase 3: fragment export shape, mirrored in Tsugite's TSUMUGI_BRIDGE.md
├── public/
│   ├── icon.svg, icon-*.png, apple-touch-icon.png, favicon.ico
│   └── data/
│       ├── waymarks.json         # curated paired inward/outward prompts (en, ja, id)
│       ├── avenues.json          # Phase 3 timeless community & nature avenues (en, ja, id), four settings
│       └── support.json          # synced copy of Engawa's file (§2.3); never edited here
├── src/
│   ├── main.js, App.vue, router.js
│   ├── styles/sanctuary.css      # shared palette & typography across all four apps
│   ├── assets/fonts/             # subsetted Shippori Mincho + OFL.txt
│   ├── i18n/                     # UI strings (en, ja, id) incl. meta.* page text, formatters,
│   │                             #   pages.js (pagePath, pageLocale, localeHref, dataUrl; §2.5)
│   ├── brand/mark.js             # the mark and palette as numbers (docs/BRAND.md)
│   ├── components/
│   │   ├── AppHeader.vue
│   │   ├── BrandMark.vue
│   │   ├── WaymarkCard.vue       # the paired inward/outward card
│   │   ├── LogLock.vue           # optional Thread Log lock (after Engawa's JournalLock)
│   │   ├── ThreadRhythm.vue      # Phase 2: the rhythm sentence and woven line
│   │   ├── OwnCards.vue          # Phase 2: make, edit and delete the visitor's own cards
│   │   └── ForTsugite.vue        # Phase 3: choose entries and words, save the file for Tsugite
│   ├── services/
│   │   ├── storage.js            # IndexedDB "tsumugi" (threads, compass & waymarks stores) & migrations
│   │   ├── cards.js              # Phase 2: the visitor's own cards: validation, deck shape
│   │   ├── rhythm.js             # Phase 2: the words-only rhythm and the woven line
│   │   ├── avenues.js            # Phase 3: loads avenues.json
│   │   ├── settings.js           # localStorage, "tsumugi:" prefix only
│   │   ├── clear.js              # prefix-only clear-all (§2.2)
│   │   ├── exporter.js           # versioned JSON, Markdown & Phase 3 Tsugite fragment export
│   │   ├── waymarks.js           # loading, mood filter, shuffle
│   │   ├── threads.js            # dimensionOf() and entry validation
│   │   ├── siblings.js           # absolute links to Engawa, Tsugite & Ishizue (§2.4)
│   │   ├── support.js            # reads synced support.json
│   │   └── updates.js            # service-worker update prompt
│   └── views/
│       ├── SpindleView.vue       # Home: paired inward/outward Waymark & pinned Compass
│       ├── LogView.vue           # Personal Thread Log (inward, outward, or both)
│       ├── CompassView.vue       # Phase 2: Guiding Compass intentions & gentle rhythm view
│       ├── AvenuesView.vue       # Phase 3: Community & nature participation guide
│       ├── SupportView.vue       # Crisis & human support directory
│       ├── AboutView.vue         # Philosophy, privacy, "not a medical tool", shared origin
│       └── NotFoundView.vue
├── tests/
│   ├── isolation.test.js         # clear-all leaves Engawa, Tsugite & Ishizue data intact
│   ├── storage.test.js           # stores, migrations, atomic Compass pinning, own cards
│   ├── rhythm.test.js            # Phase 2: rhythm words, no numbers, the woven line
│   ├── compass.test.js           # Phase 2: Compass page, pinned direction, own cards, About
│   ├── avenues.test.js           # Phase 3: avenues.json rules, the page, the fixture check
│   ├── for-tsugite.test.js       # Phase 3: choosing entries and words, the saved file
│   ├── threads.test.js           # dimensionOf(), field limits
│   ├── exporter.test.js          # JSON/Markdown export/import round trip & migrations
│   ├── data.test.js              # waymarks.json shape, outwardAtHome present in every locale
│   ├── csp.test.js               # built index.html has connect-src 'self'; worker URL check
│   ├── i18n.test.js              # every key present in en, ja, id
│   ├── fonts.test.js             # font subset covers all ja strings
│   ├── siblings.test.js          # sibling URLs, language pages
│   ├── pages.test.js             # built ./, ./ja/, ./id/: lang, title, canonical, hreflang, sitemap
│   ├── updates.test.js
│   ├── fixtures/
│   │   └── tsumugi-for-tsugite.json   # Phase 3: shared with Tsugite
│   └── tsugite-contract.test.js  # Phase 3: exported fragment shape
├── scripts/
│   ├── sync-support.js           # copy support.json from Engawa (§2.3)
│   ├── locale-pages.js           # Vite plugin: per-language pages & sitemap.xml (§2.5)
│   ├── subset-fonts.py           # subset Shippori Mincho to the characters in use
│   ├── build-brand.js            # SVG icons, marks, palette, social card from src/brand/mark.js
│   ├── build-icons.js
│   ├── build-lockup.py
│   └── validate-data.js          # JSON schema, support.json parity, font-subset coverage
└── .github/workflows/
    ├── validate.yml
    └── deploy.yml
```

---

## 6. Privacy, Security & Solo-Maintainer Safety

* **Zero visitor connections:** Like *Engawa*, *Tsugite*, and *Ishizue*, *Tsumugi* has no user accounts, no public feeds, no analytics, and no peer-to-peer communication.
* **Immutable strict CSP:** `connect-src 'self'` is enforced at build time and never loosened. Zero external API calls or model downloads occur.
* **Good neighbor on a shared origin:** Strictly scoped to the `tsumugi` database, `tsumugi:` keys, and `tsumugi-` caches, verified by cross-repository isolation tests (§2.2).
* **Other people's privacy:** Thread entries often mention people who never chose to be written about. Tsumugi never asks for names, offers the optional Log Lock (§4.1), and shows a plain note before JSON or Markdown export: *"This file contains your notes, which may mention other people. Keep it somewhere private."* The Tsugite file carries only the single text the visitor chose (§4.3).
* **Outward care without pressure:** Every outward waymark and avenue has an at-home form; no gesture has a "done" state; copy never assumes a family, neighbors, health, or a safe home (§4.1).
* **Shared visual language across the quartet:** Uses the *washi* (`#F7F4EB`) and *sumi* (`#1A1B1E`) palette, subsetted *Shippori Mincho* typography, WCAG 2.2 AA contrast, and `prefers-reduced-motion` support so *Engawa*, *Tsugite*, *Ishizue*, and *Tsumugi* form one harmonious sanctuary.
* **Clear non-clinical boundaries:** No medical or diagnostic claims in the interface or documentation (§1.2); human support resources stay synced with *Engawa* (§2.3).

---

## 7. Implementation Roadmap & Exit Criteria

1. **Phase 1: Paired Waymarks & Thread Log.** The Spindle's paired inward/outward waymark card with at-home forms (`waymarks.json`), Personal Thread Log (`threads` store in `tsumugi` IndexedDB) with optional lock, versioned JSON and Markdown export/import, synced `support.json`, `en`/`ja`/`id` localization, sibling links, offline PWA support, and per-language pages (`./`, `./ja/`, `./id/`).
   * *Exit criteria:* zero external network requests; works offline after first visit on every language page; `pages.test.js` verifies each built page's `lang`, localized title and description, canonical and `hreflang` links, and the sitemap; a language page always shows its language; export/import round trip and schema migration verified by unit tests; `dimensionOf()` covered by tests; every waymark has `outwardAtHome` in every locale (`data.test.js`); `isolation.test.js` proves clearing *Tsumugi* leaves *Engawa*, *Tsugite*, and *Ishizue* data untouched; isolation tests and sibling links in the three sibling repos updated (§2.4); `support.json` parity check passes in CI.
2. **Phase 2: Guiding Compass & Gentle Rhythm View.** Personal Compass intentions (`compass` store), the words-only rhythm view, and user-created custom Waymarks.
   * *Exit criteria:* pinning a Compass intention updates atomically (one transaction, at most one pinned); the rhythm view shows no counts, percentages, streaks, or dates; the About page explains how the Compass differs from Ishizue's stones.
3. **Phase 3: Community Avenues & Suite Interoperability.** Curated timeless community/nature avenues (`avenues.json`) with at-home forms, and the *Tsugite* fragment export (`TSUGITE_CONTRACT.md`).
   * *Exit criteria:* Tsugite's `tsumugiBridge.js`, `docs/TSUMUGI_BRIDGE.md` and `tests/tsumugi-bridge.test.js` have shipped first; `tests/fixtures/tsumugi-for-tsugite.json` is byte-identical in both repositories; `tsugite-contract.test.js` passes here; an exported Thread reflection imports cleanly into *Tsugite* as a scrap with `kind: "tsumugi"`, id `tsumugi-<threadId>`, and `source.type: "tsumugi"`, and importing it twice adds nothing.
