#!/usr/bin/env python3
"""Draw the Tsumugi lockup (docs/BRAND.md §2): the mark, then 紡ぎ in Shippori
Mincho SemiBold and *Tsumugi* in Regular, as in the app header.

The mark is taken from docs/brand/mark.svg and mark-reversed.svg (written by
`npm run brand`), and the type is converted to outlines from the bundled font
subset, so the SVGs look the same wherever they are shown (GitHub renders SVG
images without web fonts). Writes docs/brand/lockup.svg and lockup-reversed.svg.
After Ishizue's scripts/build-lockup.py.

    pip install fonttools brotli
    npm run brand && npm run lockup
"""
import pathlib
import re

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = ROOT / "src" / "assets" / "fonts"
OUT = ROOT / "docs" / "brand"

THEMES = {
    "lockup.svg": dict(mark="mark.svg", ink="#1a1b1e", muted="#5f5b52", title="for light grounds"),
    "lockup-reversed.svg": dict(mark="mark-reversed.svg", ink="#ece6d6", muted="#b5ad9c", title="for dark grounds"),
}


def mark_shapes(name):
    """The shapes inside a mark SVG, without its <svg> and <title>."""
    svg = (OUT / name).read_text(encoding="utf-8")
    return re.search(r"</title>(.*)</svg>", svg, re.S).group(1).strip()


def outline(font, text, x, baseline, size, tracking=0.0):
    """Return an SVG path for `text`, starting at x, and the x where it ends."""
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    scale = size / font["head"].unitsPerEm
    parts = []
    for char in text:
        name = cmap[ord(char)]
        pen = SVGPathPen(glyphs)
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, baseline)))
        parts.append(pen.getCommands())
        x += glyphs[name].width * scale + tracking * size
    return " ".join(p for p in parts if p), x - tracking * size


def main():
    semibold = TTFont(FONTS / "shippori-mincho-600.woff2")
    regular = TTFont(FONTS / "shippori-mincho-400.woff2")
    kanji, end = outline(semibold, "紡ぎ", 80, 47, 40, tracking=0.04)
    latin, width = outline(regular, "Tsumugi", end + 16, 47, 30, tracking=0.08)
    width = round(width + 4)
    for name, c in THEMES.items():
        svg = (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 64" width="{width}" height="64" role="img">'
            f"<title>Tsumugi 紡ぎ, {c['title']}</title>"
            + mark_shapes(c["mark"])
            + f'<path d="{kanji}" fill="{c["ink"]}"/>'
            + f'<path d="{latin}" fill="{c["muted"]}"/>'
            + "</svg>\n"
        )
        (OUT / name).write_text(svg, encoding="utf-8")
        print(f"docs/brand/{name}")


if __name__ == "__main__":
    main()
