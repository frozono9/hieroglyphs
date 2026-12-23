// Builds the Android app. See docs/GOOGLE_PLAY.md.
//   --run    installs it on the connected phone or emulator
//   --store  real ads, only for Google Play's production track
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'

const root = resolve(new URL('..', import.meta.url).pathname)
const path = file => resolve(root, file)
const stop = why => { console.error('\n' + why); process.exit(1) }

const run = process.argv.includes('--run'), store = process.argv.includes('--store')
if (run && store) stop('Real ads never go straight to a phone: tapping them can close the AdMob account.')
const TEST = 'ca-app-pub-3940256099942544', REAL = 'ca-app-pub-5200883175618387'

const ads = JSON.parse(readFileSync(path('android/admob.json'), 'utf8'))
if (store && !(/^\d{10}$/.test(ads.app) && /^\d{10}$/.test(ads.reward) && /^\d{10}$/.test(ads.pause))) {
  stop('android/admob.json is still empty: create the Android app and its two units in AdMob first.')
}
console.log(store
  ? '\n⚠️  REAL ads. Only for production in Google Play: do not install this build or tap its ads.\n'
  : '\nGoogle TEST ads. Fine for the testing tracks. For production use --store.\n')

const java = [process.env.JAVA_HOME, '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home']
  .find(home => home && existsSync(home + '/release') && /JAVA_VERSION="21/.test(readFileSync(home + '/release', 'utf8')))
if (!java) stop('Java 21 is missing: brew install openjdk@21')
const env = {
  ...process.env,
  JAVA_HOME: java,
  ANDROID_HOME: process.env.ANDROID_HOME || homedir() + '/Library/Android/sdk',
  REAL_ADS: store ? '1' : '',
}
const exec = (cmd, args, cwd = root) => execFileSync(cmd, args, { cwd, stdio: 'inherit', env })

exec('pnpm', ['android:sync'])
const units = readFileSync(path('android/app/src/main/assets/public/index.html'), 'utf8').match(/ca-app-pub-\d+(?=\/)/g) ?? []
const wanted = store ? REAL : TEST
if (!units.length || units.some(id => id !== wanted)) {
  stop(`AdMob: expected only ${store ? 'real' : 'test'} ad units, found ${[...new Set(units)].join(', ') || 'none'}.`)
}

const gradle = (...tasks) => exec('./gradlew', [...tasks, ...store ? [`-PadmobAppId=${REAL}~${ads.app}`] : []], path('android'))
if (run) {
  gradle('installDebug')
  exec(env.ANDROID_HOME + '/platform-tools/adb', ['shell', 'am', 'start', '-n', 'com.jeroglificos834.app/.MainActivity'])
} else {
  if (!existsSync(process.env.ANDROID_SIGNING || homedir() + '/.jeroglificos-android/firma.properties')) {
    stop('The signing key is missing. See docs/GOOGLE_PLAY.md.')
  }
  gradle('testReleaseUnitTest', 'bundleRelease')
  const version = readFileSync(path('android/app/build.gradle'), 'utf8')
  const [, code] = version.match(/versionCode (\d+)/), [, name] = version.match(/versionName "([^"]+)"/)
  const file = path(`build/Jeroglificos-${name}-${code}${store ? '-TIENDA' : '-pruebas'}.aab`)
  mkdirSync(path('build'), { recursive: true })
  copyFileSync(path('android/app/build/outputs/bundle/release/app-release.aab'), file)
  console.log(`\n${file} · ${(statSync(file).size / 1e6).toFixed(1)} MB`)
}
