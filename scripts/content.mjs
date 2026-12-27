// The puzzles as data: what the apps download, and the revision that says which one is newer.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const { build } = createRequire(import.meta.resolve('vite'))('esbuild')
const root = fileURLToPath(new URL('../', import.meta.url)), file = root + 'src/data/version.json'

/** Reads the content and, if it has changed since the last time, gives it a new revision. */
export async function readContent() {
  const { outputFiles } = await build({ stdin: { contents: "export { bundled } from './src/data/content'", resolveDir: root, loader: 'ts' },
    bundle: true, format: 'esm', write: false, logLevel: 'error' })
  const { bundled } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
  const hash = createHash('sha256').update(JSON.stringify({ ...bundled, revision: 0 })).digest('hex').slice(0, 16)
  const last = JSON.parse(readFileSync(file, 'utf8'))
  const revision = last.hash === hash ? last.revision : Math.max(Math.floor(Date.now() / 1000), last.revision + 1)
  if (last.hash !== hash) writeFileSync(file, JSON.stringify({ revision, hash }) + '\n')
  return { ...bundled, revision }
}

export async function publishContent(out) {
  const content = await readContent(), dir = `${out}/retos/${content.format}/`, text = JSON.stringify(content)
  mkdirSync(dir, { recursive: true })
  writeFileSync(dir + 'version.json', JSON.stringify({ revision: content.revision }))
  writeFileSync(dir + 'retos.json', text)
  console.log(`Retos para las apps: revisión ${content.revision}, ${Math.round(text.length / 1000)} KB`)
}
