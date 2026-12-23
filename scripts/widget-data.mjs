// Writes the puzzles for the iPhone and Android widgets. Both builds run it.
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const { build } = createRequire(import.meta.resolve('vite'))('esbuild')
const path = file => fileURLToPath(new URL(file, import.meta.url))
const { outputFiles } = await build({ entryPoints: [path('../src/data/widget.ts')], bundle: true, format: 'esm', write: false })
const { widgetData } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const data = widgetData()
for (const file of ['../ios/App/DailyWidget/daily.json', '../android/app/src/main/assets/daily.json']) {
  writeFileSync(path(file), JSON.stringify(data) + '\n')
}
console.log('Widget · ' + data.length + ' puzzles')
