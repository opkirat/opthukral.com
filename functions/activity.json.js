// GitHub renders dates and levels on the cells and counts in separate tooltips.
export function calendar(html) {
  const counts = new Map()
  for (const [, id, count] of html.matchAll(
    /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on /gi,
  )) {
    counts.set(id, count === 'No' ? 0 : Number(count.replaceAll(',', '')))
  }
  const days = []
  for (const [cell, date] of html.matchAll(/<td\b[^>]*data-date="(\d{4}-\d\d-\d\d)"[^>]*>/g)) {
    const count = counts.get(cell.match(/\bid="([^"]+)"/)?.[1])
    const level = Number(cell.match(/data-level="([0-4])"/)?.[1])
    if (!Number.isInteger(count) || !Number.isInteger(level) || !!count !== !!level)
      throw Error('Invalid GitHub day')
    days.push([date, count, level])
  }
  days.sort(([a], [b]) => a.localeCompare(b))
  if (
    days.length < 365 ||
    days.length > 371 ||
    days.some(([date], i) => Date.parse(date) !== Date.parse(days[0][0]) + i * 86400000)
  )
    throw Error('Incomplete GitHub year')
  return {
    start: days[0][0],
    end: days.at(-1)[0],
    active: days.filter(([, count]) => count > 0),
  }
}

export async function onRequestGet({ request, waitUntil, next }) {
  const cache = caches.default
  const key = new Request(new URL('/activity.json', request.url))
  const hit = await cache.match(key)
  if (hit) return hit
  try {
    const response = await fetch('https://github.com/users/opkirat/contributions', {
      headers: { 'User-Agent': 'opthukral.me', 'Accept-Language': 'en-US' },
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) throw Error('GitHub calendar unavailable')
    const data = Response.json(calendar(await response.text()), {
      headers: { 'Cache-Control': 'public, max-age=3600' },
    })
    waitUntil(cache.put(key, data.clone()))
    return data
  } catch {
    // Serve the last bundled snapshot on a timeout or a change in GitHub's markup.
    return next()
  }
}
