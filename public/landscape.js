// The whole valley is drawn on a low resolution grid, including the sprite.
const day = {
  sky: ['#faf8f1', '#fff1dc', '#ffbd83'],
  sun: ['#ff501a', '#ff8d36'],
  haze: '#ffe2bb',
  cloud: '#ffd2a4',
  light: '#fff6da',
  bird: '#342b2a',
  rock: ['#fabb8a', '#f89e6b', '#f47c46', '#ce5330', '#90372a', '#502227', '#2b1b20', '#181619'],
  face: ['#ffd4a2', '#ffbd81', '#ff9d5d'],
  water: ['#ffcf87', '#ff843f', '#d54b2a'],
  glint: '#fff8d1',
  grass: '#ff6b22',
  grass2: '#a33816',
  edge: '#663021',
}
const night = {
  sky: ['#0c1023', '#24255a', '#bd6d96'],
  sun: ['#fff7cd', '#ffdda9'],
  haze: '#605292',
  cloud: '#49407a',
  light: '#27295e',
  bird: '#19132f',
  rock: ['#8b669b', '#745593', '#523f7e', '#3d2d62', '#2c2350', '#201b3c', '#14132d', '#0c0c1c'],
  face: ['#b47ba4', '#986aaa', '#7656a1'],
  water: ['#ffbb92', '#8e61ab', '#473279'],
  glint: '#fff2c5',
  grass: '#ff9961',
  grass2: '#71416c',
  edge: '#393252',
}

const alpine = {
  ...day,
  sky: ['#faf8f1', '#f6f4e6', '#b3d8cc'],
  haze: '#ffefce',
  cloud: '#c3ded3',
  rock: ['#b4d5cc', '#82b8b3', '#61969a', '#4d7882', '#345768', '#25384a', '#182734', '#13191f'],
  face: ['#e0e8d6', '#c4d6c5', '#93b9af'],
  water: ['#ffcf92', '#7cc6ba', '#3e8385'],
  edge: '#293e47',
}
const dusk = {
  ...day,
  sky: ['#faf8f1', '#ffece3', '#ffbc91'],
  sun: ['#fb3655', '#ff995c'],
  haze: '#ffd6c1',
  cloud: '#ffccbb',
  rock: ['#f8aba1', '#e88881', '#cd6270', '#9d4b64', '#6a3e59', '#482844', '#301e32', '#191520'],
  face: ['#ffceab', '#ffac90', '#f78e85'],
  water: ['#ffcd82', '#f18874', '#ba586f'],
  edge: '#56253a',
}
const midnight = {
  ...night,
  sky: ['#0c1023', '#132d4a', '#54aeb4'],
  cloud: '#285374',
  haze: '#284568',
  light: '#1e3b56',
  rock: ['#5992a4', '#437990', '#305f79', '#264463', '#183351', '#12233e', '#101930', '#090e1e'],
  face: ['#8fbdb1', '#67a6ad', '#5387a1'],
  water: ['#ffcb89', '#529ca5', '#264773'],
  edge: '#25354c',
}
export const palette = (seed, dark) =>
  dark ? [night, midnight][seed % 2] : [alpine, day, dusk][seed % 3]

