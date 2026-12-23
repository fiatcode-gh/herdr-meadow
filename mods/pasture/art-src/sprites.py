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
    "ember": "Ember",
    "hoot": "Hoot",
    "bolt": "Bolt",
    "ribbit": "Ribbit",
    "lop": "Lop",
    "brew": "Brew",
    "twinkle": "Twinkle",
    "gill": "Gill",
    "inky": "Inky",
    "flit": "Flit",
    "gourd": "Gourd",
    "bramble": "Bramble",
    "coil": "Coil",
    "glow": "Glow",
    "frost": "Frost",
    "luna": "Luna",
    "ding": "Ding",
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
    "ember": "quick, curious, a bit of a show-off",
    "hoot": "up late, knows a thing or two",
    "bolt": "does exactly what it says",
    "ribbit": "sits very still, then doesn't",
    "lop": "listens to everything twice",
    "brew": "always has the kettle on",
    "twinkle": "shines on a good day",
    "gill": "smiles at everyone",
    "inky": "eight ideas at once",
    "flit": "naps all day, busy all night",
    "gourd": "round, warm, in no hurry",
    "bramble": "gentle, hungry, mostly hungry",
    "coil": "gets there, eventually",
    "glow": "keeps a light on for you",
    "frost": "sweet, a little extra",
    "luna": "quiet, a bit dreamy",
    "ding": "always on time",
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

# Only the tentacle tips swing as it walks: a mirrored walk-a would also move
# the highlight from side to side, and it would flicker.
WISP["walk-b"] = mirror_rows(WISP["walk-a"], {12})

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
    # the left arm goes up, then back out to its side
    "wave-b": rows(E, *WICK_FLAME, *WICK_BODY, WICK_DISH, WICK_FEET, E),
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

# ----------------------------------------------------------------- Ember
# A fox kit: pointed ears, a white muzzle narrowing to a dark nose, and a big
# brush tail curled up its right side with a light tip. The head sits left of
# centre to leave the tail room, so its face is placed with a right-eye x.
EMBER_HEAD = [
    "...o......o.....",
    "..oOo....oOo....",
    "..oOoo..ooOo.W..",
    "..oooooooooo.WW.",
    "..oooooooooo.WW.",
    "..oooooooooo.oo.",
    "..oooooooooo.oo.",
    "..oooooooooo.oo.",
    "..WWooooooWW.oo.",
    "...WWWkkWWW.ooO.",
]
EMBER_BODY = [
    "....oooooo..ooO.",
    "....oWWWWoooOO..",
    "....oWWWWooO....",
]
EMBER_FEET = "....OO..OO......"
EMBER = {
    "walk-a": rows(E, *EMBER_HEAD, *EMBER_BODY, "...OO.....OO....", E),
    "walk-b": rows(E, *EMBER_HEAD, *EMBER_BODY, ".....OO.OO......", E),
    "stand": rows(E, *EMBER_HEAD, *EMBER_BODY, EMBER_FEET, E),
    "sit": rows(
        E, E,
        *EMBER_HEAD,
        "...ooooooo.oooO.",
        "...ooWWWWoooOO..",
        "..OOO..OOoooO...",
        E,
    ),
    # curled up, the tail wrapped round the front with its light tip
    "sleep": rows(
        E, E, E, E, E, E, E,
        "...o......o.....",
        "..oOo....oOo....",
        "..oooooooooooo..",
        "..oooooooooooOo.",
        "..WWooooooWWoOo.",
        "...WWWkkWWWooOo.",
        ".WWooooooooooO..",
        "..WWoooooooOO...",
        E,
    ),
    # a front paw comes up against its cheek, then straight out
    "wave-a": rows(
        E,
        *EMBER_HEAD[:8],
        ".OkWooooooWW.oo.",
        ".O.WWWkkWWW.ooO.",
        ".ooooooooo..ooO.",
        *EMBER_BODY[1:],
        EMBER_FEET,
        E,
    ),
    "wave-b": rows(
        E,
        *EMBER_HEAD,
        ".Oooooooooo.ooO.",
        *EMBER_BODY[1:],
        EMBER_FEET,
        E,
    ),
}

# ------------------------------------------------------------------ Hoot
# An owl: ear tufts flaring from a flat crown, a pale facial disc, a small
# hooked beak, wings folded round its belly, talons.
HOOT_HEAD = [
    "..O..........O..",
    "..OOO......OOO..",
    "..OOOOOOOOOOOO..",
    "..OOOOOOOOOOOO..",
    "..OooooOOooooO..",
    "..OooooOOooooO..",
    "..OooooyyooooO..",
    "..OOoooyyoooOO..",
]
HOOT_BODY = [
    ".OOOOOOOyOOOOOO.",
    ".OOOOkoWWokOOOO.",
    ".OOOOkooookOOOO.",
    "..OOOkWooWkOOO..",
    "...OOOooooOOO...",
]
HOOT_FEET = ".....yy..yy....."
# waving: the left wing is lifted off its belly
HOOT_WAVE_BODY = [
    "..OOOkoWWokOOOO.",
    "..OOOkooookOOOO.",
    *HOOT_BODY[3:],
    HOOT_FEET,
    E,
]
HOOT_WALK = rows(E, *HOOT_HEAD, *HOOT_BODY, ".....yy.........", E)
HOOT = {
    "walk-a": HOOT_WALK,
    "walk-b": mirror_rows(HOOT_WALK, {14}),
    "stand": rows(E, *HOOT_HEAD, *HOOT_BODY, HOOT_FEET, E),
    "sit": rows(E, E, *HOOT_HEAD, *HOOT_BODY[:4], "...OOOOOOOOOO...", E),
    # tufts laid flat, sunk into its feathers
    "sleep": rows(
        E, E, E, E,
        "..OO........OO..",
        *HOOT_HEAD[2:],
        HOOT_BODY[0],
        HOOT_BODY[1],
        *HOOT_BODY[3:],
        E,
    ),
    "wave-a": rows(
        E,
        *HOOT_HEAD[:4],
        ".OOooooOOooooO..",
        ".OOooooOOooooO..",
        ".OOooooyyooooO..",
        HOOT_HEAD[7],
        "..OOOOOOyOOOOOO.",
        *HOOT_WAVE_BODY,
    ),
    "wave-b": rows(
        E,
        *HOOT_HEAD[:7],
        ".OOOoooyyoooOO..",
        HOOT_BODY[0],
        *HOOT_WAVE_BODY,
    ),
}

