import { drawValley, animateSky } from './landscape.js'
import { setupTrail } from './trail.js'
import { setupActivity } from './activity.js'

const $ = (selector) => document.querySelector(selector)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const theme = $('#theme')
const modal = $('dialog')
const command = $('#command')
const log = $('.log')
const announce = $('[role=status]')
const clock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Toronto',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZoneName: 'short',
})
let seed = 802
let dark = false
let stopSky
let lastSize
const trail = setupTrail($('.journey'))

function tick() {
  const now = new Date()
  $('#time').dateTime = now.toISOString()
  $('#time').textContent = clock.format(now)
}
tick()
setInterval(tick, 1000)

function render() {
  stopSky?.()
  const grid = drawValley($('#valley'), seed, dark)
  document.documentElement.style.setProperty('--ground', grid.ground)
  for (const [property, fraction] of Object.entries(grid.traveler)) {
    $('#traveler').style[property] = fraction * 100 + '%'
  }
  trail.render(seed, dark)
  stopSky = animateSky($('#motion'), grid, dark, reduced.matches)
}
function setTheme(value) {
  dark = value
  document.documentElement.classList.toggle('dark', dark)
  theme.title = dark ? 'Switch to day' : 'Switch to night'
  theme.setAttribute('aria-label', theme.title)
  $('meta[name=theme-color]').content = dark ? '#0c1023' : '#faf8f1'
  render()
}

function landscape(next) {
  // Advance through the palettes with each random roll.
  if (next === undefined) next = Math.floor(Math.random() * 166666) * 6 + ((seed + 1) % 6)
  seed = next
  render()
  announce.textContent = 'New landscape, seed ' + seed
}
try {
  dark = localStorage.getItem('sky') === 'night'
} catch {}
setTheme(dark)
function toggleTheme() {
  setTheme(!dark)
  try {
    localStorage.setItem('sky', dark ? 'night' : 'day')
  } catch {}
}
theme.onclick = toggleTheme
$('#regenerate').onclick = () => landscape()
reduced.onchange = render
const scene = $('.scene')
lastSize = scene.clientWidth + 'x' + scene.clientHeight
new ResizeObserver(() => {
  const size = scene.clientWidth + 'x' + scene.clientHeight
  if (size !== lastSize) {
    lastSize = size
    render()
  }
}).observe(scene)

setupActivity()
const apple = /Mac|iPhone|iPad/.test(navigator.platform)
if (!apple) $('#open-terminal kbd').textContent = 'Ctrl K'

// Stamp the Waterloo crest onto the portrait each time it scrolls into view.
const photo = $('.photo')
photo.classList.add('unstamped')
new IntersectionObserver(
  ([entry]) => {
    if (entry.intersectionRatio >= 0.85) photo.classList.replace('unstamped', 'stamped')
    else if (!entry.isIntersecting) photo.classList.replace('stamped', 'unstamped')
  },
  { threshold: [0, 0.85] },
).observe(photo)

// Browsers without a mail app ignore mailto links, so copy the address too.
document.addEventListener('click', async (e) => {
  const link = e.target.closest?.('a[href^="mailto:"]')
  if (!link || 'copied' in link.dataset) return
  try {
    await navigator.clipboard.writeText(link.href.slice('mailto:'.length))
  } catch {
    return
  }
  const icon = link.querySelector('svg')
  const label = link.textContent
  link.dataset.copied = ''
  if (!icon) link.textContent = 'Email copied'
  announce.textContent = 'Email address copied'
  setTimeout(() => {
    delete link.dataset.copied
    if (!icon) link.textContent = label
  }, 2000)
})

function visit(id) {
  modal.close()
  const section = document.getElementById(id)
  section.scrollIntoView()
  if (id !== 'top') section.querySelector('h2, h3').focus({ preventScroll: true })
}
function openTerminal() {
  modal.showModal()
  command.focus()
}
$('#open-terminal').onclick = openTerminal
$('#close').onclick = () => modal.close()
modal.onclick = (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      modal.close()
  }
}

document.addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.isComposing) return
  const key = e.key.toLowerCase()
  if (e.ctrlKey || e.metaKey) {
    if (key === 'k') {
      e.preventDefault()
      if (modal.open) modal.close()
      else openTerminal()
    }
    return
  }
  if (!modal.open && key === 'r' && $('#top').getBoundingClientRect().bottom > 0) landscape()
})

// The prompt is a small allowlist of local commands. It never runs shell code.
const history = []
let position = 0
function output(line, style = '') {
  const item = document.createElement('div')
  item.className = style
  item.textContent = line
  log.append(item)
  while (log.children.length > 80) log.firstChild.remove()
  log.scrollTop = log.scrollHeight
}
const help =
  'whoami       about me\nsanofi       Sanofi experience\ntoyota       Toyota experience\ncodeify      teaching Python\nquests       dance, Codeify and Hackify\nactivity     GitHub calendar\nskills       technical toolkit\nexperience   work & education\ncontact      email & socials\nlinkedin     professional profile\nseed         current landscape number\nroll [n]     draw a random valley or use seed n\ntheme        switch day / night\ngithub       GitHub profile\ntime         local time in Waterloo\nclear        clear the terminal\nexit         close the terminal'
