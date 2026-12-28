// Run from the repository root with node design/sms/src/build.mjs.
import { createRequire } from 'node:module'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as lucide from 'lucide-react'
import { readContent } from '../../../scripts/content.mjs'
const require = createRequire(import.meta.url)
const {build} = createRequire(import.meta.resolve('vite'))('esbuild')
const base=fileURLToPath(new URL('../',import.meta.url))
const read=path=>readFileSync(base+path,'utf8')
// Before anything reads the puzzles: a change in them gets its revision here.
await readContent()
// Empty until the Android app exists in AdMob. scripts/android-release.mjs checks it.
const androidAds=JSON.parse(readFileSync(new URL('../../../android/admob.json',import.meta.url),'utf8'))
const historical=process.argv.includes('--historical')
const android=process.argv.includes('--android')
const app=android||process.argv.includes('--ios')
const pages=fileURLToPath(new URL(`../../../dist-${android?'android':app?'ios':'pages'}/`,import.meta.url))
// The public address lives in src/lib/site.ts.
const site=readFileSync(new URL('../../../src/lib/site.ts',import.meta.url),'utf8')
const [,publicUrl]=site.match(/PUBLIC_WEB_URL = '(.+?)'/),[,storeId]=site.match(/APP_STORE_ID = '(\d+)'/)
const output=pages+(historical&&!app?'historicos/':'')
mkdirSync(output,{recursive:true})
const write=(name,body)=>writeFileSync(output+name,body)
if(!app){
  for(const name of ['p-180.png','p-192.png','p-512.png','sms.webmanifest']){
    copyFileSync(base+name,output+name)
  }
}
const names=new Set(readdirSync(base+'src').filter(f=>f.endsWith('.js')).flatMap(f=>
  Array.from(read('src/'+f).matchAll(/'([A-Z][a-zA-Z0-9]+)'/g),m=>m[1])))
