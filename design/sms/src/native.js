import { Capacitor, registerPlugin } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Share } from '@capacitor/share'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'

const DAILY_NOTIFICATION_ID = 834
export const PUBLIC_WEB_URL = 'https://frozono9.github.io/hieroglyphs/'

export function isNativeApp() {
  return Boolean(Capacitor.isNativePlatform() || window.Capacitor?.isNativePlatform?.())
}

export const isAndroid = () => Capacitor.getPlatform() === 'android'

const GameStore = registerPlugin('GameStore')
const SAVES = /^jeroglifics-/

// The game reads and writes localStorage. In the app every save is also kept in a
// file, because the phone may clear what a web page stores. The file wins on launch.
export async function restoreSaves() {
  const { saves } = await GameStore.load()
  for (const [key, value] of Object.entries(saves)) {
    try { localStorage.setItem(key, value) } catch {}
  }
  for (const key of Object.keys(localStorage)) {
    if (SAVES.test(key) && !(key in saves)) keepSave(key, localStorage.getItem(key))
  }
}

export function keepSave(key, value) {
  if (isNativeApp()) GameStore.save({ key, value }).catch(() => {})
}

let lastDaily = ''
export function updateWidget(daily) {
  const text = JSON.stringify(daily)
  if (!isNativeApp() || text === lastDaily) return
  lastDaily = text
  GameStore.daily(daily).catch(() => {})
}

export function onWidgetTap(open) {
  GameStore.addListener('open', open)
}

// Android has a back button, or a gesture. While the player is inside, it goes back in
// the game. On the first screen Android takes over and leaves the app.
const Phone = registerPlugin('Phone')
let inside = false
export function onBack(listener) {
  if (isAndroid()) Phone.addListener('back', listener)
}
export function keepBack(now) {
  if (!isAndroid() || now === inside) return
  inside = now
  Phone.catchBack({ inside }).catch(() => {})
}
// There the keyboard only opens by itself after a tap on the page.
export function openKeyboard() {
  if (isAndroid()) Phone.openKeyboard().catch(() => {})
}

let splashHidden = false
export function hideSplash() {
  if (!isNativeApp() || splashHidden) return
  splashHidden = true
  SplashScreen.hide({ fadeOutDuration: 220 }).catch(() => {})
}

let statusBarSet = false
export function syncStatusBar() {
  if (!isNativeApp() || statusBarSet) return
  statusBarSet = true
  // Style.Light = dark text/icons for a light background.
  StatusBar.setStyle({ style: Style.Light }).catch(() => {})
}

let selecting = false
export function haptic(kind = 'tap') {
  if (!isNativeApp()) return
  // Android keyboards already vibrate if the player wants them to.
  if (kind === 'key' && isAndroid()) return
  if (kind === 'win') {
    Haptics.notification({ type: NotificationType.Success }).catch(() => {})
  } else if (kind === 'loss') {
    Haptics.notification({ type: NotificationType.Error }).catch(() => {})
  } else if (kind === 'error') {
    Haptics.notification({ type: NotificationType.Warning }).catch(() => {})
  } else if (kind === 'unlock') {
    Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {})
  } else if (kind === 'hint') {
    Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {})
  } else if (kind === 'key' || kind === 'select') {
    // The plugin ignores the light ticks until a selection starts.
    if (!selecting) Haptics.selectionStart().catch(() => {})
    selecting = true
    Haptics.selectionChanged().catch(() => {})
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
    // The name Android shows in its own notification settings.
    if (isAndroid())
      await LocalNotifications.createChannel({ id: 'reto', name: 'Reto del día', importance: 3 })
    await LocalNotifications.schedule({
      notifications: [
        {
          id: DAILY_NOTIFICATION_ID,
          title: 'Jeroglíficos · 8:34',
          body: 'Ya tienes el jeroglífico de hoy.',
          // Android opens its "Alarms & reminders" settings page for exact alarms.
          // A daily reminder can arrive a few minutes late, so it does not ask.
          isExactNotification: false,
          channelId: 'reto',
          schedule: {
            on: { hour: 8, minute: 34, second: 0 },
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
