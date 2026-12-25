// The sheets move like paper. The one that is touched rises and becomes the next screen while
// the ones in front of it fall away, and going back is the same thing the other way round.
const EASE = 'cubic-bezier(.32,.72,0,1)'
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

/** Where the question, the drawing and the boxes of a puzzle are, before the screen changes size. */
export const placesOf = page => new Map(['.puzzle .clue', '.rebus.hero', '.foot'].map(name => {
  const el = page?.querySelector(name)
  if (!el) return [name, null]
  const { left, top } = el.getBoundingClientRect(), ink = inkOf(el)
  return [name, { left, top, ink, size: parseFloat(getComputedStyle(el).fontSize) }]
}))
/** What has to be done to each of them, now, to see it where it was. */
export function backTo(page, places) {
  const steps = []
  for (const [name, was] of places || []) {
    const el = page.querySelector(name)
    if (!el || !was) continue
    const now = el.getBoundingClientRect()
    let to, origin = '0 0'
    if (name === '.rebus.hero') {
      // The drawing sits in the middle of its room, so its own middle is what has to match.
      const ink = inkOf(el), size = was.ink.width / ink.width || 1
      origin = `${ink.left + ink.width / 2 - now.left}px ${ink.top + ink.height / 2 - now.top}px`
      to = `translate(${was.ink.left + was.ink.width / 2 - ink.left - ink.width / 2}px,${was.ink.top + was.ink.height / 2 - ink.top - ink.height / 2}px) scale(${size})`
    } else to = `translate(${was.left - now.left}px,${was.top - now.top}px) scale(${name === '.foot' ? 1 : was.size / parseFloat(getComputedStyle(el).fontSize)})`
    steps.push({ el, name, to, origin })
  }
  return steps
}

/**
 * list: the screen with the pile. detail: the screen its sheet turns into. One of the two is
 * the real page and the other a lifeless copy that is about to leave: gone() takes it away.
 * Everything moves on the same curve. That is what keeps a sheet from uncovering a gap, and
 * the drawing from sinking behind the sheets that fall.
 */
