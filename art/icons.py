"""Draw the 16x16 gear icons into assets/gear/<id>.png.

Usage, from the repo root: python art/icons.py
Replace any PNG there with better art of the same name; nothing else needs to change.
"""
from pathlib import Path
from PIL import Image

# one letter per colour; '.' is transparent
PALETTE = {
    "m": "8a8f9c", "M": "c4c9d4", "d": "4a4e5a",  # metal
    "w": "8a5a30", "W": "b8824a",                 # wood
    "y": "e8c14a", "Y": "fff0a0",                 # gold, glint
    "b": "3f6fb5", "B": "7aa7e8",                 # blue
    "c": "e9dcc0", "C": "b9a988",                 # cloth
    "r": "b5483a", "g": "4f8a45",
}

ICONS = {
    "frying_pan": [
        "................", "................", "....ddddd.......", "...dmmmmmd......",
        "..dmMMmmmmd.....", "..dmMmmmmmd.....", "..dmmmmmmmd.....", "..dmmmmmmmd.....",
        "...dmmmmmd......", "....dddddww.....", "..........ww....", "...........ww...",
        "............ww..", ".............w..", "................", "................",
    ],
    "mop_handle": [
        "..............W.", ".............Ww.", "............Ww..", "...........Ww...",
        "..........Ww....", ".........Ww.....", "........Ww......", ".......Ww.......",
        "......Ww........", ".....Ww.........", "...cdd..........", "..ccccC.........",
        ".cccccCc........", ".cCccCcc........", "..c.cc.C........", "................",
    ],
    "fishing_rod": [
        "..............m.", ".............Wm.", "............W.m.", "...........W..m.",
        "..........W...m.", ".........W....m.", "........W.....m.", ".......W......m.",
        "......W.......m.", ".....W........m.", "....Wmm.......m.", "...Wmdm.....M.m.",
        "..Ww.mm.....M.m.", ".Ww..........Mm.", "Ww..............", "w...............",
    ],
    "cleaver": [
        "................", "...ddddddddd....", "..dMMMMMMMMMd...", "..dMmmmmmmdmd...",
        "..dMmmmmmmmmd...", "..dMmmmmmmmmd...", "..dmmmmmmmmmd...", "...ddddddddmd...",
        "..........dmd...", "..........wWw...", "..........wWw...", "..........wWw...",
        "..........wWw...", "..........www...", "................", "................",
    ],
    "wrench": [
        "................", "..........mm.mm.", ".........mMm.mm.", ".........mMmmMm.",
        ".........mMMMMm.", "..........mMMm..", ".........mMmm...", "........mMm.....",
        ".......mMm......", "......mMm.......", ".....mMm........", "..mmmMm.........",
        "..mMMMm.........", "..mMdMm.........", "..mmmmm.........", "................",
    ],
    "apron": [
        "................", ".....c....c.....", ".....c....c.....", ".....cccccc.....",
        ".....cccccC.....", ".....cccccC.....", "..CCCcccccCCCC..", "....cccccccC....",
        "...ccccccccCC...", "...ccrrrrrccC...", "...ccrccccrcC...", "...ccrrrrrccC...",
        "..cccccccccccC..", "..cccccccccccC..", "..CCCCCCCCCCCC..", "................",
    ],
    "rubber_boots": [
        "................", "..yyyy..........", "..yYyy..........", "..yYyy..yyyy....",
        "..yYyy..yYyy....", "..yYyy..yYyy....", "..yYyy..yYyy....", "..yYyy..yYyy....",
        "..yYyyy.yYyy....", "..yYyyyyyYyyyy..", "..yyyyyyyyyyyyy.", "..dddddd.yyyyyy.",
        "........ddddddd.", "................", "................", "................",
    ],
    "overalls": [
        "................", "....b......b....", "....bb....bb....", ".....b....b.....",
        ".....bBBBBb.....", ".....bBbbBb.....", "....bbbbbbbb....", "....bBbbbbbb....",
        "....bBbbbbbb....", "....bBbbbbbb....", "....bBb..bBb....", "....bBb..bBb....",
        "....bBb..bBb....", "....bBb..bBb....", "....ddd..ddd....", "................",
    ],
    "lucky_coin": [
        "................", "................", ".....wwwwww.....", "....wyyyyyyw....",
        "...wyYYyyyyyw...", "..wyYyywwyyyyw..", "..wyYywyywyyyw..", "..wyyywyyyyyyw..",
        "..wyyywyyyyyyw..", "..wyyywyywyyyw..", "..wyyyywwyyyyw..", "...wyyyyyyyyw...",
        "....wyyyyyyw....", ".....wwwwww.....", "................", "................",
    ],
    "rabbit_foot": [
        "................", "......yyy.......", ".....y...y......", ".....y...y......",
        "......yyy.......", ".....mMMMm......", ".....ccccc......", "....cccccC......",
        "....cccccC......", "....cccccC......", "....ccccccC.....", "....cccccccC....",
        "....cCccCcccC...", ".....C.cC.cC....", "................", "................",
    ],
    "rolling_pin": [
        "................", ".............ww.", "............wWw.", ".........dddww..",
        "........dWWWd...", ".......dWWwWd...", "......dWWwWd....", ".....dWWwWd.....",
        "....dWWwWd......", "...dWWwWd.......", "...dwwwd........", "..wwddd.........",
        ".wWw............", ".ww.............", "................", "................",
    ],
    "oven_mitts": [
        "................", ".....rrrrr......", "....rccccrr.....", "....rcrrrcr.....",
        "....rccccrr.....", "..rrrccccrr.....", ".rrcrrrrrrr.....", ".rrrrccccrr.....",
        "..rrrcrrrcr.....", "...rrccccrr.....", "....rrrrrrr.....", "....ccccccC.....",
        "....cCccCcC.....", "....CCCCCC......", "................", "................",
    ],
    "mortar": [
        "................", "...........wW...", "..........wWw...", ".........wWw....",
        "........wWw.....", "...dd..wWw.dd...", "..dMMggwWgmMMd..", "..dmmmmmmmmmmd..",
        "..dmmMMMMmmmmd..", "...dmmmmmmmmd...", "...dmmmmmmmmd...", "....dmmmmmmmd...",
        ".....ddddddd....", "....dmmmmmmmd...", "....ddddddddd...", "................",
    ],
    "herbal_satchel": [
        "................", "......g..g......", ".....gg.gg......", "......g.g.......",
        "....wwwwwww.....", "...wWWWWWWWw....", "...wWwwwwWWw....", "...wWwyywWWw....",
        "..wwWwwwwWWww...", "..wWWWWWWWWWw...", "..wWwwwwwwwWw...", "..wWwwwwwwwWw...",
        "..wWWWWWWWWWw...", "...wwwwwwwww....", "................", "................",
    ],
    "forging_hammer": [
        "................", "................", "..ddddddddd.....", ".dMMMMMMMMMd....",
        ".dMmmmmmmmmd....", ".dmmmmmmmmmd....", "..dddddWddd.....", "......wWw.......",
        "......wWw.......", "......wWw.......", "......wWw.......", "......wWw.......",
        "......wWw.......", "......www.......", "................", "................",
    ],
    "messenger_cap": [
        "................", "................", ".....bbbbb......", "....bBBBBBb.....",
        "...bBBbbbBBb....", "...bBbbbbbBb....", "..yBbbbbbbbB....", ".yybbbbbbbbbb...",
        "..ybbbbbbbbbbb..", "..dddddddddddd..", ".....d....d.....", "................",
        "................", "................", "................", "................",
    ],
    "slag_shield": [
        "................", "....dddddddd....", "...dMMMMMMMMd...", "..dMmmmmmmmmMd..",
        "..dMmrrrrrrmMd..", "..dMmrYYYrmmMd..", "..dMmrrrrrrmMd..", "..dMmmmmmmmmMd..",
        "...dmMMMMMMmd...", "...dmmmmmmmmd...", "....dmmmmmmmd...", ".....dmmmmmmd...",
        "......dmmmmd....", ".......dmmd.....", "........dd......", "................",
    ],
    "tesla_coil": [
        "................", "......dBBd......", ".....bBBBBb.....", "......dBBd......",
        "......YmmY......", ".....dmMMmd.....", "....yYmmmmYy....", ".....dmMMmd.....",
        "....yYmmmmYy....", ".....dmmmmmd....", "......dmmmd.....", ".....dWWWWd.....",
        "....dWWWWWWd....", "....dddddddd....", "................", "................",
    ],
}

out = Path("assets/gear")
out.mkdir(parents=True, exist_ok=True)
for name, rows in ICONS.items():
    assert len(rows) == 16 and all(len(r) == 16 for r in rows), name
    image = Image.new("RGBA", (16, 16))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".":
                image.putpixel((x, y), tuple(bytes.fromhex(PALETTE[ch])) + (255,))
    image.save(out / f"{name}.png")
print(f"{len(ICONS)} icons in {out.as_posix()}")