export function generator(seed) {
  let s = seed
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

export const mix = (a, b, t) => a + (b - a) * t
const clamp = (t) => Math.max(0, Math.min(1, t))
const round = Math.round

// Interpolate a skyline, then add successively finer scales of noise.
export function profile(points, width, amplitude, random, detail = 0.55) {
  const heights = []
  let j = 1
  for (let x = 0; x < width; x++) {
    const t = x / width
    while (t > points[j][0]) j++
    const [a, lo] = points[j - 1],
      [b, hi] = points[j]
    heights.push(mix(lo, hi, (t - a) / (b - a)))
  }
  for (let step = Math.ceil(width / 13); step >= 1; step = Math.floor(step / 2)) {
    let left = random() - 0.5,
      right = random() - 0.5
    for (let x = 0; x < width; x++) {
      if (x % step === 0) {
        left = right
        right = random() - 0.5
      }
      heights[x] += mix(left, right, (x % step) / step) * amplitude
    }
    amplitude *= detail
  }
  return heights
}

export function drawValley(canvas, seed, dark) {
  const c = palette(seed, dark)
  const rand = generator(seed)
  const range = (a, b) => mix(a, b, rand())
  const unit = Math.max(1.25, canvas.clientHeight / 435, canvas.clientWidth / 960)
  const w = (canvas.width = round(canvas.clientWidth / unit))
  const h = (canvas.height = round(canvas.clientHeight / unit))
  const ctx = canvas.getContext('2d', { alpha: false })
  const compact = w / h < 1.22
  function box(color, x, y, width = 1, height = 1) {
    ctx.fillStyle = color
    ctx.fillRect(round(x), round(y), round(width), round(height))
  }
  function gradient(top, bottom, colors) {
    const grad = ctx.createLinearGradient(0, top, 0, bottom)
    colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color))
    return grad
  }
  function dash(color, x, y, dx, dy) {
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 1)
    for (let i = 0; i <= steps; i++) box(color, x + (dx * i) / steps, y + (dy * i) / steps)
  }
  const terrain = generator(seed * 997)
  const initial = seed === 802
  const offset = initial ? 0 : (terrain() - 0.48) * 0.14
  const sx = round(w * ((compact ? 0.725 : 0.745) + offset)),
    sy = round(h * (compact ? 0.426 : 0.456))
  const radius = round(Math.min(h * 0.115, w * 0.113))
  const horizon = round(0.685 * h)
  box(gradient(0.32 * h, horizon, c.sky), 0, 0, w, h)
  if (dark) {
    const stars = generator(seed + 1)
    for (let i = 0; i < (w * h) / 1150; i++) {
      const x = stars() * w,
        y = stars() * 0.6 * h
      if ((x < w * 0.54 && y < h * 0.5) || y < h * 0.12) continue
      ctx.globalAlpha = 0.18 + stars() * 0.71
      box(c.glint, x, y)
      if (i % 17 === 0) {
        box(c.glint, x - 1, y, 3)
        box(c.glint, x, y - 1, 1, 3)
      }
    }
    ctx.globalAlpha = 1
  }

  function cloud(x, y, size, opacity) {
    ctx.globalAlpha = opacity
    const pads = [
      [-0.05, 0.6, 0.04],
      [0.32, 0.45, 0.087],
      [0.52, 0.22, 0.125],
      [0.72, 0.39, 0.072],
    ]
    for (const [offset, span, depth] of pads) {
      const n = Math.ceil(span * size)
      const top = profile(
        [
          [0, 0],
          [0.3, depth * 0.65],
          [0.58, depth],
          [1, 0],
        ],
        n,
        depth * 0.3,
        rand,
      )
      for (let i = 0; i < n; i++) {
        const rise = round((size * top[i]) / 2) * 2
        if (rise > 0) {
          box(c.cloud, x + i + size * offset, y - rise, 1, rise)
          box(c.light, x + i + size * offset, y - rise, 1, Math.min(2, rise))
        }
      }
    }
    for (let i = 0; i < 7; i++)
      box(
        c.cloud,
        x + range(-0.15, 1) * size,
        y + range(-0.025, 0.03) * size,
        range(0.04, 0.24) * size,
        range(1, 2),
      )
    ctx.globalAlpha = 1
  }
  cloud(0.875 * w, 0.318 * h, 0.18 * w, 0.51)
  cloud(0.535 * w, 0.464 * h, 0.13 * w, 0.62)
  cloud(-0.07 * w, 0.55 * h, 0.21 * w, 0.57)
  const sun = gradient(sy - radius, sy + radius, c.sun)
  for (let i = -radius; i <= radius; i++) {
    const span = round(Math.sqrt(radius ** 2 - i ** 2))
    box(sun, sx - span, sy + i, 2 * span + 1)
  }
  const streaks = [
    [-0.38, 0.72, 1.85, 1],
    [-1.5, 0.32, 0.92, 1],
    [-1.68, 0.46, 1.44, 2],
    [0.61, -0.12, 1.52, 1],
    [0.84, -0.19, 0.91, 1],
  ]
  for (const [dx, dy, len, thick] of streaks)
    box(c.haze, sx + radius * dx, sy + dy * radius, radius * len, thick)
  cloud(0.805 * w, 0.485 * h, 0.206 * w, 0.88)
  cloud(0.265 * w, 0.561 * h, 0.177 * w, 0.75)

  // Each mountain casts a broken, sun-facing facet down the slope.
  function ridge(points, layer, roughness) {
    const peaks = initial
      ? points
      : points.map(([x, y]) => [x, y + clamp((x - 0.36) * 8) * (terrain() - 0.5) * 0.133])
    const line = profile(peaks, w, roughness, rand, 0.64).map((y, x) => {
      const clearance = clamp((0.48 - x / w) * 5) * [0.067, 0.052, 0.025, 0.02][layer]
      return round((y + clearance) * h)
    })
    const color = c.rock[layer]
    for (let x = 0; x < w; x++) box(color, x, line[x], 1, horizon - line[x] + 1)
    if (layer > 2) return
    for (let x = 0; x < w; x++) {
      const direction = x < sx ? 1 : -1
      const drop = line[x + direction * 4] - line[x - direction * 3]
      if (drop < 1 || rand() < 0.14) continue
      const length = (2 + drop) * range(0.65, 3.8)
      let u = x
      for (let j = 0; j < length && line[x] + j < horizon; j++) {
        if (line[round(u)] <= line[x] + j && rand() > 0.2 + (j / length) * 0.45)
          box(c.face[layer], u, line[x] + j, range(1, 3))
        if (rand() < 0.71) u -= direction
      }
    }
  }
  ridge(
    [
      [0, 0.515],
      [0.12, 0.574],
      [0.22, 0.592],
      [0.33, 0.578],
      [0.39, 0.55],
      [0.46, 0.573],
      [0.54, 0.508],
      [0.585, 0.526],
      [0.62, 0.46],
      [0.69, 0.52],
      [0.75, 0.548],
      [0.83, 0.49],
      [0.915, 0.4],
      [1, 0.48],
    ],
    0,
    0.063,
  )
  ridge(
    [
      [0, 0.57],
      [0.13, 0.6],
      [0.28, 0.618],
      [0.41, 0.581],
      [0.48, 0.605],
      [0.565, 0.531],
      [0.62, 0.557],
      [0.67, 0.512],
      [0.74, 0.58],
      [0.83, 0.544],
      [0.91, 0.462],
      [1, 0.406],
    ],
    1,
    0.056,
  )
  ridge(
    [
      [0, 0.534],
      [0.07, 0.578],
      [0.12, 0.56],
      [0.23, 0.624],
      [0.315, 0.608],
      [0.411, 0.642],
      [0.46, 0.62],
      [0.53, 0.588],
      [0.571, 0.55],
      [0.63, 0.595],
      [0.71, 0.63],
      [0.77, 0.578],
      [0.88, 0.524],
      [1, 0.396],
    ],
    2,
    0.041,
  )
  ridge(
    [
      [0, 0.558],
      [0.145, 0.635],
      [0.22, 0.605],
      [0.36, 0.676],
      [0.44, 0.665],
      [0.52, 0.636],
      [0.61, 0.611],
      [0.7, 0.663],
      [0.82, 0.593],
      [0.91, 0.56],
      [1, 0.5],
    ],
    3,
    0.036,
  )

  // The lake is visible through the gaps between alternating headlands.
  box(gradient(horizon, h * 0.96, c.water), 0, horizon, w, h - horizon)
  for (let y = horizon; y < h; y++) {
    for (let i = 0; i < 16; i++) {
      ctx.globalAlpha = range(0.1, 0.54)
      box(rand() < 0.55 ? c.light : c.rock[3], rand() * w, y, range(1, 19))
    }
    ctx.globalAlpha = 1
    for (let i = 0; i < 5; i++) {
      const width = (y - horizon) * 0.86 + 12
      box(c.glint, sx + range(-width, width) - 12, y, range(1, 21), 1)
    }
  }

  function pine(x, y, size, color) {
    const height = round(size)
    const top = y - height
    const trunk = Math.max(1, round(height * 0.028))
    box(color, x - trunk / 2, top, trunk, height + 1)
    if (height < 16) {
      for (let i = 1; i < height; i++) {
        const breadth = Math.floor(i * 0.22 * range(0.65, 1.5))
        box(color, x - breadth, top + i, 2 * breadth + 1)
      }
      return
    }
    // Pine boughs fan down, ending in uneven clumps of needles.
    const spread = range(0.17, 0.24)
    for (const sign of [-1, 1]) {
      for (let j = 2; j < height * 0.84; j += range(0.027, 0.067) * height + 1) {
        const depth = j / height
        const width = Math.max(1, round(range(0.48, 1.18) * spread * height * (0.08 + depth)))
        const slope = range(0.48, 1.12)
        for (let i = 0; i <= width; i++) {
          const dy = j + i * slope
          const length = Math.max(1, (1 - i / width) * height * 0.098 + range(0.5, 1.5))
          const tuft = Math.floor(range(0, 1 + height * 0.026))
          box(color, x + sign * i, top + dy - tuft, 1, length + tuft)
          if (i > width * 0.35 && rand() < 0.46)
            box(color, x + sign * (i + 1), top + dy + 1, 1, range(1, 1 + height * 0.034))
        }
      }
    }
  }
  function bank(points, layer, bottom, tree, roughness) {
    const color = c.rock[layer]
    const line = profile(points, w, roughness, rand, 0.57)
    let edge = 0
    for (let x = 0; x < w; x++) {
      const y = round(line[x] * h),
        base = round(bottom * h)
      if (y >= base) continue
      edge = clamp((base - y) / 12)
      box(color, x, y, 1, base - y + 1)
      if (rand() < 0.27) pine(x, y + 1, range(0.15, 0.85) * tree * h * edge, color)
      if (rand() < 0.16) box(color, x - range(0, 7), base + range(0, 2), range(1, 11))
    }
  }
  bank(
    [
      [0, 0.61],
      [0.075, 0.589],
      [0.18, 0.659],
      [0.28, 0.644],
      [0.44, 0.69],
      [0.59, 0.68],
      [0.67, 0.707],
      [0.8, 0.727],
      [1, 0.68],
    ],
    4,
    0.698,
    0.014,
    0.022,
  )
  bank(
    [
      [0, 0.74],
      [0.47, 0.736],
      [0.67, 0.694],
      [0.73, 0.701],
      [0.82, 0.655],
      [0.874, 0.615],
      [1, 0.5],
    ],
    4,
    0.721,
    0.022,
    0.021,
  )
  bank(
    [
      [0, 0.608],
      [0.11, 0.654],
      [0.218, 0.685],
      [0.305, 0.68],
      [0.46, 0.732],
      [0.565, 0.741],
      [0.74, 0.79],
      [1, 0.78],
    ],
    5,
    0.753,
    0.033,
    0.025,
  )
  bank(
    [
      [0, 0.88],
      [0.49, 0.813],
      [0.65, 0.799],
      [0.784, 0.778],
      [0.87, 0.68],
      [1, 0.563],
    ],
    5,
    0.791,
    0.044,
    0.022,
  )
  bank(
    [
      [0, 0.684],
      [0.16, 0.707],
      [0.265, 0.775],
      [0.465, 0.807],
      [0.55, 0.848],
      [0.745, 0.9],
      [1, 0.93],
    ],
    6,
    0.854,
    0.061,
    0.028,
  )
  bank(
    [
      [0, 0.99],
      [0.37, 0.944],
      [0.54, 0.874],
      [0.68, 0.86],
      [0.8, 0.786],
      [1, 0.638],
    ],
    6,
    0.899,
    0.067,
    0.036,
  )
  const ink = c.rock[7]
  const foot = profile(
    [
      [0, 0.712],
      [0.12, 0.795],
      [0.26, 0.852],
      [0.36, 0.88],
      [0.48, compact ? 0.857 : 0.897],
      [0.58, compact ? 0.85 : 0.885],
      [0.676, 0.838],
      [0.742, 0.787],
      [0.845, 0.766],
      [1, 0.676],
    ],
    w,
    0.029,
    rand,
  )
  for (let x = 0; x < w; x++) {
    const y = foot[x] * h
    box(ink, x, y, 1, h - y + 1)
    const size = range(0.018, 0.105) * Math.pow(Math.abs((2 * x) / w - 1), 1.2) * h
    if (rand() < 0.14) pine(x, y + 1, size + range(1, 6), ink)
  }
  for (const [x, size] of [
    [0.002, 0.26],
    [0.024, 0.155],
    [0.048, 0.2],
    [0.095, 0.116],
    [0.145, 0.148],
    [0.208, 0.095],
    [0.258, 0.069],
    [0.868, 0.151],
    [0.91, 0.241],
    [0.962, 0.343],
    [0.999, 0.251],
  ]) {
    pine(
      x * w,
      h * foot[Math.floor(x * w)] + 6,
      h * size * (compact ? 0.85 : 1) * range(0.94, 1.04),
      ink,
    )
  }

  // A ledge and a little traveler overlooking the water.
  const seat = round(w * (compact ? 0.7 : 0.728)),
    level = round(h * 0.744)
  const scale = compact ? 1.3 : 1.62
  const edge = round(seat - 6 * scale)
  for (let i = 0; i < 17; i++) {
    const x = edge + range(4, 35)
    const y = level + range(13, 30)
    box(ink, x - 7, y, 17, h - y)
  }
  for (let x = edge; x < w; x++) {
    const y = level - Math.max(0, round((x - seat) * 0.074 + 2 * Math.sin(x * 0.18)))
    const rim = x < seat + 10 ? level : y
    box(ink, x, rim, 1, h - rim)
    if (x < seat + 18 && rand() < 0.65) box(c.edge, x, rim, 1, range(1, 5))
    if (x > seat + 13 && rand() < 0.73 && x < w * 0.87) {
      const blade = range(1, 6)
      dash(rand() < 0.06 ? c.grass2 : ink, x, rim, range(-3, 2), -blade)
      if (rand() < 0.1) box(c.grass, x, rim - blade - 1, 2, 2)
    }
  }
  for (let i = 0; i < 36; i++) {
    const x = edge + range(0, 40)
    const y = level + range(4, 46)
    box(c.edge, x, y, range(1, 5), range(1, 3))
  }
  for (let x = 0; x < w; x++) {
    if (x / w < 0.22 || x / w > 0.85) {
      const y = foot[x] * h + range(0, 15)
      const t = range(1, 7)
      if (rand() < 0.32) dash(c.edge, x, y, range(-3, 3), -t)
      if (rand() < 0.065) box(rand() < 0.58 ? c.grass2 : c.grass, x, y - t, range(1, 3), 2)
    }
  }
  // Left-facing sprite. Pale highlights on the glasses and sleeve keep the
  // silhouette legible against both the sunlit and moonlit valleys.
  const colors = {
    k: '#14121e',
    n: '#22223f',
    v: '#393e6a',
    b: '#34252c',
    s: '#c8703f',
    t: '#84442f',
    l: '#fca85d',
    g: '#acc4d0',
    w: '#fff0be',
    c: '#edbc78',
    d: '#b5734a',
    r: '#ff6226',
    a: '#982e1c',
  }
  const sprite = [
    '                 kkkkkkk',
    '               kvvvvvvnnkk',
    '              kvvnnnnnnnnnk',
    '             kvnnnnnnnnnnnnk',
    '            kvnnnnnnnnnnnnnk',
    '            knnnkkkkkkkkknnnk',
    '            kkllssssttttkkknk',
    '           kkkkkkkkkbbbbkktkk',
    '           kgwklskssstslstbkk',
    '           kglklskssstssttbbk',
    '          lskkkkksssttbbbbbkk',
    '          lllssssttbbbbbkkk',
    '           bkkkssbbbbkkkkkt',
    '           lwlsbbbbbkkkkttd',
    '           kbbbbkkkkssttdcwck',
    '            kkkkkksstdcwwwccdk',
    '                kwcwwwwcccdbbk',
    '               kwwwwcccdddbrrbk',
    '              kwwwcccccdbkraaak',
    '             kwwcccwccdbkrraabkk',
    '             kwcccwccdbkrrraabkk',
    '            kwcccwccdbkrraaaaabk',
    ' kkk        kwccwccdbkrrrraaaabk',
    ' kgvkk     kwccwcccdbkarrraaaabk',
    '  kvvvkk  kwwwwcccdbkbbaaaabbbkk',
    '  kvwvnklswwwwwccddbkvbbbbbbbnkk',
    '   kvnnklsscccccdddbknnnnnnnnnkk',
    '   kvnnkkkkddddddccdkknnnnnnnkk',
    '    kkkkkkkkkkkkkcccdkkkkkkkkk',
    '    kvnnnnnnnnnkkkccddddddk',
    '   kvnnnnnnnnnnnnkkkkkkkkk',
    '   kvnnnnkkkkkkkkkkkkkkk',
    '   knnnkk      kkkkkkk',
    '   knnnkk',
    '   knnnkk',
    '   knnkk',
    '   kkkbk',
    '  kbbbbb',
    ' kbbbbbk',
    'kbbbbkk',
    'kccck',
  ]
  const anchor = 33
  sprite.forEach((row, j) =>
    [...row].forEach((key, i) => {
      if (!colors[key]) return
      const x = seat + (i - 16) * scale
      const y = level + (j - anchor) * scale
      box(colors[key], x, y, round(x + scale) - round(x), round(y + scale) - round(y))
    }),
  )
  const traveler = {
    left: (seat - 16 * scale) / w,
    top: (level - anchor * scale) / h,
    width: (32 * scale) / w,
    height: (sprite.length * scale) / h,
  }

  return { w, h, compact, traveler, ground: ink, narrow: canvas.clientWidth <= 700 || w / h < 1.01 }
}