export function moveSheet({ phone, list, detail, sheet, opening, gone, was, extra = 0 }) {
  const { run, undo, finishAfter } = begin()
  // In the same instant the movement ends. A moment later, the old screen would flash.
  undo.push(gone)
  // The page may be as short as the keyboard will leave it: extra is the rest of the screen.
  const zone = phone.getBoundingClientRect(), H = zone.height + extra
  const at = el => { const r = el.getBoundingClientRect(); return { x: r.left - zone.left, y: r.top - zone.top, w: r.width, h: r.height } }
  const from = at(sheet), tone = getComputedStyle(sheet).backgroundColor
  const inView = el => { const r = at(el); return r.y < H && r.y + r.h > 0 }
  // The same path both ways: only the direction changes.
  const path = (el, away, here, options) => run(el, opening ? [away, here] : [here, away], options)
  const slide = (el, y) => path(el, { transform: `translateY(${y}px)` }, { transform: 'none' })
  const style = (el, name, value) => { const old = el.style[name]; el.style[name] = value; undo.push(() => { el.style[name] = old }) }
  // One text goes while the other comes, so no sheet is ever left blank.
  const appear = (els, rise = 16) => els.forEach(el => path(el, { opacity: 0, ...rise && { transform: `translateY(${rise}px)` } }, { opacity: 1, ...rise && { transform: 'none' } },
    opening ? { delay: 50, duration: 230 } : { duration: 160 }))

  // The sheets in front of the one that moves, on a layer above everything.
  const front = [...sheet.parentNode.children].slice([...sheet.parentNode.children].indexOf(sheet) + 1).filter(inView)
  const spots = front.map(at)
  const layer = document.createElement('div')
  layer.style.height = H + 'px'
  layer.style.bottom = 'auto'
  layer.className = list.className.replace(/\b(in|out)-\w+/g, '') + ' ghost falling'
  const loose = (el, { x, y, w, h }, longer = 0) => {
    const copy = lifeless(el), px = { left: x, top: y, width: w, height: h + longer, paddingBottom: parseFloat(getComputedStyle(el).paddingBottom) + longer }
    for (const side in px) copy.style[side] = px[side] + 'px'
    Object.assign(copy.style, { position: 'absolute', margin: 0, visibility: 'visible', translate: 'none' })
    return copy
  }
  // All of them go on down to the edge and beyond. If one arrives a moment late, no gap shows.
  layer.append(...front.map((el, i) => loose(el, spots[i], H)))
  phone.append(layer)
  undo.push(() => layer.remove())
  ;[...layer.children].forEach((el, i) => run(el, opening ? [{ transform: 'none' }, { transform: `translateY(${H - spots[i].y}px)` }] : [{ transform: `translateY(${H - spots[i].y}px)` }, { transform: 'none' }]))
  const wide = from.w >= zone.width - 2
  // A sheet of the home screen may have its drawing still out of sight.
  const drawn = [...sheet.querySelectorAll('.rebus')].find(el => getComputedStyle(el).visibility !== 'hidden')
  const pile = [...detail.querySelectorAll(PILE)]
  // Half a screen wide, a sheet cannot turn into a whole list: the list comes up over it.
  // The same when the list is a grid, and no sheet of it is as wide.
  const plain = pile.length && (!wide || pile[0].matches('.levelTile') && at(pile[0]).w < from.w - 2)
  for (const el of plain ? front : [sheet, ...front]) style(el, 'visibility', 'hidden')
  style(detail, 'zIndex', 2)

  // What the sheet said fades out, or back in, on the piece that takes its place.
  const words = (host, x, y) => {
    const skin = loose(sheet, { ...from, x, y })
    Object.assign(skin.style, { zIndex: 2, background: 'none', boxShadow: 'none' })
    host.append(skin)
    undo.push(() => skin.remove())
    path(skin, { opacity: 1 }, { opacity: 0 }, opening ? { duration: 130, easing: 'linear' } : { delay: 100, duration: 200, easing: 'linear' })
    return skin
  }
  // The drawing travels from the sheet to its new place. home: where its host rests, and rise:
  // how far the host itself is from there. It is a copy, because the real one would be cut at
  // the edge of the area that scrolls.
  // What it needs is measured before anything moves: the phone counts a movement from the very
  // moment it is asked for.
  const target = hero => hero && { hero, b: inkOf(hero), own: at(hero) }
  const fly = (host, skin, to, home, rise, rest = 'none') => {
    const drawing = drawn, { hero, b, own } = to || {}
    if (!hero || !drawing || hero.textContent !== drawing.textContent) return false
    const a = inkOf(drawing)
    const x = a.left + a.width / 2 - b.left - b.width / 2, y = a.top + a.height / 2 - b.top - b.height / 2 - rise
    skin.querySelector('.rebus').style.visibility = 'hidden'
    const bird = loose(hero, { ...own, x: own.x - home.x, y: own.y - home.y })
    Object.assign(bird.style, { zIndex: 3, maxHeight: 'none', transformOrigin: `${b.left - zone.left + b.width / 2 - own.x}px ${b.top - zone.top + b.height / 2 - own.y}px` })
    host.append(bird)
    undo.push(() => bird.remove())
    path(bird, { transform: `translate(${x}px,${y}px) scale(${a.width / b.width})` }, { transform: rest })
    return true
  }

  if (!pile.length) {
    // A puzzle: its page is the sheet itself.
    const hero = detail.querySelector('.rebus.hero'), aim = target(hero)
    // The keyboard has just gone and the page is taller: it all starts from where it was seen.
    const kept = opening ? [] : backTo(detail, was), stays = kept.find(k => k.el === hero)
    style(detail, 'overflow', 'hidden')
    path(detail, wide ? { transform: `translateY(${from.y}px)`, borderRadius: 'var(--round) var(--round) 0 0' }
      : { clipPath: `inset(${from.y}px ${zone.width - from.x - from.w}px ${Math.max(0, H - from.y - from.h)}px ${from.x}px round var(--round))` },
    wide ? { transform: 'none', borderRadius: '0px' } : { clipPath: 'inset(0px 0px 0px 0px round 0px)' })
    const paper = getComputedStyle(detail).backgroundColor
    if (paper !== tone) {
      path(detail, { backgroundColor: tone }, { backgroundColor: paper }, { easing: 'linear' })
      // The header and the boxes have a colour of their own, and it would stand out as a band.
      for (const el of detail.querySelectorAll('.bar,.foot')) style(el, 'background', 'none')
    }
    const still = kept.filter(k => k !== stays).map(({ el }) => el)
    const hold = ({ el, to, origin }) => {
      style(el, 'transformOrigin', origin)
      run(el, [{ opacity: 1, transform: to }, { opacity: 0, transform: to }], { duration: 160 })
    }
    kept.filter(k => k !== stays).forEach(hold)
    const skin = words(detail, from.x, wide ? 0 : from.y)
    appear([...detail.querySelectorAll('.bar,.clue,.board,.foot,.result')].filter(el => !still.some(k => k === el || k.contains(el))))
    if (fly(detail, skin, aim, { x: 0, y: 0 }, wide ? from.y : 0, stays?.to)) style(hero, 'visibility', 'hidden')
    else if (stays) hold(stays)
    else if (hero) appear([hero])
  } else {
    // A list: the sheet becomes the one that stands for it. Those behind come out from under
    // it, and those in front are uncovered by the sheets that fall, or come up from below.
    // Copies move in their place, long enough to leave no gap under any of them.
    const seen = pile.filter(inView), places = seen.map(at)
    // A sheet of another colour is none of them. It rises as it is and they cover it: two
    // colours on their way to each other only make mud.
    const under = !plain && getComputedStyle(seen[0]).backgroundColor !== tone, lead = plain || under ? -1 : 0
    const edge = plain || !front.length ? H : spots[0].y
    const moving = document.createElement('div')
    moving.className = seen[0].parentNode.className + ' moving'
    moving.append(...seen.map((el, i) => loose(el, places[i], H)))
    // Nothing goes over the title of the screen.
    const top = Math.max(0, Math.min(from.y, at(detail.querySelector('.scroll')).y))
    moving.style.clipPath = `inset(${plain ? 0 : top}px 0 0 0)`
    detail.append(moving)
    undo.push(() => moving.remove())
    seen.forEach(el => style(el, 'visibility', 'hidden'))
    path(detail, { backgroundColor: 'rgba(255,255,255,0)' }, { backgroundColor: 'rgb(255,255,255)' }, { duration: 130, easing: 'linear' })
    appear([...detail.querySelectorAll('.bar,.scroll>:not(.pile,.stack,.levelList)')], 0)
    ;[...moving.children].forEach((el, i) => {
      const y = places[i].y
      if (plain) return slide(el, H - y)
      if (i !== lead) return slide(el, Math.max(0, (i < lead ? from.y : edge) - y))
      path(el, { transform: `translateY(${from.y - y}px)`, backgroundColor: tone }, { transform: 'none', backgroundColor: getComputedStyle(el).backgroundColor })
      // The words go beside the piece and not inside it, or they would take the size of its own.
      const inside = [...el.children], cover = seen[i].querySelector('.rebus'), skin = words(moving, from.x, y)
      skin.style.zIndex = ''
      el.after(skin)
      slide(skin, from.y - y)
      if (fly(el, skin, target(cover), places[i], from.y - y)) el.querySelector('.rebus').style.visibility = 'hidden'
      appear(inside, 0)
    })
    if (under) {
      const { y } = places[0], own = loose(sheet, { ...from, y }, H)
      moving.prepend(own)
      slide(own, from.y - y)
    }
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
      el.style.boxShadow = [60, 120, 180, 240, 300, 360, 420, 480].map(y => `0 ${y}px ${tone}`).join()
      undo.push(() => { el.style.boxShadow = '' })
    }
    run(el, [{ transform: `translateY(${phone.clientHeight}px)` }, { transform: 'none' }], { delay: wait + i * 60, duration: 500 })
  })
  finishAfter()
}
