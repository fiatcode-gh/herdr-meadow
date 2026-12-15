"""Pasture creature grids, faces and bubbles (source for build.py).

Grids are 16x16: feet on row 14, the automatic outline on row 15. Rows of
half width (8 chars) are mirrored to full width. Grids carry no eyes or
mouths: those are stamped from EYES / MOUTHS by FACES, so all species share
one face style."""


def mirror_rows(text, rows):
    """Mirror only the given row indices (e.g. legs) of a full-width grid."""
    lines = [r.strip() for r in text.strip("\n").splitlines()]
    return "\n".join(l[::-1] if i in rows else l for i, l in enumerate(lines))


def rows(*parts):
    return "\n".join(parts)


PALETTE = {
    "k": "#14161b",
    "W": "#d4d8e0",
    "g": "#9aa3b2",
    "G": "#6b7280",
    "s": "#56b4e9",
    "o": "#e69f00",
    "t": "#1fb58a",
    "y": "#f0e442",
    "v": "#e0703a",
    "p": "#cc79a7",
    "c": "#7fd0d8",
    "l": "#8ccdf5",
    # darker shades, 70% hue + 30% #14161b
    "O": "#a77608",
    "T": "#1c8569",
    "P": "#955b7d",
}

POSES = ["walk-a", "walk-b", "stand", "sit", "sleep", "wave-a", "wave-b"]

# One face style for every species. 'k' ink, 'W' highlight, '.' leave body.
EYES = {
    # walk: a round bead with a highlight
    "open": [".k.", "kWk", "kkk", ".k."],
    # stand (needs you): the same bead, whites showing
    "wide": [".k.", "kWk", "kWk", ".k."],
    # sit (done): ^ ^
    "happy": [".k.", "k.k"],
    # sleep (idle): lids down
    "shut": ["kkk"],
}
MOUTHS = {
    "dot": ["kk"],
    "o": ["kk", "kk"],
    "smile": ["k..k", ".kk."],
}

NAMES = {
    "puff": "Puff",
    "capling": "Capling",
    "noodle": "Noodle",
    "wisp": "Wisp",
    "nook": "Nook",
    "sprig": "Sprig",
    "flap": "Flap",
}
TAGLINES = {
    "puff": "woolly, curly-horned, unbothered",
    "capling": "earnest mushroom on stilts",
    "noodle": "long, low, always gets there",
    "wisp": "drifts, dreams, glows a bit",
    "nook": "careful; carries its house",
    "sprig": "a seed that got up and left",
    "flap": "tiny; hears everything",
}

# ------------------------------------------------------------------ Puff
# Wool, a sprout, and two horns curled tight against the sides of the head.
PUFF_HEAD = [
    "......tt..tt....",
    ".......tttt.....",
    "..ooo.WttW.ooo..",
    ".o..WWWWWWWW..o.",
    ".o.OWWWWWWWWO.o.",
    "..ooWWWWWWWWoo..",
    ".WWWWWWWWWWWWWW.",
    ".WWWWWWWWWWWWWW.",
    ".WWWWWWWWWWWWWW.",
    ".WppWWWWWWWWppW.",
]
PUFF = {
    "walk-a": rows(
        "................",
        *PUFF_HEAD,
        "..WWWWWWWWWWWW..",
        ".gWWWWWWWWWWWWg.",
        "..ggggWWWWgGGG..",
        "...GGG..........",
        "................",
    ),
    "stand": rows(
        "................",
        *PUFF_HEAD,
        "..WWWWWWWWWWWW..",
        ".gWWWWWWWWWWWWg.",
        "..ggggWWWWgggg..",
        "...GGG....GGG...",
        "................",
    ),
    "sit": rows(
        "................",
        "................",
        *PUFF_HEAD,
        ".WWWWWWWWWWWWWW.",
        ".WWWWWWWWWWWWWW.",
        ".GggggggggggggG.",
        "................",
    ),
    "sleep": rows(
        "................",
        "................",
        "................",
        "................",
        "................",
        ".........ttt....",
        ".......tt.......",
        "..ooo.WWWW.ooo..",
        ".o..WWWWWWWW..o.",
        ".o.OWWWWWWWWO.o.",
        "..ooWWWWWWWWoo..",
        ".WWWWWWWWWWWWWW.",
        ".WppWWWWWWWWppW.",
        ".gWWWWWWWWWWWWg.",
        "..gggggggggggg..",
        "................",
    ),
    "wave-a": """
................
.GG...tt..tt....
.GG....tttt.....
.Wooo.WttW.ooo..
.W..WWWWWWWW..o.
.W.OWWWWWWWWO.o.
.WooWWWWWWWWoo..
.WWWWWWWWWWWWWW.
.WWWWWWWWWWWWWW.
.WWWWWWWWWWWWWW.
.WppWWWWWWWWppW.
..WWWWWWWWWWWW..
..WWWWWWWWWWWWg.
..ggggWWWWgggg..
...GGG....GGG...
................
""",
    "wave-b": """
................
...GG.tt..tt....
...GG..tttt.....
..Woo.WttW.ooo..
.W..WWWWWWWW..o.
.W.OWWWWWWWWO.o.
.WooWWWWWWWWoo..
.WWWWWWWWWWWWWW.
.WWWWWWWWWWWWWW.
.WWWWWWWWWWWWWW.
.WppWWWWWWWWppW.
..WWWWWWWWWWWW..
..WWWWWWWWWWWWg.
..ggggWWWWgggg..
...GGG....GGG...
................
""",
}

