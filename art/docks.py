"""Cut the Flooded Docks scenery and wall sheets into assets/scenery/docks/ (run by `python art/terrain.py docks`)."""
import math
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

SOURCE = Path("assets/source/docks")
OUT = Path("assets/scenery/docks")

# cells of surround.jpg (4 x 3); the first two are the sea itself
PROPS = [None, None, "boat", "ship", "mooring", "net", "lantern", "basket", "banner", "piling", "planks", "gull"]
# cells of props.jpg (4 x 2): the two throwables, then the ordinary walls, with their widths in board units
THROWABLES = {"prop_barrel": (0, 27), "prop_bucket": (1, 22)}
WALLS = {"wall_crates": (4, 52), "wall_stones": (5, 50), "wall_barrels": (6, 54), "wall_nets": (7, 52)}
# landmarks.jpg holds one per core in data/cores.ts, side by side, parted at these columns
LANDMARKS = ["fish_bridge", "tide_market", "crane_quay", "lighthouse_steps"]
LANDMARK_GAPS = (655, 1375, 2180)


def keyed(image):
    """Magenta to transparency, taking its tint out of edges and lantern glow."""
    out = image.convert("RGBA")
    data = []
    for r, g, b, _ in out.get_flattened_data():
        spill = max(0, min(r, b) - g)
        if spill > 150:
            data.append((0, 0, 0, 0))
        elif spill > 30:
            data.append((r - spill, g, b - spill, 255 - spill))
        else:
            data.append((r, g, b, 255))
    out.putdata(data)
    return out


def solid(image):
    return image.getchannel("A").point(lambda a: 255 if a > 128 else 0).getbbox()


