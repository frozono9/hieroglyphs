// Draws the app icon and writes every copy of it: node scripts/icon.mjs (needs Google Chrome).
// With --android it only draws the Android ones.
// The drawing itself is in design/sms/src/appIcon.js.
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

process.chdir(new URL('..', import.meta.url).pathname)
const { boxes }=await import('data:text/javascript,'+encodeURIComponent(readFileSync('design/sms/src/appIcon.js','utf8')))
const Y='#ffd21f', N='#17131f'
const font=readFileSync('node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2').toString('base64')
const tiles=scale=>`<g transform="translate(512 512) scale(${scale}) translate(-512 -512)">${boxes}</g>`
const drawing=scale=>`<rect width="1024" height="1024" fill="${Y}"/>${tiles(scale)}`
const svg=(body,size,css='')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${size}" height="${size}" style="${css}">${body}</svg>`
const icon=(scale,size,css='')=>svg(drawing(scale),size,css)
const browser=await chromium.launch({channel:'chrome'}),page=await browser.newPage()
async function save(path,size,body,{width=size,clear=false}={}){
  await page.setViewportSize({width,height:size})
  await page.setContent(`<style>@font-face{font-family:Bricolage;src:url(data:font/woff2;base64,${font});font-weight:200 800}body{margin:0;height:100vh;display:grid;place-items:center;background:${clear?'none':'#fff'}}svg{display:block}</style>`+body)
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path,omitBackground:clear})
}
if(!process.argv.includes('--android')){
  const ios='ios/App/App/Assets.xcassets/'
  await save(ios+'AppIcon.appiconset/AppIcon-512@2x.png',1024,icon(1,1024))
  await save('design/sms/p-180.png',180,icon(1,180))
  // Android crops these to a circle, so the boxes need more room around them.
  for(const size of [192,512])await save(`design/sms/p-${size}.png`,size,icon(.76,size))
  // The app opens on the two boxes alone. Its first screen draws them again in the same place
  // (.launch in app.css), so keep both sizes together.
  for(const n of ['','-1','-2'])await save(ios+`Splash.imageset/splash-2732x2732${n}.png`,2732,svg(tiles(1),558))
}
// Android draws the icon in two layers and shows about the middle two thirds, cut to a circle.
await save('android/app/src/main/res/drawable-xxxhdpi/ic_launcher_foreground.png',432,svg(tiles(.6),432),{clear:true})
// For the Google Play listing.
await save('docs/play/icono-512.png',512,icon(.96,512))
const title=`<div style="position:relative;width:1024px;height:500px;background:${Y};font-family:Bricolage;color:${N};overflow:hidden"><div style="position:absolute;left:52px;top:52px">${svg(tiles(1),396)}</div><div style="position:absolute;left:478px;top:136px;font-weight:800;font-size:92px;letter-spacing:-.045em;font-variant-ligatures:none;line-height:1">Jeroglíficos</div><div style="position:absolute;left:484px;top:258px;font-weight:600;font-size:37px;line-height:1.25">Un reto de emojis cada día,<br>a las 8:34</div></div>`
await save('docs/play/grafico-1024x500.png',500,title,{width:1024})
await browser.close()