# ------------------------------------------------------------------ Bolt
# A small robot: an antenna, a square head with bolts for ears, a box body
# with a panel, stick arms and legs. No mouth: the eyes carry its face.
BOLT_HEAD = [
    ".......ss.......",
    ".......GG.......",
    "...gggggggggg...",
    "...gggggggggg...",
    "..GggggggggggG..",
    "..GggggggggggG..",
    "...gggggggggg...",
    "...gggggggggg...",
]
BOLT_BODY = [
    "......GGGG......",
    "..ggGGGGGGGGgg..",
    "..g.GGssssGG.g..",
    "..g.GGllllGG.g..",
]
BOLT_LEGS = [".....G....G.....", "....GG....GG...."]
BOLT_WALK = rows(E, *BOLT_HEAD, *BOLT_BODY, ".....G....GG....", "....GG..........", E)
# waving: the left arm is off its usual place
BOLT_WAVE_BODY = [
    ".gggGGGGGGGGgg..",
    "....GGssssGG.g..",
    "....GGllllGG.g..",
    *BOLT_LEGS,
    E,
]
BOLT = {
    "walk-a": BOLT_WALK,
    "walk-b": mirror_rows(BOLT_WALK, {13, 14}),
    "stand": rows(E, *BOLT_HEAD, *BOLT_BODY, *BOLT_LEGS, E),
    "sit": rows(E, E, *BOLT_HEAD, *BOLT_BODY, "...GG......GG...", E),
    # powered down: antenna drooping, panel dark, sunk on its frame
    "sleep": rows(
        E, E, E,
        "......s.........",
        ".......G........",
        *BOLT_HEAD[2:],
        BOLT_BODY[0],
        BOLT_BODY[1],
        "..g.GGGGGGGG.g..",
        "....GGGGGGGG....",
        E,
    ),
    # the left arm goes up beside its bolt ear, then out low
    "wave-a": rows(
        E,
        *BOLT_HEAD[:4],
        ".gGggggggggggG..",
        ".gGggggggggggG..",
        ".g.gggggggggg...",
        ".g.gggggggggg...",
        ".g....GGGG......",
        *BOLT_WAVE_BODY,
    ),
    "wave-b": rows(
        E,
        *BOLT_HEAD,
        BOLT_BODY[0],
        ".gggGGGGGGGGgg..",
        ".g..GGssssGG.g..",
        *BOLT_WAVE_BODY[2:],
    ),
}

# ---------------------------------------------------------------- Ribbit
# A frog: wide and squat, eyes in two bumps on top, a wide mouth line, back
# legs folded at its sides. It hops to get about.
RIBBIT_TOP = [
    "...ttt....ttt...",
    "..ttttt..ttttt..",
    "..tttttttttttt..",
    "...tttttttttt...",
    "...tttttttttt...",
    "...tkttttttkt...",
    "...ttkkkkkktt...",
    "...tttttttttt...",
]
RIBBIT_LEGS = [
    ".TTttttttttttTT.",
    ".TTTttttttttTTT.",
    ".TTT.tt..tt.TTT.",
    ".TT..tt..tt..TT.",
]
# waving: the left front foot is off the ground
RIBBIT_WAVE_LEGS = [
    *RIBBIT_LEGS[:2],
    ".TTT.....tt.TTT.",
    ".TT......tt..TT.",
    E,
]
RIBBIT = {
    "walk-a": rows(E, E, E, *RIBBIT_TOP, *RIBBIT_LEGS, E),
    # mid-hop: up off the ground, back legs stretched out
    "walk-b": rows(
        E,
        *RIBBIT_TOP,
        ".TTttttttttttTT.",
        ".TT.tttttttt.TT.",
        "..T..tt..tt..T..",
        "..T..........T..",
        "..T..........T..",
        ".TT..........TT.",
        E,
    ),
    "stand": rows(E, E, E, *RIBBIT_TOP, *RIBBIT_LEGS, E),
    "sit": rows(
        E, E, E, E,
        *RIBBIT_TOP,
        ".TTttttttttttTT.",
        ".TTTttttttttTTT.",
        ".TTTT......TTTT.",
        E,
    ),
    # squashed flat, eyes shut in their bumps
    "sleep": rows(
        E, E, E, E, E, E,
        *RIBBIT_TOP[:3],
        *RIBBIT_TOP[5:],
        ".TTttttttttttTT.",
        ".TTTTttttttTTTT.",
        ".TTTT......TTTT.",
        E,
    ),
    "wave-a": rows(
        E, E, E,
        *RIBBIT_TOP[:3],
        ".t.tttttttttt...",
        ".t.tttttttttt...",
        ".tttkttttttkt...",
        *RIBBIT_TOP[6:],
        *RIBBIT_WAVE_LEGS,
    ),
    # the front foot goes up, then straight out at mouth level
    "wave-b": rows(
        E, E, E,
        *RIBBIT_TOP[:6],
        ".ttttkkkkkktt...",
        RIBBIT_TOP[7],
        *RIBBIT_WAVE_LEGS,
    ),
}

