# Tsumugi Brand Identity

How Tsumugi looks, and why. This complements [DESIGN.md §6](DESIGN.md) ("Shared visual language across the quartet") and the brand guides of its siblings, [Engawa](https://github.com/bowo-prasetyo/engawa/blob/main/docs/BRAND.md), [Tsugite](https://github.com/bowo-prasetyo/tsugite/blob/main/docs/BRAND.md) and [Ishizue](https://github.com/bowo-prasetyo/ishizue/blob/main/docs/BRAND.md).

<p>
  <img src="brand/lockup.svg" alt="Tsumugi 紡ぎ: the mark beside the wordmark" width="325" height="64" />
  &nbsp;
  <img src="../public/icon.svg" alt="The Tsumugi icon tile" width="64" height="64" />
</p>

## 1. What the brand has to say

Engawa is the veranda to **rest**, Tsugite the bench to **gather and bind**, Ishizue the foundation to **stand**. Tsumugi is where two strands, the inner life and care for others, are **spun into one thread** and carried out of the house. It is the only one of the four that faces outward, toward other people. Its identity has three jobs:

* **Be the house's fourth room.** Same paper and ink, same Mincho type, same pace and the same rules: no counts, no badges, nothing that pulls people back. Side by side, the four icons are one family: a solid Kinari object on a dark tile, drawn in straight edges, with one colour that is the room's own (Engawa's lantern amber, Tsugite's kintsugi gold, Ishizue's moss, Tsumugi's murasaki).
* **Show two things becoming one, then going out.** Neither strand wins: the thread is both, wrap after wrap. And the thread does not stay on the reel; its end leads out of the frame.
* **Stay universal, and nobody else's symbol.** Japanese textile craft and the Wali Songo's way of weaving care into everyday life, with no religious or national emblem: no circles or discs, no crosses, no knots, no script used as an emblem. The mark is a tool from the house, like its siblings' eave, pillar and stone.

### Why the first draft was retired

The first mark drew two curved strands twisting twice around each other. At tab sizes it read as a **DNA double helix**: a biotech and medical sign, wrong for an app that says plainly it is not a clinical tool. Its thin curves were also the only line drawing in a family of solid, straight-edged shapes. The thread reel keeps the idea (two strands, one thread) in the family's own language.

## 2. The mark

<p>
  <img src="brand/mark.svg" alt="The Tsumugi mark, for light grounds" width="96" height="96" />
  &nbsp;
  <img src="brand/mark-reversed.svg" alt="The Tsumugi mark, for dark grounds" width="96" height="96" style="background:#1a1b1e" />
</p>

An *itomaki* (糸巻き), a thread reel, seen from the side. The thread on it is wound from two strands, and its loose end runs out past the reel to the right.

| Element | What it is | What it stands for |
|---|---|---|
| The two flanges | The reel's ends, in ink by day and Kinari by night | The visitor's own days, which hold the thread. They echo Engawa's eave and floor: the same house |
| The wraps, alternating | Spun thread wound onto the reel, one wrap ink, the next murasaki | The two strands of every card: a question held inside (ink) and a kindness carried out (murasaki). They alternate, so neither leads, and together they are one thread |
| The slant | Each wrap rises toward the right | The twist of spun yarn, leaning gently outward |
| The loose end | The thread's end, murasaki, drawn out past the reel's edge | The outward strand, carried into the day. It passes the edge of the reel as Engawa's floor passes its post into the garden |
| The gaps | 2 units of open ground between flanges and wraps | *Ma* (間), the room left open. Nothing is packed tight |

The home screen is the **Spindle**, after the spinning wheel that makes the thread (DESIGN.md §1.1). The mark is where that thread is kept, and where its end is drawn from. It is spinning, not weaving: no loom, no cloth.

The mark reads left to right, as Engawa's does: the reel (the inner room) on the left, the loose end reaching out on the right.

### Construction

Drawn on a 64-unit grid. The single source is [`src/brand/mark.js`](../src/brand/mark.js): [`BrandMark.vue`](../src/components/BrandMark.vue) draws the header mark from it at runtime, and `npm run brand` writes every SVG from it. `tests/brand.test.js` fails if a generated file falls out of step.

* Flanges: 38 × 6 at (8, 6) and (8, 52), corner radius 2.
* Wound thread: the area from x = 13 to 41, y = 14 to 50.
* Wraps: bands 7 units thick with 2-unit gaps, each rising 10 units from left to right, clipped to that area. Counted up from the bottom they are murasaki, ink, murasaki, ink, murasaki; the lowest is the wrap the loose end leaves from.
* Loose end: `M41 43.5H58`, 3 units wide with a round cap, ending 12 units beyond the flanges.
* Only straight edges and the end's cap: no circles, curves or crossings.

**Small-size mark** (`SMALL` in the same file, used by `public/favicon.svg` for 16 to 23 px): flanges 42 × 8, wraps 9 units thick with 3-unit gaps, a 5-unit end, so the two colours stay apart at 16 px.

### Using the mark

* **Clear space:** at least one flange height (6 units) on every side.
* **Smallest size:** 24 px for the full mark; from 16 to 23 px use the small-size tile, `public/favicon.svg`.
* **Colours:** on light grounds, flanges and inward wraps in ink (Sumi or the text colour), outward wraps and loose end in Murasaki; on dark grounds, Kinari and Fuji. Never make every wrap one colour, swap which wrap the end leaves from, mirror the mark (the end leads right), close the gaps, tie the end in a knot, add a needle, or put the reel on a circle.
* **With the name:** 紡ぎ (Shippori Mincho SemiBold) then *Tsumugi* (Regular, muted, tracked 0.08 em) to the right, as in the app header and `docs/brand/lockup.svg`. In Japanese the Latin name may be left out.

## 3. Colour

<img src="brand/palette.svg" alt="The palette: Washi, Kinari, Sumi, Murasaki, Fuji, Koki-murasaki and Bengara" width="784" height="96" />

**Shared with Engawa, Tsugite and Ishizue:** the grounds and supporting colours, so the four apps are one house.

| Name | Hex | Role |
|---|---|---|
| **Washi** 和紙, paper | `#F7F4EB` | Day ground |
| **Kinari** 生成, unbleached cloth | `#ECE6D6` | Day raised surfaces; night text; the reel and inward wraps on dark grounds |
| **Sumi** 墨, ink | `#1A1B1E` | Night ground; the reel and inward wraps on light grounds |
| **Bengara** 弁柄, red ochre | `#8A3324` (night `#E59A8A`) | Warnings and destructive actions only |

**Tsumugi's own:** the dye pot.

| Name | Hex | Role |
|---|---|---|
| **Murasaki** 紫, gromwell purple | `#634B7F` | Day accent: links, primary buttons, focus ring, form controls, the outward rule on cards; the outward wraps on light grounds |
| **Fuji** 藤, wisteria | `#C3B0DB` | Night accent; the outward wraps and loose end on dark grounds, and in the icon |
| **Koki-murasaki** 濃紫, deep purple | `#362545` | The icon tile; the installed app's title bar; the social card's ground |
| Inward rule, by day | `#8C8574` | The inward strand's rule on cards and entries (a graphic, never text); Kinari by night |

**Why purple.** Each room's colour is a material of the house: Engawa's lantern, Tsugite's indigo cloth and gold, Ishizue's moss. Tsumugi's is a dye. *Murasaki* comes from the root of the gromwell (*murasaki*, 紫草), one of the oldest dyes for silk thread in Japan, and in *tsumugi* the thread is dyed before it is woven. Purple is also, literally, a mixed colour: the red of warm care and the blue of quiet reflection, met in one hue. It is far from the siblings' amber, indigo and moss, so the four tiles are told apart at a glance, and it carries no meaning of warning, success or alarm.

**Why Koki-murasaki was lifted.** The first tile, `#2B2133`, was the darkest and greyest of the four (OKLab lightness 0.27, chroma 0.04), so it sank into Sumi on dark browser chrome. `#362545` sits at the siblings' level (Kon is 0.30 / 0.06, Koke-fuka 0.34 / 0.04) and still holds Kinari at 11.2 : 1.

**Proportions.** Mostly ground, then text, then a little purple. Murasaki is never a large fill inside the app. Koki-murasaki appears only in the icon, the installed title bar and the social card; inside the app the grounds stay Washi and Sumi, like the siblings'.

### Contrast (WCAG 2.2)

| Pair | Ratio |
|---|---|
| Text `#2B2A27` on Washi | 13.05 |
| Muted `#5F5B52` on Washi / Kinari | 6.15 / 5.43 |
| Murasaki on Washi / surface `#FBF9F3` / Kinari | 6.72 / 7.01 / 5.93 |
| Washi on a Murasaki button | 6.72 |
| Kinari on Sumi | 13.82 |
| Muted `#B5AD9C` on Sumi | 7.73 |
| Fuji on Sumi / soft `#24262A` / raised `#2D3035` | 8.65 / 7.62 / 6.66 |
| Sumi on a Fuji button | 8.65 |
| Kinari / Fuji / Usu-murasaki `#CFC4D8` on Koki-murasaki (icon, social card) | 11.18 / 7.00 / 8.32 |
| Inward rule `#8C8574` on Washi (a graphic, which needs 3 : 1) | 3.34 |

All text pairs meet AA, and the accents meet AAA. `tests/brand.test.js` checks the accent pairs.

### In code

Named tokens at the top of [`src/styles/sanctuary.css`](../src/styles/sanctuary.css) (`--washi`, `--kinari`, `--sumi`, `--murasaki`, `--fuji`, `--koki-murasaki` …), the same values as `PALETTE` in [`src/brand/mark.js`](../src/brand/mark.js). Components use only the role tokens, which switch with the theme:

| Role token | Day (`washi`) | Night (`sumi`) |
|---|---|---|
| `--bg` | Washi | Sumi |
| `--text` | `#2B2A27` | Kinari |
| `--accent` | Murasaki | Fuji |
| `--accent-soft` | Murasaki at 12 % | Fuji at 14 % |
| `--strand-in` | `#8C8574` | Kinari |
| `--selection` | Murasaki at 22 % | Fuji at 28 % |
| `--danger` | Bengara | `#E59A8A` |

Form controls inherit `accent-color: var(--accent)`. The browser's `theme-color` follows the theme (Washi by day, Sumi by night); the installed app's is Koki-murasaki.

## 4. Typography

Shared with the siblings: **Shippori Mincho** (self-hosted subset, SIL OFL 1.1) for the wordmark, headings and the words of each card; the **system sans** for body text and everything the visitor writes; line height 1.8.

## 5. Icons, favicon and social preview

`npm run brand` writes the SVG sources from `src/brand/mark.js`; `npm run icons` renders every PNG and `favicon.ico` from them (needs Playwright's Chromium); `npm run lockup` draws the lockups with the type as outlines (needs `pip install fonttools brotli`). Run them in that order.

| File | Use |
|---|---|
| `public/icon.svg` | Scalable app icon: the full mark on a rounded Koki-murasaki tile. |
| `public/favicon.svg` | The browser tab: the small-size mark on the same tile. |
| `public/favicon.ico` | 16, 32 and 48 px for browsers and tools that read nothing else. |
| `public/apple-touch-icon.png` | 180 px, full bleed (iOS rounds it). |
| `public/icon-192.png`, `icon-512.png` | Install icons. |
| `public/icon-maskable-512.png` | Android adaptive icon; the mark inside the 80 % safe zone. |
| `docs/brand/mark.svg`, `mark-reversed.svg` | The mark alone, for light and dark grounds. |
| `docs/brand/lockup.svg`, `lockup-reversed.svg` | Mark and wordmark, type as outlines. |
| `docs/brand/palette.svg` | The swatches above. |
| `docs/brand/social-preview.png` (from `social-preview.svg`) | Link previews (`og:image`) and the repository's social preview, 1280 × 640. Not precached by the service worker. |

<img src="brand/social-preview.png" alt="Tsumugi's social preview: the mark, 紡ぎ Tsumugi, and the tagline in English, Japanese and Indonesian on deep purple" width="640" height="320" />

**The social preview** is set on Koki-murasaki: Engawa's card is the night, Tsugite's the day, Ishizue's the ground under the garden, Tsumugi's the dye pot. It shows the mark, 紡ぎ Tsumugi, the subtitle of the page title in English, Japanese and Indonesian (read from `src/i18n`), a Fuji rule as calm as the thread's loose end, and four plain facts, one naming all three siblings. Everything sits inside the central 1200 × 628, so crops to 1.91 : 1 lose only ground. GitHub has no API for the repository's social preview: a maintainer uploads `docs/brand/social-preview.png` under **Settings → General → Social preview**.

## 6. Voice, briefly

Plain, warm and unhurried: "Two strands for today", "A smaller way", "Need a person?". Invitations, never instructions with exclamation marks; no counts, streaks or scores; an untried kindness is simply set down, never a failure.