# --------------------------------------------------------------- Capling
CAPLING_CAP = [
    ".....vvvvvv.....",
    "...vvvvWWvvvv...",
    "..vWWvvWWvvWWv..",
    ".vvWWvvvvvvWWvv.",
    ".vvvvvvvvvvvvvv.",
    ".gggggggggggggg.",
]
CAPLING = {
    "walk-a": rows(
        "................",
        *CAPLING_CAP,
        "...WWWWWWWWWW...",
        "...WWWWWWWWWW...",
        "...WWWWWWWWWW...",
        "..gWWWWWWWWWWg..",
        "..gWWWWWWWWWWg..",
        "...WWWWWWWWWW...",
        "...WWWWWWWGGG...",
        "...GGG..........",
        "................",
    ),
    "stand": rows(
        "................",
        *CAPLING_CAP,
        ".g.WWWWWWWWWW.g.",
        ".g.WWWWWWWWWW.g.",
        "..gWWWWWWWWWWg..",
        "...WWWWWWWWWW...",
        "...WWWWWWWWWW...",
        "...WWWWWWWWWW...",
        "...WWWWWWWWWW...",
        "...GGG....GGG...",
        "................",
    ),
    "sit": rows(
        "................",
        "................",
        "................",
        *CAPLING_CAP,
        "...WWWWWWWWWW...",
        "...WWWWWWWWWW...",
        "..gWWWWWWWWWWg..",
        "..gWWWWWWWWWWg..",
        ".GGWWWWWWWWWWGG.",
        ".GG.WWWWWWWW.GG.",
        "................",
    ),
    "sleep": rows(
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        *CAPLING_CAP,
        "...WWWWWWWWWW...",
        "...WWWWWWWWWW...",
        "...WWWWWWWWWW...",
        "................",
    ),
    "wave-a": """
................
.g...vvvvvv.....
.g.vvvvWWvvvv...
.gvWWvvWWvvWWv..
.gvWWvvvvvvWWvv.
.gvvvvvvvvvvvvv.
.gggggggggggggg.
.g.WWWWWWWWWW.g.
.g.WWWWWWWWWW.g.
..gWWWWWWWWWWg..
...WWWWWWWWWW...
...WWWWWWWWWW...
...WWWWWWWWWW...
...WWWWWWWWWW...
...GGG....GGG...
................
""",
    "wave-b": """
................
...g.vvvvvv.....
..gvvvvWWvvvv...
.gvWWvvWWvvWWv..
.gvWWvvvvvvWWvv.
.gvvvvvvvvvvvvv.
.gggggggggggggg.
.g.WWWWWWWWWW.g.
.g.WWWWWWWWWW.g.
..gWWWWWWWWWWg..
...WWWWWWWWWW...
...WWWWWWWWWW...
...WWWWWWWWWW...
...WWWWWWWWWW...
...GGG....GGG...
................
""",
}