# ------------------------------------------------------------------- Lop
# A bunny: a round white body, one tall ear and one folded over, a pink
# nose, a tiny tail peeking out at the side.
LOP_EARS = [
    "...WWW..........",
    "...WpW..........",
    "...WpW.....WWW..",
    "...WpW....WWpWW.",
    "...WpW....WpW.W.",
    "...WpW....WpW...",
]
LOP_HEAD = [
    "..WWWWWWWWWWWW..",
    ".WWWWWWWWWWWWWW.",
    ".WWWWWWWWWWWWWW.",
    ".WWWWWWWWWWWWWW.",
    ".WWWWWWppWWWWWW.",
    "..WWWWWWWWWWgWW.",
    "...gWWWWWWWgWW..",
]
LOP_FEET = "....gg....gg...."
LOP = {
    "walk-a": rows(E, *LOP_EARS, *LOP_HEAD, "....gg..........", E),
    "walk-b": rows(E, *LOP_EARS, *LOP_HEAD, "..........gg....", E),
    "stand": rows(E, *LOP_EARS, *LOP_HEAD, LOP_FEET, E),
    "sit": rows(E, E, *LOP_EARS, *LOP_HEAD[:6], "..gWWWWWWWWWgWW.", E),
    # both ears laid back down its sides
    "sleep": rows(
        E, E, E, E, E, E, E,
        "....WWWWWWWW....",
        "..WWWWWWWWWWWW..",
        ".WpWWWWWWWWWWpW.",
        ".WpWWWWWWWWWWpW.",
        ".WpWWWWppWWWWpW.",
        ".WWWWWWWWWWWgWW.",
        "..gWWWWWWWWWgW..",
        "...gggggggggg...",
        E,
    ),
    # the tall ear bends out and back
    "wave-a": rows(
        E,
        ".WW.............",
        ".WpW............",
        "..WpW......WWW..",
        "...WpW....WWpWW.",
        *LOP_EARS[4:],
        *LOP_HEAD,
        LOP_FEET,
        E,
    ),
    "wave-b": rows(E, *LOP_EARS, *LOP_HEAD, LOP_FEET, E),
}

# ------------------------------------------------------------------ Brew
# A teapot on little legs: a lid with a knob, a spout on the left, a handle
# on the right. Its spout tips for a nod; done, it lets off steam.
BREW_POT = [
    "....llllllll....",
    ".l.lWWlllllll...",
    ".l.llllllllllll.",
    ".llllllllllll.l.",
    "..lllllllllll.l.",
    "..lllllllllll.l.",
    "...llllllllllll.",
    "...llllllllll...",
    "...llllllllll...",
    "....llllllll....",
]
BREW_LID = [".......WW.......", ".....WWWWWW....."]
BREW_BASE = "....gggggggg...."
BREW_FEET = "....gg....gg...."
BREW_WALK = rows(E, "......WW........", BREW_LID[1], *BREW_POT, BREW_BASE, "....gg..........", E)
# nodding: the spout is off its usual place
BREW_WAVE_REST = [*BREW_POT[6:], BREW_BASE, BREW_FEET, E]
BREW = {
    # the lid rattles from side to side with each step
    "walk-a": BREW_WALK,
    "walk-b": mirror_rows(BREW_WALK, {1, 14}),
    "stand": rows(E, *BREW_LID, *BREW_POT, BREW_BASE, BREW_FEET, E),
    "sit": rows(
        E,
        "..W.............",
        ".W.....WW.......",
        "..W..WWWWWW.....",
        *BREW_POT,
        "...gggggggggg...",
        E,
    ),
    # the lid slipped askew, sunk to the ground
    "sleep": rows(
        E, E, E,
        "........WW......",
        "......WWWWWW....",
        *BREW_POT,
        E,
    ),
    "wave-a": rows(
        E,
        *BREW_LID,
        ".l..llllllll....",
        ".l.lWWlllllll...",
        ".llllllllllllll.",
        "..lllllllllll.l.",
        "...llllllllll.l.",
        "...llllllllll.l.",
        *BREW_WAVE_REST,
    ),
    "wave-b": rows(
        E,
        *BREW_LID,
        BREW_POT[0],
        "...lWWlllllll...",
        "...llllllllllll.",
        "...llllllllll.l.",
        ".llllllllllll.l.",
        ".l.llllllllll.l.",
        *BREW_WAVE_REST,
    ),
}

# --------------------------------------------------------------- Twinkle
# A five-pointed star; its two lower points end in little feet.
TWINKLE_STAR = [
    ".......yy.......",
    ".......Wy.......",
    "......yyyy......",
    "......yyyy......",
    ".yyyyyyyyyyyyyy.",
    "..yyyyyyyyyyyy..",
    "...yyyyyyyyyy...",
    "....yyyyyyyy....",
    "....yyyyyyyy....",
    "...yyyyyyyyyy...",
    "...yyyyyyyyyy...",
    "..yyyy....yyyy..",
    "..yyy......yyy..",
]
TWINKLE_FEET = "..OO........OO.."
TWINKLE_WALK = rows(E, *TWINKLE_STAR[:12], "..yyy.......OO..", "..OO............", E)
TWINKLE = {
    "walk-a": TWINKLE_WALK,
    "walk-b": mirror_rows(TWINKLE_WALK, {13, 14}),
    "stand": rows(E, *TWINKLE_STAR, TWINKLE_FEET, E),
    "sit": rows(E, E, *TWINKLE_STAR[:11], ".yyyy......yyyy.", ".OO..........OO.", E),
    # points drooping, lying low
    "sleep": rows(
        E, E, E, E, E,
        ".......yy.......",
        "......yyyy......",
        "....yyyyyyyy....",
        "...yyyyyyyyyy...",
        "..yyyyyyyyyyyy..",
        ".yyyyyyyyyyyyyy.",
        ".yy.yyyyyyyy.yy.",
        ".y..yyyyyyyy..y.",
        "...yyyy..yyyy...",
        "..OO........OO..",
        E,
    ),
    # the left point lifts, high then half way
    "wave-a": rows(
        E,
        TWINKLE_STAR[0],
        ".yy....Wy.......",
        "..yy..yyyy......",
        "...yy.yyyy......",
        "...yyyyyyyyyyyy.",
        "...yyyyyyyyyyy..",
        *TWINKLE_STAR[6:],
        TWINKLE_FEET,
        E,
    ),
    "wave-b": rows(
        E,
        *TWINKLE_STAR[:3],
        ".yy...yyyy......",
        "..yyyyyyyyyyyyy.",
        *TWINKLE_STAR[5:],
        TWINKLE_FEET,
        E,
    ),
}