// Keep the static terrain off the animation loop. Only the sky moves.
export function animateSky(canvas, { w, h, compact, narrow }, dark, reduced) {
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const flock = [
    [0, 0, 1],
    [-15, -7, 0.75],
    [18, -12, 0.8],
    [30, -7, 0.56],
    [-6, 9, 0.59],
  ]
  function draw(time) {
    ctx.clearRect(0, 0, w, h)
    if (dark) {
      ctx.fillStyle = '#fff7cd'
      const phase = (time / 1000) % 11
      if (phase < 1.8 && !reduced) {
        for (let i = 0; i < 31; i++) {
          ctx.globalAlpha = (1 - i / 31) * Math.sin((phase / 1.8) * Math.PI)
          ctx.fillRect(round(w * 0.83 - phase * 64 + i), round(h * 0.13 + phase * 30 - i * 0.47), 1, 1)
        }
        ctx.globalAlpha = 1
      }
      for (let i = 0; i < 17; i++) {
        const x = round(w * (0.56 + (0.42 * ((i * 31) % 17)) / 17)),
          y = round(h * (0.149 + (0.212 * ((i * 11) % 17)) / 17))
        ctx.globalAlpha = 0.55 + 0.4 * Math.sin(i * 29 + time * 0.0018)
        ctx.fillRect(x - 1, y, 3, 1)
        ctx.fillRect(x, y - 1, 1, 3)
      }
      ctx.globalAlpha = 1
    } else {
      ctx.fillStyle = day.bird
      flock.forEach(([dx, dy, size], i) => {
        const drift = Math.sin(time * 0.00015)
        const x = round(w * ((narrow ? 0.425 : 0.596) + drift * 0.04) + dx)
        const y = round(h * (narrow ? 0.355 : compact ? 0.287 : 0.362) + dy + Math.sin(i + time * 0.00082) * 2)
        const flap = Math.sin(time * 0.0038 + i * 9)
        const wing = round(size * 4)
        for (let n = -wing; n <= wing; n++) {
          const rise = round((Math.abs(n) / wing) ** 0.65 * (1.3 + flap * 1.6) * size)
          ctx.fillRect(x + n, y - rise, 1, Math.abs(n) < wing * 0.59 ? 2 : 1)
        }
      })
    }
  }
  draw(0)
  if (reduced) return
  const start = performance.now()
  const timer = setInterval(() => {
    if (!document.hidden) draw(performance.now() - start)
  }, 100)
  return () => clearInterval(timer)
}
