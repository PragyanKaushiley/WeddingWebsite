/* The blessing and the shower of love, as one continuous movement.

   The painted poses are cut into arms and bodies by scripts/build-couple-parts.py.
   Each arm bends at the shoulder, elbow and wrist between the painted poses, and
   each head and body eases from one painting to the next through matched
   landmarks. At a held pose the result is the painting itself. Everything is
   drawn on one WebGL canvas above the walking rig, which stays in charge of the
   walk and of standing still. */
import layout from './couple-parts.json'
import partsUrl from '@/assets/couple-parts.webp'

type Point = readonly [number, number]
export type Sway = { ribs: number; breath: number; hip: number }
export type Gestures = {
  readonly ready: boolean
  /** Upload the artwork. Call it at a still moment, before the first gesture. */
  prepare: () => void
  /** Returns how much of the picture the gesture covers, from 0 to 1. */
  draw: (action: 'bless' | 'flowers', t: number, seconds: number, groom: Sway, bride: Sway) => number
  /** Where each person and each of his feet stand beside the rest marks. */
  steps: (action: 'bless' | 'flowers', t: number) => [number, number, { x: number; lift: number }[]]
  hide: () => void
  dispose: () => void
}

const SIZE = 459
/** Place on the sheet, size, corner in the painting, and pixels for each unit. */
const parts = layout.parts as unknown as Record<string, [number, number, number, number, number, number, number]>
const limit = (n: number) => Math.min(1, Math.max(0, n))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Smooth 0 to 1 between two moments, at rest at both ends. */
const ramp = (from: number, to: number, t: number) => {
  const u = limit((t - from) / (to - from))
  return u * u * u * (10 + u * (6 * u - 15))
}

/** Hermite curve through [time, value] keys. It passes intermediate keys without
 *  slowing down and only comes to rest where the direction changes. */
export function through(t: number, times: readonly number[], values: readonly number[]) {
  const last = times.length - 1
  if (t <= times[0]) return values[0]
  if (t >= times[last]) return values[last]
  let i = 0
  while (t > times[i + 1]) i++
  const slope = (j: number) => {
    if (j === 0 || j === last) return 0
    const a = (values[j] - values[j - 1]) / (times[j] - times[j - 1])
    const b = (values[j + 1] - values[j]) / (times[j + 1] - times[j])
    return a * b > 0 ? (2 * a * b) / (a + b) : 0
  }
  const span = times[i + 1] - times[i], u = (t - times[i]) / span, v = 1 - u
  return mix(values[i], values[i + 1], u * u * (3 - 2 * u)) + span * u * v * (v * slope(i) - u * slope(i + 1))
}

/* ---- Joints: shoulder, elbow, wrist, fingertips in each painted pose. ---- */

