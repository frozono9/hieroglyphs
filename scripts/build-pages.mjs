// The game, the original edition and the design walkthrough have independent entry points.
import { build } from 'vite'
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../',import.meta.url))
process.chdir(root)
rmSync('dist-pages',{recursive:true,force:true})
mkdirSync('dist-pages/propuesta',{recursive:true})
const sms = 'design/sms/'
for (const variant of ['demo','play','historical']) {
  execFileSync(process.execPath,[sms+'src/build.mjs','--'+variant],{stdio:'inherit'})
  if(variant==='demo'){
    for(const file of ['index.html','sw.js','sms.webmanifest','p-180.png','p-192.png','p-512.png']){
      copyFileSync(sms+file,'dist-pages/propuesta/'+file)
    }
  }
}
await build({base:'./',build:{outDir:'dist-pages/clasico',emptyOutDir:true}})
writeFileSync('dist-pages/.nojekyll','')
