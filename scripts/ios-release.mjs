import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

const upload = process.argv.includes('--upload')
const root = resolve(new URL('..', import.meta.url).pathname)
const archivePath = resolve(root, 'build/Jeroglificos.xcarchive')
const exportPath = resolve(root, 'build/export')

const keyPath = process.env.ASC_KEY_PATH
const keyId = process.env.ASC_KEY_ID
const issuerId = process.env.ASC_ISSUER_ID
const authArgs =
  keyPath && keyId && issuerId
    ? [
        '-authenticationKeyPath',
        resolve(keyPath),
        '-authenticationKeyID',
        keyId,
        '-authenticationKeyIssuerID',
        issuerId,
      ]
    : []

if (keyPath && !existsSync(resolve(keyPath))) {
  console.error(`ASC_KEY_PATH not found: ${resolve(keyPath)}`)
  process.exit(1)
}

// Test ads are right for TestFlight, but they never pay. Half-changed IDs show nothing.
const demo = 'ca-app-pub-3940256099942544'
const unitsAreDemo = readFileSync(resolve(root, 'design/sms/src/ads.js'), 'utf8').includes(demo)
const appIsDemo = readFileSync(resolve(root, 'ios/App/App/Info.plist'), 'utf8').includes(demo)
if (unitsAreDemo !== appIsDemo) {
  console.error('AdMob: ads.js and Info.plist must both use test IDs or both use real ones. See docs/ANUNCIOS.md.')
  process.exit(1)
}
if (unitsAreDemo) console.warn('\n⚠️  This build shows Google TEST ads. Fine for TestFlight, not for the App Store. See docs/ANUNCIOS.md.\n')

const run = (cmd, args) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit' })

run('pnpm', ['ios:sync'])

rmSync(archivePath, { recursive: true, force: true })
mkdirSync(resolve(root, 'build'), { recursive: true })

run('xcodebuild', [
  '-project',
  'ios/App/App.xcodeproj',
  '-scheme',
  'App',
  '-configuration',
  'Release',
  '-destination',
  'generic/platform=iOS',
  '-archivePath',
  archivePath,
  '-allowProvisioningUpdates',
  ...authArgs,
  'archive',
])

if (upload) {
  rmSync(exportPath, { recursive: true, force: true })
  run('xcodebuild', [
    '-exportArchive',
    '-archivePath',
    archivePath,
    '-exportOptionsPlist',
    'ios/ExportOptions.plist',
    '-exportPath',
    exportPath,
    '-allowProvisioningUpdates',
    ...authArgs,
  ])
  console.log('\nUploaded to App Store Connect / TestFlight.')
} else {
  console.log(`\nArchive ready at ${archivePath}`)
}
