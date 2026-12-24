// The sheets move like paper. The one that is touched rises and becomes the next screen while
// the ones in front of it fall away, and going back is the same thing the other way round.
const EASE = 'cubic-bezier(.32,.72,0,1)', FALL = 'cubic-bezier(.5,0,.8,.4)'
export const SHEET_TIME = 460
const PILE = '.peekSheet,.front,.roomSheet,.levelTile,.challenge'

export const sheetOf = el => el.closest('.page:not(.ghost)')?.contains(el) ? el.closest(PILE) : null
// How to find the same sheet again after the list has been drawn anew.
export const sheetName = el => el.matches('.front') ? '.front' : `[data-do="${el.dataset.do}"]:is(${PILE})`

let stop = null
/** Whatever is still moving jumps to its place. */
export const settle = () => { stop?.(); stop = null }

function begin() {
  settle()
  const moves = [], undo = []
  const end = () => { clearTimeout(timer); moves.forEach(m => m.cancel()); undo.forEach(f => f()) }
  const timer = setTimeout(() => { if (stop === end) settle() }, 1500)
  stop = end
  return {
    undo,
    run(el, frames, options) {
      const move = el.animate(frames, { duration: SHEET_TIME, easing: EASE, fill: 'both', ...options })
      moves.push(move)
      return move
    },
    finishAfter: () => Promise.all(moves.map(m => m.finished)).then(() => { if (stop === end) settle() }, () => {}),
  }
}
const lifeless = el => {
  const copy = el.cloneNode(true)
  copy.inert = true
  copy.setAttribute('aria-hidden', 'true')
  for (const n of [copy, ...copy.querySelectorAll('[data-do]')]) n.removeAttribute('data-do')
  return copy
}
// Where the drawing itself is, without the empty room around it.
const inkOf = el => { const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect() }

/**
 * list: the screen with the pile. detail: the screen its sheet turns into. One of the two is
 * the real page and the other a lifeless copy that is about to leave.
 */
