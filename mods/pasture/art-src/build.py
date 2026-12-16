"""Generate the pasture's pixel SVGs from the ASCII grids in sprites.py, then
render review sheets from those SVGs (the SVGs are what the sheets show).

    uv run --with pillow python mods/pasture/art-src/build.py
    python3 mods/pasture/art-src/build.py --check   # exit 1 if a generated SVG is stale; needs no Pillow

SVGs go to ../art/ (next to this folder); review sheets go to /tmp/pasture-art/,
never into the repository.

Grid conventions:
  - '.' transparent; other chars map to PALETTE.
  - Rows of half width are mirrored to full width (symmetric sprites).
  - Faces (eyes, mouths) are stamped from sprites.EYES / sprites.MOUTHS after
    mirroring, so every species shares one eye style and a mirrored frame keeps
    its highlight on the same side.
  - Outline 'k' is added automatically around every pixel whose char is not
    in NO_OUTLINE (4-neighbourhood); stamped 'k' (eyes, mouths) stay.
"""
import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True  # keep __pycache__ out of the mod folder
sys.path.insert(0, str(Path(__file__).parent))
import sprites  # noqa: E402

ART = Path(__file__).resolve().parent.parent / "art"
SHEETS = Path("/tmp/pasture-art")
PALETTE = sprites.PALETTE
NO_OUTLINE = set("k_")  # '_' = ground shadow, drawn without outline
SHADOW_ALIAS = {"_": "#6b7280"}
CANVAS = 16
DECLARED = 16  # declared SVG px per art px (see to_svg)
HAND_MADE = {"tuft.svg"}  # drawn by hand, not generated; --check leaves it alone


def expand(rows, width):
    if all(len(r) == width // 2 for r in rows):
        rows = [r + r[::-1] for r in rows]
    for i, r in enumerate(rows):
        if len(r) != width:
            raise ValueError(f"row {i} has width {len(r)} (want {width}): {r!r}")
    return [list(r) for r in rows]


def expand_rows(text, width):
    rows = [r.strip() for r in text.strip("\n").splitlines()]
    return ["".join(r) for r in expand(rows, width)]


def mirror(rows):
    return ["".join(reversed(r)) for r in rows]


def stamp(grid, pattern, x, y):
    """Paint `pattern` (rows of chars, '.' = leave as is) with its top-left at x, y."""
    for dy, row in enumerate(pattern):
        for dx, c in enumerate(row):
            if c != ".":
                grid[y + dy][x + dx] = c


def paint_face(grid, face):
    """Eyes are placed symmetrically: (kind, x, y) is the left eye's top-left;
    the right eye mirrors it about the canvas centre (or sits at `right`).
    Mouths are centred unless given an x."""
    w = len(grid[0])
    if "eyes" in face:
        kind, x, y, *right = face["eyes"]
        eye = sprites.EYES[kind]
        stamp(grid, eye, x, y)
        rx = right[0] if right else w - x - len(eye[0])
        stamp(grid, eye, rx, y)
    if "mouth" in face:
        kind, y, *at = face["mouth"]
        mouth = sprites.MOUTHS[kind]
        stamp(grid, mouth, at[0] if at else (w - len(mouth[0])) // 2, y)
    for pattern, x, y in face.get("extra", ()):
        stamp(grid, pattern, x, y)


def outline(grid, name):
    h, w = len(grid), len(grid[0])
    out = [row[:] for row in grid]
    for y in range(h):
        for x in range(w):
            if grid[y][x] != ".":
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and grid[ny][nx] not in NO_OUTLINE | {"."}:
                    out[y][x] = "k"
                    break
    # Warn when a coloured pixel touches the canvas edge (outline would be cut).
    for y in range(h):
        for x in range(w):
            c = grid[y][x]
            if c not in NO_OUTLINE | {"."} and (x in (0, w - 1) or y in (0, h - 1)):
                print(f"  warn: {name}: edge pixel {c!r} at {x},{y}", file=sys.stderr)
    return out


def colour(c):
    return SHADOW_ALIAS.get(c) or PALETTE[c]


def to_svg(grid):
    h, w = len(grid), len(grid[0])
    rects = []
    for y, row in enumerate(grid):
        x = 0
        while x < w:
            c = row[x]
            if c == ".":
                x += 1
                continue
            run = 1
            while x + run < w and row[x + run] == c:
                run += 1
            rects.append(f'<rect x="{x}" y="{y}" width="{run}" height="1" fill="{colour(c)}"/>')
            x += run
    # The declared size is what a desktop notification draws the SVG at before
    # scaling it smoothly to its icon size (KDE Plasma), so declare it large;
    # the mods always set an image's size themselves.
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w * DECLARED}" height="{h * DECLARED}" '
        f'shape-rendering="crispEdges">' + "".join(rects) + "</svg>\n"
    )