# ------------------------------------------------------------------ Gill
# An axolotl: a wide head with three frilly gill fronds on each side, a small
# body, little arms and legs.
GILL_HEAD = [
    ".v............v.",
    "..v..pppppp..v..",
    "...pppppppppp...",
    "...pppppppppp...",
    ".vvppppppppppvv.",
    "...pppppppppp...",
    "..vppppppppppv..",
    ".v.pppppppppp.v.",
    "....pppppppp....",
]
GILL_BODY = [
    ".....pppppp.....",
    "....PppppppP....",
    ".....pppppp.....",
]
GILL_FEET = "....PP....PP...."
# waving: the left arm is off its usual place
GILL_WAVE_REST = [GILL_BODY[2], GILL_FEET, E]
GILL = {
    "walk-a": rows(E, E, *GILL_HEAD, *GILL_BODY[:2], ".....ppppppPP...", "....PP..........", E),
    "stand": rows(E, E, *GILL_HEAD, *GILL_BODY, GILL_FEET, E),
    "sit": rows(E, E, E, *GILL_HEAD, *GILL_BODY[1:], "...PP......PP...", E),
    # lying low, the fronds drooping
    "sleep": rows(
        E, E, E, E, E,
        ".....pppppp.....",
        "...pppppppppp...",
        "..vppppppppppv..",
        ".v.pppppppppp.v.",
        ".vvppppppppppvv.",
        "..vppppppppppv..",
        ".v.pppppppppp.v.",
        "....pppppppp....",
        "...PppppppppP...",
        "...PPPPPPPPPP...",
        E,
    ),
    "wave-a": rows(
        E, E,
        *GILL_HEAD[:8],
        "..P.pppppppp....",
        "..P..pppppp.....",
        "...PPppppppP....",
        *GILL_WAVE_REST,
    ),
    # the left arm goes up, then straight out
    "wave-b": rows(
        E, E,
        *GILL_HEAD,
        ".PPP.pppppp.....",
        "...PPppppppP....",
        *GILL_WAVE_REST,
    ),
}

# ------------------------------------------------------------------ Inky
# An octopus: a tall round head, and four tentacles for legs that curl
# outward at their tips.
INKY_HEAD = [
    ".....vvvvvv.....",
    "....vWWvvvvv....",
    "...vWvvvvvvvv...",
    "...vvvvvvvvvv...",
    "...vvvvvvvvvv...",
    "...vvvvvvvvvv...",
    "...vvvvvvvvvv...",
    "...vvvvvvvvvv...",
    "...vvvvvvvvvv...",
    "....vvvvvvvv....",
]
INKY_SKIRT = "..vvvvvvvvvvvv.."
INKY_LEGS = [
    "..vv.vv..vv.vv..",
    ".v.v..v..v..v.v.",
    ".vvv.vv..vv.vvv.",
]
INKY_WALK = rows(
    E,
    *INKY_HEAD,
    INKY_SKIRT,
    ".vvv.vv..vv.vv..",
    ".v...v...v..v.v.",
    ".....vv..vv.vvv.",
    E,
)
# waving: the left tentacle is off the ground
INKY_WAVE_REST = [
    ".vvvvvvvvvvvvv..",
    ".....vv..vv.vv..",
    "......v..v..v.v.",
    ".....vv..vv.vvv.",
    E,
]
INKY = {
    "walk-a": INKY_WALK,
    "walk-b": mirror_rows(INKY_WALK, {12, 13, 14}),
    "stand": rows(E, *INKY_HEAD, INKY_SKIRT, *INKY_LEGS, E),
    "sit": rows(
        E, E,
        *INKY_HEAD,
        "..vvvvvvvvvvvv..",
        ".vvvvv.vv.vvvvv.",
        ".v..vv....vv..v.",
        E,
    ),
    # sagged low, tentacles spread out flat
    "sleep": rows(
        E, E, E, E, E, E,
        ".....vvvvvv.....",
        "....vWvvvvvv....",
        "...vvvvvvvvvv...",
        "...vvvvvvvvvv...",
        "...vvvvvvvvvv...",
        "..vvvvvvvvvvvv..",
        ".vvvvvvvvvvvvvv.",
        ".v.vv.v..v.vv.v.",
        ".vv.vv....vv.vv.",
        E,
    ),
    # the left tentacle comes up beside its head, high then half way
    "wave-a": rows(
        E,
        "..v..vvvvvv.....",
        ".v..vWWvvvvv....",
        ".v.vWvvvvvvvv...",
        *[".v" + r[2:] for r in INKY_HEAD[3:9]],
        ".v" + INKY_HEAD[9][2:],
        *INKY_WAVE_REST,
    ),
    "wave-b": rows(
        E,
        *INKY_HEAD[:5],
        "..v" + INKY_HEAD[5][3:],
        ".v." + INKY_HEAD[6][3:],
        *[".v" + r[2:] for r in INKY_HEAD[7:9]],
        ".v" + INKY_HEAD[9][2:],
        *INKY_WAVE_REST,
    ),
}

# ------------------------------------------------------------------ Flit
# A bat: pointed ears with pink insides, a small round body, wings held out
# and down at its sides, pointed at the wrists and scalloped along the bottom.
FLIT_EARS = [
    "...g........g...",
    "...gg......gg...",
    "...gpg....gpg...",
]
FLIT_BODY = [
    ".g.gpggggggpg.g.",
    ".gggggggggggggg.",
    ".gggggggggggggg.",
    ".gggggggggggggg.",
    ".gggggggggggggg.",
    ".g.gggggggggg.g.",
    ".g..gggggggg..g.",
    "...g.gggggg.g...",
    "......gggg......",
    "......gggg......",
]
FLIT_FEET = ".....gg..gg....."
# wings down: the wrists drop below its ears
FLIT_WINGS_DOWN = [
    "...gpggggggpg...",
    "...gggggggggg...",
    ".g.gggggggggg.g.",
    ".gggggggggggggg.",
    ".gggggggggggggg.",
    ".gggggggggggggg.",
    ".g.gggggggggg.g.",
    ".g..gggggggg..g.",
]
FLIT = {
    # the wings beat up and down
    "walk-a": rows(E, *FLIT_EARS, *FLIT_BODY, ".....gg.........", E),
    "walk-b": rows(E, *FLIT_EARS, *FLIT_WINGS_DOWN, *FLIT_BODY[8:], ".........gg.....", E),
    "stand": rows(E, *FLIT_EARS, *FLIT_BODY, FLIT_FEET, E),
    "sit": rows(E, E, *FLIT_EARS, *FLIT_BODY[:8], FLIT_BODY[8], ".....gggggg.....", E),
    # wrapped up in its wings, only its ears and face out
    "sleep": rows(
        E, E, E, E, E,
        "...g........g...",
        "...gpg....gpg...",
        "...gggggggggg...",
        "..gggggggggggg..",
        "..gGggggggggGg..",
        ".gggGggggggGggg.",
        ".ggggGggggGgggg.",
        "..ggggGggGgggg..",
        "...ggggGGgggg...",
        ".....gg..gg.....",
        E,
    ),
    # the left wing goes up high, then droops below its ear
    "wave-a": rows(
        E,
        ".g.g........g...",
        ".g.gg......gg...",
        ".g.gpg....gpg...",
        *FLIT_BODY,
        FLIT_FEET,
        E,
    ),
    "wave-b": rows(
        E,
        *FLIT_EARS,
        *[down[:8] + out[8:] for down, out in zip(FLIT_WINGS_DOWN, FLIT_BODY)],
        *FLIT_BODY[8:],
        FLIT_FEET,
        E,
    ),
}

