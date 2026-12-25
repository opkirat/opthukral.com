import { drawTerrain } from './terrain.js'

// OP climbs down from the ledge and follows the trail to the campsite.
const colors = {
  k: '#14121e',
  n: '#2b2f5c',
  v: '#4c5590',
  b: '#34252c',
  s: '#d17a46',
  t: '#84442f',
  g: '#c4dbe4',
  w: '#fff0be',
  c: '#edbc78',
  r: '#ff6226',
  a: '#b03a20',
}
const turban = ['    kkkkkk', '   kvvnnnnk', '  kvvnnnnnnk', '  kvnnnnnnnk']
const front = [
  ...turban,
  '  knnnkknnnk',
  '  kkksssskkk',
  '  kskkkkkksk',
  '  kskgkkgksk',
  '   kbssssbk',
  '   kbbwwbbk',
  '    kbbbbk',
  '  kkwcbbcwkk',
  ' kwrwwccwwrck',
  ' kwrwwwwccrck',
  ' kcrwwwwccrck',
  ' kskccccccksk',
  '  kknnnnnnkk',
]
const back = [
  ...turban,
  '  knnnnnnnnk',
  '  knnnnnnnnk',
  '  kknnnnnnkk',
  '  kskknnkksk',
  '   kssssssk',
  '   kkssssk',
  '    kkkkkk',
  '  kkwkkkkwkk',
  ' kwkrrrrrrkck',
  ' kwkrrrrrrkck',
  ' kckraaaarkck',
  ' kskrraarrksk',
  '  kkaaaaaakk',
]
const side = [
  ...turban,
  '  kkkknnnnnk',
  '  ksssskknnk',
  '  kkkkkkskkk',
  '  kgkssktsk',
  '  ksssssbbk',
  '  kwwssbbbk',
  '   kbbbbbk',
  '    kwwwckkk',
  '   kwwcwckrrk',
  '   kwcwwckrrrk',
  '   kwcwwckrrak',
  '   kcswcckraak',
  '    knnnnkkkk',
]
const legs = {
  stand: ['   knnkknnk', '   knnkknnk', '   kbbkkbbk', '   kkk  kkk'],
  left: ['   knnkknnk', '   knnkkbbk', '   kbbk kk', '   kkk'],
  right: ['   knnkknnk', '   kbbkknnk', '    kk kbbk', '        kkk'],
}
const strides = {
  stand: ['    knnnnk', '    knnnnk', '    kbbbbk', '   kkkkkk'],
  left: ['    knnnnk', '   knnkknnk', '  kbbk kbbk', '  kkk   kkk'],
}
const seated = [...side.slice(0, 16), ' kknnnnnnkkkk', 'kbknnnnnnnk', 'kbkkkkkkkkk', 'kkk', '']

const flames = [
  ['     r', '   r ro', '   orro r', ' r oryo r', ' rrooyyor', ' royywyyor', '  oywwyyo', '   yyyy'],
  ['    r', '    or r', '  r oro', '  rooyr r', ' rroyyoor', ' roywyyyor', '  oyywwyo', '   yyyy'],
  ['      r', '  r  or', '   rooo', ' r royorr', ' rooyyyor', ' royywwyor', '  oywwyyo', '   yyyy'],
]
const embers = { r: '#f54a20', o: '#ff8b26', y: '#ffcb4b', w: '#fffbcc' }

function paint(canvas, rows, palette, flip = false) {
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  rows.forEach((row, y) =>
    [...row].forEach((key, x) => {
      if (!palette[key]) return
      ctx.fillStyle = palette[key]
      ctx.fillRect(flip ? canvas.width - 1 - x : x, y, 1, 1)
    }),
  )
}