export function moveSheet({ phone, list, detail, sheet, opening }) {
  const { run, undo, finishAfter } = begin()
  const zone = phone.getBoundingClientRect(), H = zone.height
  const at = el => { const r = el.getBoundingClientRect(); return { x: r.left - zone.left, y: r.top - zone.top, w: r.width, h: r.height } }
  const from = at(sheet), tone = getComputedStyle(sheet).backgroundColor
  const inView = el => { const r = at(el); return r.y < H && r.y + r.h > 0 }
  // The same path both ways: only the direction and the rhythm change.
  const path = (el, away, here, options) => run(el, opening ? [away, here] : [here, away], options)
  const style = (el, name, value) => { const old = el.style[name]; el.style[name] = value; undo.push(() => { el.style[name] = old }) }
  const appear = els => els.forEach(el => path(el, { opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' },
    opening ? { delay: 130, duration: 280 } : { duration: 120 }))

  // The sheets in front of the one that moves, on a layer above everything.
  const front = [...sheet.parentNode.children].slice([...sheet.parentNode.children].indexOf(sheet) + 1).filter(inView)
  const spots = front.map(at)
  const layer = document.createElement('div')
  layer.className = list.className.replace(/\b(in|out)-\w+/g, '') + ' ghost falling'
  const loose = (el, { x, y, w, h }, longer = 0) => {
    const copy = lifeless(el), px = { left: x, top: y, width: w, height: h + longer, paddingBottom: parseFloat(getComputedStyle(el).paddingBottom) + longer }
    for (const side in px) copy.style[side] = px[side] + 'px'
    Object.assign(copy.style, { position: 'absolute', margin: 0, visibility: 'visible' })
    return copy
  }
  layer.append(...front.map((el, i) => loose(el, spots[i])))
  phone.append(layer)
  undo.push(() => layer.remove())
  ;[...layer.children].forEach((el, i) => run(el, opening ? [{ transform: 'none' }, { transform: `translateY(${H - spots[i].y}px)` }] : [{ transform: `translateY(${H - spots[i].y}px)` }, { transform: 'none' }],
    opening ? { duration: 300, easing: FALL } : { delay: 40, duration: SHEET_TIME - 40 }))
  const wide = from.w >= zone.width - 2
  const pile = [...detail.querySelectorAll(PILE)]
  // Half a screen wide, a sheet cannot turn into a whole list: the list comes up over it.
  const plain = pile.length && !wide
  for (const el of plain ? front : [sheet, ...front]) style(el, 'visibility', 'hidden')
  style(detail, 'zIndex', 2)

  // What the sheet said fades out, or back in, on the piece that takes its place.
  const words = (host, x, y) => {
    const skin = loose(sheet, { ...from, x, y })
    Object.assign(skin.style, { zIndex: 2, background: 'none', boxShadow: 'none' })
    host.append(skin)
    undo.push(() => skin.remove())
    path(skin, { opacity: 1 }, { opacity: 0 }, opening ? { duration: 140, easing: 'linear' } : { delay: SHEET_TIME - 190, duration: 190, easing: 'linear' })
    return skin
  }

  if (!pile.length) {
    // A puzzle: its page is the sheet itself.
    const hero = detail.querySelector('.rebus.hero'), drawing = sheet.querySelector('.rebus')
    const flies = hero && drawing && hero.textContent === drawing.textContent
    const a = flies && inkOf(drawing), b = flies && inkOf(hero), own = flies && at(hero)
    style(detail, 'overflow', 'hidden')
    path(detail, wide ? { transform: `translateY(${from.y}px)`, borderRadius: 'var(--round) var(--round) 0 0' }
      : { clipPath: `inset(${from.y}px ${zone.width - from.x - from.w}px ${Math.max(0, H - from.y - from.h)}px ${from.x}px round var(--round))` },
    wide ? { transform: 'none', borderRadius: '0px' } : { clipPath: 'inset(0px 0px 0px 0px round 0px)' })
    const paper = getComputedStyle(detail).backgroundColor
    if (paper !== tone) path(detail, { backgroundColor: tone }, { backgroundColor: paper }, { easing: 'linear' })
    const skin = words(detail, from.x, wide ? 0 : from.y)
    appear([...detail.querySelectorAll('.bar,.clue,.board,.foot,.result')])
    if (flies) {
      const size = a.width / b.width
      const x = a.left + a.width / 2 - b.left - b.width / 2, y = a.top + a.height / 2 - b.top - b.height / 2 - (wide ? from.y : 0)
      // A copy flies: the original would be cut at the edge of the area that scrolls.
      skin.querySelector('.rebus').style.visibility = 'hidden'
      const bird = loose(hero, own)
      Object.assign(bird.style, { zIndex: 3, maxHeight: 'none', transformOrigin: `${b.left - zone.left + b.width / 2 - own.x}px ${b.top - zone.top + b.height / 2 - own.y}px` })
      detail.append(bird)
      undo.push(() => bird.remove())
      style(hero, 'visibility', 'hidden')
      path(bird, { transform: `translate(${x}px,${y}px) scale(${size})` }, { transform: 'none' })
    } else if (hero) appear([hero])
  } else {
    // A list: the sheet becomes its first one and the rest come up behind it.
    // Copies move in their place, long enough to leave no gap under any of them.
    const seen = pile.filter(inView), places = seen.map(at)
    const moving = document.createElement('div')
    moving.className = seen[0].parentNode.className + ' moving'
    moving.append(...seen.map((el, i) => loose(el, places[i], H)))
    detail.append(moving)
    undo.push(() => moving.remove())
    seen.forEach(el => style(el, 'visibility', 'hidden'))
    path(detail, { backgroundColor: 'rgba(255,255,255,0)' }, { backgroundColor: 'rgb(255,255,255)' }, opening ? { duration: 200 } : { duration: 260 })
    appear([...detail.querySelectorAll('.bar,.scroll>:not(.pile,.stack,.levelList)')])
    ;[...moving.children].forEach((el, i) => {
      if (i || plain) return path(el, { transform: `translateY(${H - places[i].y}px)` }, { transform: 'none' }, opening ? { delay: 25 * Math.min(i, 6) } : { duration: 300, easing: FALL })
      path(el, { transform: `translateY(${from.y - places[0].y}px)`, backgroundColor: tone }, { transform: 'none', backgroundColor: getComputedStyle(el).backgroundColor })
      appear([...el.children])
      words(el, 0, 0)
    })
  }
  finishAfter()
}

/** The puzzle of the day is over: its sheet slides up and out of the home screen. */
export function sendAway(page, html) {
  const pile = page.querySelector('.pile'), next = pile?.firstElementChild
  // Side by side there is no pile to climb out of.
  if (!next || page.clientWidth > page.clientHeight * 1.25) return
  const { run, undo, finishAfter } = begin()
  const holder = document.createElement('template')
  holder.innerHTML = html
  const leaving = lifeless(holder.content.firstElementChild)
  pile.style.position = 'relative'
  Object.assign(leaving.style, { position: 'absolute', top: 0, left: 0, right: 0 })
  pile.prepend(leaving)
  undo.push(() => { leaving.remove(); pile.style.position = '' })
  const rise = leaving.offsetHeight - parseFloat(getComputedStyle(leaving).borderTopLeftRadius)
  const options = { delay: 380, duration: 520 }
  run(leaving, [{ transform: 'none' }, { transform: `translateY(${-rise - 40}px)` }], options)
  for (const el of [...pile.children].slice(1)) run(el, [{ transform: `translateY(${rise}px)` }, { transform: 'none' }], options)
  finishAfter()
}

/** Opening the app: the two boxes of its icon on white, and then the pile comes up. */
export function comeUp(phone, page, cover) {
  const { run, undo, finishAfter } = begin()
  if (cover) {
    const holder = document.createElement('div')
    holder.className = 'launch'
    holder.innerHTML = cover
    page.prepend(holder)
    undo.push(() => holder.remove())
  }
  const wait = cover ? 260 : 0
  run(page.querySelector('.bar'), [{ opacity: 0 }, { opacity: 1 }], { delay: wait + 240, duration: 200, easing: 'linear' })
  ;[...page.querySelectorAll('.pile>*')].forEach((el, i, all) => {
    // The one behind is longer than it looks, so no gap opens under it on the way.
    if (all[i + 1]) {
      const tone = getComputedStyle(el).backgroundColor
      el.style.boxShadow = [60, 120, 180].map(y => `0 ${y}px ${tone}`).join()
      undo.push(() => { el.style.boxShadow = '' })
    }
    run(el, [{ transform: `translateY(${phone.clientHeight}px)` }, { transform: 'none' }], { delay: wait + i * 60, duration: 500 })
  })
  finishAfter()
}