# ---------------------------------------------------------------- Noodle
NOODLE = {
    "walk-a": """
................
................
................
................
................
................
....ssssssss....
..slssssssssls..
.sslsssssssslss.
.sslsssssssslss.
.sslsssssssslss.
.sslsssssssslss.
..llllllllllll..
...G..G..G..G...
...G.....G......
................
""",
    "stand": """
........
.....sss
....ssss
...sssss
...sssss
..lsssss
..ssssss
.sssssss
.ssls...
.ssls...
.ssls...
.ssls...
.llll...
.G..G...
.G..G...
........
""",
    "sit": """
................
................
................
.....ssssss.....
...sslllllsss...
..sslsssssslss..
..slsslllssslss.
.sslsslsssslsss.
.sslsssllllssss.
.ssssssssssssss.
.ssssssssssssss.
.ssssssssssssss.
..ssssssssssss..
...llllllllll...
....G..G..G..G..
................
""",
    "sleep": """
........
........
........
........
........
........
........
........
........
........
...sssss
.sslssss
.sslssss
.sslssss
..llllll
........
""",
    "wave-a": """
................
.s...ssssss.....
.s..ssssssss....
.s.ssssssssss...
.s.ssssssssss...
.slssssssssssl..
.sssssssssssss..
.ssssssssssssss.
.ssls......slss.
.ssls......slss.
.ssls......slss.
.ssls......slss.
.llll......llll.
.G..G......G..G.
.G..G......G..G.
................
""",
    "wave-b": """
................
...s.ssssss.....
..s.ssssssss....
.s.ssssssssss...
.s.ssssssssss...
.slssssssssssl..
.sssssssssssss..
.ssssssssssssss.
.ssls......slss.
.ssls......slss.
.ssls......slss.
.ssls......slss.
.llll......llll.
.G..G......G..G.
.G..G......G..G.
................
""",
}

# ------------------------------------------------------------------ Wisp
WISP = {
    "walk-a": """
................
................
......cccc......
....cWcccccc....
...cWcccccccc...
..cccccccccccc..
..cccccccccccc..
..cccccccccccc..
..cppccccccppc..
..cccccccccccc..
..c.cc.cc.cc.c..
...c..c..c..c...
....c..c..c..c..
................
.....______.....
................
""",
    "stand": """
........
......cc
....cWcc
...cWccc
..cccccc
..cccccc
..cccccc
..cccccc
..cppccc
..cccccc
..c.cc.c
.c..c..c
.c.c....
........
.....___
........
""",
    "sit": """
........
........
........
........
........
......cc
....cWcc
...cWccc
..cccccc
..cccccc
..cccccc
..cppccc
..cccccc
.ccccccc
.cc.cc.c
........
""",
    "sleep": """
........
........
........
........
........
........
........
.....ccc
...cWccc
..cccccc
..cccccc
..cppccc
..c.cc.c
........
....____
........
""",
    "wave-a": """
................
.c....cccc......
.c..cWccccWc....
.c.cWccccccWc...
.ccccccccccccc..
.ccccccccccccc..
.ccccccccccccc..
..cccccccccccc..
..cppccccccppc..
..cccccccccccc..
..c.cc.cc.cc.c..
....c..cc..c..c.
...c........c.c.
................
.....______.....
................
""",
    "wave-b": """
................
...c..cccc......
..c.cWccccWc....
.c.cWccccccWc...
.ccccccccccccc..
.ccccccccccccc..
.ccccccccccccc..
..cccccccccccc..
..cppccccccppc..
..cccccccccccc..
..c.cc.cc.cc.c..
....c..cc..c..c.
...c........c.c.
................
.....______.....
................
""",
}

