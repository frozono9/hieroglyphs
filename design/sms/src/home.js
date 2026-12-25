// The home screen is a pile with one sheet open. Dragging it down brings forward the one
// behind: the level in play sinks to the lower edge and the list of levels grows, then the
// films, and then the puzzle of the day. The sheet follows the finger and always settles with one of them open.
// Lying down, a tablet shows the sheets side by side and none of this is needed.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t
// The size of the level's name down at the edge.
const SMALL = .62

let deck = null, moving = 0
// 0 is the level in play. Its own name, because a sheet can leave the pile.
let open = 'front'
const nameOf = el => el.matches('.front') ? 'front' : el.dataset.do

/** Measures the pile of this page and puts every sheet in its place. */
export function layPile(page) {
  const pile = page?.querySelector('.inbox .pile, .pile')
  const live = !page?.matches('.ghost')
  if (live) { cancelAnimationFrame(moving); deck = null }
  if (!page?.matches('.inbox') || !pile) return
  const sheets = [...pile.children]
  pile.classList.remove('deck')
  for (const el of sheets) el.removeAttribute('data-down'), el.removeAttribute('data-laid'), Object.assign(el.style, { height: '', translate: '' })
  const room = pile.clientHeight, side = getComputedStyle(pile).display === 'grid'
  if (sheets.length < 2 || side || room < 440) return
  // What each one shows of itself while it is closed behind the others.
  const edges = sheets.map((el, i) => (sheets[i + 1]?.offsetTop ?? el.offsetTop) - el.offsetTop)
  const above = sheets.map((_, i) => edges.slice(0, i).reduce((a, b) => a + b, 0))
  const last = sheets.length - 1
  const front = getComputedStyle(sheets[last]), title = sheets[last].querySelector('strong')
  const below = sheets.map((_, i) => i === last ? parseFloat(front.paddingTop) + title.offsetHeight * SMALL + 4 + parseFloat(front.paddingBottom) : 0)
  for (let i = last - 1; i > 0; i--) below[i] = below[i + 1] + edges[i]
  // place[i][s]: where sheet i starts when s sheets have gone down.
  const place = sheets.map((_, i) => sheets.map((_, s) => i > last - s ? room - below[i] : above[i]))
  const seen = (i, s) => (i === last ? room : place[i + 1][s]) - place[i][s]
  const parts = sheets.map((el, i) => {
    const most = seen(i, last - i), title = el.querySelector('strong')
    if (i === last) el.style.height = most + 'px'
    return { el, i, most, least: i === last ? below[i] : edges[i], title, more: el.querySelector('.sheetMore') }
  })
  pile.classList.add('deck')
  for (const el of sheets) el.setAttribute('data-laid', '')
  for (const part of parts) {
    if (part.i === last) continue
    const { el, title, more, most } = part, style = getComputedStyle(el)
    const free = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    const line = document.createRange()
    line.selectNodeContents(title)
    // The title grows as far as its line allows.
    part.grow = Math.min(el.matches('.today') ? 1.16 : 2, free / Math.max(1, line.getBoundingClientRect().width))
    const top = title.offsetTop + title.offsetHeight * part.grow + 6
    Object.assign(more.style, { top: top + 'px', height: Math.max(0, most - top - 8) + 'px' })
    Object.assign(part, { top, space: more.firstElementChild.offsetHeight, ink: more.firstElementChild.firstElementChild.offsetHeight })
  }
  const round = parseFloat(front.borderTopLeftRadius)
  const made = { round, page, pile, last, place, parts, room }
  const at = live ? Math.max(0, last - sheets.findIndex(el => nameOf(el) === open)) : 0
  made.at = at > last ? 0 : at
  if (live) deck = made
  paint(made, made.at)
  return made
}

