// All published entry points use the same historical catalogue.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { publishContent } from './content.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
rmSync('dist-pages',{recursive:true,force:true})
for (const variant of ['play','historical']) {
  execFileSync(process.execPath,['design/sms/src/build.mjs','--'+variant],{stdio:'inherit'})
}
// Replace cached installations at the former demo and classic URLs too.
for(const dir of ['design/sms','dist-pages/propuesta','dist-pages/clasico']){
  mkdirSync(dir,{recursive:true})
  const files = dir==='design/sms' ? ['index.html','sw.js']
    : ['index.html','sw.js','sms.webmanifest','p-180.png','p-192.png','p-512.png']
  for(const file of files) copyFileSync('dist-pages/'+file,dir+'/'+file)
}
// The policy only speaks of usage counts once they exist (design/sms/telemetry.json).
const counts=JSON.parse(readFileSync('design/sms/telemetry.json','utf8'))
const [without,withCounts]=counts.appID&&counts.namespace?['sin','con']:['con','sin']
const rates=JSON.parse(readFileSync('design/sms/rates.json','utf8')).url
writeFileSync('dist-pages/privacidad.html',readFileSync('public/privacidad.html','utf8')
  .replace(rates?/\s*<!-- (?:con|fin) porcentajes -->/g:/\s*<!-- con porcentajes -->[\s\S]*?<!-- fin porcentajes -->/g,'')
  .replace(new RegExp(`\\s*<!-- ${without} datos de uso -->[\\s\\S]*?<!-- fin -->`,'g'),'')
  .replace(new RegExp(`\\s*<!-- (?:${withCounts} datos de uso|fin) -->`,'g'),''))
copyFileSync('public/ayuda.html','dist-pages/ayuda.html')
copyFileSync('docs/play/grafico-1024x500.png','dist-pages/compartir.png')
writeFileSync('dist-pages/.nojekyll','')
await publishContent('dist-pages')
await import('./revisar.mjs')