# ------------------------------------------------------------------ Nook
# A house on legs. The window is its face; a chimney smokes when it is done.
E = "................"
WALL = "..gggggggggggg.."
WINDOW = "..ggyyyyyyyygg.."
NOOK_WALK = rows(
    E,
    ".......oo.......",
    "......oooo.GG...",
    ".....OOOOOOGG...",
    "....oooooooGG...",
    "...OOOOOOOOOO...",
    "..oooooooooooo..",
    ".OOOOOOOOOOOOOO.",
    WALL,
    WINDOW,
    WINDOW,
    WINDOW,
    WINDOW,
    WALL,
    "...yy.....yy....",
    E,
)
NOOK = {
    "walk-a": NOOK_WALK,
    "walk-b": mirror_rows(NOOK_WALK, {14}),
    "stand": rows(
        E,
        ".......oo..GG...",
        "......oooo.GG...",
        "....OOOOOOOGG...",
        "..oooooooooooo..",
        ".OOOOOOOOOOOOOO.",
        WALL,
        WINDOW,
        WINDOW,
        WINDOW,
        WINDOW,
        WALL,
        "...yy......yy...",
        "...yy......yy...",
        "..yyy......yyy..",
        E,
    ),
    # done: roof tipped jauntily, smoke from the chimney, legs stuck out
    "sit": rows(
        E,
        "........oo...WW.",
        ".......oooo.....",
        "......OOOOOO.GG.",
        "....oooooooo.GG.",
        "..OOOOOOOOOOOO..",
        ".ooooooooooooo..",
        "...OOOOOOOOOOOO.",
        WALL,
        WINDOW,
        WINDOW,
        WINDOW,
        WINDOW,
        WALL,
        ".yy..........yy.",
        E,
    ),
    # idle: sunk to the eaves, lights low, no smoke, no legs
    "sleep": rows(
        E,
        E,
        E,
        ".......oo.......",
        "......oooo.GG...",
        ".....OOOOOOGG...",
        "....oooooooGG...",
        "...OOOOOOOOOO...",
        "..oooooooooooo..",
        ".OOOOOOOOOOOOOO.",
        WALL,
        "..ggOOOOOOOOgg..",
        "..ggOOOOOOOOgg..",
        "..ggOOOOOOOOgg..",
        WALL,
        E,
    ),
    "wave-a": """
................
.yy....oo..GG...
.y....oooo.GG...
.y..OOOOOOOGG...
.yoooooooooooo..
.yOOOOOOOOOOOOO.
.ygggggggggggg..
.yggyyyyyyyygg..
.yggyyyyyyyygg..
..ggyyyyyyyygg..
..ggyyyyyyyygg..
..gggggggggggg..
...yy......yy...
...yy......yy...
..yyy......yyy..
................
""",
    "wave-b": """
................
...yy..oo..GG...
..y...oooo.GG...
.y..OOOOOOOGG...
.yoooooooooooo..
.yOOOOOOOOOOOOO.
.ygggggggggggg..
.yggyyyyyyyygg..
.yggyyyyyyyygg..
..ggyyyyyyyygg..
..ggyyyyyyyygg..
..gggggggggggg..
...yy......yy...
...yy......yy...
..yyy......yyy..
................
""",
}

# ----------------------------------------------------------------- Sprig
SPRIG_WALK = """
................
...........tt...
.........tttt...
........ttTtt...
.......ttTtt....
.......tTtt.....
.......T........
.....yyyyyy.....
....yyyyyyyy....
...yyyyyyyyyy...
...yyyyyyyyyy...
...yyyyyyyyyy...
....pyyyyyyp....
.....yyyyOO.....
.....OO.........
................
"""
SPRIG = {
    "walk-a": SPRIG_WALK,
    "walk-b": mirror_rows(SPRIG_WALK, {13, 14}),
    "stand": """
........
.......t
......tt
.....ttT
.....ttT
......tT
.......T
.....yyy
....yyyy
...yyyyy
...yyyyy
...yyyyy
....pyyy
.....yyy
.....OO.
........
""",
    "sit": """
................
................
................
................
................
................
.......TTTtt....
.......T...ttt..
.....yyyyyy.tTt.
....yyyyyyyy.tt.
...yyyyyyyyyy.t.
...yyyyyyyyyy...
...pyyyyyyyyp...
....yyyyyyyy....
.OO..yyyyyy..OO.
................
""",
    "sleep": """
................
................
................
................
................
................
.......TTtt.....
.......T..ttt...
.......T...tt...
.....yyyyyy.....
....yyyyyyyy....
...yyyyyyyyyy...
...pyyyyyyyyp...
..OOOOOOOOOOOO..
.OOOOOOOOOOOOOO.
................
""",
    "wave-a": """
................
.......tt.......
......tttt......
.....ttTTtt.....
..y..ttTTtt.....
..y...tTTt......
..y....TT.......
..y..yyyyyy.....
..y.yyyyyyyy....
..yyyyyyyyyyy...
...yyyyyyyyyy...
...yyyyyyyyyy...
....pyyyyyyp....
.....yyyyyy.....
.....OO..OO.....
................
""",
    "wave-b": """
................
.......tt.......
......tttt......
.....ttTTtt.....
.y...ttTTtt.....
.y....tTTt......
..y....TT.......
..y..yyyyyy.....
..y.yyyyyyyy....
..yyyyyyyyyyy...
...yyyyyyyyyy...
...yyyyyyyyyy...
....pyyyyyyp....
.....yyyyyy.....
.....OO..OO.....
................
""",
}

