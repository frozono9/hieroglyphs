import { registerPlugin } from '@capacitor/core'
import { isNativeApp } from './native'

const AdFree = registerPlugin('AdFree')
let owned = false, price = ''

export const isAdFree = () => owned
export const adFreePrice = () => price

let tell = () => {}
function learn(now) {
  if (now === owned) return
  owned = now
  tell()
}
const within = (promise, ms) => Promise.race([promise, new Promise((_, fail) => setTimeout(fail, ms, Error('timeout')))])

// The App Store remembers the purchase, also without a connection. The game does
// not wait long for it, but a late answer still counts.
export async function checkAdFree() {
  if (!isNativeApp()) return
  const answer = AdFree.status().then(now => learn(now.owned))
  try { await within(answer, 4000) } catch {}
}
export function onAdFreeChange(listener) {
  tell = listener
  AdFree.addListener('change', now => learn(now.owned))
}
export async function loadAdFreePrice() {
  if (!isNativeApp() || price) return
  try { price = (await within(AdFree.price(), 15e3)).price } catch {}
}
// 'owned', 'pending' (someone has to approve it), 'cancelled' or 'failed'.
export async function buyAdFree() {
  try {
    const { result } = await AdFree.buy()
    if (result === 'owned') owned = true
    return result
  } catch { return 'failed' }
}
// 'owned', 'none', 'cancelled' or 'failed'.
export async function restoreAdFree() {
  try {
    // Long enough to type the password of the Apple account.
    const answer = await within(AdFree.restore(), 90e3)
    owned = answer.owned
    return owned ? 'owned' : answer.cancelled ? 'cancelled' : 'none'
  } catch { return 'failed' }
}