# ----------------------------------------------------------------- Gourd
# A pumpkin: wide and ribbed, a curly stem with one leaf on top, little legs.
GOURD_STEM = [
    ".....TT.........",
    "......T..tttt...",
    ".......TTttt....",
]
GOURD_BODY = [
    "....oOooooOo....",
    "..ooOooooooOoo..",
    ".ooOooooooooOoo.",
    ".oOooooooooooOo.",
    ".oOooooooooooOo.",
    ".oOooooooooooOo.",
    ".oOooooooooooOo.",
    ".ooOooooooooOoo.",
    "..ooOooooooOoo..",
    "....oOooooOo....",
]
GOURD_FEET = "....OO....OO...."
GOURD_WALK = rows(E, *GOURD_STEM, *GOURD_BODY, "....OO..........", E)
GOURD = {
    "walk-a": GOURD_WALK,
    "walk-b": mirror_rows(GOURD_WALK, {14}),
    "stand": rows(E, *GOURD_STEM, *GOURD_BODY, GOURD_FEET, E),
    "sit": rows(E, E, *GOURD_STEM, *GOURD_BODY[:9], "..OOoOooooOoOO..", E),
    # squashed low, the leaf flopped over
    "sleep": rows(
        E, E, E, E,
        "......TT........",
        ".......T........",
        ".......TTtttt...",
        *GOURD_BODY[:4],
        *GOURD_BODY[6:],
        E,
    ),
    # the leaf lifts up high, then sticks out flat
    "wave-a": rows(
        E,
        ".....TT...tt....",
        "......T..ttt....",
        ".......TTt......",
        *GOURD_BODY,
        GOURD_FEET,
        E,
    ),
    "wave-b": rows(
        E,
        ".....TT.........",
        "......T.........",
        ".......TTtttttt.",
        *GOURD_BODY,
        GOURD_FEET,
        E,
    ),
}

# --------------------------------------------------------------- Bramble
# A bear cub: two small round ears on a big round head that narrows to its
# chin, a light muzzle round its nose, a small body with stubby arms.
BRAMBLE_HEAD = [
    "...OO......OO...",
    "..OoOOOOOOOOoO..",
    ".OOOOOOOOOOOOOO.",
    ".OOOOOOOOOOOOOO.",
    ".OOOOOOOOOOOOOO.",
    ".OOOOOOOOOOOOOO.",
    ".OOOOOooooOOOOO.",
    "..OOOooooooOOO..",
    "..OOOooooooOOO..",
    "...OOOooooOOO...",
    ".....OOOOOO.....",
]
BRAMBLE_BODY = [
    "..OOOOooooOOOO..",
    "...OOooooooOO...",
]
BRAMBLE_FEET = "...OOO....OOO..."
BRAMBLE = {
    "walk-a": rows(E, *BRAMBLE_HEAD, *BRAMBLE_BODY, "...OOO..........", E),
    "walk-b": rows(E, *BRAMBLE_HEAD, *BRAMBLE_BODY, "..........OOO...", E),
    "stand": rows(E, *BRAMBLE_HEAD, *BRAMBLE_BODY, BRAMBLE_FEET, E),
    "sit": rows(E, E, *BRAMBLE_HEAD, BRAMBLE_BODY[0], ".OOO.OooooO.OOO.", E),
    # curled up, head down on its paws
    "sleep": rows(
        E, E, E, E, E, E,
        *BRAMBLE_HEAD[:3],
        BRAMBLE_HEAD[5],
        *BRAMBLE_HEAD[6:8],
        ".OOOOooooooOOOO.",
        ".OOOOOOOOOOOOOO.",
        "..OOOOOOOOOOOO..",
        E,
    ),
    # a paw comes up against its cheek, pad out, then out low
    "wave-a": rows(
        E,
        *BRAMBLE_HEAD[:6],
        ".kOOOOooooOOOOO.",
        ".okOOooooooOOO..",
        ".okOOooooooOOO..",
        ".O.OOOooooOOO...",
        ".O...OOOOOO.....",
        ".OOOOOooooOOOO..",
        BRAMBLE_BODY[1],
        BRAMBLE_FEET,
        E,
    ),
    "wave-b": rows(
        E,
        *BRAMBLE_HEAD[:10],
        ".Oo..OOOOOO.....",
        ".OOOOOooooOOOO..",
        BRAMBLE_BODY[1],
        BRAMBLE_FEET,
        E,
    ),
}

