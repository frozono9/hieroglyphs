// Run from the repository root with node design/sms/src/build.mjs.
import { createRequire } from 'node:module'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as lucide from 'lucide-react'
const require = createRequire(import.meta.url)
const {build} = createRequire(import.meta.resolve('vite'))('esbuild')
const base=fileURLToPath(new URL('../',import.meta.url))
const read=path=>readFileSync(base+path,'utf8')
const historical=process.argv.includes('--historical')
const play=historical||process.argv.includes('--play')
const pages=fileURLToPath(new URL('../../../dist-pages/',import.meta.url))
const output=play?pages+(historical?'historicos/':''):base
mkdirSync(output,{recursive:true})
const write=(name,body)=>writeFileSync(output+name,body)
if(play)for(const name of ['p-180.png','p-192.png','p-512.png','sms.webmanifest']){
  copyFileSync(base+name,output+name)
}
const names=new Set(readdirSync(base+'src').filter(f=>f.endsWith('.js')).flatMap(f=>
  Array.from(read('src/'+f).matchAll(/'([A-Z][a-zA-Z0-9]+)'/g),m=>m[1])))
names.add("X"); const paths={}
for(const name of names) if (lucide[name] && typeof lucide[name]==='object'){
  paths[name]=renderToStaticMarkup(createElement(lucide[name])).replace(/^<svg[^>]*>|<\/svg>$/g,'')
}
const bundle=await build({
  metafile:historical,
  entryPoints:[base+'src/app.js'],target:'es2020',bundle:true,format:'iife',write:false,minify:true,
  define:{__PLAY__:JSON.stringify(play),__HISTORICAL__:JSON.stringify(historical)},
  plugins:[{name:'sms-assets',setup(b){
    if(historical){
      // Redirect at build time so the distributable contains no modern editions.
      b.onLoad({filter:/guion\.json$/},()=>({contents:'[]',loader:'json'}))
      const data=file=>fileURLToPath(new URL('../../../src/data/'+file,import.meta.url))
      b.onResolve({filter:/\/data\/puzzles$/},()=>({path:data('historical.ts')}))
      b.onResolve({filter:/\/(lib\/numberedStory|data\/classics\/library)$/},()=>({path:data('historicalEdition.ts')}))
      b.onResolve({filter:/^\.\/es$/},args=>args.importer.endsWith('/data/story/index.ts')?{path:'empty',namespace:'legacy'}:undefined)
      b.onResolve({filter:/^\.\/press$/},()=>({path:'empty',namespace:'legacy'}))
      b.onLoad({filter:/.*/,namespace:'legacy'},()=>({contents:'export const STORY_ES=[], keys={}'}))
    }
    b.onResolve({filter:/^ui:icons$/},()=>({path:'icons',namespace:'lucide'}))
    b.onLoad({filter:/.*/,namespace:'lucide'},()=>({contents:JSON.stringify(paths),loader:'json'}))
  }}],
})
if(historical){
  const excluded=Object.keys(bundle.metafile.inputs).filter(path=>
    /src\/data\/(?:classics\/|(?:story|editions)\/es\.|anthology\/(?:bonus-es|es|press|intro-clues|level-extras)\.)/.test(path))
  if(excluded.length)throw new Error('Modern sources in historical edition: '+excluded.join(', '))
}
const code=bundle.outputFiles[0].text
// The contact sheet is a 2 × 3 grid of 627 × 418 photos. Each one is cut out with a
// small inset so the seams never show, then framed by CSS (avatar, poster, banner, page).
const sheet=base+'arte/barcelona.png'
const photos=[0,1,2,3,4,5].map(n=>{
  const x=(n%2)*627+4, y=Math.floor(n/2)*418+4
  return execFileSync('cwebp',['-quiet','-q','84','-crop',String(x),String(y),'619','410',sheet,'-o','-'],{maxBuffer:8000000}).toString('base64')
})
const fontDir=require.resolve('@fontsource-variable/fraunces/package.json',{paths:[process.cwd()]}).replace(/package\.json$/,'files/')
const font=file=>readFileSync(fontDir+file).toString('base64')
let style=read('src/app.css')
  .replace('%%fraunces%%',font('fraunces-latin-full-normal.woff2'))
  .replace('%%frauncesItalic%%',font('fraunces-latin-full-italic.woff2'))
photos.forEach((p,n)=>{style=style.replace('%%foto'+n+'%%',p)})
const license = readFileSync('node_modules/lucide-react/LICENSE','utf8')
const ofl = readFileSync(fontDir+'../LICENSE','utf8')
const html=`<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Jeroglíficos">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#ffffff">
<meta name="description" content="Un jeroglífico de emojis cada día a las 8:34. Resuélvelo en seis intentos.">
<meta name="referrer" content="no-referrer">
<title>Jeroglíficos · 8:34</title>
<script>if(location.protocol!=='file:')for(const [rel,href] of [['manifest','./sms.webmanifest'],['apple-touch-icon','./p-180.png'],['icon','./p-192.png']]){const n=document.createElement('link');n.rel=rel;n.href=href;document.head.append(n)}</script>
<style>${style}</style>
<script>
  (() => {
    let theme = 'system';
    ${play ? `try { theme = JSON.parse(localStorage.getItem('${historical?'jeroglifics-1880-v1':'jeroglifics-sms-v1'}:prefs'))?.theme || theme; } catch {}` : '// The walkthrough uses system colours until its selected screen loads.'}
    const dark = theme === 'dark' || theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches;
    const surface = dark ? '#000000' : '#ffffff';
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    document.documentElement.style.setProperty('--surface', surface);
    document.querySelector('meta[name=theme-color]').content = surface;
  })();
</script>
</head>
<body${play?' class="flat playingApp"':''}>
  <div id="layout">
    <aside id="studio" lang="es"></aside>
    <div id="stage">
      <main id="phone" aria-label="Jeroglíficos"></main>
    </div>
  </div>
  <div id="toast" role="status"></div>
  <noscript>Activa JavaScript para jugar.</noscript>
  <!-- Lucide icons: ${license} -->
  <!-- Fraunces, SIL Open Font License 1.1: ${ofl.replace(/--/g,'—')} -->
  <script>${code.replace(/<\/script/gi,'<\\/script')}</script>
</body></html>`
write('index.html',html)
const version=createHash('sha256').update(html+read('sms.webmanifest')+read('src/worker.txt'))
for(const name of ['p-180.png','p-192.png','p-512.png'])version.update(readFileSync(base+name))
const hash=version.digest('hex').slice(0,12)
write('sw.js',read('src/worker.txt').replace('%%version%%',hash))
const missing=[...code.matchAll(/icon\(\s*['"]([A-Z][a-zA-Z0-9]+)['"]/g)].map(m=>m[1]).filter(n=>!paths[n])
if(missing.length)console.warn('Missing icons: '+[...new Set(missing)].join(', '))
console.log('SMS '+hash+' · '+Object.keys(paths).length+' icons · '+(Buffer.byteLength(html)/1e6).toFixed(2)+' MB')
