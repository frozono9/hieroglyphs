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

// Tapping real ads in your own app can close the AdMob account. Builds carry Google's test
// ads unless this one goes to the App Store.
const store = process.argv.includes('--store')
console.log(store
  ? '\n⚠️  REAL ads. Only for the App Store: do not install this build or tap its ads.\n'
  : '\nGoogle TEST ads. Fine for TestFlight. For the App Store use --store. See docs/ANUNCIOS.md.\n')

const env = { ...process.env, REAL_ADS: store ? '1' : '' }
const run = (cmd, args) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit', env })

run('pnpm', ['ios:sync'])
const units = readFileSync(resolve(root, 'ios/App/App/public/index.html'), 'utf8').match(/ca-app-pub-\d+(?=\/)/g) ?? []
const wanted = store ? 'ca-app-pub-5200883175618387' : 'ca-app-pub-3940256099942544'
if (!units.includes(wanted) || (!store && units.some(id => id !== wanted))) {
  console.error(`AdMob: expected only ${store ? 'real' : 'test'} ad units, found ${[...new Set(units)].join(', ') || 'none'}.`)
  process.exit(1)
}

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
