#!/usr/bin/env python3
"""Cut the painted poses into the parts that the gestures move.

Reads  src/assets/couple-poses.webp (4 x 2 cells of 459 px, one pose each, and
       below them the redrawn heads in more detail) and src/engine/couple-heads.json
Writes src/assets/couple-parts.webp and src/engine/couple-parts.json

Every pixel comes from the painted poses. Faces are copied as they are. The
only new paint is cloth that an arm used to cover, filled from a neighbouring
pose. Run it again whenever couple-poses.webp changes:

    python3 scripts/build-couple-parts.py      (needs numpy, scipy and pillow)
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, binary_dilation, binary_erosion, map_coordinates

ROOT = Path(__file__).resolve().parent.parent
SIZE, SS = 459, 6
sheet = np.asarray(Image.open(ROOT / 'src/assets/couple-poses.webp').convert('RGBA')).astype(np.float32) / 255


def pose(k, dx=0):
    """One pose as premultiplied paint, moved sideways to the rest marks."""
    y, x = k // 4 * SIZE, k % 4 * SIZE
    c = sheet[y:y + SIZE, x:x + SIZE].copy()
    a = c[..., 3]
    c[..., 3] = np.where(a < .06, 0, a)  # the cut-outs carry a faint haze
    c[..., :3] *= c[..., 3:]
    return shift(c, dx)


def shift(c, dx):
    if not dx: return c
    o = np.zeros_like(c)
    if dx > 0: o[:, dx:] = c[:, :-dx]
    else: o[:, :dx] = c[:, -dx:]
    return o


def mask(points, dx=0, soft=0, grow=0):
    im = Image.new('L', (SIZE * SS, SIZE * SS))
    ImageDraw.Draw(im).polygon([((x + dx) * SS, y * SS) for x, y in points], fill=255)
    m = np.asarray(im.resize((SIZE, SIZE), Image.BOX)).astype(np.float32) / 255
    if grow: m = binary_dilation(m > .02, iterations=grow).astype(np.float32)
    return gaussian_filter(m, soft) if soft else m


def cut(c, m): return c * m[..., None]
def over(top, bottom): return top + bottom * (1 - top[..., 3:])


def fill(c, known, target):
    """Spread known paint smoothly into the rest of the target area."""
    out, weight = c * known[..., None], known.copy()
    for s in (1.2, 2.5, 5, 10, 20):
        w = gaussian_filter(weight, s)
        v = np.stack([gaussian_filter(out[..., i], s) for i in range(4)], -1) / np.maximum(w, 1e-4)[..., None]
        todo = (weight < .5) & (w > .02) & (target > 0)
        out[todo], weight[todo] = v[todo], 1
    return out * target[..., None]


def mirror(c, total, seam=None, narrow=None):
    """Reflect about x = total / 2. total may change down the picture.
    Past the seam, the far sleeve is also narrowed, as it turns away from us."""
    total = np.broadcast_to(np.asarray(total, np.float32), (SIZE,))
    x = np.arange(SIZE, dtype=np.float32)[None].repeat(SIZE, 0)
    if seam is not None: x = np.where(x > seam[:, None], seam[:, None] + (x - seam[:, None]) / narrow[:, None], x)
    x = total[:, None] - x
    i = np.clip(np.floor(x).astype(int), 0, SIZE - 2); f = np.clip(x - i, 0, 1)[..., None]
    r = np.arange(SIZE)[:, None]
    return (c[r, i] * (1 - f) + c[r, i + 1] * f) * ((x >= 0) & (x < SIZE - 1))[..., None]


parts = {}

# ---- The groom's arms. Seam side first, then around the hand. ----------------
SEAM_G0 = [(122, 164), (124.5, 167), (128, 173), (131, 181), (134, 192), (135, 202), (134.5, 215), (133, 228)]
GL0 = SEAM_G0 + [(132, 240), (132, 255), (133.5, 270), (135.5, 283), (139, 289), (142, 297), (142, 304), (138.6, 306.6),
                 (137, 310), (131, 310), (125, 307.3), (119, 302), (108, 290), (103, 260), (103, 200), (112, 168), (118, 161)]
GR0 = [(209, 164), (208, 167), (206, 175), (203, 188), (201, 200), (199.5, 212), (199, 222), (200, 235), (200.5, 250),
       (200, 265), (199, 283), (196, 290), (193.5, 300), (195, 308), (200, 311), (206, 310), (211, 306), (213, 290), (214, 278),
       (214, 262), (212, 250), (208, 240), (205, 229), (204.5, 222), (207, 212), (210, 201), (212, 192), (213, 180)]
GL1 = [(124, 164), (127.5, 168), (131, 177), (134, 188), (136, 200), (135.5, 210), (134.8, 219.5), (145, 221),
       (149, 217), (153, 211), (160, 207), (164, 205), (167.5, 210), (166.5, 220), (164, 228), (157, 233), (152, 236),
       (151, 241), (148, 246), (143, 245), (130, 242), (116, 239), (106, 232), (103, 224), (108, 205), (116, 180), (120, 163)]
GR1 = [(212, 165), (210, 169), (207.5, 178), (205, 190), (203, 205), (202, 218.5), (196.5, 220), (195, 219), (190, 211),
       (184, 206), (179.5, 204.5), (177.5, 209), (179, 218), (183, 227), (188, 233), (190, 236), (191, 242), (196, 245),
       (207, 243), (209, 240), (208.5, 230), (207, 221), (211, 212), (213, 200), (214.5, 190), (214, 178)]
GL2 = [(121, 164), (125, 167.5), (129, 176), (132, 186), (133.5, 196), (134, 203.5), (142, 201), (149, 197), (155.5, 194),
       (157, 188), (160, 176), (161.8, 165), (164, 162.2), (167.2, 162), (167.2, 197), (163.5, 203), (161.5, 208),
       (160, 213.5), (152, 216.5), (143, 221), (133, 227.5), (127, 232), (119, 235), (110, 231), (105, 221), (105, 205),
       (112, 180), (117, 162)]
GR2 = [(208, 165), (204, 167.5), (200.5, 179), (197.5, 191), (194.5, 203.5), (186, 199), (178, 194), (176.5, 187),
       (172, 172), (170, 163), (167.2, 162), (167.2, 197), (170, 203), (171, 208), (172, 214), (180, 219), (190, 225.5),
       (197, 231.5), (203, 235), (208, 234), (208.5, 226), (207, 219), (210, 207), (212.5, 195), (212, 182)]
GL7 = [(107, 154), (112, 160), (116, 168), (117.5, 178), (116, 187), (112, 195), (108.5, 199), (100, 206), (80, 212),
       (38, 205), (0, 182), (0, 168), (18, 158), (60, 174), (90, 170), (101, 153)]

LEFT_ARM = {0: (pose(0), GL0), 1: (pose(1), GL1), 2: (pose(2), GL2), 7: (pose(7), GL7)}
for k, (c, m) in LEFT_ARM.items(): parts[f'gl{k}'] = cut(c, mask(m))
# The bride stands in front of his other arm. Complete it with the mirror of
# the arm we can see, underneath the paint that is visible.
Y = np.arange(SIZE)
row = lambda points: np.interp(Y, [p[1] for p in points], [p[0] for p in points]).astype(np.float32)
for k, near, m, narrow in (
        (0, SEAM_G0, GR0, [(.42, 176), (.6, 195), (.74, 230), (.8, 285)]),
        (1, GL1[:6], GR1, [(.42, 176), (.7, 195), (.95, 220)]),
        (2, GL2[:6], GR2, [(.6, 170), (.72, 180), (.85, 195), (.95, 220)])):
    far = row([q for q in m[1:7 if k == 0 else 6]])
    spare = mirror(parts[f'gl{k}'], row(near) + far, far, row(narrow))
    spare[:, :{0: 198, 1: 203, 2: 200}[k]] = 0  # his hand is painted in full
    parts[f'gr{k}'] = over(cut(pose(k), mask(m, soft=.5)), spare)

# ---- The groom's body. -------------------------------------------------------
G0 = [(100, 90), (222, 90), (222, 166), (209, 166), (207, 175), (204, 188), (202, 200), (200.5, 212), (200, 222), (201, 235),
      (201, 250), (200.5, 265), (199.5, 283), (195, 287), (193, 296), (143, 296), (141, 288), (134.5, 283), (132.5, 270),
      (131, 255), (131, 240), (132, 228), (133.5, 215), (134, 202), (133, 192), (130, 181), (127, 173), (123.5, 167), (100, 166)]
hem2 = [(116, 226), (212, 226), (212, 289), (197, 294.5), (170, 297), (146, 295.5), (130, 292), (116, 288)]
side2 = pose(2, 2) * (1 - np.maximum(mask(GL2, 2, grow=2), mask(GR2, 2, grow=2)))[..., None]
sides = cut(side2, np.maximum(mask([(131, 230), (145, 230), (145, 298), (110, 298), (114, 280)]),
                              mask([(193, 230), (199, 232), (203, 250), (212, 290), (193, 298)])) * mask(hem2, 2))
g0 = over(cut(pose(0), mask(G0)), sides)
parts['g0'] = g0
parts['g3'] = g0  # the bowed head is laid over it below
G7 = [(90, 90), (200, 90), (187.5, 163), (190.5, 175), (190.5, 190), (188, 206), (186.8, 213), (187.2, 226), (198, 285.5), (184, 288.5),
      (160, 288.2), (135, 286.5), (100, 284.5), (96, 284), (100, 214), (105, 206), (108, 198), (111, 194), (115, 186),
      (116.5, 178), (115, 168), (111, 160), (106, 155)]
g7 = pose(7); fingers = mask([(183.5, 214), (195, 214), (195, 226), (184, 226)])
parts['g7'] = fill(g7, (1 - fingers) * mask(G7), mask(G7) * np.maximum(1 - fingers, mask([(180, 210), (186.6, 210), (187.2, 228), (180, 228)])) * np.maximum(g7[..., 3], fingers))
parts['g7'][:150] = cut(g7, mask(G7))[:150]  # his head as it is

# Trousers and shoes, as in the standing picture. The skirt covers the edge of
# one leg, so complete it with the mirror of the other.
LEGS = [(120, 280), (214, 280), (205, 318), (200, 338), (194.5, 358), (189.5, 378), (186, 398), (183.5, 418), (182.5, 432),
        (183.5, 442), (183, 457), (120, 457)]
other = [(120, 280), (164, 280), (164, 330), (159.5, 350), (159, 457), (120, 457)]
low = np.clip((Y - 314) / 5, 0, 1)[:, None, None]  # below his hands
stand = pose(0) * low + pose(2, 2) * (1 - low)
legs = cut(stand, mask(LEGS))
spare = mirror(cut(stand, mask(other)), np.interp(Y, [340, 360, 400, 430, 459], [325, 323, 319.5, 316.5, 316]))
lower = np.clip((Y - 372) / 14, 0, 1)[:, None, None]
legs = over(legs, spare * lower * mask([(161, 340), (232, 340), (232, 459), (160, 459)])[..., None])
legs[272:302] = legs[302]  # carry the cloth up behind the jacket
legs[:272] = 0
parts['legs'] = legs

# ---- The bride's arms, each with its sleeve. ---------------------------------
SEAM_B0 = [(219, 181), (223.5, 186), (226, 195), (227, 206), (227.6, 221)]
BL0 = SEAM_B0 + [(228.2, 238), (233, 245), (238, 253), (243, 259), (247, 262), (250.5, 265.5), (249.5, 268), (253, 271), (249, 276),
                 (246.5, 279.5), (250, 283), (256, 285.5), (262, 283), (268, 283), (269.5, 289), (266, 295), (260, 295),
                 (251, 290), (244, 284), (239.5, 275.5), (234, 270.5), (228, 266.5), (221, 259.5), (214, 251), (209.2, 243),
                 (208.6, 232), (206, 224), (208, 218), (210, 210), (211.3, 200), (214.3, 191), (217, 186.5)]
BR0 = [(300, 181), (296.5, 184.5), (292.5, 191), (290.5, 199), (290.5, 210), (290, 221), (289.5, 233), (288, 238.5), (282, 244.5),
       (275, 252), (269.5, 258), (267, 261.5), (261, 262), (253, 263), (249.5, 265.5), (249.5, 268), (253, 271), (249, 276),
       (246.5, 279.5), (249, 284), (254, 287), (262, 285), (268, 281), (271, 274.5), (279, 270), (288, 263.5), (296.5, 255),
       (306, 244), (308, 230), (313, 226), (313, 215), (309, 200), (304, 188)]
BL1 = [(222, 181), (227, 187), (229.5, 197), (230, 209), (231, 220), (233, 224.5), (237, 222.5), (241, 221.5), (243, 214), (247, 207),
       (252, 201), (256, 202), (255.5, 209), (254, 218), (251, 227), (247, 232.5), (243, 235), (237, 240.5), (231, 245.5),
       (222, 249), (214, 251), (209, 244), (208.5, 232), (209.5, 221), (211.5, 210), (213.5, 201), (216.3, 193.8), (218.8, 187.6)]
BR1 = [(304, 181), (300, 185.5), (296, 191), (293.5, 198), (294.5, 210), (295, 221), (293, 225.5), (289, 224), (283.5, 220), (279.5, 221),
       (277, 217), (272, 210), (267.5, 203.5), (262, 200.5), (263, 208), (266, 217), (269.5, 226), (273, 231), (278, 234.5),
       (284, 235.5), (292, 241), (302, 247), (310, 250), (316, 243), (317, 230), (319, 221), (316, 210), (311, 196)]
BL2 = [(218, 181), (223, 186), (226, 195), (228, 206), (229.4, 220.5), (235, 218.5), (241, 213.5), (246, 208.5), (248.5, 205),
       (250, 198), (252.8, 188), (254, 180), (257.6, 178), (257.6, 213), (254, 218), (250, 221.5), (243, 228.5), (236, 237.5),
       (230, 242.8), (222, 245.5), (216, 249), (211, 245), (208, 236), (208.5, 222), (210, 210), (211.7, 201), (215.2, 191.7)]
BR2 = [(301, 181), (296, 185.5), (291.5, 192), (289, 200), (289.3, 210), (289.3, 221), (282, 218), (274, 212), (270, 207.5), (266.2, 203),
       (263, 192), (260.6, 180), (257.6, 178), (257.6, 213), (262, 217.5), (266, 221.5), (273, 227), (280, 233.8), (288, 239.8),
       (297, 243.8), (304, 247), (310, 238), (311, 228), (314, 222), (311, 208), (306, 192)]
BL7 = [(276, 172), (281, 181), (284, 189), (284.5, 198), (282.5, 208), (278, 211), (270, 213.6), (262, 216.2), (254, 219.6), (245, 222.4),
       (235, 225.2), (222, 226.4), (218, 227.4), (210, 229.5), (199, 228), (191, 225), (184, 221.2), (185, 218.4), (194, 217.8),
       (197.5, 216), (192, 213.6), (192, 211.3), (198, 210.4), (207, 211.2), (214, 213.4), (218, 212.8), (226, 210.6), (232, 208.2),
       (240, 205.6), (248, 202.8), (250.5, 199), (257, 195), (264, 186), (271, 178)]
BR7 = [(350, 170), (347.5, 179), (346.5, 187), (348, 197), (347, 208.5), (355, 210), (363, 213.6), (372, 216.5), (381, 219), (400, 218),
       (413, 214), (420, 215), (440, 212), (459, 202), (459, 188), (430, 186), (400, 198), (375, 184), (358, 170)]
for name, k, m in (('bl0', 0, BL0), ('br0', 0, BR0), ('bl1', 1, BL1), ('br1', 1, BR1), ('bl2', 2, BL2), ('br2', 2, BR2), ('bl7', 7, BL7), ('br7', 7, BR7)):
    parts[name] = cut(pose(k), mask(m))
# Behind her raised arm his sleeve is one plain cloth. His hand, out of sight
# in the painting, is the mirror of the other one, turned to follow the sleeve.
GR7 = [(186.8, 161), (190, 175), (190, 190), (187.5, 208), (196, 214.5), (208, 221.5), (222, 226.5), (240, 229), (264.8, 231.5),
       (266, 206), (240, 203.5), (222, 201), (214, 197), (204, 189), (196, 179), (191, 168)]
sleeve = mask(GR7)
seen = sleeve * (1 - np.maximum(mask(BL7, grow=2), mask([(240, 190), (300, 190), (300, 222.5), (262, 222.5), (240, 214)])))
sleeve = fill(pose(7), (seen > .9).astype(np.float32), sleeve)
turn, (u, v), (U, V) = np.deg2rad(35), (255, 190), (262, 218)
yy, xx = np.mgrid[:SIZE, :SIZE].astype(np.float32)
sx = np.cos(turn) * (xx - U) + np.sin(turn) * (yy - V) + u
sy = -np.sin(turn) * (xx - U) + np.cos(turn) * (yy - V) + v
far = mirror(parts['gl7'], 296) * mask([(251, 160), (300, 160), (300, 215), (253, 215)])[..., None]
far = np.stack([map_coordinates(far[..., i], [sy, sx], order=1) for i in range(4)], -1)
parts['gr7'] = over(sleeve, far)
# Her clasped hands hide one another. Give the far one the shape of the near one.
wrist = mask([(200, 170), (260, 170), (244.5, 262), (238, 274), (200, 290)], soft=.6)
hand = mask([(243, 262.5), (262, 262), (270, 268), (268, 290), (236, 290), (238.5, 272)], soft=.4)
parts['bl0'] = over(cut(parts['bl0'], wrist), cut(mirror(parts['br0'], 512), hand))

# ---- The bride's body, with the cloth behind her arms restored. --------------
SKIRT = [(217, 257), (215.5, 270), (212, 287), (208.5, 300), (205, 315), (200.5, 335), (195.5, 354), (190, 377), (186, 400),
         (183, 422), (181, 432), (181, 456), (360, 456), (352, 430)]
B0 = [(222, 100), (305, 100), (299, 178), (296, 184), (292.5, 191), (291, 199), (291, 210), (291, 221), (291, 233), (293, 243), (296, 254),
      (303, 275), (352, 430)] + SKIRT[::-1][1:] + [(221, 251), (226, 244), (228, 236), (227, 221), (226, 206), (225, 195), (223, 187), (223, 181), (227, 175), (229, 168), (222, 150)]
region = mask(B0)
his_hand = mask([(196, 280), (216.5, 280), (214.5, 296), (211.5, 308), (206, 319), (196, 324)])
arms = {0: np.maximum(np.maximum(mask(BL0, grow=2), mask(BR0, grow=2)), his_hand),
        7: np.maximum(mask(BL7, -59, grow=1), mask(BR7, -59, grow=1)), 2: np.maximum(mask(BL2, 1, grow=2), mask(BR2, 1, grow=2)),
        1: np.maximum(mask(BL1, -2, grow=2), mask(BR1, -2, grow=2))}
keep = {1: mask([(227, 240), (233, 247), (292, 247), (292, 459), (180, 459), (180, 240)]), 7: mask([(226, 180), (297, 180), (297, 250), (226, 250)])}
keep[2] = keep[1]
b0, known = pose(0) * (1 - arms[0])[..., None], 1 - arms[0]
for k, dx in ((2, 1), (1, -2), (7, -59)):
    use = (known < .5) & (arms[k] < .5) & (pose(k, dx)[..., 3] > .9) & (keep[k] > .5)
    b0[use], known[use] = pose(k, dx)[use], 1
# A soft join wherever two poses meet.
flat = fill(b0, known, np.ones_like(region))
join = gaussian_filter(binary_dilation(arms[0] > .5, iterations=2).astype(np.float32), 1.2) * (arms[0] < .5)
soft = np.stack([gaussian_filter(flat[..., i], 1.1) for i in range(4)], -1)
flat = flat * (1 - join[..., None] * .5) + soft * join[..., None] * .5
alpha = np.where(arms[0] > .5, 1, pose(0)[..., 3])
flat = flat / np.maximum(flat[..., 3:], 1e-3) * alpha[..., None]
# Her sleeves lie over the shoulders, so leave their paint under the seam.
seam = np.maximum(mask([(214, 172), (230, 172), (230, 224), (222, 224)]), mask([(287, 172), (302, 172), (296, 224), (287, 224)]))
flat = pose(0) * seam[..., None] + flat * (1 - seam[..., None])
b0 = flat * region[..., None]
# The standing picture takes the lower skirt from the namaste pose.
hem = mask([(170, 312.5), (207, 309.7), (299, 303), (370, 298), (370, 459), (170, 459)], soft=.8)[..., None]
b0 = b0 * (1 - hem) + cut(pose(2), mask([(207, 280), (314, 280), (321, 300), (360, 456), (182, 456), (185, 422), (196, 354), (207, 305)])) * hem
parts['b0'] = b0
parts['b3'] = b0
B7 = [(284, 98), (354, 98), (353.5, 166), (350.5, 175), (347.5, 186), (349, 197), (348.5, 207), (358, 209), (364, 250), (425, 459), (215, 459),
      (232, 400), (262, 270), (276, 240), (286.5, 235.5), (285.5, 222), (277, 223), (271, 228), (265.6, 230), (267.5, 214.5), (276, 212), (281.5, 208), (283.5, 198), (283, 189), (280, 181), (275, 172)]
parts['b7'] = cut(pose(7), mask(B7))

# ---- Pack the parts into one sheet. ------------------------------------------
# A body whose head was redrawn is stored larger, so that the face keeps its detail.
detail = json.loads((ROOT / 'src/engine/couple-heads.json').read_text())
boxes, scales = {}, {}
larger = lambda c, box, w, h: np.stack([np.asarray(Image.fromarray(c[..., i]).resize((w, h), Image.BILINEAR, box=box)) for i in range(c.shape[-1])], -1)
for name, c in parts.items():
    ys, xs = np.where(c[..., 3] > .02)
    X0, Y0, X1, Y1 = max(int(xs.min()) - 6, 0), max(int(ys.min()) - 6, 0), min(int(xs.max()) + 7, SIZE), min(int(ys.max()) + 7, SIZE)
    # The bowed heads are drawn on the standing bodies.
    at0 = '0' if name[1:] == '3' else name[1:]
    head = (detail['bowed'] if name[1:] == '3' else detail['heads'].get(at0, [None, None]))[name[0] == 'b']
    scales[name] = k = detail['scale'] if head else 1
    if head:
        x, y, w, h, u, v = head; W, H = round(w * k), round(h * k)
        # Even steps from the tile, so that its pixels fall on this part's pixels.
        X0 = x - -(min(X0 - x, 0) // 2) * 2; Y0 = y - -(min(Y0 - y, 0) // 2) * 2
        X1 = X0 + -(-(max(X1, x + w) - X0) // 2) * 2; Y1 = Y0 + -(-(max(Y1, y + h) - Y0) // 2) * 2
        out = larger(np.pad(c, ((0, 2), (0, 2), (0, 0))), (X0, Y0, X1, Y1), round((X1 - X0) * k), round((Y1 - Y0) * k))
        tile = sheet[v:v + H, u:u + W].copy(); tile[..., :3] *= tile[..., 3:]
        # Only where this part is still the painted pose, not where an arm was taken off.
        same = np.abs(c - pose(int(at0))).max(-1) < .03
        use = gaussian_filter(binary_erosion(same, iterations=2).astype(np.float32), .7)
        use = np.clip(larger(use[..., None], (x, y, x + w, y + h), W, H), 0, 1)
        at = np.s_[round((y - Y0) * k):round((y - Y0) * k) + H, round((x - X0) * k):round((x - X0) * k) + W]
        out[at] = out[at] * (1 - use) + tile * use
        parts[name] = out
    else: parts[name] = c[Y0:Y1, X0:X1]
    boxes[name] = [X0, Y0, X1, Y1]
W, x, y, row, places = 1440, 0, 0, 0, {}
for name in sorted(parts, key=lambda n: -parts[n].shape[0]):
    X0, Y0, X1, Y1 = boxes[name]; h, w = parts[name].shape[:2]
    if x + w > W: x, y, row = 0, y + row, 0
    places[name] = [x, y, X1 - X0, Y1 - Y0, X0, Y0, scales[name]]; x += w; row = max(row, h)
H = -(-(y + row) // 4) * 4
atlas = np.zeros((H, W, 4), np.float32)
for name, (x, y, *_) in places.items(): atlas[y:y + parts[name].shape[0], x:x + parts[name].shape[1]] = parts[name]
a = atlas[..., 3:]
rgb = atlas[..., :3] / np.maximum(a, 1e-3)
spread = gaussian_filter(np.concatenate([atlas[..., :3], a], -1), (2, 2, 0))
rgb = np.where(a > .02, rgb, spread[..., :3] / np.maximum(spread[..., 3:], 1e-3))  # no dark fringe on the edges
out = Image.fromarray((np.clip(np.concatenate([rgb, a], -1), 0, 1) * 255 + .5).astype(np.uint8))
out.save(ROOT / 'src/assets/couple-parts.webp', quality=88, method=6, alpha_quality=95, exact=True)
(ROOT / 'src/engine/couple-parts.json').write_text(json.dumps({'width': W, 'height': H, 'parts': places}, separators=(',', ':')) + '\n')
if len(sys.argv) > 1: np.savez_compressed(sys.argv[1], **parts)
print(f'{len(parts)} parts, {W} x {H}, {(ROOT / "src/assets/couple-parts.webp").stat().st_size // 1024} KB')