# ------------------------------------------------------------------ Coil
# A snail, from the front: a spiral shell rising behind its head, its eyes up
# on two stalks either side of the shell, a wide flat foot.
COIL_STALKS_SHELL = [
    ".ccc........ccc.",
    ".ccc..pppp..ccc.",
    ".ccc.pPPPPp.ccc.",
    ".ccc.PppppPpccc.",
    "..c.pPpPPpPpPc..",
    "..c.pPpPpPPpPc..",
    "..c.pPppPPpPpc..",
    "..cc.pPPPPpPcc..",
]
COIL_FOOT = [
    "...ccccccccccc..",
    "...cccccccccc...",
    "...cccccccccc...",
    "..cccccccccccc..",
    ".cccccccccccccc.",
    ".cccccccccccccc.",
]
COIL = {
    # gliding: its foot ripples from one end to the other
    "walk-a": rows(E, *COIL_STALKS_SHELL, *COIL_FOOT[:4], ".ccccccccccccc..", "..ccccccccccccc.", E),
    "walk-b": rows(E, *COIL_STALKS_SHELL, *COIL_FOOT[:4], "..ccccccccccccc.", ".ccccccccccccc..", E),
    "stand": rows(E, *COIL_STALKS_SHELL, *COIL_FOOT, E),
    "sit": rows(E, E, *COIL_STALKS_SHELL, *COIL_FOOT[1:], E),
    # tucked into its shell, stalks pulled in, peeking out from its foot
    "sleep": rows(
        E, E, E, E, E, E,
        "......pppp......",
        ".....pPPPPp.....",
        ".....PppppPp....",
        "....pPpPPpPpP...",
        "....pPpPpPPpP...",
        "....pPppPPpPp...",
        "....cpPPPPpPc...",
        "...cccccccccc...",
        ".cccccccccccccc.",
        E,
    ),
    # the left stalk bends in over the shell and back
    "wave-a": rows(E, *COIL_STALKS_SHELL, *COIL_FOOT, E),
    "wave-b": rows(
        E,
        "...ccc......ccc.",
        "...cccppp...ccc.",
        "...cccPPPp..ccc.",
        "..ccccppPPpcccc.",
        "..c.pPpPPpPpPc..",
        *COIL_STALKS_SHELL[5:],
        *COIL_FOOT,
        E,
    ),
}

# ------------------------------------------------------------------ Glow
# A lantern on legs: a loop handle on top, a cap, a frame round the lit
# window that is its face. Asleep, its light is out.
GLOW_HANDLE = [
    "......GGGG......",
    "......G..G......",
]
GLOW_BODY = [
    "......gggg......",
    "....gggggggg....",
    "..GGGGGGGGGGGG..",
    "...GyyyyyyyyG...",
    "...GyyyyyyyyG...",
    "...GyyyyyyyyG...",
    "...GyyyyyyyyG...",
    "...GyyyyyyyyG...",
    "...GyyyyyyyyG...",
    "..GGGGGGGGGGGG..",
    "....gggggggg....",
]
GLOW_FEET = "....GG....GG...."
GLOW_WALK = rows(E, *GLOW_HANDLE, *GLOW_BODY, "....GG..........", E)
# waving: the handle swings to one side, then the other
GLOW_SWING = [
    ".....GGGG.......",
    ".....G..G.......",
]
GLOW = {
    "walk-a": GLOW_WALK,
    "walk-b": mirror_rows(GLOW_WALK, {14}),
    "stand": rows(E, *GLOW_HANDLE, *GLOW_BODY, GLOW_FEET, E),
    "sit": rows(E, E, *GLOW_HANDLE, *GLOW_BODY[:10], "...gggggggggg...", E),
    # the light is out, the handle laid down flat
    "sleep": rows(
        E, E, E, E, E,
        "......GGGG......",
        "......gggg......",
        "....gggggggg....",
        "..GGGGGGGGGGGG..",
        "...GggggggggG...",
        "...GggggggggG...",
        "...GggggggggG...",
        "...GggggggggG...",
        "..GGGGGGGGGGGG..",
        "....gggggggg....",
        E,
    ),
    "wave-a": rows(E, *GLOW_SWING, *GLOW_BODY, GLOW_FEET, E),
    "wave-b": rows(E, *(r[::-1] for r in GLOW_SWING), *GLOW_BODY, GLOW_FEET, E),
}

# ----------------------------------------------------------------- Frost
# A cupcake: a cherry on a swirl of frosting, its face on the ribbed wrapper
# below, little legs.
FROST_TOP = [
    "........T.......",
    ".......vv.......",
    "......WvvW......",
    "....gWWWWWgg....",
    "...WWWWggWWWW...",
    "..gWWWWWWWWWWg..",
]
FROST_CUP = [
    "...slllllllls...",
    "...slllllllls...",
    "...slllllllls...",
    "...slllllllls...",
    "...slllllllls...",
    "....slsllsls....",
    "....slsllsls....",
]
FROST_FEET = "....ll....ll...."
FROST = {
    "walk-a": rows(E, *FROST_TOP, *FROST_CUP, "....ll..........", E),
    "walk-b": rows(E, *FROST_TOP, *FROST_CUP, "..........ll....", E),
    "stand": rows(E, *FROST_TOP, *FROST_CUP, FROST_FEET, E),
    "sit": rows(E, E, *FROST_TOP, *FROST_CUP, E),
    # the frosting slumped, the cherry rolled off to one side
    "sleep": rows(
        E, E, E, E, E, E,
        "............vv..",
        "....gWWWWWg.vv..",
        "..gWWWWggWWWWg..",
        *FROST_CUP[2:],
        "....ll....ll....",
        E,
    ),
    # the left arm waves, high then half way
    "wave-a": rows(
        E,
        *FROST_TOP[:3],
        ".l..gWWWWWgg....",
        ".l.WWWWggWWWW...",
        ".lgWWWWWWWWWWg..",
        "..lslllllllls...",
        *FROST_CUP[1:],
        FROST_FEET,
        E,
    ),
    "wave-b": rows(
        E,
        *FROST_TOP,
        ".l.slllllllls...",
        ".llslllllllls...",
        *FROST_CUP[2:],
        FROST_FEET,
        E,
    ),
}