export function setupTrail(page) {
  const terrain = page.querySelector('#terrain')
  const walker = page.querySelector('#walker')
  const fire = page.querySelector('#fire')
  const arrow = document.querySelector('.down')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const lanterns = ['#work-title', '#quests-title', '#activity-title'].map((heading) => {
    const element = document.createElement('i')
    element.className = 'lantern'
    element.setAttribute('aria-hidden', 'true')
    page.append(element)
    return { element, heading: page.querySelector(heading), y: 0 }
  })
  const flies = Array.from({ length: 11 }, (_, i) => {
    const element = document.createElement('i')
    element.className = 'firefly'
    element.style.cssText = `left:${(i * 37 + 9) % 97}%;top:${(i * 53 + 14) % 88}%;animation-delay:${-i * 1.7}s`
    return element
  })
  page.querySelector('#forest').append(...flies)

  let theme
  let route = []
  let size = ''
  let position = 0
  let frame = 0
  let before = 0
  let pose = ''

  // The route always heads downhill, so each scroll position has one point.
  function measure() {
    const bounds = page.getBoundingClientRect()
    const area = (selector) => {
      const box = page.querySelector(selector).getBoundingClientRect()
      return { top: box.top - bounds.top, height: box.height, left: box.left, right: box.right }
    }
    const width = page.clientWidth
    const content = area('#experience')
    const river = area('#river')
    const forest = area('#forest')
    const camp = area('.camp')
    const portrait = area('.portrait')
    const narrow = width <= 800
    const left = content.left * (narrow ? 0.46 : 0.5)
    const right = narrow ? left : width - left
    const sway = narrow ? 3 : Math.min(26, left * 0.24)
    const bridge = { x: width * (narrow ? 0.56 : 0.5) }
    const fireplace = { x: width * (narrow ? 0.53 : 0.49), y: camp.top + camp.height * 0.86 }
    const box = arrow.getBoundingClientRect()
    const stops = [[box.left + box.width / 2 || width / 2, 0]]
    const amble = (x, from, to) => {
      const count = Math.max(1, Math.round((to - from) / 240))
      for (let i = 0; i <= count; i++) {
        const offset = i === 0 || i === count ? 0 : i % 2 ? -sway : sway
        stops.push([x + offset, from + ((to - from) * i) / count])
      }
    }
    amble(left, portrait.top + 40, river.top - (narrow ? 60 : 96))
    stops.push([bridge.x, river.top + river.height * 0.12], [bridge.x, river.top + river.height * 0.84])
    amble(right, content.top + 40, forest.top)
    if (narrow) stops.push([width * 0.66, forest.top + forest.height * 0.5])
    amble(left, forest.top + forest.height, camp.top)
    stops.push([width * 0.17, camp.top + camp.height * 0.55])
    stops.push([fireplace.x - (narrow ? 42 : 66), fireplace.y])

    const path = []
    for (let i = 1; i < stops.length; i++) {
      const [x0, y0] = stops[i - 1]
      const [x1, y1] = stops[i]
      const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.5)
      for (let j = i === 1 ? 0 : 1; j <= steps; j++) {
        const t = j / steps
        const u = 1 - t
        path.push([
          x0 * (u ** 3 + 3 * u * u * t) + x1 * (3 * u * t * t + t ** 3),
          y0 + (y1 - y0) * (1.5 * t * u + t ** 3),
        ])
      }
    }
    // Average each point with its neighbors to round off the bends.
    const reach = narrow ? 18 : 42
    const smooth = (points) => {
      let x = 0
      let y = 0
      const sums = [[0, 0], ...points.map((point) => [(x += point[0]), (y += point[1])])]
      return points.map((_, i) => {
        const near = Math.min(reach, i, points.length - 1 - i)
        const [a, b] = [sums[i - near], sums[i + near + 1]]
        return [(b[0] - a[0]) / (2 * near + 1), (b[1] - a[1]) / (2 * near + 1)]
      })
    }
    route = smooth(smooth(path))
    let length = 0
    route.forEach((point, i) => {
      if (i) length += Math.hypot(point[0] - route[i - 1][0], point[1] - route[i - 1][1])
      point.push(length)
    })
    for (const [i, lantern] of lanterns.entries()) {
      const box = lantern.heading.getBoundingClientRect()
      lantern.y = box.top - bounds.top + box.height / 2
      const x = route[find(1, lantern.y)][0]
      const outside = i === 0 ? 34 : -34
      lantern.element.style.transform = `translate(${Math.round(x + outside)}px, ${Math.round(lantern.y)}px)`
    }
    fire.style.left = fireplace.x + 'px'
    fire.style.top = fireplace.y - camp.top + 'px'
    return {
      width,
      height: page.offsetHeight,
      left: content.left,
      right: content.right,
      route,
      river,
      forest,
      camp,
      talk: area('#talk'),
      bridge,
      fire: fireplace,
    }
  }

  // First route index at or past a value: 1 is the y coordinate, 2 the distance.
  function find(key, value) {
    let low = 0
    let high = route.length - 1
    while (low < high) {
      const middle = (low + high) >> 1
      if (route[middle][key] < value) low = middle + 1
      else high = middle
    }
    return low
  }

  function target() {
    const last = route.at(-1)
    if (reduced.matches) return last[2]
    const top = page.offsetTop
    const max = document.documentElement.scrollHeight - innerHeight
    const eye = innerHeight * 0.56
    // Drift from the middle of the screen to the fire over the last stretch.
    const settle = Math.max(0, Math.min(1, 1 - (max - scrollY - 4) / (innerHeight * 0.6)))
    const y = scrollY + eye + (last[1] + top - max - eye) * settle - top
    return route[find(1, y)][2]
  }

  function show(moving, direction) {
    const index = find(2, position)
    const [x, y] = route[index]
    const last = route.at(-1)
    let rows = [...front, ...legs.stand]
    let flip = false
    let name = 'front'
    if (last[2] - position < 3) {
      rows = seated
      flip = true
      name = 'seated'
    } else if (moving) {
      const next = route[Math.min(route.length - 1, index + 5)]
      const start = route[Math.max(0, index - 5)]
      const dx = (next[0] - start[0]) * direction
      const dy = (next[1] - start[1]) * direction
      const step = Math.floor(position / 15) % 4
      if (Math.abs(dx) > Math.abs(dy) * 0.8) {
        rows = [...side, ...(step % 2 ? strides.left : strides.stand)]
        flip = dx > 0
        name = 'side' + (step % 2) + flip
      } else {
        const gait = ['stand', 'left', 'stand', 'right'][step]
        rows = [...(dy > 0 ? front : back), ...legs[gait]]
        name = (dy > 0 ? 'front' : 'back') + gait
      }
    }
    if (name !== pose) paint(walker, rows, colors, flip)
    pose = name
    walker.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -94%)`
    walker.style.opacity = position < 6 ? 0 : 1
    for (const lantern of lanterns) lantern.element.classList.toggle('lit', y > lantern.y - 60)
  }

  function walk(now) {
    const elapsed = Math.max(0, Math.min(50, now - before))
    before = now
    let gap = target() - position
    // After a long jump, pick up the trail just off screen.
    const far = innerHeight * 1.3
    if (Math.abs(gap) > far) {
      position += gap - Math.sign(gap) * far
      gap = Math.sign(gap) * far
    }
    if (Math.abs(gap) < 1) {
      position += gap
      frame = 0
      show(false, 1)
      return
    }
    const pace = Math.max(0.11, Math.min(2.1, Math.abs(gap) * 0.007)) * elapsed
    position += Math.sign(gap) * Math.min(Math.abs(gap), pace)
    show(true, Math.sign(gap))
    frame = requestAnimationFrame(walk)
  }
  function wake() {
    if (frame || !route.length) return
    before = performance.now()
    frame = requestAnimationFrame(walk)
  }

  function draw() {
    if (!theme) return
    const map = measure()
    size = map.width + 'x' + map.height
    drawTerrain(terrain, map, ...theme)
    if (reduced.matches) position = target()
    position = Math.min(position, route.at(-1)[2])
    show(false, 1)
    wake()
  }
  let pending = 0
  new ResizeObserver(() => {
    if (size === page.clientWidth + 'x' + page.offsetHeight || pending) return
    pending = requestAnimationFrame(() => {
      pending = 0
      draw()
    })
  }).observe(page)

  window.addEventListener('scroll', wake, { passive: true })
  reduced.addEventListener('change', draw)

  let flame = 0
  let visible = false
  paint(fire, [...Array(8).fill(''), ...flames[0]], embers)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
  }).observe(fire)
  setInterval(() => {
    if (!visible || document.hidden || reduced.matches) return
    flame = (flame + 1) % flames.length
    paint(fire, [...Array(8).fill(''), ...flames[flame]], embers)
  }, 170)

  return {
    render(seed, dark) {
      theme = [seed, dark]
      draw()
    },
  }
}
