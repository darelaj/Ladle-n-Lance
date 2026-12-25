"""Draws the capitals B, C and G that Pixelify Sans leaves too close to 8 and O.

Own drawings on the pixel grid of Pixelify Sans (measured, 1000 units per em), so they sit
in the same line. Writes assets/fonts/ladle-caps-{400,700}.ttf. Standard library only.
Run from the repo root: python art/build_letters.py
"""
import struct

LETTERS = {
    'B': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
    'C': ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
    'G': ['.###.', '#...#', '#....', '#..##', '#...#', '#...#', '.###.'],
}
# weight: advance, left, step x, dot width, bottom, step y, dot height
GRID = {400: (586, 60, 91, 101, -12, 90.5, 100), 700: (603, 61, 88.25, 128, -11, 87.2, 126)}
ASCENT, DESCENT = 920, -280


def outline(rows, grid):
    """The outer and inner edges of all dots together, as closed lines of corner points."""
    _, left, sx, w, bottom, sy, h = grid
    dots = [(round(left + x * sx), round(left + x * sx) + w, round(bottom + (6 - y) * sy), round(bottom + (6 - y) * sy) + h)
            for y, row in enumerate(rows) for x, c in enumerate(row) if c == '#']
    xs = sorted({v for d in dots for v in d[:2]})
    ys = sorted({v for d in dots for v in d[2:]})
    full = {(i, j) for i in range(len(xs) - 1) for j in range(len(ys) - 1)
            if any(a <= xs[i] < b and c <= ys[j] < e for a, b, c, e in dots)}
    # clockwise edges, so the filled side is always on the right
    edges = {}
    for i, j in full:
        for near, a, b in (((i - 1, j), (i, j), (i, j + 1)), ((i, j + 1), (i, j + 1), (i + 1, j + 1)),
                           ((i + 1, j), (i + 1, j + 1), (i + 1, j)), ((i, j - 1), (i + 1, j), (i, j))):
            if near not in full:
                assert a not in edges, 'two dots touch only at a corner'
                edges[a] = b
    lines = []
    while edges:
        start = at = next(iter(edges))
        line = []
        while at in edges:
            line.append(at)
            at = edges.pop(at)
        assert at == start
        n = len(line)
        lines.append([(xs[p[0]], ys[p[1]]) for k, p in enumerate(line)
                      if not (line[k - 1][0] == p[0] == line[(k + 1) % n][0] or line[k - 1][1] == p[1] == line[(k + 1) % n][1])])
    return lines


def glyph(lines):
    points = [p for line in lines for p in line]
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    ends, n = [], -1
    for line in lines:
        n += len(line)
        ends.append(n)
    data = struct.pack('>5h', len(lines), min(xs), min(ys), max(xs), max(ys))
    data += struct.pack(f'>{len(ends)}H', *ends) + struct.pack('>H', 0) + b'\x01' * len(points)
    for axis in (xs, ys):
        data += struct.pack(f'>{len(axis)}h', *(v - (axis[k - 1] if k else 0) for k, v in enumerate(axis)))
    return data + b'\0' * (-len(data) % 4)


def font(weight):
    grid = GRID[weight]
    drawn = [outline(rows, grid) for rows in LETTERS.values()]
    glyphs = [glyph(drawn[0])] + [glyph(d) for d in drawn]  # glyph 0 stands in for a missing letter
    shapes = [drawn[0]] + drawn
    count = len(glyphs)
    pts = [p for d in drawn for line in d for p in line]
    box = min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts)
    advance, lsb = grid[0], [min(p[0] for line in d for p in line) for d in shapes]
    offsets = [sum(len(g) for g in glyphs[:k]) for k in range(count + 1)]
    codes = [ord(c) for c in LETTERS]
    segments = codes + [0xFFFF]
    n = len(segments)
    power = 1 << (n.bit_length() - 1)
    sub = struct.pack('>4H', n * 2, power * 2, power.bit_length() - 1, (n - power) * 2)
    sub += struct.pack(f'>{n}H', *segments) + b'\0\0' + struct.pack(f'>{n}H', *segments)
    sub += struct.pack(f'>{n}H', *[(k + 1 - c) % 65536 for k, c in enumerate(codes)], 1) + b'\0\0' * n
    cmap = struct.pack('>4HI', 0, 1, 3, 1, 12) + struct.pack('>3H', 4, len(sub) + 6, 0) + sub
    style = 'Bold' if weight == 700 else 'Regular'
    names = {1: 'Ladle Caps', 2: style, 3: f'Ladle Caps {style}', 4: f'Ladle Caps {style}', 5: 'Version 1.0', 6: f'LadleCaps-{style}'}
    records, text = b'', b''
    for key, value in names.items():
        raw = value.encode('utf-16-be')
        records += struct.pack('>6H', 3, 1, 0x409, key, len(raw), len(text))
        text += raw
    bold = weight == 700
    tables = {
        'OS/2': struct.pack('>hHHH11h', 4, advance, weight, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 250) + struct.pack('>h', 0)
        + b'\0' * 10 + struct.pack('>4I', 1, 0, 0, 0) + b'LADL'
        + struct.pack('>3H', 0x20 if bold else 0x40, codes[0], codes[-1])
        + struct.pack('>3h2H', ASCENT, DESCENT, 0, ASCENT, -DESCENT) + struct.pack('>2I', 1, 0) + struct.pack('>2h3H', 450, 631, 0, 32, 1),
        'cmap': cmap,
        'glyf': b''.join(glyphs),
        'head': struct.pack('>4I2H2q4h2H3h', 0x10000, 0x10000, 0, 0x5F0F3CF5, 3, 1000, 0, 0, *box, 1 if bold else 0, 8, 2, 1, 0),
        'hhea': struct.pack('>I3hH3h', 0x10000, ASCENT, DESCENT, 0, advance, min(lsb), advance - box[2], box[2]) + struct.pack('>8hH', 1, 0, 0, 0, 0, 0, 0, 0, count),
        'hmtx': b''.join(struct.pack('>Hh', advance, v) for v in lsb),
        'loca': struct.pack(f'>{count + 1}I', *offsets),
        'maxp': struct.pack('>I14H', 0x10000, count, max(sum(map(len, d)) for d in shapes), max(map(len, shapes)), 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0),
        'name': struct.pack('>3H', 0, len(names), 6 + len(records)) + records + text,
        'post': struct.pack('>Ii2h5I', 0x30000, 0, -100, 50, 0, 0, 0, 0, 0),
    }
    checksum = lambda b: sum(struct.unpack(f'>{len(b) // 4}I', b)) % 2 ** 32
    pad = lambda b: b + b'\0' * (-len(b) % 4)
    m = len(tables)
    power = 1 << (m.bit_length() - 1)
    head = struct.pack('>I4H', 0x10000, m, power * 16, power.bit_length() - 1, (m - power) * 16)
    at, body = 12 + 16 * m, b''
    for tag, data in tables.items():
        head += struct.pack('>4s3I', tag.encode(), checksum(pad(data)), at + len(body), len(data))
        if tag == 'head':
            adjust = at + len(body) + 8
        body += pad(data)
    out = bytearray(head + body)
    out[adjust:adjust + 4] = struct.pack('>I', (0xB1B0AFBA - checksum(bytes(out))) % 2 ** 32)
    return bytes(out)


if __name__ == '__main__':
    for weight in GRID:
        with open(f'assets/fonts/ladle-caps-{weight}.ttf', 'wb') as f:
            f.write(font(weight))
