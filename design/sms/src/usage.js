import config from '../telemetry.json'
import { daysPlaying, usageMeter } from '../../../src/lib/usage'
import { isAndroid, isNativeApp, PUBLIC_WEB_URL } from './native'

// Test builds and any page that is not the published one are marked as tests, so they never
// mix with real players. A browser driven by a program sends nothing at all.
const meter = usageMeter(config, { testing: isNativeApp() ? !__REAL_ADS__ : location.origin !== new URL(PUBLIC_WEB_URL).origin })
let allowed = () => false
export const measuresUsage = meter.on
export const letUsage = check => { allowed = check }
export const count = (event, detail) => { if (allowed() && !navigator.webdriver) meter.count(event, detail) }
export const countOpen = (since, today) =>
  count('app_open', { day: daysPlaying(since, today), platform: !isNativeApp() ? 'web' : isAndroid() ? 'android' : 'ios' })
