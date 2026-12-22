// All published entry points use the same historical catalogue.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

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
copyFileSync('public/privacidad.html','dist-pages/privacidad.html')
writeFileSync('dist-pages/.nojekyll','')