output('Welcome to OP’s terminal.')
output('Type a command or choose one below.', 'hint')
const suggestions = document.createElement('div')
suggestions.className = 'suggestions'
for (const name of ['help', 'whoami', 'experience', 'quests', 'activity', 'contact', 'github', 'roll']) {
  const button = document.createElement('button')
  button.textContent = name
  button.onclick = () => {
    command.value = name
    command.focus()
    $('form').requestSubmit()
  }
  suggestions.append(button)
}
log.append(suggestions)
function picture(src, [width, height], alt, href) {
  const frame = document.createElement(href ? 'a' : 'div')
  frame.className = 'picture'
  if (href) {
    frame.href = href
    frame.target = '_blank'
    frame.rel = 'noopener'
    frame.title = 'Open the LinkedIn post'
  }
  const photo = new Image(width * 2, height * 2)
  photo.alt = alt
  photo.onload = () => (log.scrollTop = log.scrollHeight)
  photo.src = src
  frame.append(photo)
  log.append(frame)
}
const commands = {
  help: () => output(help),
  whoami: () =>
    output(
      'Opkirat Thukral (OP)\nApplied Mathematics at the University of Waterloo\nMajor in Scientific Machine Learning',
    ),
  sanofi: () => visit('sanofi'),
  toyota: () => visit('toyota'),
  codeify: () => visit('side-quests'),
  quests: () => visit('side-quests'),
  activity: () => visit('activity'),
  skills: () =>
    output(
      'Languages  Python, SQL, DAX, JavaScript, HTML/CSS, Swift\nData       dbt, Snowflake, Airflow, SQL Server, Pandas\nVision     OpenCV, YOLO, NumPy\nAnalytics  Power BI, Power Query, Excel, SAP BusinessObjects\nCloud      AWS Lambda, Microsoft Graph, Power Automate',
    ),
  experience: () => {
    const roles = [...document.querySelectorAll('.job')].map(
      (job) => job.querySelector('h3 img').alt + ' — ' + job.querySelector('.dates').textContent,
    )
    output(
      [...roles, 'University of Waterloo — Applied Mathematics, Scientific Machine Learning'].join('\n'),
    )
    output('Try “sanofi” or “toyota” to explore a role.', 'hint')
  },
  contact: () => {
    const group = document.createElement('div')
    group.className = 'contact'
    for (const source of document.querySelectorAll('nav .out, .intro .socials a')) {
      const link = source.cloneNode(false)
      link.removeAttribute('id')
      link.className = 'out'
      link.textContent = source.getAttribute('aria-label') || source.textContent.trim()
      group.append(link)
    }
    log.append(group)
    log.scrollTop = log.scrollHeight
  },
  github: () => {
    const link = $('#github').cloneNode(false)
    link.removeAttribute('id')
    link.className = 'out'
    link.textContent = 'github.com/opkirat ↗'
    log.append(link)
    log.scrollTop = log.scrollHeight
  },
  linkedin: () => {
    const link = $('nav .out').cloneNode(true)
    link.firstChild.textContent = 'Connect with Opkirat on LinkedIn '
    log.append(link)
    log.scrollTop = log.scrollHeight
  },
  // Not listed in help.
  pants: () =>
    picture(
      './pants.png',
      [145, 116],
      'Pixelated photo of two people in front of a TD backdrop',
      'https://www.linkedin.com/feed/update/urn:li:activity:7537195116617383937/',
    ),
  dubey: () => picture('./dubey.png', [115, 130], 'Pixelated photo of a friend in sunglasses'),
  seed: () => output('Landscape seed ' + seed),
  roll: (arg) => {
    if (arg && !/^\d{1,6}$/.test(arg)) return output('Choose a number from 0 to 999999.')
    landscape(arg ? Number(arg) : undefined)
    commands.seed()
    visit('top')
  },
  theme: () => {
    toggleTheme()
    output(dark ? 'Night mode' : 'Day mode')
  },
  time: () => output('Waterloo, ON  ' + clock.format(new Date())),
  clear: () => log.replaceChildren(),
  exit: () => modal.close(),
}
$('form').onsubmit = (e) => {
  e.preventDefault()
  const line = command.value.trim()
  command.value = ''
  if (!line) return
  history.push(line)
  position = history.length
  output('guest ~ $ ' + line, 'prompt')
  const [name, ...params] = line.toLowerCase().split(/\s+/)
  if (Object.hasOwn(commands, name)) commands[name](params.join(' '))
  else output('Unknown command. Try ‘help’.')
}
command.onkeydown = (e) => {
  if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
  e.preventDefault()
  position = Math.max(0, Math.min(history.length, position + (e.key === 'ArrowUp' ? -1 : 1)))
  command.value = history[position] ?? ''
}
