import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Share } from '@capacitor/share'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'

const DAILY_NOTIFICATION_ID = 834
export const PUBLIC_WEB_URL = 'https://frozono9.github.io/hieroglyphs/'

export function isNativeApp() {
  return Capacitor.isNativePlatform()
}

let splashHidden = false
export function hideSplash() {
  if (!isNativeApp() || splashHidden) return
  splashHidden = true
  SplashScreen.hide({ fadeOutDuration: 220 }).catch(() => {})
}

let lastStatusDark = null
export function syncStatusBar(dark) {
  if (!isNativeApp() || lastStatusDark === dark) return
  lastStatusDark = dark
  StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {})
}

export function haptic(kind) {
  if (!isNativeApp()) return
  if (kind === 'win') {
    Haptics.notification({ type: NotificationType.Success }).catch(() => {})
  } else if (kind === 'loss') {
    Haptics.notification({ type: NotificationType.Error }).catch(() => {})
  } else if (kind === 'error') {
    Haptics.notification({ type: NotificationType.Warning }).catch(() => {})
  } else if (kind === 'hint' || kind === 'unlock') {
    Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {})
  } else {
    Haptics.impact({ style: ImpactStyle.Light }).catch(() => {})
  }
}

export async function nativeShare({ title, text }) {
  if (!isNativeApp()) return false
  try {
    await Share.share({ title, text })
    return true
  } catch (err) {
    // User dismissed the iOS share sheet — treat as handled, do not open fallback modal.
    const msg = String(err?.message || '').toLowerCase()
    if (err?.name === 'AbortError' || msg.includes('cancel')) return true
    return false
  }
}

export async function setDailyReminder(enabled) {
  if (!isNativeApp()) return { enabled: false, denied: false }
  try {
    await LocalNotifications.cancel({ notifications: [{ id: DAILY_NOTIFICATION_ID }] }).catch(() => {})
    if (!enabled) return { enabled: false, denied: false }
    let perm = await LocalNotifications.checkPermissions()
    if (perm.display !== 'granted') {
      perm = await LocalNotifications.requestPermissions()
    }
    if (perm.display !== 'granted') {
      return { enabled: false, denied: true }
    }
    await LocalNotifications.schedule({
      notifications: [
        {
          id: DAILY_NOTIFICATION_ID,
          title: 'Jeroglíficos · 8:34',
          body: 'Ya tienes el jeroglífico de hoy.',
          schedule: {
            on: { hour: 8, minute: 34 },
            repeats: true,
            allowWhileIdle: true,
          },
        },
      ],
    })
    return { enabled: true, denied: false }
  } catch {
    return { enabled: false, denied: false }
  }
}

export async function syncDailyReminder(enabled) {
  if (!isNativeApp() || !enabled) return
  try {
    const perm = await LocalNotifications.checkPermissions()
    if (perm.display === 'granted') {
      await setDailyReminder(true)
    }
  } catch {}
}
