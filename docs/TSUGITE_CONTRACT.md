# The Tsugite Contract

What Tsumugi gives [Tsugite](https://github.com/bowo-prasetyo/tsugite) (継手): chosen words from the thread, as a file, so they can be woven into vignettes, verses, fables and collages there.

This page is one half of a **contract**. Tsugite keeps the other half in [docs/TSUMUGI_BRIDGE.md](https://github.com/bowo-prasetyo/tsugite/blob/main/docs/TSUMUGI_BRIDGE.md). Both repositories hold the same example file, `tests/fixtures/tsumugi-for-tsugite.json`:

* Here, `tests/tsugite-contract.test.js` checks that `toTsugiteFragments()` (`src/services/exporter.js`) writes exactly that file for the same entries and choices, pins its keys, and checks the limits.
* There, `tests/tsumugi-bridge.test.js` reads the same file through `src/services/tsumugiBridge.js` and checks the scraps it makes.
* `npm run validate:upstream` (run in CI) checks that the two copies are byte-identical.

When one side changes, change the other, and the fixture in both.

## 1. Principles

* **A file, never a database read.** Tsugite never opens the `tsumugi` database. The visitor saves a file here and brings it in through Tsugite's *Settings → Import a backup*.
* **The visitor chooses the words.** In *Your thread*, the **For Tsugite** section lists entries with tick boxes. For each ticked entry, the visitor chooses which one of its texts travels: the inward note, the outward step or the reflection. The default is the reflection if there is one, else the inward note, else the outward step. One entry becomes one fragment.
* **Nothing else travels.** Thread entries often mention other people. The file holds only the chosen text, its language, the day it was written and which strand it was. Not sent: the entry's other texts, its linked card, when it was edited, the Compass, the visitor's own cards, anything else about the visitor.
* **Behind the lock.** For Tsugite is part of the Log, so it is hidden while the Log is locked.
* **Tsugite shipped first.** Tsugite learned to read this file before Tsumugi started writing it (Tsugite's pull request #17).

## 2. The file

Named `tsumugi-for-tsugite-YYYY-MM-DD.json`, so it is never mistaken for a backup (`tsumugi-backup-…`). Importing it here as a backup is refused with a message that it belongs in Tsugite.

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
| `fragments[].text` | the chosen text, trimmed, 1 to 280 characters. A longer text cannot be chosen, and the interface says why; an entry with no text short enough cannot be ticked |
| `fragments[].locale` | `en`, `ja` or `id`: the language the entry was written in |
| `fragments[].createdAt` | the day the entry was written, in milliseconds |
| `fragments[].source` | `{ "type": "tsumugi", "threadId": "<id>", "strand": "inward" \| "outward" \| "reflection" }`. Thread ids are 36-character UUIDs; an entry whose id is longer than 92 characters (only possible from a hand-made backup) cannot be sent, so Tsugite's id `tsumugi-<threadId>` stays within its 100 |

## 3. On Tsugite's side

Each fragment becomes a scrap with `kind: "tsumugi"`, id `tsumugi-<threadId>` and a *From Tsumugi* tag; its page names the strand. Tsugite's own `line` kind means a verse stanza, which is why the scrap does not keep that name. Bringing the same file in twice adds nothing, and edits made in Tsugite are kept. See Tsugite's [TSUMUGI_BRIDGE.md](https://github.com/bowo-prasetyo/tsugite/blob/main/docs/TSUMUGI_BRIDGE.md) §4.

## 4. Changing the contract

1. Change Tsugite's `src/services/tsumugiBridge.js`, `docs/TSUMUGI_BRIDGE.md` and `tests/fixtures/tsumugi-for-tsugite.json` first, so it can read the new shape, and ship it.
2. Copy the fixture here byte for byte, then change `src/services/exporter.js` and this page to match. `npm run validate:upstream` fails until the two copies agree.
3. A breaking change raises `schemaVersion`.
