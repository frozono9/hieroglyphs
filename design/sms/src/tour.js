// The first visit is guided over the real game. The screen goes dark except for one control,
// and a few words say what it does. Each step waits for its control to be there and still.
// A step: at (what is lit) · say · tap (it has to be tapped) · until (it ends on its own) ·
// leaves (another screen comes next) · then · wait · edge (it is a sheet) · drag · clear (what
// the words must not cover)
const rest = 8
let phone = null, root = null, lit = null, say = null, skip = null, hand = null
let steps = [], at = 0, since = 0, still = 0, last = '', shown = false, finish = null, frame = 0, words = {}

export const touring = () => !!root
export const tourStep = () => root ? steps[at] : null

const find = query => [...phone.querySelectorAll('.page:not(.ghost) ' + query)].find(el => el.getClientRects().length && !el.closest('.moving'))
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const make = (tag, name) => Object.assign(document.createElement(tag), { className: name })

/** done(skipped) is called at the end, however it comes. */
export function startTour(host, list, texts, done) {
  stopTour()
  if (!list.length) return
  phone = host; steps = list; words = texts; finish = done
  root = make('div', 'tour')
  lit = make('div', 'tourLight')
  say = make('div', 'tourSay')
  say.setAttribute('role', 'status')
  skip = make('button', 'tourSkip')
  skip.type = 'button'
  skip.onclick = () => end(true)
  root.append(lit, say, skip)
  document.body.append(root)
  open(0)
  frame = requestAnimationFrame(follow)
}
/** Something more urgent has come up. Nothing is recorded, so it can start again. */
export function stopTour() {
  cancelAnimationFrame(frame)
  root?.remove()
  root = finish = hand = null
}
function end(skipped = false) {
  const done = finish, old = root
  stopTour()
  if (old && !calm.matches) {
    old.classList.remove('on')
    old.inert = true
    document.body.append(old)
    setTimeout(() => old.remove(), 240)
  }
  done?.(skipped)
}
export const skipTour = () => { if (root) end(true) }

function open(i) {
  // On a screen that stays, the light goes on until it knows where to move.
  if (steps[at]?.leaves || !i) root.classList.remove('on')
  at = i; since = performance.now(); still = 0; last = ''; shown = false
  say.classList.remove('on')
}
function next() {
  if (!root) return
  if (at + 1 >= steps.length) return end()
  open(at + 1)
}
function present(step) {
  shown = true
  say.innerHTML = `<p>${step.say}</p>`
  const button = !step.tap && !step.drag
  if (button) {
    const go = make('button', 'tourNext')
    go.type = 'button'
    go.textContent = at + 1 < steps.length && !step.then ? words.next : words.done
    go.onclick = () => { const { then } = step; next(); then?.() }
    say.append(go)
  }
  // A couple of words need no counting, and the last button is already a way out.
  skip.textContent = words.skip + (steps.length > 4 ? ` · ${at + 1} de ${steps.length}` : '')
  skip.hidden = button && steps.length <= 4
  hand?.remove()
  hand = null
  if (step.drag) {
    hand = make('div', 'tourHand')
    hand.textContent = '👆🏻'
    root.append(hand)
  }
  if (root.classList.contains('on')) {
    lit.classList.add('gliding')
    setTimeout(() => lit?.classList.remove('gliding'), 300)
  }
  root.classList.add('on')
  requestAnimationFrame(() => { if (shown) say?.classList.add('on') })
}
function follow() {
  if (!root) return
  frame = requestAnimationFrame(follow)
  const step = steps[at]
  if (shown && step.until?.()) return next()
  const target = find(step.at)
  // What cannot be used any more needs no explaining.
  if (target?.disabled) return next()
  const zone = phone.getBoundingClientRect(), box = target?.getBoundingClientRect()
  if (!box || box.top >= zone.bottom || box.bottom <= zone.top) { still = 0; return }
  const now = [box.left, box.top, box.width, box.height, zone.height].map(Math.round).join()
  still = now === last ? still + 1 : 0
  last = now
  if (!shown) {
    if (still < rest || performance.now() - since < (step.wait ?? 120)) return
    present(step)
  }
  let { left, top, right, bottom } = box
  // A sheet is seen only down to the edge of the next one.
  const over = step.edge && target.nextElementSibling?.getBoundingClientRect()
  if (over && over.top > top && over.left < right && over.right > left) bottom = Math.min(bottom, over.top)
  const air = step.edge ? 0 : 7
  left = Math.max(zone.left + 4, left - air); right = Math.min(zone.right - 4, right + air)
  top = Math.max(zone.top + 4, top - air); bottom = Math.min(zone.bottom - 4, bottom + air)
  Object.assign(lit.style, { left: left + 'px', top: top + 'px', width: right - left + 'px', height: bottom - top + 'px' })
  // The words go under the light or over it, and never on a hint that has just been given.
  const high = say.offsetHeight, roof = skip.getBoundingClientRect().bottom + 8, floor = zone.bottom - 14
  const note = !step.edge && [...phone.querySelectorAll('.page:not(.ghost) .hintNote')].at(-1)?.getBoundingClientRect()
  const keep = step.clear && find(step.clear)?.getBoundingClientRect()
  const wall = Math.min(top, note && note.bottom <= bottom ? note.top : top, keep ? keep.top : top)
  const spots = [bottom + 14, wall - high - 14, top - high - 14]
  const spot = spots.find(y => y >= roof && y + high <= floor)
  say.style.top = (step.drag ? Math.max(roof, top - high - 14) : spot ?? Math.max(roof, Math.min(floor - high, top - high - 14))) + 'px'
  if (hand) Object.assign(hand.style, { left: (left + right) / 2 + 'px', top: (top + bottom) / 2 + 'px' })
}

// Its own buttons never take the focus: the keyboard stays as it was.
for (const type of ['pointerdown', 'mousedown']) window.addEventListener(type, e => { if (root?.contains(e.target)) e.preventDefault() })
// Only what is lit answers.
const quiet = e => { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault() }
for (const type of ['pointerdown', 'mousedown', 'touchstart', 'touchmove', 'click', 'wheel']) window.addEventListener(type, e => {
  if (!root || root.contains(e.target)) return
  const step = steps[at], inside = shown && find(step.at)?.contains(e.target)
  // The home screen can be dragged, and whoever would rather go on playing just does.
  if (step.drag && shown) { if (type === 'click') inside ? end(true) : quiet(e); return }
  if (!inside || !step.tap) return quiet(e)
  // A finger that slides on the lit control must not take the screen with it.
  if (type === 'touchstart' || type === 'touchmove') return type === 'touchmove' ? quiet(e) : e.stopImmediatePropagation()
  if (type === 'click') setTimeout(next)
}, { capture: true, passive: false })