type Joints = readonly [Point, Point, Point, Point]
type Arm = {
  /** Where each pose stands beside the rest pose. */
  native: Record<number, number>
  joints: Record<number, Joints>
  /** Edge of the sleeve that stays sewn to the body. */
  seam: Record<number, readonly Point[]>
  /** Moves of the elbow and hand as the head bows over joined palms. */
  bow: readonly [Point, Point]
}
const GROOM = { 0: 0, 1: 2, 2: -2, 7: -17 }, BRIDE = { 0: 0, 1: 2, 2: -1, 7: 60 }
const arms: Record<'gl' | 'gr' | 'bl' | 'br', Arm> = {
  gl: {
    native: GROOM,
    joints: {
      0: [[125, 176], [121, 228], [127, 285], [133, 310]],
      1: [[127, 177], [119, 227], [147, 233], [165, 207]],
      2: [[124, 176], [119, 219], [159, 205], [166, 163]],
      7: [[109, 175], [79, 194], [41, 190], [4, 175]],
    },
    seam: { 0: [[122, 164], [128, 173], [133, 189]], 1: [[124, 165], [131, 177], [134, 189]], 2: [[121, 164], [129, 176], [132, 187]], 7: [[107, 156], [116, 168], [117, 180], [112, 195]] },
    bow: [[-1.5, 8], [-2, 10.5]],
  },
  gr: {
    native: GROOM,
    joints: {
      0: [[207, 176], [210, 228], [207, 285], [201, 310]],
      1: [[210, 177], [215, 227], [195, 236], [179, 207]],
      2: [[206, 176], [213, 219], [174, 205], [168.4, 163]],
      7: [[191, 176], [222, 208], [262, 218], [301, 228]],
    },
    seam: { 0: [[209, 164], [206, 175], [203, 189]], 1: [[212, 165], [207, 178], [205, 190]], 2: [[208, 165], [200, 179], [198, 190]], 7: [[187, 162], [190, 175], [190, 190]] },
    bow: [[-.5, 8], [-2, 10.5]],
  },
  bl: {
    native: BRIDE,
    joints: {
      0: [[219, 191], [217, 236], [242, 267], [262, 288]],
      1: [[222, 191], [217, 239], [241, 228], [254, 203]],
      2: [[219, 191], [217, 235], [248, 215], [256.6, 181]],
      7: [[276, 188], [252, 210], [220, 220], [186, 219]],
    },
    seam: { 0: [[219, 181], [225, 192], [227, 206]], 1: [[222, 181], [229, 196], [230, 209]], 2: [[218, 181], [225, 192], [228, 206]], 7: [[276, 172], [284, 189], [283, 207]] },
    bow: [[-1.5, 5], [-3, 6]],
  },
  br: {
    native: BRIDE,
    joints: {
      0: [[299, 192], [300, 235], [270, 266], [250, 284]],
      1: [[304, 192], [308, 238], [281, 228], [264, 203]],
      2: [[299, 192], [303, 235], [268, 215], [258.6, 181]],
      7: [[354, 186], [382, 208], [420, 206], [456, 197]],
    },
    seam: { 0: [[300, 181], [293, 191], [290, 206]], 1: [[304, 181], [296, 191], [294, 208]], 2: [[301, 181], [292, 192], [289, 206]], 7: [[350, 170], [347, 186], [347, 207]] },
    bow: [[-1.5, 5], [-3, 6]],
  },
}

/* ---- Landmarks: the same feature in the standing pose and the other one. - */

type Pair = readonly [number, number, number, number]
const still = (points: readonly Point[]): Pair[] => points.map(([x, y]) => [x, y, x, y] as const)
/** Copied from pose sheets drawn with an offset: dx brings them to the rest marks. */
const moved = (pairs: readonly Pair[], dx: number): Pair[] => pairs.map(([x, y, X, Y]) => [x, y, X + dx, Y] as const)

// Top and sides of the hair, ears, hairline, brows, eyes, nose, lips and jaw.
const groomBow: Pair[] = [
  [167, 100.3, 167.5, 101.6], [150.8, 108, 151.7, 109.1], [185.1, 108, 184.8, 109], [148.6, 118, 149.2, 118.8], [186.6, 118, 187.2, 119],
  [148.6, 128, 149.1, 128.9], [186.3, 128, 186.6, 129.6], [149.9, 138, 150.3, 139.2], [186.5, 138, 186.4, 140], [168, 117, 168.4, 124.1],
  [157.3, 125.1, 157.7, 130.6], [166.8, 124.3, 167.5, 131.5], [162.1, 125.2, 162.7, 131.9], [182.4, 124.6, 182.9, 129.8], [173.4, 124.1, 173.6, 131.4],
  [177.9, 124.9, 178.2, 131.7], [160.2, 128, 160.6, 134.2], [166.2, 128, 166.7, 134.7], [173.8, 127.8, 174.1, 134.7], [179.8, 127.8, 180.1, 134.1],
  [170.5, 129.6, 170.8, 136.4], [166.8, 133, 167, 139.3], [170.7, 136.8, 170.8, 143.1], [174, 133, 174.3, 139.4], [170.5, 139.7, 170.6, 145.6],
  [176.4, 140.8, 176.3, 145.9], [170.5, 143, 170.6, 148.5], [164.1, 140.8, 164.4, 145.9], [184.7, 139.7, 184.5, 142.9], [183.5, 143.5, 183.1, 147],
  [181.2, 146.7, 180.8, 150.2], [178.1, 149.1, 177.8, 152.7], [174.5, 150.9, 174.3, 154.8], [170.5, 151.5, 170.4, 155.6], [166.2, 151.1, 166.2, 155],
  [162.1, 149.6, 162.3, 153], [158.3, 147.5, 158.7, 150.5], [155.2, 144.4, 155.6, 147.3], [153.5, 140.6, 153.9, 143.5], [158, 138, 158.3, 142.7],
  [182, 138, 182, 142.5], [161, 118, 161.6, 123.9], [177, 118, 177.2, 124], [164, 156, 164, 158.1], [174, 156, 173.9, 158.2],
  ...still([[154.3, 150.5], [182, 154.5], [168.8, 166], [124, 166], [208, 166], [140, 176], [196, 176], [168, 178], [134, 202], [201, 202], [122, 288], [208, 288], [165, 294], [90, 90], [240, 90]])]