names.add("X"); const paths={}
for(const name of names) if (lucide[name] && typeof lucide[name]==='object'){
  paths[name]=renderToStaticMarkup(createElement(lucide[name])).replace(/^<svg[^>]*>|<\/svg>$/g,'')
}
const bundle=await build({
  metafile:true,
  entryPoints:[base+'src/app.js'],target:'es2020',bundle:true,format:'iife',write:false,minify:true,
  define:{__PLAY__:'true',__REAL_ADS__:JSON.stringify(process.env.REAL_ADS==='1'),__ANDROID_ADS__:JSON.stringify(androidAds),__HISTORICAL__:'true',__SEPARATE_ARCHIVE__:JSON.stringify(historical)},
  plugins:[{name:'sms-assets',setup(b){
    {
      // Redirect at build time so the distributable contains no modern editions.
      b.onLoad({filter:/guion\.json$/},()=>({contents:'[]',loader:'json'}))
      const data=file=>fileURLToPath(new URL('../../../src/data/'+file,import.meta.url))
      b.onResolve({filter:/\/data\/puzzles$/},()=>({path:data('historical.ts')}))
      b.onResolve({filter:/\/(lib\/numberedStory|data\/classics\/library)$/},()=>({path:data('historicalEdition.ts')}))
      b.onResolve({filter:/^\.\/es$/},args=>args.importer.endsWith('/data/story/index.ts')?{path:'empty',namespace:'legacy'}:undefined)
      // The standalone edition is historical through and through: no AI opening levels.
      if(historical)b.onLoad({filter:/anthology\/primeros\.ts$/},()=>({contents:'export default ""',loader:'js'}))
      if(historical)b.onLoad({filter:/anthology\/cine\.ts$/},()=>({contents:'export default ""',loader:'js'}))
      b.onResolve({filter:/^\.\/press$/},()=>({path:'empty',namespace:'legacy'}))
      b.onLoad({filter:/.*/,namespace:'legacy'},()=>({contents:'export const STORY_ES=[], keys={}'}))
    }
    b.onResolve({filter:/^ui:icons$/},()=>({path:'icons',namespace:'lucide'}))
    b.onLoad({filter:/.*/,namespace:'lucide'},()=>({contents:JSON.stringify(paths),loader:'json'}))
  }}],
})
{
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
const typeDir=require.resolve('@fontsource-variable/bricolage-grotesque/package.json',{paths:[process.cwd()]}).replace(/package\.json$/,'files/')
let style=read('src/app.css')
  .replace('%%bricolage%%',readFileSync(typeDir+'bricolage-grotesque-latin-wght-normal.woff2').toString('base64'))
  .replace('%%fraunces%%',font('fraunces-latin-full-normal.woff2'))
  .replace('%%frauncesItalic%%',font('fraunces-latin-full-italic.woff2'))
// Every Android brand draws its own emojis and old phones lack the newest. The app carries
// Google's, so the puzzles look the same everywhere. The digits stay out of the second
// face, or the interface would write its numbers with it.
if(android){
  copyFileSync(fileURLToPath(new URL('../../../assets/emoji/NotoColorEmoji.ttf',import.meta.url)),output+'emoji.ttf')
  copyFileSync(fileURLToPath(new URL('../../../assets/emoji/LICENSE',import.meta.url)),output+'emoji-license.txt')
  const face=(name,range='')=>`@font-face{font-family:"${name}";src:url(emoji.ttf);font-display:block;${range}}`
  style=style.replace('--emoji:"Apple Color Emoji",','--emoji:"Game Emoji",').replace('--ui:-apple-system,BlinkMacSystemFont,"SF Pro Text",','--ui:"Game Emoji UI",')
  style=face('Game Emoji')+face('Game Emoji UI','unicode-range:U+200D,U+203C,U+2049,U+2139,U+231A-2BFF,U+FE0F,U+1F000-1FAFF')+style
  if(!style.includes('--emoji:"Game Emoji",')||!style.includes('--ui:"Game Emoji UI",'))throw Error('Emoji font not applied')
}
if(process.argv.includes("--play"))style=style.replace(/^\.p[03]\{--photo:.*\n/gm,'')
photos.forEach((p,n)=>{style=style.replace('%%foto'+n+'%%',p)})
const license = readFileSync('node_modules/lucide-react/LICENSE','utf8')
const ofl = readFileSync(fontDir+'../LICENSE','utf8')
const bricolage = readFileSync(typeDir+'../LICENSE','utf8')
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
${app?'':`<meta name="apple-itunes-app" content="app-id=${storeId}">
<meta property="og:type" content="website">
<meta property="og:title" content="Jeroglíficos">
<meta property="og:description" content="Mira los emojis, junta las ideas y resuelve el jeroglífico. Un reto nuevo cada día a las 8:34.">
<meta property="og:url" content="${publicUrl}">
<meta property="og:image" content="${publicUrl}compartir.png">
<meta name="twitter:card" content="summary_large_image">
`}<script>if(location.protocol!=='file:')for(const [rel,href] of [['manifest','./sms.webmanifest'],['apple-touch-icon','./p-180.png'],['icon','./p-192.png']]){const n=document.createElement('link');n.rel=rel;n.href=href;document.head.append(n)}</script>
<style>${style}</style>
<script>
  document.documentElement.style.colorScheme = 'light';
  document.documentElement.style.setProperty('--surface', '#ffffff');
</script>
</head>
<body class="flat playingApp">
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
  <!-- Bricolage Grotesque, SIL Open Font License 1.1: ${bricolage.replace(/--/g,'—')} -->
  <script>${code.replace(/<\/script/gi,'<\\/script')}</script>
</body></html>`
write('index.html',html)
const version=createHash('sha256').update(html+read('sms.webmanifest')+read('src/worker.txt'))
for(const name of ['p-180.png','p-192.png','p-512.png'])version.update(readFileSync(base+name))
const hash=version.digest('hex').slice(0,12)
if(!app)write('sw.js',read('src/worker.txt').replace('%%version%%',hash))
const missing=[...code.matchAll(/icon\(\s*['"]([A-Z][a-zA-Z0-9]+)['"]/g)].map(m=>m[1]).filter(n=>!paths[n]&&!['Wand','Bulb','LetterTile'].includes(n))
if(missing.length)console.warn('Missing icons: '+[...new Set(missing)].join(', '))
console.log('SMS '+hash+' · '+Object.keys(paths).length+' icons · '+(Buffer.byteLength(html)/1e6).toFixed(2)+' MB')