# ------------------------------------------------------------------ Luna
# A crescent moon on little legs, tipped back so its face sits on the thick
# of the curve. It sleeps rocking on its back.
LUNA_MOON = [
    "...WW...........",
    "..WWW...........",
    ".WWgW...........",
    ".WWWW...........",
    ".WgWWW..........",
    ".WWWWWW.........",
    ".WWWWWWWWW...WW.",
    ".WWWWWWWWWWWWWW.",
    ".WWWWWWWWWWWWWg.",
    "..WWWWWWWWWWgg..",
    "..WWWWWWWWWWW...",
    "...WWWWWWWWWW...",
    "....WWWWWWWW....",
]
LUNA_LEGS = "....gg....gg...."
LUNA = {
    "walk-a": rows(E, *LUNA_MOON, "....gg..........", E),
    "walk-b": rows(E, *LUNA_MOON, "..........gg....", E),
    "stand": rows(E, *LUNA_MOON, LUNA_LEGS, E),
    "sit": rows(E, E, *LUNA_MOON, E),
    # rocking on its back, both tips up
    "sleep": rows(
        E, E, E, E, E, E,
        ".W............W.",
        ".WW..........WW.",
        ".WWW........WWW.",
        ".gWWWW....WWWWg.",
        ".WWWWWWWWWWWWWW.",
        ".WWWWWWWWWWWWWW.",
        "..gWWWWWWWWWWg..",
        "...WWWWWWWWWW...",
        ".....WWWWWW.....",
        E,
    ),
    # the upper tip beckons, forward then back
    "wave-a": rows(
        E,
        ".....WW.........",
        "...WWWW.........",
        *LUNA_MOON[2:],
        LUNA_LEGS,
        E,
    ),
    "wave-b": rows(
        E,
        ".WW.............",
        ".WWW............",
        *LUNA_MOON[2:],
        LUNA_LEGS,
        E,
    ),
}

