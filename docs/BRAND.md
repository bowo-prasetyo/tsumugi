# Tsumugi Brand Identity

How Tsumugi looks, and why. This complements [DESIGN.md §6](DESIGN.md) ("Shared visual language across the quartet") and the brand guides of its siblings, [Engawa](https://github.com/bowo-prasetyo/engawa/blob/main/docs/BRAND.md), [Tsugite](https://github.com/bowo-prasetyo/tsugite/blob/main/docs/BRAND.md) and [Ishizue](https://github.com/bowo-prasetyo/ishizue/blob/main/docs/BRAND.md).

<p>
  <img src="brand/mark.svg" alt="The Tsumugi mark, for light grounds" width="96" height="96" />
  &nbsp;
  <img src="../public/icon.svg" alt="The Tsumugi icon tile" width="96" height="96" />
</p>

## 1. What the brand has to say

Engawa is the veranda to **rest**, Tsugite the bench to **gather and bind**, Ishizue the foundation to **stand**. Tsumugi is the spindle where two strands, the inner life and care for others, are **spun into one**. Its identity has three jobs:

* **Be the house's fourth room.** Same paper and ink, same Mincho type, same pace and the same rules: no counts, no badges, nothing that pulls people back. A light line drawing on a dark tile, with one colour that is the room's own (Engawa's lantern amber, Tsugite's kintsugi gold, Ishizue's moss, Tsumugi's murasaki).
* **Show two things becoming one.** The mark is about joining, not about either strand winning.
* **Stay universal.** Inspired by the Wali Songo and Japanese textile craft, but with no religious or national emblem: no crosses (the first draft's spindle whorl made one, and was dropped), no circles or discs, no script used as an emblem. The mark is a piece of thread.

## 2. The mark

Two loose strands come down from the top, twist around each other twice (each passing over the other once) and leave as a single thread that trails away to the right, as spun yarn leaves the hand.

| Element | Colour | Stands for |
|---|---|---|
| The left-hand strand, and the finished thread | ink by day, Kinari by night | The inward strand: quiet reflection |
| The right-hand strand | murasaki | The outward strand: care for others |
| The twist | both, alternating on top | Neither strand leads; each holds the other |
| The trailing thread | the inward colour | What the visitor carries into the day |

### Construction

Drawn on a 64-unit grid with 4.5-unit round-capped strokes and no fills. The sources are `public/icon.svg` (the tile), `public/favicon.svg` (6.5-unit strokes for 16–23 px), `docs/brand/mark.svg`, `docs/brand/mark-reversed.svg` and [`BrandMark.vue`](../src/components/BrandMark.vue); all use the same paths:

* Inward strand, upper half: `M14 4C14 17 42 17 42 27`
* Outward strand: `M42 4C42 17 14 17 14 27C14 36 26 36 26 44`
* Inward strand, lower half, and the thread: `M42 27C42 36 26 36 26 44C26 54 36 58 56 58`

Drawn in that order, so the outward strand passes over at the first crossing and the inward strand at the second.

### Using the mark

* **Clear space:** at least 8 units on every side.
* **Smallest size:** 24 px for the full mark; from 16 to 23 px use `public/favicon.svg`.
* **Colours:** never swap the strands' colours, never make both the same, never add a crossbar, whorl or knot.
* **With the name:** 紡ぎ (Shippori Mincho SemiBold) then *Tsumugi* (Regular, muted, tracked 0.08 em), as in the app header. In Japanese the Latin name may be left out.

## 3. Colour

Shared with the siblings: Washi `#F7F4EB`, Kinari `#ECE6D6`, Sumi `#1A1B1E`, Bengara `#8A3324` (warnings).

Tsumugi's own: **murasaki** (紫), the purple of gromwell-root dye, one of the oldest colours spun into tsumugi silk.

| Name | Hex | Use | Contrast |
|---|---|---|---|
| Murasaki | `#634B7F` | Day accent, links, the outward strand | 6.7:1 on Washi |
| Murasaki by night | `#C3B0DB` | Night accent; the outward strand in the icon | 8.6:1 on Sumi |
| Koki-murasaki 濃紫 | `#2B2133` | The icon tile, the installed app's title bar, the social preview | Kinari on it 12.3:1 |
| Inward strand by day | `#8C8574` | The inward rule on cards and entries (a graphic, not text) | 3.3:1 on Washi |

## 4. Files

`npm run icons` renders `public/icon-*.png`, `apple-touch-icon.png`, `favicon.ico` and `docs/brand/social-preview.png` from the SVG sources with Playwright's Chromium, using the bundled font subset (run `npm run fonts` first if strings changed).