const groomLook = moved([
  [167, 100.3, 144.3, 99.4], [150.8, 108, 127.9, 106.5], [185.1, 108, 159.5, 106.5], [148.6, 118, 124.5, 116], [186.6, 118, 162.3, 116],
  [148.6, 128, 126.1, 124], [186.3, 128, 162.7, 124], [149.9, 138, 127.2, 133], [186.5, 138, 164.2, 133], [168, 117, 148, 115],
  [162.1, 125, 142.4, 121.7], [177.9, 124.7, 157.7, 119.9], [163.2, 128, 144.1, 123.9], [176.8, 127.8, 156.8, 122.6], [170.5, 129.6, 151.9, 124.8],
  [170.7, 136.8, 152.9, 131.8], [166.8, 133, 148.4, 128.5], [174, 133, 155.2, 127.8], [172.6, 142.8, 155.3, 138.5], [170.5, 139.7, 152.8, 134.6],
  [176.4, 140.8, 158, 135.7], [170.5, 143, 153.3, 138.9], [184.7, 139.7, 164.5, 133.4], [181.2, 146.7, 162.7, 140.6], [170.5, 151.5, 154.3, 147.1],
  [158.3, 147.5, 140.9, 145], [153.5, 140.6, 134.3, 139.1],
  [152, 152, 132, 148], [180.5, 152, 158.5, 148], [168, 161, 153, 155.5],
  [124, 166, 106, 156], [208, 166, 187.5, 164], [130, 181, 116.5, 178], [203.5, 189, 190.5, 190], [134, 202, 108.5, 199], [200.5, 212, 187.5, 208],
  [133, 232, 113.5, 232], [201, 235, 187.5, 230], [127, 260, 109, 260], [205, 260, 190.5, 262], [121.5, 288, 104, 283], [208, 289, 193, 284.5],
  [168.5, 194, 157, 200], [168.5, 250, 159, 250], [168, 294, 160, 286.5], [175, 191, 162, 182.5], [176, 209, 164.5, 200.5], [176, 228, 165.3, 221.7], [175.5, 247, 165.5, 239],
], 17)

const brideBow: Pair[] = [
  [256.8, 118.4, 256, 118.9], [238.9, 130.5, 239.5, 131], [275.6, 130.5, 274.6, 131], [235.1, 142.5, 235.6, 142.5], [277.9, 142.5, 277.3, 142.5],
  [234.9, 156.5, 234.8, 156.5], [282.1, 156.5, 282.4, 156.5], [231.3, 169.5, 230.8, 169.5], [291.1, 169.5, 289.7, 169.5], [230, 175.5, 229.8, 175.5],
  [294.2, 175.5, 293.7, 175.5], [256.5, 127.5, 256.4, 135.1], [250.1, 141.1, 249.8, 148.9], [265, 141.1, 264.2, 149.3], [250.7, 144.1, 250.1, 152.3],
  [264.1, 144.2, 263.6, 152.8], [257.6, 146, 256.8, 154.4], [257.6, 153.4, 256.7, 161.3], [254.1, 149.8, 253.3, 157.1], [261, 149.9, 260.2, 157.4],
  [259.6, 159.5, 258.7, 166.2], [257.6, 156, 256.6, 163.5], [263.6, 157.9, 262.3, 163.7], [257.5, 159.6, 256.5, 166.5], [272.1, 156.3, 270.2, 161.5],
  [268.3, 162.9, 266.1, 167.7], [257.3, 166.7, 256.1, 172.4], [246, 163, 246.2, 167], [242, 156.4, 242.5, 160.5],
  ...still([[257, 182.8], [243, 188], [265, 187], [234, 196], [278, 196], [222, 182], [298, 184], [226, 206], [291, 206], [257, 212], [228, 236], [291, 236], [180, 452], [360, 452], [257, 330], [200, 100], [320, 100]])]