def pixel(image, width, colours=24):
    """A sprite on the characters' pixel grid: one art pixel per board unit, few colours, hard edge, dark outline."""
    image = image.crop(solid(image))
    small = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    alpha = small.getchannel("A").point(lambda a: 255 if a > 120 else 0)
    rgb = small.convert("RGB").quantize(colours, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")
    rgb = ImageEnhance.Color(rgb).enhance(1.15)
    out = Image.new("RGBA", (width + 2, small.height + 2))
    ring = Image.new("L", out.size)
    for offset in ((0, 1), (2, 1), (1, 0), (1, 2)):
        ring.paste(255, offset, alpha)
    out.paste((28, 18, 16, 255), (0, 0), ring)
    out.paste(rgb, (1, 1), alpha)
    return out


def sea(sheet):
    """A rectangle that repeats without seams: the middle of a sea block's top, faded into a half-shifted copy of itself."""
    face = sheet.crop((93, 82, 241, 156)).resize((256, 128), Image.LANCZOS)
    # 0 on the rectangle's edges, where only the shifted copy (continuous there) shows
    weight = Image.new("L", face.size)
    weight.putdata([round(255 * min(1, 2 * (1 - abs(x - 127.5) / 128)) * min(1, 2 * (1 - abs(y - 63.5) / 64)))
                    for y in range(128) for x in range(256)])
    return Image.composite(face, ImageChops.offset(face, 128, 64), weight)


def _scale_rgb(img, rf, gf, bf, add_b=0):
    r, g, b = img.split()
    return Image.merge("RGB", (
        r.point(lambda v: min(255, round(v * rf))),
        g.point(lambda v: min(255, round(v * gf))),
        b.point(lambda v: min(255, round(v * bf) + add_b)),
    ))


def _clean_top_rim(img):
    """Soften the pedestal's painted dark outer ink outline on the top diamond so adjacent tiles join smoothly."""
    out = img.copy()
    w = img.width
    for x in range(w):
        t = 63 - x // 2 if x < 128 else (x - 128) // 2
        b = 127 - t
        if b - t < 12:
            sx = 12 if x < 128 else w - 13
            st = 63 - sx // 2 if sx < 128 else (sx - 128) // 2
            mid = img.getpixel((sx, (st + 127 - st) // 2))
            for y in range(t, b + 1):
                p = img.getpixel((x, y))
                if sum(p) < 150 and sum(mid) > sum(p) + 25:
                    out.putpixel((x, y), mid)
            continue
        ref_top = img.getpixel((x, min(b, t + 7)))
        for i in range(6):
            p = img.getpixel((x, t + i))
            if sum(p) < 150 and sum(ref_top) > sum(p) + 25:
                out.putpixel((x, t + i), ref_top)
        ref_bot = img.getpixel((x, max(t, b - 5)))
        for i in range(5):
            p = img.getpixel((x, b - i))
            if sum(p) < 145 and sum(ref_bot) > sum(p) + 25:
                out.putpixel((x, b - i), ref_bot)
    return out


def night(found):
    """Bring the dock blocks into one warm night-harbour palette, align plank grain, and paint water from the sea."""
    # Mirror the second plank block so all wooden deck planks run along one continuous pier direction (\)
    if len(found["floor"]) > 1:
        found["floor"][1] = found["floor"][1].transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    found["floor"] = [_scale_rgb(_clean_top_rim(b), 0.84, 0.82, 0.78) for b in found["floor"]]
    found["stone"] = [_scale_rgb(_clean_top_rim(b), 0.85, 0.79, 0.70) for b in found["stone"]]
    for kind in ("dirty", "well"):
        found[kind] = [_scale_rgb(b, 0.66, 0.64, 0.60) for b in found[kind]]
    # slick is the same planks gone wet: cooler and glossy, with specular streaks following the plank direction (\)
    wet = _scale_rgb(found["floor"][0], 0.74, 0.92, 1.12, add_b=6)
    shine = ImageDraw.Draw(wet)
    for x, y, long in ((78, 52, 38), (118, 42, 42), (104, 76, 36), (144, 62, 28)):
        shine.line((x, y, x + long, y + long // 2), fill=(128, 154, 160), width=2)
    found["slick"] = [wet]
    # just a shade lighter than the sea around it (tinted 0x7d93a8 in scenery.ts): walkable water, not a pale rug
    sheet = Image.open(SOURCE / "surround.jpg").convert("RGB")
    found["water"] = []
    for x in (0, 336):
        block = Image.new("RGB", (256, 336))
        block.paste(sheet.crop((x + 45, 62, x + 289, 184)).resize((256, 128), Image.LANCZOS), (0, 0))
        found["water"].append(_scale_rgb(block, 0.57, 0.67, 0.77))


def _extract_bay_strip(floor, block_idx):
    """Un-shear block `block_idx`'s clean right-face pier wall (upper beam, vertical boards, lower beam) to 58x104."""
    x0 = 40 + 336 * (block_idx % 4)
    y0 = 24 + 372 * (block_idx // 4)
    d_top = 34 if block_idx in (2, 3) else 38
    out = Image.new("RGB", (58, 104))
    px = out.load()
    for u in range(58):
        x = 154 + u
        b = 127 - (x - 128) // 2
        d_bot = 142
        for d in range(80, 165):
            r, g, bl = floor.getpixel((x0 + x, y0 + b + d))
            if min(r, bl) - g > 18:
                d_bot = max(116, d - 3)
                break
        span = max(1, d_bot - d_top)
        for y in range(104):
            fd = d_top + (y / 103.0) * span
            di = int(fd)
            frac = fd - di
            p0 = floor.getpixel((x0 + x, y0 + b + di))
            p1 = floor.getpixel((x0 + x, y0 + b + min(d_bot, di + 1)))
            if min(p0[0], p0[2]) - p0[1] > 18:
                p0 = (34, 24, 18)
            if min(p1[0], p1[2]) - p1[1] > 18:
                p1 = p0
            px[u, y] = tuple(round(p0[c] * (1.0 - frac) + p1[c] * frac) for c in range(3))
    return out


def _stitch_strips(strips, width, y0, y1, rf, gf, bf):
    """Cross-fade multiple painted strips from floor.jpg across `width` at native 1:1 resolution."""
    h_out = y1 - y0
    out = Image.new("RGBA", (width, h_out), (0, 0, 0, 255))
    dst = out.load()
    srcs = [s.load() for s in strips]
    sw, ov = strips[0].width, 12
    stride = sw - ov
    pos, idx = 0, 0
    while pos < width:
        src = srcs[idx % len(srcs)]
        for u in range(sw):
            x = pos + u
            if x >= width:
                break
            blend = 1.0 if pos == 0 or u >= ov else (u + 1) / float(ov + 1)
            for y in range(h_out):
                r, g, b = src[u, y0 + y]
                nr, ng, nb = min(255, round(r * rf)), min(255, round(g * gf)), min(255, round(b * bf))
                if blend < 1.0:
                    or_, og, ob, _ = dst[x, y]
                    nr = round(or_ * (1.0 - blend) + nr * blend)
                    ng = round(og * (1.0 - blend) + ng * blend)
                    nb = round(ob * (1.0 - blend) + nb * blend)
                dst[x, y] = (nr, ng, nb, 255)
        pos += stride
        idx += 1
    return out


def _draw_brace(img, u0, y0, u1, y1, beam_src, rf, gf, bf):
    """Paint a diagonal timber knee-brace using real painted beam wood grain, shadow, and dark ink outline."""
    px = img.load()
    w_p, h_p = img.size
    b_px = beam_src.load()
    du, dy = u1 - u0, y1 - y0
    length = math.hypot(du, dy)
    if length < 1:
        return
    tx, ty = du / length, dy / length
    nx, ny = -ty, tx
    x_min, x_max = max(0, round(min(u0, u1)) - 12), min(w_p - 1, round(max(u0, u1)) + 12)
    y_min, y_max = max(0, round(min(y0, y1)) - 12), min(h_p - 1, round(max(y0, y1)) + 14)
    # Cast shadow onto the vertical boards behind
    for y in range(y_min, y_max + 1):
        for x in range(x_min, x_max + 1):
            rx, ry = x - u0, (y - 4) - y0
            proj = rx * tx + ry * ty
            perp = rx * nx + ry * ny
            if -2.0 <= proj <= length + 2.0 and abs(perp) <= 7.4:
                r, g, b, a = px[x, y]
                px[x, y] = (round(r * 0.56), round(g * 0.56), round(b * 0.58), a)
    # Painted timber body + dark outline
    for y in range(y_min, y_max + 1):
        for x in range(x_min, x_max + 1):
            rx, ry = x - u0, y - y0
            proj = rx * tx + ry * ty
            perp = rx * nx + ry * ny
            if 0.0 <= proj <= length and abs(perp) <= 7.0:
                if abs(perp) > 5.0 or proj < 1.8 or proj > length - 1.8:
                    px[x, y] = (20, 14, 12, 255)
                else:
                    su = int(proj * 1.1) % beam_src.width
                    sv = max(4, min(20, 6 + round((perp + 5.0) / 10.0 * 12)))
                    r, g, b = b_px[su, sv]
                    shade = 1.12 if perp < -2.2 else (0.82 if perp > 2.2 else 0.98)
                    px[x, y] = (
                        min(255, round(r * rf * shade)),
                        min(255, round(g * gf * shade)),
                        min(255, round(b * bf * shade)),
                        255,
                    )


def _draw_braided_rope(img, pts, rope_tones, rf, gf, bf, cast_shadow=False, r_out=8.0, r_in=5.8):
    """Draw a chunky hand-inked braided hemp rope along `pts = [(x, y, arc_len), ...]`."""
    px = img.load()
    w_r, h_r = img.size
    rope_dark, rope_mid, rope_hi = rope_tones
    if cast_shadow:
        rad = int(math.ceil(r_out))
        r2 = (r_out * 0.95) ** 2
        shadow_pts = set()
        for x0, y0, _ in pts:
            cx, cy = round(x0 + 2), round(y0 + 6)
            for oy in range(-rad, rad + 1):
                yy = cy + oy
                if 0 <= yy < h_r:
                    for ox in range(-rad, rad + 1):
                        xx = cx + ox
                        if 0 <= xx < w_r and (xx - (x0 + 2)) ** 2 + (yy - (y0 + 6)) ** 2 <= r2:
                            shadow_pts.add((xx, yy))
        for xx, yy in shadow_pts:
            r, g, b, a = px[xx, yy]
            if a:
                px[xx, yy] = (round(r * 0.56), round(g * 0.54), round(b * 0.54), a)
    rad_o = int(math.ceil(r_out)) + 1
    ro2 = r_out ** 2
    for x0, y0, _ in pts:
        cx, cy = round(x0), round(y0)
        for oy in range(-rad_o, rad_o + 1):
            yy = cy + oy
            if 0 <= yy < h_r:
                for ox in range(-rad_o, rad_o + 1):
                    xx = cx + ox
                    if 0 <= xx < w_r and (xx - x0) ** 2 + (yy - y0) ** 2 <= ro2:
                        px[xx, yy] = (22, 14, 10, 255)
    rad_i = int(math.ceil(r_in)) + 1
    ri2 = r_in ** 2
    for x0, y0, s in pts:
        cx, cy = round(x0), round(y0)
        for oy in range(-rad_i, rad_i + 1):
            yy = cy + oy
            if 0 <= yy < h_r:
                for ox in range(-rad_i, rad_i + 1):
                    xx = cx + ox
                    if 0 <= xx < w_r:
                        dx, dy = xx - x0, yy - y0
                        if dx * dx + dy * dy <= ri2:
                            top_lit = max(0.0, min(1.0, 0.58 - dy / (r_in * 1.9)))
                            strand = 0.5 + 0.5 * math.sin(s * 0.36 + (dx * 0.4 + dy * 1.1) * 0.52)
                            k = max(0.0, min(1.0, top_lit * 0.58 + strand * 0.42))
                            c0, c1, u = (rope_dark, rope_mid, k * 2) if k < 0.5 else (rope_mid, rope_hi, (k - 0.5) * 2)
                            px[xx, yy] = (
                                min(255, round((c0[0] + (c1[0] - c0[0]) * u) * rf)),
                                min(255, round((c0[1] + (c1[1] - c0[1]) * u) * gf)),
                                min(255, round((c0[2] + (c1[2] - c0[2]) * u) * bf)),
                                255,
                            )


def _shear_panel(panel, slope, top_offset=26, shadow_h=40):
    """Shear a flat horizontal pier panel along the 2:1 isometric edge and add soft under-pier shadow."""
    w_p, h_p = panel.size
    drop = w_p // 2
    out = Image.new("RGBA", (w_p, top_offset + drop + h_p + shadow_h), (0, 0, 0, 0))
    src = panel.load()
    dst = out.load()
    for x in range(w_p):
        y0 = x // 2 if slope > 0 else (w_p - 1 - x) // 2
        base_y = y0 + top_offset
        for y in range(h_p):
            dst[x, base_y + y] = src[x, y]
        sh_y = base_y + h_p
        for sy in range(shadow_h):
            alpha = round(175 * ((1.0 - sy / float(shadow_h)) ** 1.45))
            dst[x, sh_y + sy] = (6, 11, 17, alpha)
    return out


def chunky(image, outline=False, colours=40, block=2):
    """Painted art on a half-unit pixel grid: crisp enough to match the floor, far less smooth than the source."""
    w, h = image.size
    padded = Image.new("RGBA", (-(-w // block) * block, -(-h // block) * block))
    padded.paste(image, (0, 0))
    small = padded.resize((padded.width // block, padded.height // block), Image.BOX)
    alpha = small.getchannel("A").point(lambda a: 255 if a > 120 else 0)
    rgb = small.convert("RGB").quantize(colours, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGBA")
    rgb.putalpha(alpha)
    if outline:
        ring = Image.new("L", small.size)
        for offset in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ring.paste(255, offset, alpha)
        out = Image.new("RGBA", small.size)
        out.paste((28, 18, 16, 255), (0, 0), ring)
        out.alpha_composite(rgb)
        rgb = out
    return rgb.resize((padded.width, padded.height), Image.NEAREST).crop((0, 0, w, h))


def pier_kit(floor):
    """Full-thickness wharf pilings, continuous painted pier bays (beams, vertical boards, braces, rope swags),
    raised cribbing tiers, and back-edge ropes — all composed from floor.jpg's painted pieces."""
    def at(x, d):
        # column x of the first block's side, d pixels below its top face
        return floor.getpixel((40 + x, 24 + (127 - (63 - x // 2 if x < 128 else (x - 128) // 2)) + d))

    # 1. Full-thickness wharf piling (68x380): bevelled cap at deck level, thick bulging rope wrap at d=52, unbroken leg
    raw_w, raw_h = 42, 154
    raw = Image.new("RGBA", (raw_w, raw_h), (0, 0, 0, 0))
    for x in range(raw_w):
        cap = 37 + abs(x - 20) // 2
        for y in range(raw_h):
            d = y + 36
            if d < cap:
                continue
            r, g, b = at(108 + x, d)
            if min(r, b) - g > 14:
                continue
            is_rope = 48 <= y <= 88 and r > 80 and r - b > 24
            rf, gf, bf = (0.88, 0.84, 0.78) if is_rope else (0.70, 0.66, 0.61)
            raw.putpixel((x, y), (round(r * rf), round(g * gf), round(b * bf), 255))

    def solid_resize(part, size):
        resized = part.resize(size, Image.LANCZOS)
        resized.putalpha(resized.getchannel("A").point(lambda a: 255 if a > 128 else 0))
        return resized

    cap_img = solid_resize(raw.crop((0, 0, raw_w, 26)), (60, 34))
    neck_img = solid_resize(raw.crop((0, 26, raw_w, 48)), (60, 32))
    wrap_img = solid_resize(raw.crop((0, 48, raw_w, 88)), (64, 48))
    shaft_img = solid_resize(raw.crop((0, 88, raw_w, 144)), (60, 72))
    shaft_flip = shaft_img.transpose(Image.Transpose.FLIP_TOP_BOTTOM)

    post_body = Image.new("RGBA", (68, 380), (0, 0, 0, 0))
    post_body.paste(cap_img, (4, 2))
    post_body.paste(neck_img, (4, 36))
    y_cur, band = 68, 0
    while y_cur < 378:
        piece = shaft_img if band % 2 == 0 else shaft_flip
        h_take = min(piece.height, 378 - y_cur)
        post_body.paste(piece.crop((0, 0, 60, h_take)), (4, y_cur))
        y_cur += h_take
        band += 1
    # Coiled rope wrap pasted over the continuous shaft (y=68..116 -> d=28..76, center d=52)
    post_body.paste(wrap_img, (2, 68), wrap_img)
    ring = post_body.getchannel("A").filter(ImageFilter.MaxFilter(5))
    post = Image.new("RGBA", post_body.size, (20, 14, 12, 0))
    post.putalpha(ring)
    post.alpha_composite(post_body)
    chunky(post, outline=True).save(OUT / "post.png")

    # 2. Sample authentic hemp rope tones directly from block 0's painted rope coil
    rope_samples = []
    for rx in range(114, 142):
        for rd in range(86, 118):
            r, g, b = at(rx, rd)
            if r > 95 and g > 68 and r - b > 28 and min(r, b) - g <= 10:
                rope_samples.append((r, g, b))
    rope_samples.sort(key=lambda c: c[0] + c[1] + c[2])
    if len(rope_samples) >= 8:
        n = len(rope_samples)
        rope_tones = (rope_samples[n // 6], rope_samples[n // 2], rope_samples[n * 5 // 6])
    else:
        rope_tones = ((98, 72, 48), (146, 112, 76), (186, 148, 104))

    # 3. Extract clean painted bay strips from 5 different blocks of floor.jpg
    strips = [_extract_bay_strip(floor, idx) for idx in (2, 0, 1, 4, 3)]
    beam_src = strips[0]

    for side, slope, (rf, gf, bf), (rr, rg, rb) in (
        ("l", 1, (1.06, 1.00, 0.94), (0.94, 0.90, 0.84)),
        ("r", -1, (0.80, 0.78, 0.76), (0.76, 0.74, 0.71)),
    ):
        for tiles in (2, 1):
            w_bay = 128 * tiles
            panel = _stitch_strips(strips, w_bay, 0, 104, rf, gf, bf)
            p_px = panel.load()
            # Deck overhang shadow at top (y=0..8) and post-junction AO on recessed boards
            for x in range(w_bay):
                for y in range(8):
                    sh = 0.58 + 0.42 * (y / 8.0)
                    r, g, b, a = p_px[x, y]
                    p_px[x, y] = (round(r * sh), round(g * sh), round(b * sh), a)
                edge_dist = min(x, w_bay - 1 - x)
                if 18 <= edge_dist <= 44:
                    ao = 0.76 + 0.24 * ((edge_dist - 18) / 26.0)
                    for y in range(22, 78):
                        r, g, b, a = p_px[x, y]
                        p_px[x, y] = (round(r * ao), round(g * ao), round(b * ao), a)
                # Crisp dark bottom ink edge under the lower horizontal timber beam
                p_px[x, 102] = (24, 16, 12, 255)
                p_px[x, 103] = (18, 12, 10, 255)
            # Painted diagonal corner knee-braces joining posts to the upper girder beam
            brace_span = 36 if tiles == 2 else 28
            _draw_brace(panel, 22, 54, 22 + brace_span, 20, beam_src, rf, gf, bf)
            _draw_brace(panel, w_bay - 22, 54, w_bay - 22 - brace_span, 20, beam_src, rf, gf, bf)
            # Thick braided painted rope swag locked to post wraps (y=28 -> d=54)
            sag = 34 if tiles == 2 else 22
            steps = w_bay * 2
            pts, arc, prev = [], 0.0, None
            for i in range(steps + 1):
                t = i / steps
                rx = 10 + t * (w_bay - 20)
                ry = 28 + sag * 4.0 * t * (1.0 - t)
                if prev is not None:
                    arc += math.hypot(rx - prev[0], ry - prev[1])
                pts.append((rx, ry, arc))
                prev = (rx, ry)
            _draw_braided_rope(panel, pts, rope_tones, rr, rg, rb, cast_shadow=True, r_out=8.0, r_in=5.8)
            chunky(_shear_panel(panel, slope, top_offset=26, shadow_h=40)).save(OUT / f"bay_{side}{tiles}.png")

            # Lower cribbing sub-tier (56px = STEP) for height >= 1 outer pier walls
            sub_boards = _stitch_strips(strips[1:] + strips[:1], w_bay, 26, 60, rf * 0.86, gf * 0.86, bf * 0.88)
            sub_beam = _stitch_strips(strips[2:] + strips[:2], w_bay, 80, 102, rf * 0.94, gf * 0.94, bf * 0.95)
            sub = Image.new("RGBA", (w_bay, 56), (0, 0, 0, 255))
            sub.paste(sub_boards, (0, 0))
            sub.paste(sub_beam, (0, 34))
            s_px = sub.load()
            for x in range(w_bay):
                for y in range(6):
                    sh = 0.62 + 0.38 * (y / 6.0)
                    r, g, b, a = s_px[x, y]
                    s_px[x, y] = (round(r * sh), round(g * sh), round(b * sh), a)
                s_px[x, 54] = (24, 16, 12, 255)
                s_px[x, 55] = (18, 12, 10, 255)
            _draw_brace(sub, 22, 34, 22 + brace_span, 4, beam_src, rf * 0.9, gf * 0.9, bf * 0.9)
            _draw_brace(sub, w_bay - 22, 34, w_bay - 22 - brace_span, 4, beam_src, rf * 0.9, gf * 0.9, bf * 0.9)
            chunky(_shear_panel(sub, slope, top_offset=0, shadow_h=40)).save(OUT / f"sub_{side}{tiles}.png")

    # 4. Thick braided back-edge safety ropes connecting back-perimeter bollard caps
    def draw_back_rope(tiles, slope):
        span_x, span_y = 128 * tiles, 64 * tiles
        sag = 12 if tiles == 1 else 18
        pad_x, pad_y = 10, 12
        img = Image.new("RGBA", (span_x + pad_x * 2, span_y + sag + pad_y * 2), (0, 0, 0, 0))
        steps = span_x * 2
        pts, arc, prev = [], 0.0, None
        for i in range(steps + 1):
            t = i / steps
            px = pad_x + t * span_x
            base_y = pad_y + (t * span_y if slope > 0 else (1.0 - t) * span_y)
            py = base_y + sag * 4.0 * t * (1.0 - t)
            if prev is not None:
                arc += math.hypot(px - prev[0], py - prev[1])
            pts.append((px, py, arc))
            prev = (px, py)
        _draw_braided_rope(img, pts, rope_tones, 0.86, 0.82, 0.76, cast_shadow=False, r_out=7.2, r_in=5.2)
        return img

    chunky(draw_back_rope(2, 1), outline=True).save(OUT / "rope_l.png")
    chunky(draw_back_rope(2, -1), outline=True).save(OUT / "rope_r.png")
    chunky(draw_back_rope(1, 1), outline=True).save(OUT / "rope_l1.png")
    chunky(draw_back_rope(1, -1), outline=True).save(OUT / "rope_r1.png")


def _dehalo_lantern(img):
    """Strip the semi-transparent magenta-blend halo around the painted lantern glow (real glow is added in scenery.ts)."""
    out = img.copy()
    out.putdata([(0, 0, 0, 0) if a < 235 else (r, g, b, a) for r, g, b, a in out.get_flattened_data()])
    return out


def cut():
    OUT.mkdir(parents=True, exist_ok=True)
    surround = Image.open(SOURCE / "surround.jpg").convert("RGB")
    for n, name in enumerate(PROPS):
        if name:
            x, y = 336 * (n % 4), (0, 255, 510)[n // 4]
            cell = keyed(surround.crop((x, y, x + 336, (255, 510, 756)[n // 4])))
            if name == "lantern":
                cell = _dehalo_lantern(cell)
            cropped = cell.crop(solid(cell))
            cropped.save(OUT / f"{name}.png")
            if name == "lantern":
                lw, lh = cropped.size
                head = cropped.crop((round(lw * 0.61), round(lh * 0.25), lw, round(lh * 0.62)))
                box = solid(head)
                if box:
                    head.crop(box).save(OUT / "post_lantern.png")
    props = Image.open(SOURCE / "props.jpg").convert("RGB")
    for name, (n, width) in {**THROWABLES, **WALLS}.items():
        x, y = 336 * (n % 4), 378 * (n // 4)
        pixel(keyed(props.crop((x, y, x + 336, y + 378))), width).save(OUT / f"{name}.png")
    # no plank slab under them; the four stand unevenly spaced, so cut in the gaps between
    landmarks = Image.open(SOURCE / "landmarks.jpg").convert("RGB")
    for name, left, right in zip(LANDMARKS, (0,) + LANDMARK_GAPS, LANDMARK_GAPS + (landmarks.width,)):
        pixel(keyed(landmarks.crop((left, 0, right, landmarks.height))), 54, 32).save(OUT / f"wall_{name}.png")
    pier_kit(Image.open(SOURCE / "floor.jpg").convert("RGB"))
    sea(surround).save(OUT / "sea.png")