function paint(d, at) {
  d.at = at
  const s = clamp(at, 0, d.last), from = Math.min(d.last - 1, Math.floor(s)), t = s - from
  const tops = d.place.map(p => mix(p[from], p[from + 1], t))
  // A little give past either end.
  const over = (at - s) * d.room * .6, give = i => over * i / d.last
  d.parts.forEach(({ el, i, most, least, title, more, grow, top, space, ink }) => {
    el.style.translate = `0 ${tops[i] + give(i)}px`
    const shown = (i === d.last ? d.room : tops[i + 1]) - tops[i], big = clamp((shown - least) / (most - least))
    if (i === d.last) {
      const k = mix(SMALL, 1, big), [head] = el.children, bars = head.querySelector('.bars'), count = head.querySelector('small')
      title.style.transform = k < 1 ? `scale(${k})` : ''
      count.style.transform = k < 1 ? `translateY(${-(1 - k) * title.offsetHeight * .8}px)` : ''
      bars.style.opacity = big < 1 ? clamp((big - .1) / .3) : ''
      el.toggleAttribute('data-down', big < .5)
      return
    }
    // As tall as what it shows, and the corner that the next one covers. Past the end they
    // spread out, and each one stretches to reach the next.
    el.style.height = shown + give(1) + d.round + 'px'
    title.style.transform = big > 0 ? `scale(${mix(1, grow, big)})` : ''
    const lit = clamp((big - .12) / .4)
    more.style.opacity = lit
    more.style.visibility = lit ? 'visible' : 'hidden'
    // The drawing stays in the middle of what can be seen under the title.
    const free = shown - top
    more.firstElementChild.style.transform = big < 1 ? `translateY(${Math.min(0, (free - space) / 2)}px) scale(${clamp((free - 14) / ink, .2, mix(.6, 1, big))})` : ''
  })
}

export const isPile = () => !!deck?.page.isConnected
/** Another day, or the app has been closed: the level in play is open again. */
export const resetPile = () => { open = 'front' }
export const frontIsDown = () => isPile() && deck.parts[deck.last].el.hasAttribute('data-down')

/** Settles with one sheet open, at the speed of the finger if there is one. */
export function openSheet(to, { still = false, done } = {}) {
  if (!isPile()) return
  const d = deck, goal = clamp(to, 0, d.last), from = d.at, start = performance.now()
  open = nameOf(d.parts[d.last - goal].el)
  cancelAnimationFrame(moving)
  if (still || Math.abs(goal - from) < .001) { paint(d, goal); return done?.() }
  const time = mix(260, 460, clamp(Math.abs(goal - from)))
  const step = now => {
    if (d !== deck || !d.page.isConnected) return
    const k = clamp((now - start) / time)
    paint(d, k < 1 ? mix(from, goal, 1 - (1 - k) ** 4) : goal)
    if (k < 1) moving = requestAnimationFrame(step)
    else done?.()
  }
  moving = requestAnimationFrame(step)
}

/** Shows, once in a while, that the pile can be dragged. */
export function hintPile() {
  if (!isPile() || deck.at) return
  const d = deck, start = performance.now()
  cancelAnimationFrame(moving)
  const step = now => {
    if (d !== deck || !d.page.isConnected) return
    const k = clamp((now - start) / 1100)
    paint(d, k < 1 ? .13 * Math.sin(Math.PI * k) ** 2 : 0)
    if (k < 1) moving = requestAnimationFrame(step)
  }
  moving = requestAnimationFrame(step)
}

/** The finger takes the pile. Returns what to do as it moves and when it lets go. */
export function holdPile() {
  if (!isPile()) return null
  cancelAnimationFrame(moving)
  const d = deck, start = d.at, base = Math.round(start)
  // The edge that travels goes exactly with the finger.
  const span = s => Math.max(80, Math.abs(d.place[d.last - s]?.[s + 1] - d.place[d.last - s]?.[s]) || d.room * .6)
  return {
    move(by) {
      let at = start, left = by
      while (left) {
        const s = clamp(left > 0 ? Math.floor(at + 1e-6) : Math.ceil(at - 1e-6) - 1, 0, d.last - 1), size = span(s)
        const edge = left > 0 ? s + 1 : s, room = (edge - at) * size
        if (Math.abs(left) <= Math.abs(room) || room * left <= 0) { at += left / size; break }
        at = edge; left -= room
        if (at <= 0 && left < 0 || at >= d.last && left > 0) { at += left / size; break }
      }
      if (at < 0) at *= .25
      if (at > d.last) at = d.last + (at - d.last) * .25
      if (d === deck) paint(d, at)
    },
    // speed, in pixels per millisecond: down is positive.
    drop(speed, still) {
      // A quarter of the way is enough to mean it.
      const gone = d.at - base, to = Math.abs(speed) > .35 ? speed > 0 ? Math.floor(d.at) + 1 : Math.ceil(d.at) - 1 : Math.abs(gone) > .25 ? base + Math.sign(gone) : base
      const goal = clamp(to, Math.max(0, base - 1), Math.min(d.last, base + 1))
      if (d === deck) openSheet(goal, { still })
      return goal !== base
    },
  }
}
export const stepPile = by => {
  if (!isPile()) return false
  const now = Math.round(deck.at), to = clamp(now + by, 0, deck.last)
  if (to === now) return false
  openSheet(to)
  return true
}
