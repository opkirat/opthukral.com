import { palette, generator, profile, mix } from './landscape.js'

// The hillside below the valley: a river, a forest and a campsite. The walk
// starts in the last of the light and ends at night.
const round = Math.round
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const blend = (a, b, t) => {
  const to = rgb(b)
  return '#' + rgb(a).map((n, i) => round(mix(n, to[i], t)).toString(16).padStart(2, '0')).join('')
}

// All coordinates in `map` are CSS pixels from the top of the journey.
export function drawTerrain(canvas, map, seed, dark) {
  const c = palette(seed, dark)
  const unit = Math.max(1.5, map.width / 960)
  const w = (canvas.width = Math.ceil(map.width / unit))
  const h = (canvas.height = Math.ceil(map.height / unit))
  const ctx = canvas.getContext('2d')
  const px = (n) => round(n / unit)
  const compact = map.width <= 800
  const grounds = [
    c.rock[7],
    blend(c.rock[6], c.rock[7], 0.25),
    blend(blend(c.rock[6], c.rock[7], 0.35), '#11163a', 0.6),
  ]
  function box(color, x, y, width = 1, height = 1) {
    ctx.fillStyle = color
    ctx.fillRect(round(x), round(y), round(width), round(height))
  }

  // The span of the path in each row keeps trees and grass off the trail.
  const from = new Array(h).fill(Infinity)
  const to = new Array(h).fill(-Infinity)
  for (const [x, y] of map.route) {
    const row = Math.min(h - 1, px(y))
    from[row] = Math.min(from[row], x / unit)
    to[row] = Math.max(to[row], x / unit)
  }
  const wide = compact ? 4 : 6
  function blocked(x, base, height, half) {
    for (let y = Math.max(0, base - height); y < Math.min(h, base + 5); y++) {
      const reach = wide + 3 + half * Math.min(1, (y - base + height) / height)
      if (x > from[y] - reach && x < to[y] + reach) return true
    }
    return false
  }

  function fir(rand, x, base, height, body, rim) {
    const tier = Math.max(4, height / 6)
    const top = base - height
    box(body, x - Math.max(1, height * 0.03), base - height * 0.15, Math.max(2, height * 0.06), height * 0.15)
    for (let j = 0; j < height * 0.9; j++) {
      const bough = 0.52 + 0.48 * ((j % tier) / tier)
      const half = Math.floor((0.02 + (j / height) * 0.25) * height * bough * (0.8 + rand() * 0.35))
      box(body, x - half, top + j, 2 * half + 1)
      if (rand() < 0.62) box(rim, x + half - rand() * half * 0.55, top + j, 1 + rand() * height * 0.035)
    }
  }
  function tuft(rand, x, y, color) {
    for (let i = 0; i < 4; i++) box(color, x + i * 2 - 3, y - rand() * 4 - 1, 1, 4)
  }

  const river = { top: px(map.river.top), height: px(map.river.height) }
  const forest = { top: px(map.forest.top), height: px(map.forest.height) }
  const camp = { top: px(map.camp.top), height: h - px(map.camp.top) }

  box(grounds[0], 0, 0, w, river.top + river.height)
  box(grounds[1], 0, river.top + river.height * 0.5, w, h)
  // Night falls in uneven strips through the forest.
  let rand = generator(seed + 31)
  for (let i = 1; i <= 7; i++) {
    const color = blend(grounds[1], grounds[2], i / 7)
    const edge = profile([[0, 0], [1, 0]], w, 12, rand)
    const y = forest.top + (forest.height * i) / 8
    for (let x = 0; x < w; x++) box(color, x, y + edge[x], 1, h - y)
  }

  const groundAt = (y) =>
    y < river.top + river.height * 0.5 ? 0 : y < forest.top + forest.height * 0.5 ? 1 : 2
  const bodies = grounds.map((color) => blend(color, '#050409', 0.5))
  const rims = [
    blend(grounds[0], c.rock[4], 0.62),
    blend(grounds[1], c.rock[4], 0.55),
    blend(grounds[2], c.rock[3], 0.3),
  ]

  // Grass and stones, clear of the words.
  rand = generator(seed + 77)
  for (let y = 12; y < camp.top; y += 3) {
    const x = rand() * w
    const kind = rand()
    const size = rand()
    const inside = x > px(map.left) - 6 && x < px(map.right) + 6
    if (inside || blocked(x, y, 5, 4)) continue
    const color = rims[groundAt(y)]
    if (kind < 0.55) tuft(rand, x, y, color)
    else if (kind < 0.7) {
      box(color, x, y, 3 + size * 4, 2)
      box(bodies[groundAt(y)], x, y + 2, 4 + size * 4, 1)
    } else box(color, x, y, 2)
    if (kind < 0.035) box(c.grass, x, y - 5, 2, 2)
  }

  // River, with the reflection of the sun that was behind the mountains.
  rand = generator(seed + 5)
  const above = profile(
    [[0, 0.2], [0.2, 0.27], [0.5, 0.2], [0.78, 0.26], [1, 0.12]],
    w, 0.05, rand,
  ).map((n) => round(river.top + n * river.height))
  const below = profile(
    [[0, 0.7], [0.24, 0.8], [0.5, 0.74], [0.7, 0.8], [1, 0.62]],
    w, 0.05, rand,
  ).map((n) => round(river.top + n * river.height))
  const water = ctx.createLinearGradient(0, river.top + river.height * 0.15, 0, river.top + river.height * 0.8)
  water.addColorStop(0, c.rock[5])
  water.addColorStop(0.35, blend(c.rock[4], c.water[2], 0.55))
  water.addColorStop(1, c.water[1])
  for (let x = 0; x < w; x++) {
    box(water, x, above[x], 1, below[x] - above[x])
    box(c.edge, x, above[x] - 2, 1, 2 + rand() * 3)
  }
  const middle = round(w * 0.745)
  for (let y = river.top; y < river.top + river.height; y++) {
    for (let i = 0; i < w / 60; i++) {
      const x = round(rand() * w)
      const length = 2 + rand() * 17
      const end = Math.min(w - 1, round(x + length))
      if (y < above[x] + 5 || y < above[end] + 5 || y > below[x] || y > below[end]) continue
      ctx.globalAlpha = 0.12 + rand() * 0.45
      box(rand() < 0.5 ? c.rock[4] : c.water[0], x, y, length)
    }
    const spread = 10 + (y - river.top) * 0.2
    const x = round(middle + (rand() - 0.5) * 2 * spread)
    if (x > 0 && x < w - 12 && y > above[x] + 6 && y < below[x]) {
      ctx.globalAlpha = 0.85
      box(c.glint, x, y, 3 + rand() * 12)
    }
    ctx.globalAlpha = 1
  }
  for (let x = 0; x < w; x++) box(grounds[1], x, below[x], 1, river.height * 0.5)

  // Trees: rows are sorted by their base so nearer ones overlap.
  const trees = []
  function plant(x, base, height) {
    if (!blocked(x, round(base), round(height), height * 0.25)) trees.push([x, base, height])
  }
  const scale = compact ? 0.72 : 1
  rand = generator(seed + 9)
  for (let x = 4; x < w; x += 5 + rand() * 13) {
    const edge = Math.min(1, Math.abs(x / w - 0.5) * 2.4)
    plant(x, below[Math.floor(x)] + 3 + rand() * 9, (11 + rand() * 16 + edge * rand() * 30) * scale)
  }
  rand = generator(seed + 12)
  for (let x = 2; x < w; x += 12 + rand() * 32) {
    plant(x, above[Math.floor(x)] - 2, (12 + rand() * 25) * scale)
  }
  rand = generator(seed + 21)
  for (let y = 0.12; y < 1.02; y += 0.11) {
    for (let x = rand() * 16; x < w; x += (11 + rand() * 25) * scale) {
      plant(x, forest.top + (y + rand() * 0.05) * forest.height, Math.min(28 + rand() * 48, forest.height * (0.2 + rand() * 0.25)) * scale)
    }
  }
  // Woods in the margins thin out toward the words.
  const margin = px(map.left)
  if (margin > 60) {
    rand = generator(seed + 44)
    for (let y = 50; y < camp.top; y += 13 + rand() * 25) {
      for (const side of [0, 1]) {
        const depth = rand() ** 1.6 * (margin - 26)
        const height = 30 + rand() * 46
        if (y > river.top - 5 && y < river.top + river.height * 0.9) continue
        plant(side ? w - depth : depth, y, Math.min(height, (margin - depth) * 3.4))
      }
    }
  }

  // A worn path, stamped along the route with ragged edges.
  rand = generator(seed + 3)
  const stamps = []
  let last = [-99, -99]
  for (const [x, y] of map.route) {
    if (Math.hypot(x - last[0], y - last[1]) < unit * 1.5) continue
    last = [x, y]
    stamps.push([x / unit, y / unit])
  }
  const dirt = (y, t) => blend(grounds[groundAt(y)], dark ? c.rock[2] : '#c4703f', t)
  function wear(top, bottom) {
    const part = stamps.filter(([, y]) => y >= top && y <= bottom)
    for (const [x, y] of part) {
      const r = wide + rand() * 2
      box(dirt(y, 0.2), x - r, y - r * 0.6, 2 * r, r * 1.2)
    }
    for (const [x, y] of part) {
      const r = wide - 2 + rand()
      box(dirt(y, 0.36), x - r, y - r * 0.55, 2 * r, r * 1.1)
    }
    for (const [x, y] of part) {
      if (rand() > 0.45) continue
      const color = dirt(y, rand() < 0.5 ? 0.6 : 0.2)
      box(color, x + (rand() - 0.5) * wide * 1.6, y + (rand() - 0.5) * 4, 1 + rand() * 3)
    }
  }
  wear(0, camp.top)

  // Footbridge
  const bx = px(map.bridge.x)
  const half = compact ? 9 : 13
  const start = above[bx] - 6
  const end = below[bx] + 6
  box('#0006', bx + half, start + 5, 5, end - start - 6)
  for (let y = start; y < end; y += 5) {
    box('#3a1c1c', bx - half, y, half * 2, 5)
    box(['#a8613c', '#96532f', '#b56d43'][Math.floor(rand() * 3)], bx - half, y, half * 2, 4)
    box('#d08a55', bx - half, y, half * 2, 1)
    box('#5e2f24', bx - half + 3, y + 2, 1)
    box('#5e2f24', bx + half - 4, y + 2, 1)
  }
  for (const side of [-half - 2, half]) {
    box('#5b2c22', bx + side, start - 3, 2, end - start + 3)
    for (let y = start - 5; y <= end; y += 17) {
      box('#3a1c1c', bx + side - 1, y, 4, 9)
      box('#d08a55', bx + side - 1, y, 4, 2)
    }
  }

  trees.sort((a, b) => a[1] - b[1])
  rand = generator(seed + 60)
  for (const [x, base, height] of trees) {
    const zone = groundAt(base)
    fir(rand, round(x), round(base), round(height), bodies[zone], rims[zone])
  }

  drawCamp()

  function drawCamp() {
    const rand = generator(seed + 950)
    const { top, height } = camp
    const ink = c.rock[7]
    const sky = ctx.createLinearGradient(0, top, 0, top + height * 0.84)
    sky.addColorStop(0, grounds[2])
    sky.addColorStop(0.42, blend(grounds[2], c.rock[5], 0.5))
    sky.addColorStop(0.76, c.rock[4])
    sky.addColorStop(1, c.rock[2])
    box(sky, 0, top, w, height)
    for (let i = 0; i < (w * height) / 1500; i++) {
      const x = rand() * w
      const y = top + (0.08 + rand() * 0.5) * height
      const alpha = 0.25 + rand() * 0.6
      const words = Math.abs(x - w / 2) < px(350) && y < px(map.talk.top + map.talk.height) + 4
      if (words) continue
      ctx.globalAlpha = alpha
      box(c.glint, x, y)
      if (i % 9 === 0) {
        box(c.glint, x - 1, y, 3)
        box(c.glint, x, y - 1, 1, 3)
      }
    }
    ctx.globalAlpha = 1
    const layers = [
      [[0, 0.5], [0.3, 0.66], [0.47, 0.6], [0.6, 0.68], [0.78, 0.55], [0.9, 0.46], [1, 0.5]],
      [[0, 0.5], [0.3, 0.72], [0.5, 0.74], [0.68, 0.71], [0.86, 0.6], [1, 0.5]],
    ]
    layers.forEach((points, layer) => {
      const color = c.rock[4 + layer]
      profile(points, w, 0.07, rand).forEach((n, x) => {
        const y = top + n * height
        box(color, x, y, 1, h - y)
        if (rand() < 0.2) fir(rand, x, round(y + 3), round(8 + rand() * 13 * (layer + 1) * scale), color, color)
      })
    })
    // The hillside with the trail runs down the left into the clearing.
    const slope = profile(
      [[0, -0.2], [0.12, -0.1], [0.17, 0.12], [0.24, 0.42], [0.31, 0.66], [0.39, 0.79], [0.62, 0.8], [0.76, 0.76], [0.9, 0.62], [1, 0.5]],
      w, 0.03, rand,
    )
    const fade = ctx.createLinearGradient(0, top, 0, top + height * 0.8)
    fade.addColorStop(0, grounds[2])
    fade.addColorStop(1, ink)
    slope.forEach((n, x) => {
      const y = Math.max(top, round(top + n * height))
      box(fade, x, y, 1, h - y)
    })
    wear(top - 4, h)
    const line = []
    for (let x = 1; x < w; x += 4 + rand() * 9) {
      const y = top + slope[Math.floor(x)] * height
      const inCamp = x > w * 0.33 && x < w * 0.69
      if (inCamp || y < top + 4) continue
      const tall = (20 + rand() * 42 + (x > w * 0.75 ? rand() * 45 : 0)) * scale
      if (!blocked(x, round(y + 4), round(tall), tall * 0.25)) line.push([x, y + 4, tall])
    }
    for (let i = 0; i < w / 26; i++) {
      const x = rand() * w * 0.26
      const y = top + (slope[Math.floor(x)] + 0.1 + rand() * 0.35) * height
      const tall = (26 + rand() * 34) * scale
      if (y > top + 8 && y < top + height * 0.6 && !blocked(x, round(y), round(tall), tall * 0.25)) line.push([x, y, tall])
    }
    line.sort((a, b) => a[1] - b[1])
    for (const [x, y, tall] of line) fir(rand, round(x), round(y), round(tall), ink, blend(ink, c.rock[5], 0.5))

    const fx = px(map.fire.x)
    const fy = px(map.fire.y)
    const s = compact ? 1.1 : 1.7
    const reach = Math.min(62 * s, h - fy)
    const halo = ctx.createRadialGradient(fx, fy, 0, fx, fy, reach)
    halo.addColorStop(0, '#ff853b99')
    halo.addColorStop(0.4, '#ff6a2a3a')
    halo.addColorStop(1, '#ff571900')
    box(halo, fx - reach, fy - reach, reach * 2, reach * 2)
    const tx = fx + 21 * s
    const ty = fy - 23 * s
    for (let i = 0; i < 25 * s; i++) {
      const r = i * 0.59
      const y = ty + i
      const apex = tx + 15 * s
      box('#ff7433', apex + r, y, 23 * s)
      if (Math.floor(i / s) % 5 === 0) box('#ff9e45', apex + r, y, 21 * s)
      box('#ffbe5e', apex - r, y, r * 2 + 1)
      if (i > 6 * s) box('#2a1418', apex - r + 4 * s, y, 2 * r - 7 * s)
    }
    box('#7a3b2a', fx - 8 * s, fy - 1, 16 * s, 2 * s)
    box('#3f1d1c', fx - 6 * s, fy + 2 * s - 1, 12 * s, s)
    // A log to sit on
    box('#54291f', fx - 34 * s, fy - 3, 17 * s, 5 * s)
    box('#8c4d31', fx - 34 * s, fy - 3, 17 * s, s)
    for (let i = 0; i < 40; i++) box('#803620', fx + (rand() - 0.5) * 70 * s, fy + 4 + rand() * 12 * s, 3)
  }
}
