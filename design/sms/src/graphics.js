import paths from 'ui:icons'
import {content} from '../../../src/data/content'

// Our own drawing: the magician's wand of the wildcards, black with white tips. On a
// dark button its outline turns white (see --wand in app.css).
const wand = '<g transform="rotate(45 12 12)" stroke="var(--wand,var(--ink))"><rect x="8.8" y="0" width="6.4" height="24" rx="1.7" fill="#fff" stroke-width="2"/><rect x="8.8" y="4.6" width="6.4" height="14.8" fill="var(--ink)" stroke="none"/></g>'
// The hint and the letter, in the same black and white. The letter is one of the answer's boxes.
const bulb = '<g stroke="var(--ink)" stroke-width="2.2"><path d="M8.2 16.4c0-1.7-.8-2.6-1.7-3.7a6.9 6.9 0 1 1 11 0c-.9 1.1-1.7 2-1.7 3.7Z" fill="#fff"/><rect x="8.2" y="16.4" width="7.6" height="6" rx="1.8" fill="var(--ink)"/></g>'
const tile = '<rect x="2" y="2" width="20" height="20" rx="5" fill="#fff" stroke="var(--ink)" stroke-width="2.2"/><text x="12" y="17.2" font-family="Bricolage" font-weight="800" font-size="15" text-anchor="middle" fill="var(--ink)" stroke="none">A</text>'
const drawings = { ...paths, Wand: wand, Bulb: bulb, LetterTile: tile }

export function icon(name, size = 22, weight = 1.9) {
  if (!drawings[name]) throw Error('Missing icon ' + name)
  return `<svg class="icon" width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${drawings[name]}</svg>`
}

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
// What no emoji says. A note is marked on the whole scale, so it can be counted from do.
const scale=['DO','RE','MI','FA','SOL','LA','SI']
const drawn = name=>{
  const n=scale.indexOf(name)
  if(n>=0)return `<svg viewBox="0 0 100 92" style="width:1.2em">${[8,24,40,56,72].map(y=>`<path d="M2 ${y}H98" stroke-width="2" opacity=".4"/>`).join('')}${scale.map((_,i)=>{
    const x=13+i*12.3,y=88-i*8-4,on=i===n
    return on?`<g><ellipse cx="${x}" cy="${y}" rx="11" ry="8.4" transform="rotate(-20 ${x} ${y})" fill="currentColor" stroke="none"/><path d="M${x+(i>4?-9.3:9.3)} ${y+(i>4?3:-3)}V${i>4?y+42:y-40}" stroke-width="4.6"/></g>`
      :`<circle cx="${x}" cy="${y}" r="4.6" fill="currentColor" stroke="none" opacity=".34"/>`}).join('')}</svg>`
  return content.drawings[name]?.svg||''
}
// A piece as text, for the bits that fly around the answer.
export const plain = o=>o.kind!=='drawing'?o.content:scale.includes(o.content)?'🎵':content.drawings[o.content]?.plain||''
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
  const glyph=kind==='drawing'?drawn(o.content):kind==='element'?`<small>${esc(o.atomicNumber)}</small>${c}`:kind==='badge'?card(o.content):part?`<i class="part"><i>${c}</i></i>${o.ghost?`<i class="rest">${c}</i>`:''}`:c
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
// The same drawing with the word of each piece under it. What a word leaves out is struck through.
export function labelled(p,words,cls=''){
  const cells=p.scene.tokens.map((t,i)=>`<span class="piece">${tok(t)}<b>${esc(words[i]).replace(/\((.*?)\)/g,'<s>$1</s>')}</b></span>`).join('')
  return `<div class="rebus words ${cls}" role="img" aria-label="${esc(words.join(', ').replace(/[()]/g,''))}"><div class="piecesArt layout-row"><div class="pieceRow">${cells}</div></div></div>`
}