def painted(species, pose):
    """One pose's grid with its face, before the outline."""
    poses = sprites.SPECIES[species]
    if pose == "walk-b" and "walk-b" not in poses:
        rows = mirror(expand_rows(poses["walk-a"], CANVAS))
    else:
        rows = expand_rows(poses[pose], CANVAS)
    faces = sprites.FACES[species]
    face = faces.get(pose) or faces["walk-a"]
    if len(rows) != CANVAS:
        raise ValueError(f"{species}-{pose}: {len(rows)} rows, want {CANVAS}")
    grid = [list(r) for r in rows]
    paint_face(grid, face)
    return grid


def creature(species, pose):
    return outline(painted(species, pose), f"{species}-{pose}")


FEET_ROW = 14


def validate_ground(species, pose):
    """Every pose stands on the ground: its lowest drawn row is the feet row."""
    grid = painted(species, pose)
    lowest = max(y for y, row in enumerate(grid) if any(c != "." for c in row))
    if lowest != FEET_ROW:
        raise ValueError(f"{species}-{pose}: lowest drawn row is {lowest}, want {FEET_ROW} (feet on the ground)")


def validate_wave(species):
    """The two wave frames move only the waving part: the body never shifts."""
    a, b = creature(species, "wave-a"), creature(species, "wave-b")
    if a[13:] != b[13:]:
        raise ValueError(f"{species}: wave-a and wave-b differ in rows 13-15")
    if a[:13] == b[:13]:
        raise ValueError(f"{species}: wave-a and wave-b are the same")


def texts():
    """Every generated SVG's text, by path."""
    out = {}
    for species in sprites.SPECIES:
        validate_wave(species)
        for pose in sprites.POSES:
            validate_ground(species, pose)
            out[ART / f"{species}-{pose}.svg"] = to_svg(creature(species, pose))
    for name, (w, rows) in sprites.EXTRAS.items():
        out[ART / f"{name}.svg"] = to_svg(outline(expand(expand_rows(rows, w), w), name))
    return out


def check(want):
    problems = []
    for path, text in want.items():
        if not path.exists():
            problems.append(f"missing art/{path.name}")
        elif path.read_text() != text:
            problems.append(f"stale art/{path.name}")
    extra = [p for p in ART.glob("*.svg") if p not in want and p.name not in HAND_MADE]
    problems += [f"extra art/{p.name}" for p in sorted(extra)]
    for p in problems:
        print(p)
    if problems:
        print("run: uv run --with pillow python mods/pasture/art-src/build.py")
    return 1 if problems else 0


def write_svgs():
    ART.mkdir(exist_ok=True)
    names = []
    for path, text in texts().items():
        path.write_text(text)
        names.append(path.stem)
    return names


# ---------------------------------------------------------------- rendering

RECT = re.compile(r'<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="(#[0-9a-f]{6})"/>')
VIEW = re.compile(r'viewBox="0 0 (\d+) (\d+)"')
FONT = "JetBrainsMono[wght].ttf"
BUBBLE_LEFT = 22  # px: BUBBLE_X = 11 * PX in mods/pasture/main.js


def load(name, folder=ART):
    """Rasterise one SVG at 1 art px = 1 image px (exact: integer rects)."""
    from PIL import Image, ImageDraw

    text = (folder / f"{name}.svg").read_text()
    w, h = map(int, VIEW.search(text).groups())
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for x, y, rw, rh, fill in RECT.findall(text):
        x, y, rw, rh = map(int, (x, y, rw, rh))
        d.rectangle([x, y, x + rw - 1, y + rh - 1], fill=fill)
    return img


def up(img, k):
    from PIL import Image

    return img.resize((img.width * k, img.height * k), Image.NEAREST)


def font(size):
    from PIL import ImageFont

    try:
        return ImageFont.truetype(FONT, size)
    except OSError:
        return ImageFont.load_default(size)


def strip_bg(w, h):
    """Approximate the pasture strip: dark translucent sky over the window."""
    from PIL import Image, ImageDraw

    img = Image.new("RGBA", (w, h), (20, 22, 27, 255))
    over = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(over)
    for y in range(h):
        t = y / max(1, h - 1)
        d.line([(0, y), (w, y)], fill=(0x56, 0xB4, 0xE9, round(0x30 * (1 - t) + 0x06 * t)))
    img = Image.alpha_composite(img, over)
    ImageDraw.Draw(img).line([(0, h - 2), (w, h - 2)], fill=(0x1F, 0xB5, 0x8A, 110))
    return img


def place(strip, folder, sp, state, x):
    body = up(load(f"{sp}-{state}", folder), 2)
    top = strip.height - 2 - 1 - body.height  # BOX_H - sprite - 1, inside the 44 px block
    strip.alpha_composite(body, (x, top + 1))
    bubble = {"stand": "bubble-alert", "wave-a": "bubble-alert", "wave-b": "bubble-alert", "sit": "bubble-check", "sleep": "z"}.get(state)
    if bubble:
        b = up(load(bubble, folder), 2)
        strip.alpha_composite(b, (x + BUBBLE_LEFT, 0 if bubble != "z" else 6))


