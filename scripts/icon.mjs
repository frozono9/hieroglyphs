// Draws the app icon and writes every copy of it: node scripts/icon.mjs (needs Google Chrome).
// With --android it only draws the Android ones.
// Everything is our own drawing: Apple does not allow its emojis in an app icon.
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

process.chdir(new URL('..', import.meta.url).pathname)
const N='#14205c'
const font=readFileSync('node_modules/@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2').toString('base64')
const T=400, G=36, M=(1024-2*T-G)/2, B=M+T+G
const tile=(x,y,c,i)=>`<g transform="translate(${x} ${y})"><rect y="18" width="${T}" height="${T}" rx="104" fill="#c75a00" opacity=".55"/><rect width="${T}" height="${T}" rx="104" fill="${c}"/>${i}</g>`
const eye=`<g fill="none" stroke="${N}" stroke-linecap="round"><path d="M66 116 Q200 24 334 112" stroke-width="32"/><path d="M178 262 V340" stroke-width="32"/><path d="M226 262 Q240 336 294 338 Q336 336 328 298 Q318 276 298 290" stroke-width="26"/></g><path d="M50 194 Q200 78 350 194 Q200 310 50 194Z" fill="#fff" stroke="${N}" stroke-width="32" stroke-linejoin="round"/><circle cx="200" cy="194" r="50" fill="#2f59ee"/><circle cx="200" cy="194" r="22" fill="${N}"/>`
const sun=`<g transform="translate(200 200)">${[0,45,90,135,180,225,270,315].map(a=>`<rect x="-19" y="-160" width="38" height="58" rx="19" fill="#ff8a1c" transform="rotate(${a})"/>`).join('')}<circle r="82" fill="#ffc21f"/></g>`
const wave=[128,200,272].map(y=>`<path d="M58 ${y} q35.5 -58 71 0 t71 0 t71 0 t71 0" fill="none" stroke="#fff" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
const q=`<text x="200" y="312" text-anchor="middle" font-family="F" font-weight="900" font-size="330" fill="#fff" style="font-variation-settings:'opsz' 144,'SOFT' 100">?</text>`
const tiles=scale=>`<g transform="translate(512 506) scale(${scale}) translate(-512 -512)">${tile(M,M,'#fff',eye)}${tile(B,M,'#fff',sun)}${tile(M,B,'#2f59ee',wave)}${tile(B,B,N,q)}</g>`
const drawing=scale=>`<defs><linearGradient id="b" x2="0" y2="1"><stop stop-color="#ffd04a"/><stop offset="1" stop-color="#ff8f12"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#b)"/>${tiles(scale)}`
const svg=(body,size,css='')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${size}" height="${size}" style="${css}">${body}</svg>`
const icon=(scale,size,css='')=>svg(drawing(scale),size,css)
const browser=await chromium.launch({channel:'chrome'}),page=await browser.newPage()
async function save(path,size,body,{width=size,clear=false}={}){
  await page.setViewportSize({width,height:size})
  await page.setContent(`<style>@font-face{font-family:F;src:url(data:font/woff2;base64,${font});font-weight:100 900}body{margin:0;height:100vh;display:grid;place-items:center;background:${clear?'none':'#fff'}}svg{display:block}</style>`+body)
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path,omitBackground:clear})
}
if(!process.argv.includes('--android')){
  const ios='ios/App/App/Assets.xcassets/'
  await save(ios+'AppIcon.appiconset/AppIcon-512@2x.png',1024,icon(.96,1024))
  await save('design/sms/p-180.png',180,icon(.96,180))
  // Android crops these to a circle, so the tiles need more room around them.
  for(const size of [192,512])await save(`design/sms/p-${size}.png`,size,icon(.7,size))
  for(const n of ['','-1','-2'])await save(ios+`Splash.imageset/splash-2732x2732${n}.png`,2732,icon(.96,340,'border-radius:76px'))
}
// Android draws the icon in two layers and shows about the middle two thirds, cut to a circle.
await save('android/app/src/main/res/drawable-xxxhdpi/ic_launcher_foreground.png',432,svg(tiles(.54),432),{clear:true})
// For the Google Play listing.
await save('docs/play/icono-512.png',512,icon(.86,512))
const title=`<div style="position:relative;width:1024px;height:500px;background:linear-gradient(#ffd04a,#ff8f12);font-family:F;color:${N};overflow:hidden"><div style="position:absolute;left:52px;top:52px">${svg(tiles(.96),396)}</div><div style="position:absolute;left:478px;top:136px;font-weight:800;font-size:92px;letter-spacing:-.02em;font-variant-ligatures:none;line-height:1">Jeroglíficos</div><div style="position:absolute;left:484px;top:258px;font-weight:600;font-size:37px;line-height:1.25">Un reto de emojis cada día,<br>a las 8:34</div></div>`
await save('docs/play/grafico-1024x500.png',500,title,{width:1024})
await browser.close()