# ------------------------------------------------------------------ Flap
# Broad leaf ears that stick out sideways and flap as it walks.
FLAP = {
    # ears up
    "walk-a": rows(
        E, E, E, E, E, E,
        ".pp..pppppp..pp.",
        ".pWWppppppppWWp.",
        "..pWppppppppWp..",
        "...pppppppppp...",
        "...pppppppppp...",
        "....pppppppp....",
        "....pppppppp....",
        ".....pppppp.....",
        "....PP....PP....",
        E,
    ),
    # ears down
    "walk-b": rows(
        E, E, E, E, E, E,
        ".....pppppp.....",
        "....pppppppp....",
        "..pWppppppppWp..",
        ".pWWppppppppWWp.",
        ".pp.pppppppp.pp.",
        "....pppppppp....",
        "....pppppppp....",
        ".....pppppp.....",
        "...PP....PP.....",
        E,
    ),
    # ears spread flat out, listening hard
    "stand": rows(
        E, E, E, E, E,
        ".....pppppp.....",
        ".pppppppppppppp.",
        ".pWWWppppppWWWp.",
        "..pppppppppppp..",
        "...pppppppppp...",
        "...pppppppppp...",
        "...pppppppppp...",
        "....pppppppp....",
        ".....pppppp.....",
        "....PP....PP....",
        E,
    ),
    # sitting low, ears resting out flat at the sides
    "sit": rows(
        E, E, E, E, E, E, E, E,
        ".....pppppp.....",
        "....pppppppp....",
        ".pppppppppppppp.",
        ".pWppppppppppWp.",
        "..pppppppppppp..",
        "...pppppppppp...",
        "...PPppppppPP...",
        E,
    ),
    # curled low, ears spread flat on the ground like a blanket
    "sleep": rows(
        E, E, E, E, E, E, E, E, E, E,
        ".....pppppp.....",
        "....pppppppp....",
        "...pppppppppp...",
        ".pWWppppppppWWp.",
        ".pppppppppppppp.",
        E,
    ),
    "wave-a": """
................
................
................
................
.pp.............
..pWppppppp.....
...pppppppppppp.
...ppppppppWWWp.
..pppppppppppp..
...pppppppppp...
...pppppppppp...
...pppppppppp...
....pppppppp....
.....pppppp.....
....PP....PP....
................
""",
    "wave-b": """
................
................
..pp............
..pW............
..pW............
...pppppppp.....
...pppppppppppp.
...ppppppppWWWp.
..pppppppppppp..
...pppppppppp...
...pppppppppp...
...pppppppppp...
....pppppppp....
.....pppppp.....
....PP....PP....
................
""",
}

SPECIES = {
    "puff": PUFF,
    "capling": CAPLING,
    "noodle": NOODLE,
    "wisp": WISP,
    "nook": NOOK,
    "sprig": SPRIG,
    "flap": FLAP,
}

