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
    "peep": "Peep",
    "pinch": "Pinch",
    "prickle": "Prickle",
    "wick": "Wick",
    "plod": "Plod",
    "bristle": "Bristle",
    "bumble": "Bumble",
    "cairn": "Cairn",
}
TAGLINES = {
    "puff": "woolly, curly-horned, unbothered",
    "capling": "earnest mushroom on stilts",
    "noodle": "long, low, always gets there",
    "wisp": "drifts, dreams, glows a bit",
    "nook": "careful; carries its house",
    "sprig": "a seed that got up and left",
    "flap": "tiny; hears everything",
    "peep": "small, loud, sure of itself",
    "pinch": "walks sideways, means well",
    "prickle": "keeps to itself, blooms anyway",
    "wick": "burns the midnight oil",
    "plod": "slow, steady, never late",
    "bristle": "prickly outside, soft inside",
    "bumble": "busy, always humming",
    "cairn": "patient; has seen it all",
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

# ------------------------------------------------------------------ Peep
# A round chick: a feather tuft, stub wings, a beak for a mouth, stick legs.
PEEP_BODY = [
    "........y.......",
    ".......yy.......",
    ".....yyyyyy.....",
    "....yyyyyyyy....",
    "...yyyyyyyyyy...",
    "...yyyyyyyyyy...",
    "..yyyyyyyyyyyy..",
    "..yyyyyyyyyyyy..",
    ".yOyyyooooyyyOy.",
    ".yOyyyyooyyyyOy.",
    "..yOyyyyyyyyOy..",
    "...yyyyyyyyyy...",
]
PEEP_LEGS = [".....o....o.....", "....oo....oo...."]
# waving: the left wing is off its usual place
PEEP_WAVE_REST = [
    "..yyyyyyyyyyyy..",
    "..yyyyyyyyyyyy..",
    "..yyyyooooyyyOy.",
    "..yyyyyooyyyyOy.",
    "..yyyyyyyyyyOy..",
    "...yyyyyyyyyy...",
    *PEEP_LEGS,
    E,
]
PEEP = {
    "walk-a": rows(E, *PEEP_BODY, ".....o....oo....", "....oo..........", E),
    "stand": rows(E, *PEEP_BODY, *PEEP_LEGS, E),
    "sit": rows(
        E, E, E,
        *PEEP_BODY[:5],
        *PEEP_BODY[6:8],
        *PEEP_BODY[8:11],
        "..yyyyyyyyyyyy..",
        "...oo......oo...",
        E,
    ),
    "sleep": rows(
        E, E, E, E, E, E, E,
        ".........y......",
        ".......yy.......",
        ".....yyyyyy.....",
        "...yyyyyyyyyy...",
        "..yyyyyyyyyyyy..",
        ".yOyyyooooyyyOy.",
        ".yOyyyyooyyyyOy.",
        "..yyyyyyyyyyyy..",
        E,
    ),
    "wave-a": rows(
        E,
        "........y.......",
        ".yy....yy.......",
        ".yOy.yyyyyy.....",
        "..yOyyyyyyyy....",
        *PEEP_BODY[4:6],
        *PEEP_WAVE_REST,
    ),
    "wave-b": rows(
        E,
        *PEEP_BODY[:5],
        ".yOyyyyyyyyyy...",
        ".yOyyyyyyyyyyy..",
        *PEEP_WAVE_REST[1:],
    ),
}

# ----------------------------------------------------------------- Pinch
# A crab: a wide shell, two open claws held up, legs that lean as it scuttles.
PINCH_SHELL = [
    "...vvvvvvvvvv...",
    "..vvvvvvvvvvvv..",
    ".vvvvvvvvvvvvvv.",
    ".vvvvvvvvvvvvvv.",
    ".vvvvvvvvvvvvvv.",
    ".vvvvvvvvvvvvvv.",
    "..vvvvvvvvvvvv..",
]
PINCH_CLAWS = [
    ".v.v........v.v.",
    ".v.v........v.v.",
    ".vvv........vvv.",
    "..vv........vv..",
    "...v........v...",
]
PINCH_LEGS = ["..v.v......v.v..", ".v.v........v.v."]
PINCH = {
    "walk-a": rows(
        E,
        *PINCH_CLAWS,
        *PINCH_SHELL,
        "..v.v.....v.v...",
        ".v.v.....v.v....",
        E,
    ),
    "stand": rows(E, *PINCH_CLAWS, *PINCH_SHELL, *PINCH_LEGS, E),
    "sit": rows(
        E, E, E,
        *PINCH_CLAWS,
        *PINCH_SHELL[1:],
        ".vv.v......v.vv.",
        E,
    ),
    # claws let down beside a shell flat on the ground
    "sleep": rows(
        E, E, E, E, E, E, E, E, E,
        ".v.v........v.v.",
        ".vvv.vvvvvv.vvv.",
        "..vvvvvvvvvvvv..",
        ".vvvvvvvvvvvvvv.",
        ".vvvvvvvvvvvvvv.",
        "..v.v......v.v..",
        E,
    ),
    # the left claw snaps shut and opens again
    "wave-a": rows(E, *PINCH_CLAWS, *PINCH_SHELL, *PINCH_LEGS, E),
    "wave-b": rows(
        E,
        "............v.v.",
        ".vv.........v.v.",
        *PINCH_CLAWS[2:],
        *PINCH_SHELL,
        *PINCH_LEGS,
        E,
    ),
}

# --------------------------------------------------------------- Prickle
# A cactus: a ribbed column, an arm bent up on each side, a flower on top.
# The face sits low on the trunk, below the arms.
PRICKLE_TOP = [
    ".......pp.......",
    "......pyyp......",
    ".....tTttTt.....",
    ".tt.tTttttTt....",
    ".tt.tTttttTt.tt.",
    ".tt.tTttttTt.tt.",
    ".tttttttttTt.tt.",
    "..ttttttttttttt.",
]
PRICKLE_TRUNK = [
    "...tttttttttt...",
    "...tttttttttt...",
    "...tttttttttt...",
    "...tttttttttt...",
]
PRICKLE_WALK = rows(
    E,
    *PRICKLE_TOP,
    *PRICKLE_TRUNK,
    "....TT....TT....",
    "....TT..........",
    E,
)
PRICKLE_FEET = ["....TT....TT....", "....TT....TT...."]
PRICKLE = {
    "walk-a": PRICKLE_WALK,
    "walk-b": mirror_rows(PRICKLE_WALK, {13, 14}),
    "stand": rows(E, *PRICKLE_TOP, *PRICKLE_TRUNK, *PRICKLE_FEET, E),
    # done: the flower opens
    "sit": rows(
        E,
        ".......pp.......",
        "......pyyp......",
        ".......pp.......",
        ".....tTttTt.....",
        ".tt.tTttttTt.tt.",
        ".tt.tTttttTt.tt.",
        ".tttttttttTtttt.",
        "..ttttttttttttt.",
        "...tttttttttt...",
        "...tttttttttt...",
        "...tttttttttt...",
        "...tttttttttt...",
        "...tttttttttt...",
        "..TT........TT..",
        E,
    ),
    # idle: arms down, the flower shut and nodding
    "sleep": rows(
        E, E, E, E, E,
        "........pp......",
        ".......pp.......",
        ".....tTttTt.....",
        "....tTttttTt....",
        "..ttttttttttttt.",
        ".tt.tttttttt.tt.",
        ".tt.tttttttt.tt.",
        "...tttttttttt...",
        "...tttttttttt...",
        "...TTTTTTTTTT...",
        E,
    ),
    "wave-a": rows(
        E,
        ".tt....pp.......",
        ".tt...pyyp......",
        ".tt..tTttTt.....",
        ".tt.tTttttTt....",
        ".tt.tTttttTt.tt.",
        ".tt.tTttttTt.tt.",
        *PRICKLE_TOP[6:],
        *PRICKLE_TRUNK,
        *PRICKLE_FEET,
        E,
    ),
    "wave-b": rows(
        E,
        ".......pp.......",
        "......pyyp......",
        ".....tTttTt.....",
        "....tTttttTt....",
        "....tTttttTt.tt.",
        ".tt.tTttttTt.tt.",
        ".tttttttttTt.tt.",
        ".tt.ttttttttttt.",
        *PRICKLE_TRUNK,
        *PRICKLE_FEET,
        E,
    ),
}

# ------------------------------------------------------------------ Wick
# A candle in its dish, a flame on top that is out when it sleeps.
WICK_FLAME = [
    "........y.......",
    ".......yy.......",
    "......yyoy......",
    "......yooy......",
    ".......oo.......",
]
# Wax with a drip down the shaded side and two small arms, in a dish.
WICK_BODY = [
    "....WWWWWWWW....",
    "...WWWWWWWWWgW..",
    "...WWWWWWWWWgW..",
    "...WWWWWWWWWg...",
    ".WWWWWWWWWWWgWW.",
    "...WWWWWWWWWg...",
    "...WWWWWWWWWg...",
]
WICK_DISH = "..GGGGGGGGGGGG.."
WICK_FEET = "....gg....gg...."
WICK_WALK = rows(
    E,
    ".........y......",
    "........yy......",
    ".......yyoy.....",
    "......yooy......",
    ".......oo.......",
    *WICK_BODY,
    WICK_DISH,
    "....gg..........",
    E,
)
WICK = {
    # the flame flickers from side to side with each step
    "walk-a": WICK_WALK,
    "walk-b": mirror_rows(WICK_WALK, {1, 2, 3, 4, 14}),
    "stand": rows(E, *WICK_FLAME, *WICK_BODY, WICK_DISH, WICK_FEET, E),
    "sit": rows(E, E, *WICK_FLAME, *WICK_BODY[:4], *WICK_BODY[5:], WICK_DISH, "..gg........gg..", E),
    # the flame is out: a curl of smoke from the wick; sunk into its dish
    "sleep": rows(
        E, E, E,
        "........g.......",
        ".......g........",
        "........g.......",
        ".......GG.......",
        *WICK_BODY,
        WICK_DISH,
        E,
    ),
    "wave-a": rows(
        E,
        *WICK_FLAME,
        WICK_BODY[0],
        ".W.WWWWWWWWWgW..",
        ".W.WWWWWWWWWgW..",
        ".W.WWWWWWWWWg...",
        *WICK_BODY[4:],
        WICK_DISH,
        WICK_FEET,
        E,
    ),
    "wave-b": rows(
        E,
        *WICK_FLAME,
        *WICK_BODY[:3],
        ".W.WWWWWWWWWg...",
        "..WWWWWWWWWWgWW.",
        *WICK_BODY[5:],
        WICK_DISH,
        WICK_FEET,
        E,
    ),
}

# ------------------------------------------------------------------ Plod
# A turtle: a patterned dome of shell, its head out under the front of it,
# four stubby legs. Asleep it pulls its head in.
PLOD_DOME = [
    ".....TTTTTT.....",
    "...TTTttttTTT...",
    "..TTTtTTTTtTTT..",
    ".TttTTttttTTttT.",
    ".TtTkkkkkkkkTtT.",
]
PLOD_HEAD = [
    ".TTkttttttttkTT.",
    ".TTttttttttttTT.",
    ".TTttttttttttTT.",
    ".TTttttttttttTT.",
    ".TTttttttttttTT.",
    ".TTttttttttttTT.",
    ".TTTttttttttTTT.",
]
PLOD_LEGS = ".tt.tt....tt.tt."
# diagonal pairs of legs step together
PLOD_WALK = rows(E, *PLOD_DOME, *PLOD_HEAD, PLOD_LEGS, ".tt.......tt....", E)
# waving: the left front leg is up
PLOD_WAVE_LEGS = "....tt....tt.tt."
PLOD = {
    "walk-a": PLOD_WALK,
    "walk-b": mirror_rows(PLOD_WALK, {14}),
    "stand": rows(E, *PLOD_DOME, *PLOD_HEAD, PLOD_LEGS, PLOD_LEGS, E),
    "sit": rows(E, E, E, *PLOD_DOME, *PLOD_HEAD[:3], *PLOD_HEAD[4:], ".ttt........ttt.", E),
    # head pulled in: only the top of it shows, eyes shut
    "sleep": rows(
        E, E, E, E, E, E,
        *PLOD_DOME,
        PLOD_HEAD[0],
        PLOD_HEAD[6],
        ".TTTTTTTTTTTTTT.",
        "..tt........tt..",
        E,
    ),
    "wave-a": rows(
        E,
        ".tt..TTTTTT.....",
        ".t.TTTttttTTT...",
        ".tTTTtTTTTtTTT..",
        *PLOD_DOME[3:],
        *PLOD_HEAD,
        PLOD_WAVE_LEGS,
        PLOD_WAVE_LEGS,
        E,
    ),
    "wave-b": rows(
        E,
        "...t.TTTTTT.....",
        "..tTTTttttTTT...",
        ".tTTTtTTTTtTTT..",
        *PLOD_DOME[3:],
        *PLOD_HEAD,
        PLOD_WAVE_LEGS,
        PLOD_WAVE_LEGS,
        E,
    ),
}

# --------------------------------------------------------------- Bristle
# A hedgehog: a dome of light-tipped quills round a pale face, an orange
# snout with a dark nose, tiny feet.
BRISTLE_BODY = [
    "....W..WW..W....",
    "..W.GW.GG.WG.W..",
    ".WGGGGWGGWGGGGW.",
    "..GGWGGGGGGWGG..",
    ".WGGggggggggGGW.",
    "..GggggggggggG..",
    ".WGggggggggggGW.",
    "..GggggggggggG..",
    ".WGgoookkooogGW.",
    "..GGGgoooogGGG..",
    "...GGGGGGGGGG...",
]
BRISTLE_FEET = "....GG....GG...."
BRISTLE = {
    "walk-a": rows(E, E, *BRISTLE_BODY, BRISTLE_FEET, "....GG..........", E),
    "stand": rows(E, E, *BRISTLE_BODY, BRISTLE_FEET, BRISTLE_FEET, E),
    "sit": rows(E, E, E, *BRISTLE_BODY, "..GG........GG..", E),
    # curled into a ball of quills, only the face showing
    "sleep": rows(
        E, E, E, E, E, E,
        ".....W.WW.W.....",
        "...W.GWGGWG.W...",
        "..WGGGGGGGGGGW..",
        ".WGGWGGGGGGWGGW.",
        "..GGGggggggGGG..",
        ".WGGggggggggGGW.",
        "..GGGookkooGGG..",
        ".WGGGGGGGGGGGGW.",
        "..GGGGGGGGGGGG..",
        E,
    ),
    # the left front paw comes up beside the quills
    "wave-a": rows(
        E, E,
        ".oo.W..WW..W....",
        ".oo.GW.GG.WG.W..",
        *BRISTLE_BODY[2:],
        BRISTLE_FEET,
        BRISTLE_FEET,
        E,
    ),
    "wave-b": rows(
        E, E,
        *BRISTLE_BODY[:7],
        ".ooGggggggggGG..",
        ".ooGoookkooogGW.",
        *BRISTLE_BODY[9:],
        BRISTLE_FEET,
        BRISTLE_FEET,
        E,
    ),
}

# ---------------------------------------------------------------- Bumble
# A bee: a round striped body, pale wings up top, antennae, short legs.
BUMBLE_BODY = [
    ".WWW..G..G..WWW.",
    ".WlWW.G..G.WWlW.",
    ".WWWWyyyyyyWWWW.",
    "..WWyyyyyyyyWW..",
    "...yyyyyyyyyy...",
    "..yyyyyyyyyyyy..",
    "..yyyyyyyyyyyy..",
    "..yyyyyyyyyyyy..",
    "..yyyyyyyyyyyy..",
    "..kkkkkkkkkkkk..",
    "..yyyyyyyyyyyy..",
    "...kkkkkkkkkk...",
    "....yyyyyyyy....",
]
BUMBLE_LEGS = "....G.G..G.G...."
BUMBLE_WALK = rows(E, *BUMBLE_BODY, "....G.G...G.G...", E)
BUMBLE = {
    "walk-a": BUMBLE_WALK,
    "walk-b": mirror_rows(BUMBLE_WALK, {14}),
    "stand": rows(E, *BUMBLE_BODY, BUMBLE_LEGS, E),
    "sit": rows(E, E, *BUMBLE_BODY[:-1], "..GG.yyyyyy.GG..", E),
    # wings folded flat, lying low
    "sleep": rows(
        E, E, E, E, E, E, E,
        "..WWW......WWW..",
        ".WlWWWyyyyWWWlW.",
        "..WWyyyyyyyyWW..",
        "..yyyyyyyyyyyy..",
        ".yyyyyyyyyyyyyy.",
        ".kkkkkkkkkkkkkk.",
        ".yyyyyyyyyyyyyy.",
        "..kkkkkkkkkkkk..",
        E,
    ),
    # one leg up, then down, at the left side
    "wave-a": rows(
        E,
        *BUMBLE_BODY[:4],
        ".G.yyyyyyyyyy...",
        ".Gyyyyyyyyyyyy..",
        *BUMBLE_BODY[6:],
        BUMBLE_LEGS,
        E,
    ),
    "wave-b": rows(
        E,
        *BUMBLE_BODY[:8],
        ".Gyyyyyyyyyyyy..",
        ".Gkkkkkkkkkkkk..",
        *BUMBLE_BODY[10:],
        BUMBLE_LEGS,
        E,
    ),
}

# ----------------------------------------------------------------- Cairn
# Three flat stones stacked, the face on the top one, two floating pebbles
# for hands, pebble feet.
CAIRN_TOP = [
    ".....Wggggg.....",
    "....gggggggg....",
    "..gggggggggggg..",
    "..ggggggggggGg..",
    "..gggggggggggg..",
    "..gggggggggggg..",
    "...gggggggggG...",
]
CAIRN_MIDDLE = [
    ".WW..GGGGGG..WW.",
    ".WW.GGGGGGGG.WW.",
    ".....GGGGGG.....",
]
CAIRN_BOTTOM = [
    "...gWgggggggg...",
    "..gggggggGgggg..",
    "...gggggggggG...",
]
CAIRN_FEET = "....GG....GG...."
# the pebble hands swing and the feet shuffle as it steps
CAIRN_WALK = rows(
    E,
    *CAIRN_TOP,
    ".WW..GGGGGG.....",
    ".WW.GGGGGGGG.WW.",
    ".....GGGGGG..WW.",
    *CAIRN_BOTTOM,
    "...GG.....GG....",
    E,
)
# waving: the left pebble is off its usual place
CAIRN_WAVE_REST = [
    ".....GGGGGG..WW.",
    "....GGGGGGGG.WW.",
    CAIRN_MIDDLE[2],
    *CAIRN_BOTTOM,
    CAIRN_FEET,
    E,
]
CAIRN = {
    "walk-a": CAIRN_WALK,
    "walk-b": mirror_rows(CAIRN_WALK, {8, 9, 10, 14}),
    "stand": rows(E, *CAIRN_TOP, *CAIRN_MIDDLE, *CAIRN_BOTTOM, CAIRN_FEET, E),
    # done: both pebbles up, the stack settled on the ground
    "sit": rows(
        E, E,
        ".WW..........WW.",
        ".WW..Wggggg..WW.",
        *CAIRN_TOP[1:],
        "....GGGGGGGG....",
        CAIRN_MIDDLE[2],
        *CAIRN_BOTTOM,
        E,
    ),
    # idle: the top stone sunk low, the pebbles put down
    "sleep": rows(
        E, E, E, E, E, E,
        *CAIRN_TOP[:2],
        CAIRN_TOP[3],
        CAIRN_TOP[6],
        *CAIRN_MIDDLE[:2],
        *CAIRN_BOTTOM,
        E,
    ),
    "wave-a": rows(
        E,
        ".WW..Wggggg.....",
        ".WW.gggggggg....",
        *CAIRN_TOP[2:],
        *CAIRN_WAVE_REST,
    ),
    "wave-b": rows(
        E,
        *CAIRN_TOP[:3],
        ".WWggggggggggg..",
        ".WWggggggggggg..",
        *CAIRN_TOP[5:],
        *CAIRN_WAVE_REST,
    ),
}

SPECIES = {
    "puff": PUFF,
    "capling": CAPLING,
    "noodle": NOODLE,
    "wisp": WISP,
    "nook": NOOK,
    "sprig": SPRIG,
    "flap": FLAP,
    "peep": PEEP,
    "pinch": PINCH,
    "prickle": PRICKLE,
    "wick": WICK,
    "plod": PLOD,
    "bristle": BRISTLE,
    "bumble": BUMBLE,
    "cairn": CAIRN,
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
    # the beak is its mouth
    "peep": {
        "walk-a": {"eyes": ("open", 4, 5)},
        "stand": {"eyes": ("wide", 4, 5)},
        "sit": {"eyes": ("happy", 4, 8)},
        "sleep": {"eyes": ("shut", 4, 11)},
    },
    "pinch": {
        "walk-a": {"eyes": ("open", 4, 7), "mouth": ("dot", 11)},
        "stand": {"eyes": ("wide", 4, 7), "mouth": ("o", 11)},
        "sit": {"eyes": ("happy", 4, 9), "mouth": ("smile", 11)},
        "sleep": {"eyes": ("shut", 4, 11)},
    },
    "prickle": {
        "walk-a": {"eyes": ("open", 4, 7), "mouth": ("dot", 11)},
        "stand": {"eyes": ("wide", 4, 7), "mouth": ("o", 11)},
        "sit": {"eyes": ("happy", 4, 9), "mouth": ("smile", 11)},
        "sleep": {"eyes": ("shut", 4, 12)},
    },
    "wick": {
        "walk-a": {"eyes": ("open", 4, 7), "mouth": ("dot", 11)},
        "stand": {"eyes": ("wide", 4, 7), "mouth": ("o", 11)},
        "sit": {"eyes": ("happy", 4, 8), "mouth": ("smile", 10)},
        "sleep": {"eyes": ("shut", 4, 10)},
    },
    "plod": {
        "walk-a": {"eyes": ("open", 4, 7), "mouth": ("dot", 11)},
        "stand": {"eyes": ("wide", 4, 7), "mouth": ("o", 11)},
        "sit": {"eyes": ("happy", 4, 9), "mouth": ("smile", 11)},
        "sleep": {"eyes": ("shut", 4, 12)},
    },
    # the snout is its mouth
    "bristle": {
        "walk-a": {"eyes": ("open", 4, 6)},
        "stand": {"eyes": ("wide", 4, 6)},
        "sit": {"eyes": ("happy", 4, 7)},
        "sleep": {"eyes": ("shut", 4, 11)},
    },
    "bumble": {
        "walk-a": {"eyes": ("open", 4, 4), "mouth": ("dot", 8)},
        "stand": {"eyes": ("wide", 4, 4), "mouth": ("o", 8)},
        "sit": {"eyes": ("happy", 4, 6), "mouth": ("smile", 9)},
        "sleep": {"eyes": ("shut", 4, 10)},
    },
    "cairn": {
        "walk-a": {"eyes": ("open", 4, 2), "mouth": ("dot", 6)},
        "stand": {"eyes": ("wide", 4, 2), "mouth": ("o", 6)},
        "sit": {"eyes": ("happy", 4, 5), "mouth": ("smile", 7)},
        "sleep": {"eyes": ("shut", 4, 8)},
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
