#!/usr/bin/env python3
"""Draws the tab icon (favicon) of the app and prints its <link> tag.

The icon is a navy tile with an amber bar and the letter ര [U+0D30] below it. The letter is kept
as an outline, so the icon looks the same on every system whatever fonts it has.

  python3 make_favicon.py            # prints the <link rel="icon"> line that generate_app.py carries
  python3 make_favicon.py --sheet    # also writes favicon_out/: candidates and pages that compare them

Needs fontTools (pip install fonttools) and Noto Serif Malayalam (SIL Open Font License 1.1)
saved next to this script as NotoSerifMalayalam-wght.ttf:
  https://github.com/google/fonts/raw/main/ofl/notoserifmalayalam/NotoSerifMalayalam%5Bwght%5D.ttf
"""
import pathlib
import sys

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / 'favicon_out'
FONT = HERE / 'NotoSerifMalayalam-wght.ttf'

TILE = "<rect width='64' height='64' rx='12' fill='#16213A'/>"
BAR = "<rect x='10' y='9' width='44' height='4.5' rx='2' fill='#E09F3E'/>"
INK = '#FAF7F2'
# The letter sits in the space under the bar (which ends at y = 13.5), with a little more air below
# it than between it and the bar
LETTER_BOX = (10, 16, 54, 55)
LETTER_HEIGHT = 32    # ink height in the 64-unit tile (the earlier text icon drew it 17 high)


def load_bold():
    return instancer.instantiateVariableFont(TTFont(str(FONT)), {'wght': 700})


def glyph_run(font, text):
    """[(glyph name, x offset in font units)] for `text` set side by side, and the total advance."""
    cmap = font.getBestCmap()
    hmtx = font['hmtx']
    run, x = [], 0
    for ch in text:
        name = cmap[ord(ch)]
        run.append((name, x))
        x += hmtx[name][0]
    return run, x


def run_bounds(font, run):
    glyphs = font.getGlyphSet()
    pen = BoundsPen(glyphs)
    for name, dx in run:
        glyphs[name].draw(TransformPen(pen, (1, 0, 0, 1, dx, 0)))
    return pen.bounds   # xMin, yMin, xMax, yMax in font units, y up


def run_path(font, run, scale, tx, ty):
    """SVG path data of the run: font units times `scale`, y flipped, moved by (tx, ty)."""
    glyphs = font.getGlyphSet()
    pen = SVGPathPen(glyphs, ntos=lambda v: ('%.2f' % v).rstrip('0').rstrip('.'))
    for name, dx in run:
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, tx + dx * scale, ty)))
    return pen.getCommands()


def fit_letter(font, text, box, height=None, width=None):
    """Path data for `text` with its ink centred in `box` (x0, y0, x1, y1), sized by ink height or width."""
    run, _ = glyph_run(font, text)
    x_min, y_min, x_max, y_max = run_bounds(font, run)
    ink_w, ink_h = x_max - x_min, y_max - y_min
    scale = (height / ink_h) if height else (width / ink_w)
    cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
    path = run_path(font, run, scale, cx - (x_min + ink_w / 2) * scale, cy + (y_min + ink_h / 2) * scale)
    return path, (round(ink_w * scale, 2), round(ink_h * scale, 2))


def text_like(font, text, font_size, x_mid, baseline):
    """What <text x=x_mid y=baseline text-anchor=middle font-size=font_size> would draw, as path data."""
    run, advance = glyph_run(font, text)
    scale = font_size / font['head'].unitsPerEm
    x_min, y_min, x_max, y_max = run_bounds(font, run)
    path = run_path(font, run, scale, x_mid - advance * scale / 2, baseline)
    return path, (round((x_max - x_min) * scale, 2), round((y_max - y_min) * scale, 2))


def icon_svg(path):
    return ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>" + TILE + BAR
            + f"<path d='{path}' fill='{INK}'/></svg>")


def data_uri(svg_text):
    """Only <, > and # are percent-encoded, as in the link line of generate_app.py."""
    return 'data:image/svg+xml,' + svg_text.replace('%', '%25').replace('<', '%3C').replace('>', '%3E').replace('#', '%23')


def link_tag(svg_text):
    return '<link rel="icon" type="image/svg+xml" href="' + data_uri(svg_text) + '" />'