def render_sheet(folder=ART, out=SHEETS / "sheet.png"):
    from PIL import Image, ImageDraw

    poses = sprites.POSES
    species = list(sprites.SPECIES)
    K = 4
    cell = 20 * K + 16
    label_w = 230
    head = 40
    bg = (0x1B, 0x1F, 0x27, 255)
    f_name, f_small = font(22), font(14)

    rows_h = head + cell * len(species)
    bubbles_h = 140
    strip_h = 44
    strip_rows = [
        ("working", ["walk-a"] * len(species)),
        ("working", ["walk-b"] * len(species)),
        ("needs you", ["stand"] * len(species)),
        ("waving", ["wave-a"] * len(species)),
        ("done", ["sit"] * len(species)),
        ("idle", ["sleep"] * len(species)),
        ("mixed", [["walk-a", "stand", "sit", "sleep"][i % 4] for i in range(len(species))]),
    ]
    gap = 10
    zoom_h = strip_h * 3 + 40
    strips_h = 40 + (strip_h + gap) * len(strip_rows) + zoom_h + 20
    extras_w = sum(max(w * K, 100) + 30 for w, _ in sprites.EXTRAS.values())
    W = label_w + max(cell * len(poses), extras_w) + 20
    H = rows_h + bubbles_h + strips_h
    sheet = Image.new("RGBA", (W, H), bg)
    d = ImageDraw.Draw(sheet)

    for i, p in enumerate(poses):
        d.text((label_w + i * cell + cell // 2, head // 2), p, fill="#9aa3b2", font=f_small, anchor="mm")
    for r, sp in enumerate(species):
        y0 = head + r * cell
        d.text((16, y0 + cell // 2 - 12), sprites.NAMES[sp], fill="#d4d8e0", font=f_name, anchor="lm")
        d.text((16, y0 + cell // 2 + 14), sprites.TAGLINES[sp], fill="#6b7280", font=font(11), anchor="lm")
        ground = y0 + cell - 10
        for i, p in enumerate(poses):
            img = up(load(f"{sp}-{p}", folder), K)
            x = label_w + i * cell + (cell - img.width) // 2
            sheet.alpha_composite(img, (x, ground - img.height))
        d.line([(label_w, ground), (W - 20, ground)], fill="#2a303b")

    y0 = rows_h + 20
    d.text((16, y0 + 40), "bubbles", fill="#d4d8e0", font=f_name, anchor="lm")
    x = label_w
    for name in sprites.EXTRAS:
        img = up(load(name, folder), K)
        sheet.alpha_composite(img, (x, y0 + 90 - img.height))
        d.text((x, y0 + 105), name, fill="#9aa3b2", font=f_small)
        x += max(img.width, 100) + 30

    # Real-size strips (32 px creatures, as the mod places them).
    y0 = rows_h + bubbles_h
    d.text((16, y0 + 18), "real size: 2 screen px per art px, placed as in the 44 px strip", fill="#d4d8e0", font=f_small, anchor="lm")
    slot = 64
    strip_w = 16 + slot * len(species)
    strips = []
    for r, (label, states) in enumerate(strip_rows):
        s = strip_bg(strip_w, strip_h)
        for j, sp in enumerate(species):
            place(s, folder, sp, states[j], 8 + j * slot)
        strips.append((label, s))
        y = y0 + 40 + r * (strip_h + gap)
        d.text((16, y + strip_h // 2), label, fill="#9aa3b2", font=f_small, anchor="lm")
        sheet.alpha_composite(s, (label_w - 100, y))
    y1 = y0 + 40 + len(strip_rows) * (strip_h + gap)
    d.text((16, y1 + 14), "mixed strip, left part, zoomed 3x (nearest)", fill="#9aa3b2", font=f_small, anchor="lm")
    crop_w = (W - 40) // 3
    sheet.alpha_composite(up(strips[-1][1].crop((0, 0, crop_w, strip_h)), 3), (20, y1 + 30))

    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out)
    sheet.convert("L").convert("RGBA").save(out.with_name(out.stem + "-gray.png"))
    strip_only = Image.new("RGBA", (strip_w + 110, len(strips) * (strip_h + gap) + 20), bg)
    ds = ImageDraw.Draw(strip_only)
    for i, (label, s) in enumerate(strips):
        y = 10 + i * (strip_h + gap)
        ds.text((8, y + strip_h // 2), label, fill="#9aa3b2", font=font(12), anchor="lm")
        strip_only.alpha_composite(s, (100, y))
    strip_only.save(out.with_name("strip-real-size.png"))


if __name__ == "__main__":
    if "--check" in sys.argv[1:]:
        sys.exit(check(texts()))
    write_svgs()
    if "--no-sheet" not in sys.argv:
        render_sheet()
    print("ok")
