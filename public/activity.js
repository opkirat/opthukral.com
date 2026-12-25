const day = 86400000
const dateLabel = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })
const contributions = (n) => n.toLocaleString('en-US') + (n === 1 ? ' contribution' : ' contributions')

export async function setupActivity() {
  const panel = document.querySelector('#calendar')
  const grid = panel.querySelector('#days')
  const readout = panel.querySelector('#readout')
  const weeks = panel.querySelector('.weeks')
  const months = panel.querySelector('#months')
  let data
  try {
    const response = await fetch('./activity.json')
    if (!response.ok) return
    data = await response.json()
  } catch {
    return // The profile link is always available.
  }

  const { start, end, active } = data
  const entries = new Map(active.map(([date, count, level]) => [Date.parse(date), { count, level }]))
  const total = active.reduce((sum, [, count]) => sum + count, 0)
  panel.querySelector('#total').textContent = contributions(total) + ' in the past year'
  const through = 'Through ' + dateLabel.format(Date.parse(end))
  readout.textContent = through

  const first = Date.parse(start)
  const last = Date.parse(end)
  const columns = Math.ceil(((last - first) / day + 1) / 7)
  weeks.style.setProperty('--columns', columns)
  for (let time = first; time <= last; time += day) {
    const date = new Date(time)
    const week = Math.floor((time - first) / (7 * day))
    if (date.getUTCDate() === 1 && week < columns - 2) {
      const month = document.createElement('span')
      month.textContent = monthLabel.format(date)
      month.style.gridColumn = week + 1
      months.append(month)
    }
    const { count = 0, level = 0 } = entries.get(time) ?? {}
    const cell = document.createElement('button')
    cell.tabIndex = time === last ? 0 : -1
    cell.dataset.level = level
    cell.setAttribute('aria-label', dateLabel.format(date) + ' · ' + contributions(count))
    grid.append(cell)
  }

  // One Tab stop for the whole calendar. Arrows move by day or week.
  function inspect(cell) {
    readout.textContent = cell.getAttribute('aria-label')
  }
  grid.addEventListener('pointerover', (e) => {
    if (e.target.matches('button')) inspect(e.target)
  })
  grid.addEventListener('pointerleave', () => {
    if (grid.contains(document.activeElement)) inspect(document.activeElement)
    else readout.textContent = through
  })
  grid.addEventListener('click', (e) => {
    if (e.target.matches('button')) e.target.focus({ preventScroll: true })
  })
  grid.addEventListener('focusin', (e) => {
    grid.querySelector('[tabindex="0"]').tabIndex = -1
    e.target.tabIndex = 0
    inspect(e.target)
  })
  grid.addEventListener('focusout', () => {
    readout.textContent = through
  })
  grid.addEventListener('keydown', (e) => {
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[e.key]
    if (!step) return
    e.preventDefault()
    const index = Array.prototype.indexOf.call(grid.children, e.target)
    grid.children[index + step]?.focus()
  })
  panel.hidden = false
  new ResizeObserver(() => {
    weeks.scrollLeft = weeks.scrollWidth
  }).observe(weeks)
}
