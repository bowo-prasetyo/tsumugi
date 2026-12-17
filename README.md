# Tsumugi 紡ぎ

*Inward reflection and outward care, spun into one thread.*

<img src="public/icon.svg" alt="The Tsumugi icon: a thread reel wound with two strands, its loose end running outward" width="72" height="72" />

Tsumugi is a quiet, private web app. Each day it offers a card with two strands: a question to hold inside, and a small kindness to carry out, always with a smaller way that can be done from home, alone, in a few minutes. If you like, you keep a private thread of how the two met.

On the **Compass** page you can pin one short direction for your care above each day's card, read in a single sentence which way your thread has leaned lately (words only, never numbers), and make cards of your own to join the deck.

The **Avenues** page is a timeless guide to everyday ways into shared life (a walk where others walk, a shared meal, the library, an hour of help), each with a question to carry along and a way to take part from home or online. And if you also use [Tsugite](https://github.com/bowo-prasetyo/tsugite), you can carry chosen words from your thread there as a file.

No accounts, no tracking, no streaks or scores. Everything stays in your browser, and it works offline.

**Live:** https://bowo-prasetyo.github.io/tsumugi/ · [日本語](https://bowo-prasetyo.github.io/tsumugi/ja/) · [Bahasa Indonesia](https://bowo-prasetyo.github.io/tsumugi/id/)

## The sanctuary suite

Tsumugi is the fourth of five sibling apps, sharing one look, one set of privacy rules and one web address:

* [Engawa 縁側](https://github.com/bowo-prasetyo/engawa): the veranda, for resting at the end of the day.
* [Tsugite 継手](https://github.com/bowo-prasetyo/tsugite): the joinery, for binding small fragments into creative work.
* [Ishizue 礎](https://github.com/bowo-prasetyo/ishizue): the foundation stone, for steadying yourself in loud moments.
* **Tsumugi 紡ぎ**: the spun thread, for weaving reflection and care into daily life.
* [Shikii 敷居](https://github.com/bowo-prasetyo/shikii): the sill at the doorway, for crossing into shared spaces with care.

## Inspiration

*Tsumugi* is the Japanese craft of drawing loose fibres together and spinning them into a durable thread, prized for everyday cloth. The idea of joining inner and outer life comes from the way tradition remembers the Wali Songo of Java: weaving spiritual depth into ordinary community life through neighbourliness, generosity, art and shared care, rather than keeping devotion apart from the people nearby. These are described as tradition, not historical record, and the app itself is non-religious.

**Tsumugi is not a medical or clinical tool.** It offers gentle prompts, never diagnosis or therapy. Its *Need a person?* page lists verified helplines, kept in step with Engawa's.

## Development

```bash
npm ci
```

```bash
npm run dev
```

```bash
npm run check
```

`npm run check` validates the data files, runs the tests and builds. Other scripts:

| Script | What it does |
|---|---|
| `npm run validate:upstream` | Also checks `public/data/support.json` against Engawa's, and the example file in `tests/fixtures/` against Tsugite's |
| `npm run sync:support` | Copies `support.json` from Engawa, the source of truth |
| `npm run fonts` | Rebuilds the Shippori Mincho subset (needs `pip install fonttools brotli`) |
| `npm run brand` | Writes the SVG icons, marks, palette and social preview from `src/brand/mark.js` |
| `npm run icons` | Renders the PNG icons, `favicon.ico` and social preview (needs Playwright) |
| `npm run lockup` | Draws the lockups with the type as outlines (needs `pip install fonttools brotli`) |

## Documents

* [docs/DESIGN.md](docs/DESIGN.md): the design.
* [docs/PHASE1.md](docs/PHASE1.md): how Phase 1 is built and checked.
* [docs/PHASE2.md](docs/PHASE2.md): how Phase 2 (the Compass, the rhythm view, your own cards) is built and checked.
* [docs/PHASE3.md](docs/PHASE3.md): how Phase 3 (Avenues, For Tsugite) is built and checked.
* [docs/TSUGITE_CONTRACT.md](docs/TSUGITE_CONTRACT.md): the file Tsumugi gives Tsugite.
* [docs/BRAND.md](docs/BRAND.md): the mark, colours and type.

## License

[Mozilla Public License 2.0](LICENSE). Shippori Mincho is under the SIL Open Font License 1.1 (`src/assets/fonts/OFL.txt`).
