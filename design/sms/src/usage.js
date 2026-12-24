import config from '../telemetry.json'
import { daysPlaying, usageMeter } from '../../../src/lib/usage'
import { isAndroid, isNativeApp } from './native'

// Test builds and local pages are marked as tests, so they never mix with real players.
const meter = usageMeter(config, { testing: isNativeApp() ? !__REAL_ADS__ : location.hostname === 'localhost' })
let allowed = () => false
export const measuresUsage = meter.on
export const letUsage = check => { allowed = check }
export const count = (event, detail) => { if (allowed()) meter.count(event, detail) }
export const countOpen = (since, today) =>
  count('app_open', { day: daysPlaying(since, today), platform: !isNativeApp() ? 'web' : isAndroid() ? 'android' : 'ios' })
