import paths from 'ui:icons'

// Our own drawing: the jester's hat of the wildcards. It has its colours unless the
// background needs a single one (see --hat in app.css).
const hat = (() => {
  const [red, blue, green, gold] = ['#d92f4b', '#2347cc', '#1c9a5b', '#f2ae1c'].map(c => `fill="var(--hat,${c})"`)
  return `<g stroke="none"><path ${red} d="M6.6 16.6C7 13.2 6 10.8 3.3 12.3 1.8 7.6 5.6 4.3 8.6 6.2c1.9 1.2 2.5 4.6 2.7 10.4z"/><path ${blue} d="M17.4 16.6C17 13.2 18 10.8 20.7 12.3 22.2 7.6 18.4 4.3 15.4 6.2c-1.9 1.2-2.5 4.6-2.7 10.4z"/><path ${green} d="M9.7 5.2C10.3 4.3 11 3.6 12 3c1 .6 1.7 1.3 2.3 2.2-1.1.8-1.8 2-2.3 3.7-.5-1.7-1.2-2.9-2.3-3.7z"/><g ${gold}><rect x="5.6" y="17.9" width="12.8" height="3.6" rx="1.5"/><circle cx="2.9" cy="14.3" r="1.8"/><circle cx="12" cy="1.9" r="1.6"/><circle cx="21.1" cy="14.3" r="1.8"/></g></g>`
})()
const drawings = { ...paths, JesterHat: hat }

export function icon(name, size = 22, weight = 1.9) {
  if (!drawings[name]) throw Error('Missing icon ' + name)
  return `<svg class="icon" width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${drawings[name]}</svg>`
}

// A sunrise at 08:34, shared by the installed app icon and the design walkthrough.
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
export const big = (action,text,ico='',solid=false,cls='')=>btn(action,(ico?icon(ico,20,2.1):'')+`<span>${text}</span>`,'big'+(solid?' solid':' soft')+(cls?' '+cls:''))
export const sub = (title,action='')=>`<div class="section"><h2>${title}</h2>${action}</div>`
// A list row: optional icon, a title, a short line of detail and a trailing symbol.
export const row = (action,ico,title,meta='',cls='',trail='ChevronRight')=>btn(action,`${ico?`<span class="rowIcon">${icon(ico,20,2)}</span>`:''}<span class="rowText"><b>${title}</b>${meta?`<small>${meta}</small>`:''}</span>${trail?icon(trail,18,2.2):''}`,'row '+cls)
export const photo = (num,cls='',alt='')=>`<div class="photo p${num} ${cls}" ${alt?`role="img" aria-label="${esc(alt)}"`:'aria-hidden="true"'}></div>`

// Only the design walkthrough draws a phone bezel with a status bar.
export const status = (time)=>`<div class="status" aria-hidden="true">
  <strong>${time}</strong><i class="island"></i>
  <svg width="78" height="14" viewBox="0 0 78 14" fill="currentColor">
  <rect x="0" y="8.6" width="3.2" height="4.6" rx="1"/><rect x="4.9" y="6.4" width="3.2" height="6.8" rx="1"/><rect x="9.8" y="4" width="3.2" height="9.2" rx="1"/><rect x="14.7" y="1.4" width="3.2" height="11.8" rx="1"/>
  <path d="M30.9 3.3c2.4 0 4.6.9 6.3 2.5l1.3-1.3A10.7 10.7 0 0 0 30.9 1.5c-2.9 0-5.6 1.1-7.6 3l1.3 1.3c1.7-1.6 3.9-2.5 6.3-2.5Zm0 3.6c1.4 0 2.7.5 3.7 1.4L36 7a7 7 0 0 0-10.2 0l1.4 1.3c1-.9 2.3-1.4 3.7-1.4Zm0 3.5c-.5 0-1 .2-1.4.5l1.4 1.5 1.4-1.5c-.4-.3-.9-.5-1.4-.5Z"/>
  <rect x="47.5" y="1.2" width="25" height="12" rx="3.9" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="1.05"/><rect x="49.4" y="3.1" width="19" height="8.2" rx="2.3"/><path opacity=".45" d="M74.1 5.2v4a2.1 2.1 0 0 0 0-4Z"/>
  </svg></div>`

// Playing cards in the press puzzles (A♦, A♠).
const card = c=>{
  const suit=c.match(/[♠♣♥♦]/)?.[0]||'', rank=c.replace(suit,'')
  return `<span class="card ${/[♥♦]/.test(suit)?'red':''}"><b>${esc(rank)}</b><i>${suit}</i></span>`
}
const tok = (o,kid='')=>{
  const kind=o.kind??'emoji', c=esc(o.content)
  if(o.inset)kid=`<span class="rebusInset">${esc(o.inset)}</span>`
  if(c==='□')return '<span aria-hidden="true" style="width:1em"></span>'
  // Emoji widths differ between systems: a fixed box makes the cut land in the same place.
  const part=o.crop&&`--from:${o.crop[0]/100};--to:${o.crop[1]/100}`
  // A word on its side is set vertically, so the box grows with it and it never covers the question.
  const upright=o.rotate===90&&kind==='text'&&c.length>1
  const turn=[o.flipX?'scaleX(-1)':'',o.rotate&&!upright?`rotate(${Number(o.rotate)}deg)`:''].filter(Boolean).join(' ')
  const cls=['tok',kind,o.size||'',o.accent?'hot':'',o.tint==='violet'?'violet':'',o.strike?'cross':'',o.flipX?'flip':'',o.sub?'captioned':'',part?(o.ghost?'cut':'half'):''].filter(Boolean).join(' ')
  const glyph=kind==='element'?`<small>${esc(o.atomicNumber)}</small>${c}`:kind==='badge'?card(o.content):part?`<i class="part"><i>${c}</i></i>${o.ghost?`<i class="rest">${c}</i>`:''}`:c
  return `<span class="${cls}"${part?` style="${part}"`:''}><span class="g"${turn||upright?` style="${upright?'writing-mode:vertical-rl;':''}${turn?`transform:${turn}`:''}"`:''}>${glyph}</span>${kid}${o.flipX?'<em class="arrow">←</em>':''}${o.sub?`<small class="cap">${esc(o.sub)}</small>`:''}</span>`
}
export function art(p, cls=''){
  const {tokens,layout='row',bottomTokens=[],containerIndex=0,divider}=p.scene
  const inner=bottomTokens.map(t=>tok(t)).join('')
  const upper=tokens.map((t,i)=>tok(t,layout==='inside'&&i===containerIndex?`<i class="inside">${inner}</i>`:'')).join('')
  const alt=esc(p.sceneDescription||tokens.map(t=>t.content).join(' '))
  const second=layout!=='inside'&&inner?`<div class="pieceRow ${divider?'ruled':''}">${inner}</div>`:''
  return `<div class="rebus ${cls}" role="img" aria-label="${alt}"><div class="piecesArt layout-${layout}"><div class="pieceRow">${upper}</div>${second}</div></div>`
}