# Per pose: eyes (kind, left-eye x, y[, right-eye x]), mouth (kind, y[, x]),
# extra [(pattern, x, y)]. walk-b reuses walk-a's face when it has none.
FACES = {
    "puff": {
        "walk-a": {"eyes": ("open", 4, 7), "mouth": ("dot", 11)},
        "stand": {"eyes": ("wide", 4, 7), "mouth": ("o", 11)},
        "sit": {"eyes": ("happy", 4, 9), "mouth": ("smile", 11)},
        "sleep": {"eyes": ("shut", 4, 11)},
    },
    "capling": {
        "walk-a": {"eyes": ("open", 4, 8), "mouth": ("dot", 12)},
        "stand": {"eyes": ("wide", 4, 8), "mouth": ("o", 12)},
        "sit": {"eyes": ("happy", 4, 10), "mouth": ("smile", 12)},
        "sleep": {"eyes": ("shut", 4, 12)},
    },
    "noodle": {
        "walk-a": {"eyes": ("open", 4, 7), "mouth": ("dot", 11)},
        "stand": {"eyes": ("wide", 4, 2), "mouth": ("o", 6)},
        "sit": {"eyes": ("happy", 4, 9), "mouth": ("smile", 11)},
        "sleep": {"eyes": ("shut", 4, 12)},
    },
    "wisp": {
        "walk-a": {"eyes": ("open", 4, 5), "mouth": ("dot", 9)},
        "stand": {"eyes": ("wide", 4, 4), "mouth": ("o", 8)},
        "sit": {"eyes": ("happy", 4, 9), "mouth": ("smile", 11)},
        "sleep": {"eyes": ("shut", 4, 10)},
    },
    "nook": {
        "walk-a": {"eyes": ("open", 4, 9)},
        "stand": {"eyes": ("wide", 4, 7)},
        "sit": {"eyes": ("happy", 4, 9), "mouth": ("smile", 11)},
        "sleep": {"eyes": ("shut", 4, 12)},
    },
    "sprig": {
        "walk-a": {"eyes": ("open", 4, 8), "mouth": ("dot", 12)},
        "stand": {"eyes": ("wide", 4, 8), "mouth": ("o", 12)},
        "sit": {"eyes": ("happy", 4, 10), "mouth": ("smile", 12)},
        "sleep": {"eyes": ("shut", 4, 11)},
    },
    "flap": {
        "walk-a": {"eyes": ("open", 4, 8), "mouth": ("dot", 12)},
        "stand": {"eyes": ("wide", 4, 8), "mouth": ("o", 12)},
        "sit": {"eyes": ("happy", 4, 10), "mouth": ("smile", 12)},
        "sleep": {"eyes": ("shut", 4, 12)},
    },
}
# Waving is standing (needs you) with one part raised: same face.
for faces in FACES.values():
    faces["wave-a"] = faces["wave-b"] = faces["stand"]

EXTRAS = {
    "bubble-alert": (12, """
............
..yyyyyyyy..
.yyyykkyyyy.
.yyyykkyyyy.
.yyyykkyyyy.
.yyyykkyyyy.
.yyyyyyyyyy.
.yyyykkyyyy.
..yyyyyyyy..
..yy........
.y..........
............
"""),
    "bubble-check": (12, """
............
..WWWWWWWW..
.WWWWWWWWWW.
.WWWWWWWkkW.
.WWWWWWkkWW.
.WkkWWkkWWW.
.WWkkkkWWWW.
.WWWkkWWWWW.
..WWWWWWWW..
..WW........
.W..........
............
"""),
    "z": (7, """
.......
.WWWWW.
....W..
...W...
..W....
.WWWWW.
.......
"""),
    "z-small": (6, """
......
.WWWW.
...W..
..W...
.WWWW.
......
"""),
    # finish jump: a small burst close in, then a bigger one spread out
    "sparkle-a": (20, """
..........
..........
.........y
.......y.y
........yW
......yyWW
......yyWW
........yW
.......y.y
.........y
..........
..........
"""),
    "sparkle-b": (20, """
..........
.........W
....y....y
.....y....
..........
..Wy......
..Wy......
..........
.....y....
....y....y
.........W
..........
"""),
}