def write_sheet(font):
    """Candidates side by side: the earlier small letter, larger letters, and the two-letter രാ."""
    OUT.mkdir(exist_ok=True)
    candidates = {'a_text_30 (before)': text_like(font, '\u0d30', 30, 32, 47)}
    for height in (28, 32, 34):
        candidates[f'b_ra_{height}'] = fit_letter(font, '\u0d30', LETTER_BOX, height=height)
    for width in (38, 42):
        candidates[f'c_raa_{width}'] = fit_letter(font, '\u0d30\u0d3e', LETTER_BOX, width=width)
    rows, pixel_rows = [], []
    for name, (path, ink) in candidates.items():
        svg_text = icon_svg(path)
        slug = name.split(' ')[0]
        (OUT / f'{slug}.svg').write_text(svg_text, encoding='utf-8')
        uri = data_uri(svg_text)
        print(f'{name}: ink {ink[0]} x {ink[1]} of 64, link {len(link_tag(svg_text))} bytes')
        imgs = ''.join(f"<img src=\"{uri}\" width='{s}' height='{s}'>" for s in (16, 32, 48, 96))
        rows.append(f"<div class='row'><code>{name}</code>{imgs}</div>")
        pixel_rows.append(f"<div class='row'><code>{name}</code><canvas data-src=\"{uri}\" data-px='16'></canvas>"
                          f"<canvas data-src=\"{uri}\" data-px='32'></canvas></div>")
    style = ("<!doctype html><meta charset='utf-8'><style>body{margin:0;font:13px sans-serif}"
             ".half{padding:14px 18px}.light{background:#f1f3f4;color:#222}.dark{background:#202124;color:#eee}"
             ".row{display:flex;align-items:center;gap:18px;margin:10px 0}code{width:150px}"
             "canvas{image-rendering:pixelated}</style>")
    (OUT / 'sheet.html').write_text(
        style + "<div class='half light'>" + ''.join(rows) + "</div><div class='half dark'>" + ''.join(rows) + '</div>',
        encoding='utf-8')
    # The same icons drawn at 16 and 32 pixels and blown up, to judge them at real tab size
    (OUT / 'pixel.html').write_text(
        style + "<div class='half light'>" + ''.join(pixel_rows) + '</div>'
        + "<script>for (const c of document.querySelectorAll('canvas')) { const px = +c.dataset.px; c.width = px; c.height = px;"
          " c.style.width = (px === 16 ? 112 : 160) + 'px'; c.style.height = c.style.width; const img = new Image();"
          " img.onload = () => c.getContext('2d').drawImage(img, 0, 0, px, px); img.src = c.dataset.src; }</script>",
        encoding='utf-8')
    # Three of them for a decision: before, the larger letter (in use), and the two letters രാ
    pick = [('Before', 'a_text_30 (before)'), ('Now: larger \u0d30', f'b_ra_{LETTER_HEIGHT}'), ('Alternative: \u0d30\u0d3e', 'c_raa_42')]
    cells = []
    for label, name in pick:
        uri = data_uri(icon_svg(candidates[name][0]))
        cells.append(f"<div class='cell'><div class='label'>{label}</div><div class='icons'>"
                     f"<canvas data-src=\"{uri}\" data-px='16' data-zoom='7'></canvas>"
                     f"<canvas data-src=\"{uri}\" data-px='32' data-zoom='3.5'></canvas>"
                     f"<img src=\"{uri}\" width='112' height='112'></div>"
                     "<div class='sizes'><span>16 px tab</span><span>32 px</span><span>large</span></div></div>")
    (OUT / 'compare.html').write_text(
        "<!doctype html><meta charset='utf-8'><style>body{margin:0;padding:18px 22px;font:14px 'Noto Sans Malayalam',sans-serif;"
        "background:#f4f1ea;color:#2b241d}.cell{margin-bottom:18px}.label{font-weight:700;margin-bottom:8px}"
        ".icons,.sizes{display:grid;grid-template-columns:112px 112px 112px;gap:26px;align-items:center}"
        ".sizes{font-size:12px;color:#6b5f52;margin-top:5px}canvas{image-rendering:pixelated;width:112px;height:112px}</style>"
        + ''.join(cells)
        + "<script>for (const c of document.querySelectorAll('canvas')) { const px = +c.dataset.px; c.width = px; c.height = px;"
          " const img = new Image(); img.onload = () => c.getContext('2d').drawImage(img, 0, 0, px, px); img.src = c.dataset.src; }</script>",
        encoding='utf-8')
    print('wrote', OUT)


def main():
    font = load_bold()
    if '--sheet' in sys.argv:
        write_sheet(font)
    path, ink = fit_letter(font, '\u0d30', LETTER_BOX, height=LETTER_HEIGHT)
    print(f'letter ink: {ink[0]} x {ink[1]} of 64', file=sys.stderr)
    print(link_tag(icon_svg(path)))


if __name__ == '__main__':
    main()