const brideLook = moved([
  [256.8, 118.4, 316.1, 114.9], [238.9, 130.5, 299.5, 127], [275.6, 130.5, 334.6, 127], [235.1, 142.5, 293.6, 138.5], [277.9, 142.5, 335.6, 138.5],
  [234.9, 156.5, 293.1, 152.5], [282.1, 156.5, 339.9, 152.5], [231.3, 169.5, 289.3, 165.5], [291.1, 169.5, 346.7, 165.5], [230, 175.5, 286.8, 171.5],
  [294.2, 175.5, 352.4, 171.5], [256.5, 127.5, 315.9, 123], [250.1, 141.1, 306.4, 132.1], [265, 141.1, 320.9, 134], [250.7, 144.1, 306.7, 135.2],
  [264.1, 144.2, 319.5, 136.9], [257.6, 146, 312.4, 137.4], [257.6, 153.4, 311.2, 144.2], [254.1, 149.8, 308.6, 140.4], [261, 149.9, 315.4, 141.3],
  [259.6, 159.5, 312.9, 151.4], [257.6, 156, 311.1, 146.3], [263.6, 157.9, 317.7, 149.6], [257.5, 159.6, 310.5, 151.3], [272.1, 156.3, 326.5, 150.8],
  [268.3, 162.9, 321.1, 156.7], [257.3, 166.7, 309.1, 158.7], [246, 163, 299.6, 153.2], [242, 156.4, 297.4, 146.1],
  [257, 182.8, 312.5, 179], [243, 188, 300, 183], [265, 187, 322, 183.5], [234, 196, 293, 191.5], [278, 196, 336, 190.5],
  [222, 182, 278, 175], [297, 184, 349, 173], [227, 206, 283, 206], [291, 208, 348, 206],
  [228, 236, 286, 235], [291, 233, 346, 233], [250, 192, 308, 188], [217, 258, 272, 252], [296, 254, 359, 254], [213, 285, 266, 285], [306, 285, 366, 285],
  [205, 315, 258, 315], [313, 315, 375, 315], [195.5, 354, 248, 354], [325, 354, 387, 354], [186, 400, 231, 402], [338, 400, 401, 400],
  [182, 430, 229, 430], [347, 432, 411, 432], [183, 444, 235, 444], [257, 451, 315, 451], [340, 443, 402, 443],
  [262, 386, 312, 386], [298, 446, 351, 446],
], -60)

/** Thin plate spline through the landmarks: the smoothest map between two paintings. */
function warp(pairs: readonly Pair[]) {
  const n = pairs.length, size = n + 3
  const kernel = (r2: number) => (r2 > 0 ? r2 * Math.log(r2) : 0)
  const m = pairs.map(([x, y, X, Y], i) => [
    ...pairs.map(([u, v], j) => (i === j ? 12 : kernel((x - u) ** 2 + (y - v) ** 2))), 1, x, y, X - x, Y - y,
  ])
  for (const row of [0, 1, 2]) m.push([...pairs.map((p) => (row ? p[row - 1] : 1)), 0, 0, 0, 0, 0])
  for (let c = 0; c < size; c++) {
    let best = c
    for (let r = c + 1; r < size; r++) if (Math.abs(m[r][c]) > Math.abs(m[best][c])) best = r
    ;[m[c], m[best]] = [m[best], m[c]]
    for (let r = 0; r < size; r++) {
      if (r === c) continue
      const f = m[r][c] / m[c][c]
      if (f) for (let k = c; k < size + 2; k++) m[r][k] -= f * m[c][k]
    }
  }
  const w = m.map((row, i) => [row[size] / row[i], row[size + 1] / row[i]])
  return (x: number, y: number): Point => {
    let X = x + w[n][0] + w[n + 1][0] * x + w[n + 2][0] * y
    let Y = y + w[n][1] + w[n + 1][1] * x + w[n + 2][1] * y
    pairs.forEach(([u, v], i) => { const k = kernel((x - u) ** 2 + (y - v) ** 2); X += w[i][0] * k; Y += w[i][1] * k })
    return [X, Y]
  }
}

/* ---- Meshes. Each vertex holds x, y and two places on the parts sheet. ---- */

const STRIDE = 6
type Mesh = { data: Float32Array; rest: Float32Array; count: number; first: number; indexAt: number; indices: number; grain: Point }
type Body = Mesh & { target: Float32Array }
type Skin = Mesh & { weights: Float32Array; joints: Joints }

const distance = (x: number, y: number, a: Point, b: Point) => {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const t = limit(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)
}

