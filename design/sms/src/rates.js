// How many people get each puzzle at the first try (servidor/porcentajes). Like the usage counts:
// only from what real players do, and never which player it was.
import config from '../rates.json'
import { isNativeApp, PUBLIC_WEB_URL } from './native'
import { rateMeter, readRates } from '../../../src/lib/rates'

const SAVED = 'jeroglificos-porcentajes'
const real = isNativeApp() ? __REAL_ADS__ : location.origin === new URL(PUBLIC_WEB_URL).origin
const meter = rateMeter(config.url, { sends: real && !navigator.webdriver })
let rates = {}
try { rates = readRates(JSON.parse(localStorage.getItem(SAVED))) } catch {}

export const rateOf = key => rates[key]
export const tellFirst = meter.tell
export async function lookForRates() {
  const now = await meter.look()
  if (!now) return
  rates = now
  try { localStorage.setItem(SAVED, JSON.stringify(now)) } catch {}
}
