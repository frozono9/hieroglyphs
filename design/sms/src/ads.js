import { registerPlugin } from '@capacitor/core'
import { isAndroid, isNativeApp, keepSave } from './native'
import { isAdFree } from './adfree'
import { count } from './usage'
import { pauseGap } from '../../../src/lib/pauses'

// AdMob units, one set per store. The app ID lives in Info.plist (iPhone) and in
// scripts/android-release.mjs (Android). Every build uses Google's test ads, which are
// safe to tap, except the ones made for a store with «--store». See docs/ANUNCIOS.md.
const unit = ({ ios, android }) => {
  const [real, test] = isAndroid() ? android : ios
  return __REAL_ADS__ ? 'ca-app-pub-5200883175618387/' + real : 'ca-app-pub-3940256099942544/' + test
}
const FORMATS = {
  reward: { ids: { ios: ['2162360257', '1712485313'], android: [__ANDROID_ADS__.reward, '5224354917'] }, prepare: 'prepareRewardVideoAd', show: 'showRewardVideoAd', closed: 'onRewardedVideoAdDismissed', failed: 'onRewardedVideoAdFailedToShow' },
  pause: { ids: { ios: ['4332218863', '4411468910'], android: [__ANDROID_ADS__.pause, '1033173712'] }, prepare: 'prepareInterstitial', show: 'showInterstitial', closed: 'interstitialAdDismissed', failed: 'interstitialAdFailedToShow' },
}

// A new player solves this many puzzles, of any kind, before the first pause can come.
export const QUIET_WINS = 10
// Never two ads almost in a row, whichever kind they are.
const REST = 60e3
let lastAd = -Infinity
const WINS_KEY = 'jeroglifics-ads-v1:wins', GAP_KEY = 'jeroglifics-ads-v1:gap'
// Google discards a loaded ad after an hour.
const SHELF_LIFE = 55 * 60e3
const PATIENCE = 8000

const AdMob = registerPlugin('AdMob')

// off: no ads for now · ask: the consent form comes first · ready: ads can be requested
let state = 'off', choices = false, checking = null, checkedAt = 0
const shelf = {}

/* ---------- Consent ---------- */
async function settle(info) {
  choices = info.privacyOptionsRequirementStatus === 'REQUIRED'
  if (info.canRequestAds) return open()
  state = info.isConsentFormAvailable && info.status === 'REQUIRED' ? 'ask' : 'off'
}
async function open() {
  if (state !== 'ready') await AdMob.initialize({ maxAdContentRating: 'General' })
  state = 'ready'
  load('reward')
  if (wins() >= gap() - 1) load('pause')
}
// Google wants this question on every launch. Nothing appears on screen here:
// the form waits until the first ad is about to be shown.
export function startAds() {
  // Whoever paid to remove the ads never even contacts Google.
  if (!isNativeApp() || isAdFree()) return Promise.resolve()
  checkedAt = Date.now()
  return checking ??= AdMob.requestConsentInfo()
    .then(settle)
    .catch(() => {})
    .finally(() => { checking = null })
}
async function askConsent() {
  try { await settle(await AdMob.showConsentForm()) } catch { state = 'off' }
}
export const hasAdChoices = () => choices && !isAdFree()
export const openAdChoices = () => AdMob.showPrivacyOptionsForm()

/* ---------- Loading and showing ---------- */
const online = () => navigator.onLine !== false
function load(kind) {
  const old = shelf[kind]
  if (old && old.ready !== false && Date.now() - old.at < SHELF_LIFE) return old.wait
  const { ids, prepare } = FORMATS[kind], adId = unit(ids)
  // npa: ads are never personalised, so the app does not track anyone.
  const slot = shelf[kind] = { at: Date.now(), ready: null }
  slot.wait = AdMob[prepare]({ adId, npa: true }).then(() => slot.ready = true, () => slot.ready = false)
  return slot.wait
}
const within = (promise, ms) => Promise.race([promise, new Promise(done => setTimeout(done, ms, false))])

// Settles once the ad has left the screen: 'seen', 'left' (closed too early) or 'failed'.
async function present(kind) {
  const { ids, show, closed, failed } = FORMATS[kind], adId = unit(ids)
  delete shelf[kind]
  let end
  const over = new Promise(done => { end = done })
  const listeners = []
  try {
    listeners.push(await AdMob.addListener(closed, () => end('seen')))
    listeners.push(await AdMob.addListener(failed, () => end('failed')))
    // A rewarded ad answers when the reward is earned, before the player closes it.
    await AdMob[show]({ adId })
    const outcome = await over
    if (outcome === 'seen') {
      lastAd = Date.now()
      count('ad_shown', { kind })
    }
    return outcome
  } catch (err) {
    if (err?.code !== 'REWARDED_AD_CANCELLED') return 'failed'
    lastAd = Date.now()
    return 'left'
  } finally {
    for (const listener of listeners) listener?.remove?.()
  }
}

/* ---------- A letter for a video ---------- */
// Without a connection or without ads to show, the letter is simply free.
export function offersVideo() {
  if (!isNativeApp() || isAdFree() || !online()) return false
  if (state === 'off') {
    // The first check is made at launch, once the store has answered.
    if (checkedAt && Date.now() - checkedAt > 60e3) startAds()
    return false
  }
  if (state === 'ready' && shelf.reward?.ready === false) {
    // This runs on every redraw. Ask Google again only now and then.
    if (Date.now() - shelf.reward.at > 30e3) load('reward')
    return false
  }
  return true
}
// 'seen', 'left' when the video was not finished, or 'none' when there was none to show.
export async function watchVideo(stillWanted) {
  if (state === 'ask') await askConsent()
  // The purchase can be approved while the panel is open.
  const ready = !isAdFree() && state === 'ready' && await within(load('reward'), PATIENCE)
  if (!stillWanted()) return 'left'
  if (!ready) return 'none'
  const end = await present('reward')
  load('reward')
  return end === 'failed' ? 'none' : end
}
export async function watchForLetter(stillWanted) {
  return await watchVideo(stillWanted) === 'left' ? 'left' : 'letter'
}

/* ---------- A pause between two puzzles ---------- */
const saved = key => Number(localStorage.getItem(key)) || 0
function keep(key, count) {
  keepSave(key, String(count))
  try { localStorage.setItem(key, count) } catch {}
}
const wins = () => saved(WINS_KEY)
// How many puzzles this time. It is drawn once and kept, or closing the app would change it.
function gap() {
  if (!saved(GAP_KEY)) keep(GAP_KEY, pauseGap())
  return saved(GAP_KEY)
}
export function countWin() {
  if (!isNativeApp() || isAdFree()) return
  keep(WINS_KEY, wins() + 1)
  if (state === 'ready' && wins() >= gap() - 1) load('pause')
}
// Only when the ad is already there. The player never waits for one.
export function pauseDue() {
  if (!isNativeApp() || isAdFree() || !online() || wins() < gap() || Date.now() - lastAd < REST) return false
  if (state === 'ask') return true
  if (state !== 'ready') return false
  const slot = shelf.pause
  if (slot?.ready && Date.now() - slot.at < SHELF_LIFE) return true
  load('pause')
  return false
}
export async function takePause() {
  if (state === 'ask') return askConsent()
  if (await present('pause') !== 'seen') return
  keep(WINS_KEY, 0)
  keep(GAP_KEY, pauseGap())
}