export function createGestures(below: HTMLCanvasElement): Gestures {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;opacity:0;will-change:opacity'
  below.after(canvas)

  let gl: WebGL2RenderingContext | null = null
  let ready = false, wanted = false, disposed = false, cover = -1
  let image: HTMLImageElement | undefined
  let redraw: (() => void) | undefined
  let uniforms: Record<string, WebGLUniformLocation | null> = {}

  const meshes: Mesh[] = [], indexList: number[] = []
  let vertices = 0

  /** A regular net over one part, in the coordinates of its own painting. */
  function net(name: string, step: number, other = name) {
    const [, , w, h, X, Y] = parts[name]
    const cols = Math.ceil(w / step), rows = Math.ceil(h / step), rest: number[] = []
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) rest.push(X + (w * i) / cols, Y + (h * j) / rows)
    const indexAt = indexList.length
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = vertices + j * (cols + 1) + i, b = a + cols + 1
      indexList.push(a, a + 1, b, b, a + 1, b + 1)
    }
    const count = rest.length / 2
    const mesh: Mesh = { data: new Float32Array(count * STRIDE), rest: new Float32Array(rest), count, first: vertices, indexAt, indices: indexList.length - indexAt, grain: [parts[name][6], parts[other][6]] }
    vertices += count
    meshes.push(mesh)
    return mesh
  }
  const place = (name: string, x: number, y: number): Point => {
    const [u, v, , , X, Y, grain] = parts[name]
    return [(u + (x - X) * grain) / layout.width, (v + (y - Y) * grain) / layout.height]
  }

  function body(from: string, to: string, pairs?: readonly Pair[], dx = 0): Body {
    const mesh = net(from, 7, to), target = new Float32Array(mesh.count * 2)
    const map = pairs ? warp(pairs) : (x: number, y: number): Point => [x, y]
    for (let i = 0; i < mesh.count; i++) {
      const x = mesh.rest[i * 2], y = mesh.rest[i * 2 + 1], [X, Y] = map(x, y)
      target.set([X, Y], i * 2)
      mesh.data.set([x, y, ...place(from, x, y), ...place(to, X + dx, Y)], i * STRIDE)
    }
    return { ...mesh, target }
  }

  function skin(arm: keyof typeof arms, k: number): Skin {
    const name = arm + k, mesh = net(name, 5), weights = new Float32Array(mesh.count * 4)
    const joints = arms[arm].joints[k], seam = arms[arm].seam[k]
    for (let i = 0; i < mesh.count; i++) {
      const x = mesh.rest[i * 2], y = mesh.rest[i * 2 + 1], at = place(name, x, y)
      mesh.data.set([x, y, ...at, ...at], i * STRIDE)
      const d = [0, 1, 2].map((b) => distance(x, y, joints[b], joints[b + 1]))
      const nearest = Math.min(...d), w = d.map((v) => Math.exp((nearest - v) / 4))
      const sum = w[0] + w[1] + w[2]
      let sewn = Infinity
      for (let s = 1; s < seam.length; s++) sewn = Math.min(sewn, distance(x, y, seam[s - 1], seam[s]))
      const hold = 1 - ramp(0, 14, sewn)
      weights.set([hold, ...w.map((v) => (v / sum) * (1 - hold))], i * 4)
    }
    return { ...mesh, weights, joints }
  }

  const legs = body('legs', 'legs')
  const bodies = { groom: { bless: body('g0', 'g3', groomBow), flowers: body('g0', 'g7', groomLook, -17) }, bride: { bless: body('b0', 'b3', brideBow), flowers: body('b0', 'b7', brideLook, 60) } }
  const skins = Object.fromEntries((Object.keys(arms) as (keyof typeof arms)[]).map((a) => [a, { 0: skin(a, 0), 1: skin(a, 1), 2: skin(a, 2), 7: skin(a, 7) }])) as unknown as Record<keyof typeof arms, Record<number, Skin>>

  /* ---- Choreography. Times are fractions of the whole gesture. ----------- */

  const steps = {
    // Palms meet and carry on straight into the bow; coming up runs into lowering.
    bless: { poses: [0, 1, 2, 3, 3, 2, 1, 0], times: [.03, .135, .25, .41, .57, .725, .85, .965] },
    flowers: { poses: [0, 7, 7, 0], times: [.03, .285, .64, .945] },
  }
  const looks = { bless: { times: [.225, .42, .56, .765], values: [0, 1, 1, 0] }, flowers: { times: [.015, .23, .68, .925], values: [0, 1, 1, 0] } }

  /** Bones of an arm in one pose as shoulder, then angle and length of each. */
  const bones = (arm: keyof typeof arms, k: number) => {
    const { native, joints, bow } = arms[arm], painted = k === 3 ? 2 : k
    const j = joints[painted].map(([x, y]) => [x - native[painted], y])
    if (k === 3) { j[1][0] += bow[0][0]; j[1][1] += bow[0][1]; for (const i of [2, 3]) { j[i][0] += bow[1][0]; j[i][1] += bow[1][1] } }
    return [j[0][0], j[0][1], ...[0, 1, 2].flatMap((b) => {
      const dx = j[b + 1][0] - j[b][0], dy = j[b + 1][1] - j[b][1]
      return [Math.atan2(dy, dx), Math.hypot(dx, dy)]
    })]
  }
  const tracks = Object.fromEntries((['bless', 'flowers'] as const).map((action) => [action, Object.fromEntries((Object.keys(arms) as (keyof typeof arms)[]).map((arm) => {
    const keys = steps[action].poses.map((k) => bones(arm, k))
    // Turn each joint the short way round.
    for (let i = 1; i < keys.length; i++) for (const c of [2, 4, 6]) {
      const turn = keys[i][c] - keys[i - 1][c]
      keys[i][c] -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI
    }
    return [arm, keys[0].map((_, c) => keys.map((key) => key[c]))]
  }))])) as Record<'bless' | 'flowers', Record<keyof typeof arms, number[][]>>
  // The shoulder leads, then the elbow, then the wrist, as a real arm moves.
  const LAG = [0, 0, 0, 0, .012, .012, .024, .024]

  function bend(mesh: Skin, now: Joints, dx: number, dy: number) {
    const m = [0, 1, 2].map((b) => {
      const [p, q] = [mesh.joints[b], mesh.joints[b + 1]], [P, Q] = [now[b], now[b + 1]]
      const ux = q[0] - p[0], uy = q[1] - p[1], l = Math.hypot(ux, uy), L = Math.hypot(Q[0] - P[0], Q[1] - P[1])
      const cx = ux / l, cy = uy / l, CX = (Q[0] - P[0]) / L, CY = (Q[1] - P[1]) / L, s = L / l
      // Along the bone it stretches with the perspective, across it never does.
      return [CX * s * cx + CY * cy, CX * s * cy - CY * cx, CY * s * cx - CX * cy, CY * s * cy + CX * cx, p[0], p[1], P[0], P[1]]
    })
    const rx = now[0][0] - mesh.joints[0][0], ry = now[0][1] - mesh.joints[0][1]
    for (let i = 0; i < mesh.count; i++) {
      const x = mesh.rest[i * 2], y = mesh.rest[i * 2 + 1], w = mesh.weights
      let X = w[i * 4] * (x + rx), Y = w[i * 4] * (y + ry)
      for (let b = 0; b < 3; b++) {
        const k = w[i * 4 + 1 + b]; if (k < .001) continue
        const [a, c, d, e, px, py, PX, PY] = m[b]
        X += k * (a * (x - px) + c * (y - py) + PX); Y += k * (d * (x - px) + e * (y - py) + PY)
      }
      mesh.data[i * STRIDE] = X + dx; mesh.data[i * STRIDE + 1] = Y + dy
    }
  }

  type Pass = { mesh: Mesh; blend: number; alpha: number; shade: number }
  let passes: Pass[] = []
  const paint = (mesh: Mesh, blend = 0, alpha = 1, shade = 0) => { if (alpha > .002) passes.push({ mesh, blend, alpha, shade }) }

  function moveArm(arm: keyof typeof arms, action: 'bless' | 'flowers', t: number, seconds: number, dx: number, dy: number, shade: number) {
    const { poses, times } = steps[action], track = tracks[action][arm]
    const v = track.map((values, c) => through(t - LAG[c], times, values))
    // While the pose is held the arms stay alive, a breath behind the ribs.
    const held = ramp(times[1], times[2], t) * (1 - ramp(times[times.length - 3], times[times.length - 2], t))
    if (action === 'flowers') {
      const phase = arm === 'gl' ? 0 : arm === 'gr' ? .7 : arm === 'bl' ? 1.3 : 2.1, side = arm[1] === 'l' ? 1 : -1
      v[2] += side * held * .016 * Math.sin(1.9 * seconds + phase)
      v[4] += side * held * .024 * Math.sin(1.9 * seconds + phase - .5)
      v[6] += side * held * .034 * Math.sin(1.9 * seconds + phase - 1)
    }
    const now: Point[] = [[v[0], v[1]]]
    for (let b = 0; b < 3; b++) now.push([now[b][0] + Math.cos(v[2 + b * 2]) * v[3 + b * 2], now[b][1] + Math.sin(v[2 + b * 2]) * v[3 + b * 2]])
    // Follow the hand, which is where a change of painting would show.
    const T = limit(t - .018)
    let i = 0
    while (i < times.length - 2 && T > times[i + 1]) i++
    const painted = (k: number) => (k === 3 ? 2 : k), from = painted(poses[i]), to = painted(poses[i + 1])
    const u = limit((T - times[i]) / (times[i + 1] - times[i]))
    const show = (k: number, alpha: number) => { const mesh = skins[arm][k]; bend(mesh, now as unknown as Joints, dx, dy); paint(mesh, 0, alpha, shade * alpha) }
    if (from === to) show(from, 1)
    else {
      // The arriving paint is solid before the leaving paint goes. Both lie on
      // the same moving bones, so nothing doubles.
      const e = action === 'bless' ? 0 : -.06
      show(from, 1 - ramp(.46 + e, .7 + e, u)); show(to, ramp(.3 + e, .56 + e, u))
    }
  }

  function moveBody(mesh: Body, s: number, offset: (x: number, y: number) => Point) {
    for (let i = 0; i < mesh.count; i++) {
      const x = mix(mesh.rest[i * 2], mesh.target[i * 2], s), y = mix(mesh.rest[i * 2 + 1], mesh.target[i * 2 + 1], s), o = offset(mesh.rest[i * 2], mesh.rest[i * 2 + 1])
      mesh.data[i * STRIDE] = x + o[0]; mesh.data[i * STRIDE + 1] = y + o[1]
    }
  }

  function marks(action: 'bless' | 'flowers', t: number): [number, number, { x: number; lift: number }[]] {
    if (action === 'bless') return [0, 0, [{ x: 0, lift: 0 }, { x: 0, lift: 0 }]]
    // They step apart to open their arms, and come back together.
    const apart = ramp(.05, .3, t) * (1 - ramp(.66, .93, t))
    // One foot, then the other: each lifts, moves and is planted again.
    return [-17 * apart, 60 * apart, [[.07, .19, .79, .92], [.16, .29, .67, .8]].map(([a, b, c, d]) => {
      const out = ramp(a, b, t), back = ramp(c, d, t)
      return { x: -17 * (out - back), lift: 5 * (Math.sin(Math.PI * out) + Math.sin(Math.PI * back)) }
    })]
  }

  function compose(action: 'bless' | 'flowers', t: number, seconds: number, groom: Sway, bride: Sway) {
    passes = []
    const look = looks[action], s = through(t, look.times, look.values), blend = ramp(.18, .82, s)
    const flowers = action === 'flowers', [his, hers, feet] = marks(action, t), hem = marks(action, t - .022)[1]
    moveBody(legs, 0, (x, y) => {
      const w = ramp(286, 428, y), side = ramp(150, 172, x), [a, b] = feet
      return [mix(his + groom.hip, mix(a.x, b.x, side), w), -mix(a.lift, b.lift, side) * w * w]
    })
    const upper: Point = [his + groom.ribs, groom.breath]
    moveBody(bodies.groom[action], s, () => upper)
    moveBody(bodies.bride[action], s, (_, y) => {
      const w = ramp(236, 440, y)
      return [mix(hers + bride.ribs, hem, w), bride.breath * (1 - w)]
    })
    const rise = flowers ? 1 : ramp(.08, .2, t) * (1 - ramp(.8, .93, t))
    paint(legs)
    paint(bodies.groom[action], blend, 1, .34)
    moveArm('gr', action, t, seconds, ...upper, .3 * rise)
    moveArm('gl', action, t, seconds, ...upper, .3 * rise)
    paint(bodies.bride[action], blend)
    moveArm('bl', action, t, seconds, hers + bride.ribs, bride.breath, .36 * rise)
    moveArm('br', action, t, seconds, hers + bride.ribs, bride.breath, .36 * rise)
  }

  /* ---- WebGL. ------------------------------------------------------------ */

  const vertexSource = `#version 300 es
in vec2 at; in vec4 uv; out vec4 place;
void main(){ place = uv; gl_Position = vec4(at.x / ${SIZE / 2} - 1., 1. - at.y / ${SIZE / 2}, 0., 1.); }`
  const fragmentSource = `#version 300 es
precision highp float;
uniform sampler2D sheet; uniform float blend, alpha, shade; uniform vec2 drop, grain;
in vec4 place; out vec4 color;
void main(){
  if (shade > 0.) {
    vec2 soft = 2. + log2(grain);
    float s = textureLod(sheet, place.xy - drop * grain.x, soft.x).a * (1. - blend) + textureLod(sheet, place.zw - drop * grain.y, soft.y).a * blend;
    color = vec4(0., 0., 0., s * shade);
  } else color = mix(texture(sheet, place.xy), texture(sheet, place.zw), blend) * alpha;
}`

  function start() {
    ready = false
    gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true })
    if (!gl || !image) return
    const program = gl.createProgram()!
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader)
    }
    gl.bindAttribLocation(program, 0, 'at'); gl.bindAttribLocation(program, 1, 'uv')
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn(gl.getProgramInfoLog(program)); return }
    gl.useProgram(program)
    uniforms = Object.fromEntries(['blend', 'alpha', 'shade', 'drop', 'grain'].map((n) => [n, gl!.getUniformLocation(program, n)]))
    gl.uniform2f(uniforms.drop, .4 / layout.width, 2.4 / layout.height)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, vertices * STRIDE * 4, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, STRIDE * 4, 0)
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, STRIDE * 4, 8)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indexList), gl.STATIC_DRAW)
    gl.enable(gl.BLEND)
    ready = true
    // Draw both gestures once out of sight, so the first tap costs nothing.
    const calm = { ribs: 0, breath: 0, hip: 0 }
    for (const action of ['bless', 'flowers'] as const) { compose(action, .5, 0, calm, calm); render() }
    redraw?.()
  }
  function render() {
    if (!gl) return
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
    for (const { mesh } of passes) gl.bufferSubData(gl.ARRAY_BUFFER, mesh.first * STRIDE * 4, mesh.data)
    for (const { mesh, blend, alpha, shade } of passes) {
      gl.uniform1f(uniforms.blend, blend)
      if (shade > .002) {
        // A soft contact shadow that darkens the paint below and nothing else.
        gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE)
        gl.uniform1f(uniforms.shade, shade); gl.uniform2f(uniforms.grain, ...mesh.grain)
        gl.drawElements(gl.TRIANGLES, mesh.indices, gl.UNSIGNED_SHORT, mesh.indexAt * 2)
      }
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.uniform1f(uniforms.shade, 0); gl.uniform1f(uniforms.alpha, alpha)
      gl.drawElements(gl.TRIANGLES, mesh.indices, gl.UNSIGNED_SHORT, mesh.indexAt * 2)
    }
  }

  const lost = (event: Event) => { event.preventDefault(); ready = false; hide() }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', start)
  const sizer = new ResizeObserver(([entry]) => {
    const px = Math.round(entry.contentRect.width * Math.min(devicePixelRatio || 1, 2.5))
    if (!px || px === canvas.width) return
    canvas.width = canvas.height = px
    redraw?.()
  })
  sizer.observe(below)

  function show(value: number) {
    if (value !== cover) canvas.style.opacity = String(cover = value)
  }
  function hide() { redraw = undefined; show(0) }

  const loading = new Image()
  loading.src = partsUrl
  loading.decode().then(() => { image = loading; if (wanted && !disposed) start() }, () => {})

  return {
    get ready() { return ready },
    prepare() {
      if (wanted) return
      wanted = true
      if (image) start()
    },
    draw(action, t, seconds, groom, bride) {
      redraw = () => { compose(action, t, seconds, groom, bride); render() }
      redraw()
      // Appear over the matching rig before anything moves, and leave the same way.
      const value = ramp(0, .04, t) * (1 - ramp(.965, 1, t))
      show(value)
      return value
    },
    steps: marks,
    hide,
    dispose() {
      disposed = true; ready = false
      sizer.disconnect()
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', start)
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.remove()
    },
  }
}
