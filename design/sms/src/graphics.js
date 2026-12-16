import paths from 'ui:icons'

export function icon(name, size = 22, weight = 1.9) {
  if (!paths[name]) throw Error('Missing icon ' + name)
  return `<svg class="icon" width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
}

// A sunrise at 08:34, shared by the chat avatar and the installed app.
export const dayMark = `<svg viewBox="0 0 80 80" class="dayMark" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="5.6" stroke-linecap="round">
    <path d="M40 11v7M16.5 20.5l5 5M63.5 20.5l-5 5M8 42h6.8M65.2 42H72"/>
    <path d="M13 54h54M26 64h28"/>
  </g>
  <path fill="currentColor" d="M20 43a20 20 0 0 1 40 0v.8a1.8 1.8 0 0 1-1.8 1.8H21.8a1.8 1.8 0 0 1-1.8-1.8Z"/>
</svg>`

export const esc = (v='')=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
export const btn = (action,html,cls='',label='',extra='')=>`<button type="button" class="${cls}" data-do="${esc(action)}"${label?' aria-label="'+esc(label)+'"':''} ${extra}>${html}</button>`
export const ib = (action,name,label,size=22,cls='')=>btn(action,icon(name,size,2),'iconButton '+cls,label)
// The same symbol can sit in a navigation bar, a sheet or over a photo.
export const glass = (action,name,label,size=20,cls='')=>btn(action,icon(name,size,2.15),'glassBtn '+cls,label)
export const big = (action,text,ico='',solid=false,cls='')=>btn(action,(ico?icon(ico,20,2.1):'')+`<span>${text}</span>`,'big'+(solid?' solid':'')+(cls?' '+cls:''))
export const bubble = (content,mine=false,more='')=>`<div class="bubble ${mine?'mine':'theirs'} ${more}">${content}</div>`
export const stamp = (day,time='')=>`<div class="stamp">${day?`<b>${day}</b> `:''}${time}</div>`
export const aside = (content,cls='')=>`<div class="aside ${cls}">${content}</div>`
export const sub = (title,action='')=>`<div class="section"><h2>${title}</h2>${action}</div>`
export const row = (action,avatar,title,mini='',right='',cls='')=>btn(action,`${avatar}<span class="entry"><span class="entryMain"><b>${title}</b>${mini?`<span class="desc">${mini}</span>`:''}</span>${right===false?'':right||icon('ChevronRight',17,2.4)}</span>`,'row '+cls)
export const simple = (action,ico,title,value='',chev=true,tone='')=>btn(action,`${ico?`<span class="glyph ${tone}">${icon(ico,18,2.1)}</span>`:''}<span class="label">${title}</span>${value!==''?`<span class="value">${value}</span>`:''}${chev?icon('ChevronRight',16,2.4):''}`,'line')
export const photo = (num,cls='',alt='')=>`<div class="photo p${num} ${cls}" ${alt?`role="img" aria-label="${esc(alt)}"`:'aria-hidden="true"'}></div>`

const icons={map:'Map',calendar:'Calendar',book:'BookOpen',paper:'Newspaper',stats:'ChartNoAxesColumn',pen:'Pencil',help:'CircleHelp',message:'MessageCircle',pdf:'FileText',sun:'Sun',phone:'Smartphone',bulb:'Lightbulb',bell:'Bell',heart:'Heart',share:'Share'}
const mono=['sage','sand','sky','lilac','coral','teal','ochre','rose','slate']
export const hue=(s='')=>mono[[...s].reduce((a,c)=>a+c.charCodeAt(0),0)%mono.length]
let calendar
export function setCalendarDate(date,lang){
 calendar={day:date.getDate(),month:new Intl.DateTimeFormat(lang==='ca'?'ca-ES':'es-ES',{month:'short'}).format(date).replace('.','').slice(0,3).toUpperCase()}
}
export function face(what='daily', cls='', dot=false, tone='') {
  let inside = dayMark, more = ' sunrise'
  if (Number.isInteger(what)) { inside=''; more=' photo p'+what }
  else if (what==='story') { inside=[0,1,2].map(n=>`<span class="photo p${n}"></span>`).join(''); more=' cluster' }
  else if (what==='classics') { inside=[['AM','sage'],['PO','sky'],['JE','coral']].map(([n,c])=>`<span class="mono ${c}">${n}</span>`).join(''); more=' cluster' }
  else if (what==='cal') { inside=`<small>${tone||calendar?.month||'DES'}</small><b>${calendar?.day||16}</b>`; more=' cal'; tone='' }
  else if (what==='Aa') { inside='<b>A</b>'; more=' letterAv' }
  else if (icons[what]) { inside=icon(icons[what],'52%',1.8); more=' sym '+what }
  else if (what!=='daily') { inside=esc(what); more=' mono '+(tone||hue(what)) }
  return `<span class="avatar ${cls}${more}${dot?' dot':''}" aria-hidden="true">${inside}</span>`
}

export const status = (time)=>`<div class="status" aria-hidden="true">
  <strong>${time}</strong><i class="island"></i>
  <svg width="78" height="14" viewBox="0 0 78 14" fill="currentColor">
  <rect x="0" y="8.6" width="3.2" height="4.6" rx="1"/><rect x="4.9" y="6.4" width="3.2" height="6.8" rx="1"/><rect x="9.8" y="4" width="3.2" height="9.2" rx="1"/><rect x="14.7" y="1.4" width="3.2" height="11.8" rx="1"/>
  <path d="M30.9 3.3c2.4 0 4.6.9 6.3 2.5l1.3-1.3A10.7 10.7 0 0 0 30.9 1.5c-2.9 0-5.6 1.1-7.6 3l1.3 1.3c1.7-1.6 3.9-2.5 6.3-2.5Zm0 3.6c1.4 0 2.7.5 3.7 1.4L36 7a7 7 0 0 0-10.2 0l1.4 1.3c1-.9 2.3-1.4 3.7-1.4Zm0 3.5c-.5 0-1 .2-1.4.5l1.4 1.5 1.4-1.5c-.4-.3-.9-.5-1.4-.5Z"/>
  <rect x="47.5" y="1.2" width="25" height="12" rx="3.9" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="1.05"/><rect x="49.4" y="3.1" width="19" height="8.2" rx="2.3"/><path opacity=".45" d="M74.1 5.2v4a2.1 2.1 0 0 0 0-4Z"/>
  </svg></div>`

// In messages each word stays together even if the feedback spans two lines.
export function tiles(record, {breaks=[], share=false, symbols=false, cls='', wrap=false}={}) {
  const mark={correct:'✓',present:'↔',absent:'·'}
  const words=['']
  record.evaluation.forEach((e,i)=>{
    if(breaks.includes(i))words.push('')
    words[words.length-1]+=`<span class="t ${e.status}" style="--i:${i}">${share?'':esc(e.char)}${symbols&&!share?`<em>${mark[e.status]}</em>`:''}</span>`
  })
  const html=wrap?words.map(w=>`<span class="feedbackWord">${w}</span>`).join(''):words.join('<i class="gap"></i>')
  return `<div class="tiles ${cls}">${html}</div>`
}

// Playing cards in the press puzzles (A♦, A♠).
const card = c=>{
  const suit=c.match(/[♠♣♥♦]/)?.[0]||'', rank=c.replace(suit,'')
  return `<span class="card ${/[♥♦]/.test(suit)?'red':''}"><b>${esc(rank)}</b><i>${suit}</i></span>`
}
const tok = (o,kid='')=>{
  const kind=o.kind??'emoji', c=esc(o.content)
  const turn=[o.flipX?'scaleX(-1)':'',o.rotate?`rotate(${Number(o.rotate)}deg)`:''].filter(Boolean).join(' ')
  const cls=['tok',kind,o.size||'',o.accent?'hot':'',o.tint==='violet'?'violet':'',o.strike?'cross':'',o.flipX?'flip':'',o.sub?'captioned':''].filter(Boolean).join(' ')
  const glyph=kind==='element'?`<small>${esc(o.atomicNumber)}</small>${c}`:kind==='badge'?card(o.content):c
  return `<span class="${cls}"><span class="g"${turn?` style="transform:${turn}"`:''}>${glyph}</span>${kid}${o.flipX?'<em class="arrow">←</em>':''}${o.sub?`<small class="cap">${esc(o.sub)}</small>`:''}</span>`
}
export function art(p, cls=''){
  const {tokens,layout='row',bottomTokens=[],containerIndex=0,divider}=p.scene
  const inner=bottomTokens.map(t=>tok(t)).join('')
  const upper=tokens.map((t,i)=>tok(t,layout==='inside'&&i===containerIndex?`<i class="inside">${inner}</i>`:'')).join('')
  const alt=esc(p.sceneDescription||tokens.map(t=>t.content).join(' '))
  const second=layout!=='inside'&&inner?`<div class="pieceRow ${divider?'ruled':''}">${inner}</div>`:''
  return `<div class="rebus ${cls}" role="img" aria-label="${alt}"><div class="piecesArt ${layout}"><div class="pieceRow">${upper}</div>${second}</div></div>`
}