# ------------------------------------------------------------------ Ding
# A bell: a small loop on top, a flared body, the clapper hanging between
# its feet.
DING_BELL = [
    ".......OO.......",
    "......O..O......",
    ".....yyyyyy.....",
    "....yWyyyyyy....",
    "....yWyyyyyy....",
    "...yyyyyyyyyy...",
    "...yyyyyyyyyy...",
    "...yyyyyyyyyy...",
    "...yyyyyyyyyy...",
    "..yyyyyyyyyyyy..",
    ".yyyyyyyyyyyyyy.",
    ".OOOOOOOOOOOOOO.",
]
DING_FEET = [
    "..OO...OO...OO..",
    "..OO..OOOO..OO..",
]
# walking: the clapper swings with each step
DING_WALK = rows(E, *DING_BELL, "..OO..OO........", "..OO.OOOO.......", E)
DING = {
    "walk-a": DING_WALK,
    "walk-b": mirror_rows(DING_WALK, {13, 14}),
    "stand": rows(E, *DING_BELL, *DING_FEET, E),
    "sit": rows(E, E, *DING_BELL, ".OOO..OOOO..OOO.", E),
    # sunk low and still, the clapper resting on the ground
    "sleep": rows(
        E, E, E, E, E,
        ".......OO.......",
        "......O..O......",
        ".....yyyyyy.....",
        "....yWyyyyyy....",
        "...yyyyyyyyyy...",
        "...yyyyyyyyyy...",
        "..yyyyyyyyyyyy..",
        ".yyyyyyyyyyyyyy.",
        ".OOOOOOOOOOOOOO.",
        "......OOOO......",
        E,
    ),
    # the left arm comes up, high then half way
    "wave-a": rows(
        E,
        *DING_BELL[:3],
        ".y..yWyyyyyy....",
        ".y..yWyyyyyy....",
        ".yyyyyyyyyyyy...",
        *DING_BELL[6:],
        *DING_FEET,
        E,
    ),
    "wave-b": rows(
        E,
        *DING_BELL[:5],
        ".y.yyyyyyyyyy...",
        ".yyyyyyyyyyyy...",
        *DING_BELL[7:],
        *DING_FEET,
        E,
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
    "ember": EMBER,
    "hoot": HOOT,
    "bolt": BOLT,
    "ribbit": RIBBIT,
    "lop": LOP,
    "brew": BREW,
    "twinkle": TWINKLE,
    "gill": GILL,
    "inky": INKY,
    "flit": FLIT,
    "gourd": GOURD,
    "bramble": BRAMBLE,
    "coil": COIL,
    "glow": GLOW,
    "frost": FROST,
    "luna": LUNA,
    "ding": DING,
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
    # the nose is its mouth; the head sits left of centre
    "ember": {
        "walk-a": {"eyes": ("open", 3, 6, 8)},
        "stand": {"eyes": ("wide", 3, 6, 8)},
        "sit": {"eyes": ("happy", 3, 8, 8)},
        "sleep": {"eyes": ("shut", 3, 10, 8)},
    },
    # the beak is its mouth
    "hoot": {
        "walk-a": {"eyes": ("open", 4, 5)},
        "stand": {"eyes": ("wide", 4, 5)},
        "sit": {"eyes": ("happy", 4, 7)},
        "sleep": {"eyes": ("shut", 4, 9)},
    },
    "bolt": {
        "walk-a": {"eyes": ("open", 4, 4)},
        "stand": {"eyes": ("wide", 4, 4)},
        "sit": {"eyes": ("happy", 4, 5), "mouth": ("smile", 7)},
        "sleep": {"eyes": ("shut", 4, 8)},
    },
    # the wide mouth is drawn on; it opens when it needs you
    "ribbit": {
        "walk-a": {"eyes": ("open", 4, 4)},
        "walk-b": {"eyes": ("open", 4, 2)},
        "stand": {"eyes": ("wide", 4, 4), "mouth": ("o", 9)},
        "sit": {"eyes": ("happy", 4, 6)},
        "sleep": {"eyes": ("shut", 4, 7)},
    },
    "lop": {
        "walk-a": {"eyes": ("open", 4, 8), "mouth": ("dot", 12)},
        "stand": {"eyes": ("wide", 4, 8), "mouth": ("o", 12)},
        "sit": {"eyes": ("happy", 4, 10), "mouth": ("smile", 13)},
        "sleep": {"eyes": ("shut", 4, 11), "mouth": ("dot", 13)},
    },
    "brew": {
        "walk-a": {"eyes": ("open", 4, 6), "mouth": ("dot", 10)},
        "stand": {"eyes": ("wide", 4, 6), "mouth": ("o", 10)},
        "sit": {"eyes": ("happy", 4, 8), "mouth": ("smile", 11)},
        "sleep": {"eyes": ("shut", 4, 10)},
    },
    "twinkle": {
        "walk-a": {"eyes": ("open", 4, 5), "mouth": ("dot", 9)},
        "stand": {"eyes": ("wide", 4, 5), "mouth": ("o", 9)},
        "sit": {"eyes": ("happy", 4, 7), "mouth": ("smile", 10)},
        "sleep": {"eyes": ("shut", 4, 10)},
    },
    "gill": {
        "walk-a": {"eyes": ("open", 4, 5), "mouth": ("dot", 9)},
        "stand": {"eyes": ("wide", 4, 5), "mouth": ("o", 9)},
        "sit": {"eyes": ("happy", 4, 7), "mouth": ("smile", 10)},
        "sleep": {"eyes": ("shut", 4, 9)},
    },
    "inky": {
        "walk-a": {"eyes": ("open", 4, 5), "mouth": ("dot", 9)},
        "stand": {"eyes": ("wide", 4, 5), "mouth": ("o", 9)},
        "sit": {"eyes": ("happy", 4, 7), "mouth": ("smile", 10)},
        "sleep": {"eyes": ("shut", 4, 10)},
    },
    # a fang peeks out under its mouth
    "flit": {
        "walk-a": {"eyes": ("open", 4, 5), "mouth": ("dot", 9), "extra": [(["W"], 8, 10)]},
        "stand": {"eyes": ("wide", 4, 5), "mouth": ("o", 9)},
        "sit": {"eyes": ("happy", 4, 7), "mouth": ("smile", 10)},
        "sleep": {"eyes": ("shut", 4, 8)},
    },
    "gourd": {
        "walk-a": {"eyes": ("open", 4, 6), "mouth": ("dot", 10)},
        "stand": {"eyes": ("wide", 4, 6), "mouth": ("o", 10)},
        "sit": {"eyes": ("happy", 4, 8), "mouth": ("smile", 11)},
        "sleep": {"eyes": ("shut", 4, 10)},
    },
    # the nose is its mouth until it opens wide
    "bramble": {
        "walk-a": {"eyes": ("open", 4, 5), "mouth": ("dot", 9)},
        "stand": {"eyes": ("wide", 4, 5), "mouth": ("o", 9)},
        "sit": {"eyes": ("happy", 4, 7), "mouth": ("smile", 10)},
        "sleep": {"eyes": ("shut", 4, 9), "mouth": ("dot", 11)},
    },
    # the eyes sit up on its stalks; asleep it peeks out of its shell
    "coil": {
        "walk-a": {"eyes": ("open", 1, 1, 12), "mouth": ("dot", 10)},
        "stand": {"eyes": ("wide", 1, 1, 12), "mouth": ("o", 10)},
        "sit": {"eyes": ("happy", 1, 3, 12), "mouth": ("smile", 10)},
        "sleep": {"eyes": ("shut", 4, 13)},
        "wave-b": {"eyes": ("wide", 3, 1, 12), "mouth": ("o", 10)},
    },
    "glow": {
        "walk-a": {"eyes": ("open", 4, 6), "mouth": ("dot", 10)},
        "stand": {"eyes": ("wide", 4, 6), "mouth": ("o", 10)},
        "sit": {"eyes": ("happy", 4, 8), "mouth": ("smile", 11)},
        "sleep": {"eyes": ("shut", 4, 10)},
    },
    "frost": {
        "walk-a": {"eyes": ("open", 4, 8), "mouth": ("dot", 12)},
        "stand": {"eyes": ("wide", 4, 8), "mouth": ("o", 12)},
        "sit": {"eyes": ("happy", 4, 10), "mouth": ("smile", 12)},
        "sleep": {"eyes": ("shut", 4, 10)},
    },
    # the face sits left of centre, on the thick of the curve
    "luna": {
        "walk-a": {"eyes": ("open", 3, 7, 8), "mouth": ("dot", 11, 6)},
        "stand": {"eyes": ("wide", 3, 7, 8), "mouth": ("o", 11, 6)},
        "sit": {"eyes": ("happy", 3, 9, 8), "mouth": ("smile", 12, 5)},
        "sleep": {"eyes": ("shut", 4, 11)},
    },
    "ding": {
        "walk-a": {"eyes": ("open", 4, 6), "mouth": ("dot", 10)},
        "stand": {"eyes": ("wide", 4, 6), "mouth": ("o", 10)},
        "sit": {"eyes": ("happy", 4, 8), "mouth": ("smile", 11)},
        "sleep": {"eyes": ("shut", 4, 9)},
    },
}
# Waving is standing (needs you) with one part raised: same face, unless the
# raised part carries an eye (Coil's stalk).
for faces in FACES.values():
    faces.setdefault("wave-a", faces["stand"])
    faces.setdefault("wave-b", faces["stand"])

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
    # needs you, for a long time: caps, and a glass with a narrow waist
    "bubble-hourglass": (12, """
............
..yyyyyyyy..
.yykkkkkkyy.
.yyykyykyyy.
.yyyykkyyyy.
.yyyykkyyyy.
.yyykyykyyy.
.yykkkkkkyy.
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
    # the day's flowers (flowers.js): kind, then stage 1 sprout, 2 small, 3 full bloom; the stem's foot is on row 7
    "flower-daisy-1": (9, """
.........
.........
.........
.........
.........
.........
...T.T...
....T....
.........
"""),
    "flower-daisy-2": (9, """
.........
.........
.........
....g....
...gPg...
....g....
....T....
....T....
.........
"""),
    "flower-daisy-3": (9, """
.........
..g.g.g..
...ggg...
.ggPPPgg.
...ggg...
..g.g.g..
....T....
...TT....
.........
"""),
    "flower-tulip-1": (9, """
.........
.........
.........
.........
.........
....T....
....T....
...TT....
.........
"""),
    "flower-tulip-2": (9, """
.........
.........
.........
...p.p...
...ppp...
....T....
....T....
...TT....
.........
"""),
    "flower-tulip-3": (9, """
.........
..p.p.p..
..ppppp..
..ppppp..
...ppp...
....T....
.T..T..T.
..TTTTT..
.........
"""),
    "flower-bell-1": (9, """
.........
.........
.........
.........
.........
....TT...
......T..
.....TT..
.........
"""),
    "flower-bell-2": (9, """
.........
.........
.........
....TT...
...T..T..
...p..T..
..ppp.T..
.....TT..
.........
"""),
    "flower-bell-3": (9, """
.........
...TTT...
..T...T..
..p...T..
.ppp..T..
.ppp..T..
.P.P..T..
.....TT..
.........
"""),
}
