import spreads from './guion.json'
import {getDailyPuzzle,getLocalDateKey} from '../../../src/lib/gameEngine'
import {progressForDay} from '../../../src/lib/rotation'
import {editionDate,remaining,label,relativeDay,clockTime,loadBook,saveBook,recordEdition,historyStats,localPlayer} from './play'
import {setCalendarDate,icon,dayMark,face,status,esc,btn,ib,glass,big,bubble,stamp,sub,row,simple,photo,art,tiles,hue} from './graphics'
import {getPuzzlesByLang} from '../../../src/data/puzzles'
import {storyPuzzles,chapters} from '../../../src/data/story'
import {journeyFor,storyAward,applyGuess,nextInLevel} from '../../../src/lib/story'
import {normalizeToInputLetters as letters, buildGuessRecord, getKeyboardStatuses, decodeCustomPuzzle} from '../../../src/lib/gameEngine'
import {library} from '../../../src/data/classics/library'
import {challengeUrl} from '../../../src/lib/challenge'

const list=spreads.flatMap(([group,items],j)=>items.map(([id,title,copy],k)=>({id,title,copy,group,n:j*3+k+1})))
const $=q=>document.querySelector(q)
const phone=$('#phone'), studio=$('#studio')
const params=new URLSearchParams(location.search)
// The exported storyboard keeps all 48 fixtures. GitHub Pages builds a separate game.
const play=__PLAY__
let edition=play?editionDate():new Date(2026,11,16,8,34)
const shot=!play&&params.has('shot')
const flat=play||params.has('phone')||shot
document.body.classList.toggle('playingApp',play)
const useDark=matchMedia('(prefers-color-scheme: dark)')
const calm=matchMedia('(prefers-reduced-motion: reduce)')
document.body.classList.toggle('shot',shot)
document.body.classList.toggle('flat',flat)
const pad=n=>String(n).padStart(2,'0')
const names={ca:['Avui','Jeroglífics','Avui','Història','Arxiu','Clàssics','El meu diari','Ajustos'],es:['Hoy','Jeroglíficos','Hoy','Historia','Archivo','Clásicos','Mi periódico','Ajustes']}
const categories={all:['Tots els temes','Todos los temas'],phrase:['Frases','Frases'],word:['Paraules','Palabras'],movie:['Cinema','Cine'],person:['Persones','Personas'],place:['Llocs','Lugares'],culture:['Cultura','Cultura']}
const difficulty=[['Tots','Todos'],['Fàcil','Fácil'],['Mitjà','Medio'],['Difícil','Difícil']]
const prefs = play?localPlayer():{lang:'ca', theme:'light', contrast:false, alarm:true}
const t=(ca,es)=>prefs.lang==='ca'?ca:es
const name=n=>names[prefs.lang][n]
const go=(id)=>'go:'+id
const quick=(v,id,cls='link')=>btn(go(id),v,cls)
const nLetters=n=>n+' '+(n===1?t('lletra','letra'):t('lletres','letras'))
const today=()=>play?getDailyPuzzle(getPuzzlesByLang(prefs.lang),edition):getPuzzlesByLang(prefs.lang)[prefs.lang==='ca'?30:0]
const historyForPlayer=()=>historyStats(edition,prefs.lang)
const saveError=()=>notify(t('No s’ha pogut desar la partida en aquest dispositiu.','No se ha podido guardar la partida en este dispositivo.'))
function persist(typing=false){
 if(play&&progress)saveBook(prefs,progress,practiceMap,saveError,typing)
}
const deliveryDay=()=>play?relativeDay(edition,prefs.lang):t('Avui','Hoy')
const msgTime=sampleTime=>play?clockTime():sampleTime
const dailyDate=(full=false)=>play?label(edition,prefs.lang,{weekday:'long',day:'numeric',month:'long',...(full?{year:'numeric'}:{})}):full?t('Dimecres, 16 de desembre de 2026','Miércoles, 16 de diciembre de 2026'):t('Dimecres, 16 de desembre','Miércoles, 16 de diciembre')
const shortDate=()=>play?getLocalDateKey(edition).split('-').reverse().slice(0,2).join('/'):'16/12'
const gameDate=()=>play?label(edition,prefs.lang,{year:'2-digit',day:'2-digit',month:'2-digit'}).replaceAll('/','.'):'16.12.26'
const nextMessage=()=>play&&getLocalDateKey(edition)!==getLocalDateKey()?t('avui','hoy'):t('demà','mañana')
const books=Object.entries(library)
const roster=[['AM','Ángel Montesdeoca','sage'],['PO','Pedro Ocón de Oro','sky'],['JE','Jordi Esteban','coral'],['XC','Xerrem · CAL','lilac'],['LV','La Vanguardia','slate'],['LV','La Vanguardia','slate'],['BC','Municipis','ochre'],['RM','Cine','rose'],['TB','Tocat del Bolet','teal']]
const stats=[3,8,7,5,2,1]
const baseFilter=()=>({category:'all',difficulty:0,pending:false,press:false,query:''})
const example=()=>prefs.lang==='ca'?{
  clue:'Què portarem de postres?',answer:'Meló',explanation:'La mel amb una O al darrere fa meló.',author:'Laia',
  category:'word',scene:{layout:'row',tokens:[{kind:'emoji',content:'🍯'},{kind:'text',content:'O'}]},
}:{
  clue:'¿Qué animal cambia de color?',answer:'Camaleón',explanation:'Cama y león, todo junto.',author:'Laia',
  category:'word',scene:{layout:'row',tokens:[{kind:'emoji',content:'🛏️'},{kind:'emoji',content:'🦁'}]},
}
function examplePuzzle(){
 const p=example()
 return {...p,id:'sample',lang:prefs.lang,isCustom:true,extraHint:t('Posa nom al que hi ha dins del pot.','¿Dónde duermes por la noche?')}
}
let view, sheet, g, progress, statsDemo, historyPath=[], level, slot, locked, filter, filterDraft, archivePage, volume, issue, tab, picked, news, edit, tools, articleNo, backFrom, custom, outgoing, pageFrom, currentHint, indexOpen, priorAward, practiceMap
const loadSheet=(id)=>['hints','share','locked','filters','invite','skip','unlocked','pieces','install'].includes(id)
const games=['daily','mission','backissue','practice','crop','received']
let savedScroll=0, toastTimer
function notify(text){
 const note=$('#toast')
 clearTimeout(toastTimer)
 note.textContent=text;note.classList.add('visible')
 toastTimer=setTimeout(()=>note.classList.remove('visible'),2300)
}
const allStory=()=>storyPuzzles(prefs.lang)
const journey=()=>journeyFor(prefs.lang,progress)
const chapter=(i=level)=>journey().levels[i]
const solved=(p)=>progress[p.id]?.status==='won'
const empty=p=>({puzzleId:p.id,guesses:[],status:'playing',revealedIndices:[],extraHintUsed:false,events:[],draft:''})
function fillStory(count){
  const seq=[0,1,2,3,4,6,7,8,9,12,13,14,15,16,18,19,20,21,22,24,25,26,27,28,29,30,31,32,33,34,35,5,10,11,17,23]
  for(const n of seq.slice(0,count)){
    const p=allStory()[n],record=buildGuessRecord(p.answer,p)
    progress[p.id]={...empty(p),status:'won',guesses:[record],events:[{kind:'attempt',record,label:p.answer}]}
  }
}
function fresh(){
  level=2;slot=0;locked=3;progress={};statsDemo=stats.slice()
  filter=baseFilter();filterDraft=baseFilter();archivePage=0;volume=0;issue=123;tab='emoji'
  picked=0;articleNo=2;edit=example();tools=1;custom=null;outgoing=false;sheet='';g=null;historyPath=[];savedScroll=0
  backFrom='inbox';pageFrom='mission';currentHint='';indexOpen=false;priorAward=null;news=false;practiceMap={}
  if(play){
    const saved=loadBook(prefs.lang)
    progress=progressForDay(saved.progress,today(),edition)
    practiceMap=saved.practice
    level=journey().currentLevel-1
    locked=journey().nextLevel?.number-1||0
    statsDemo=historyForPlayer().distribution
  }else fillStory(9)
}
function puzzleAt(){
  const lib=books[volume][1]
  if(lib.native.has(issue))practiceMap['last'+volume]=issue
  return lib.native.get(issue)||lib.native.get(lib.numbers[0])
}
// Search the question only, so a word in the answer never spoils a puzzle.
const fold=value=>value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/['’.,?!·¿¡]/g,' ').replace(/\s+/g,' ').trim()
function filtered(){
 const query=fold(filter.query||'')
 const matches=p=>!query||(/^\d+$/.test(query)?p.number===Number(query):query.split(' ').every(term=>fold(p.clue).includes(term)))
 return getPuzzlesByLang(prefs.lang).filter(p=>matches(p)&&(filter.category==='all'||filter.category===p.category)&&(!filter.press||p.source?.publication==='La Vanguardia')&&(!filter.difficulty||filter.difficulty===p.difficulty)&&(!filter.pending||!progress[p.id]?.guesses?.length||progress[p.id].status==='playing'))
}
function game(mode,p=mode==='mission'?chapter().puzzles[slot]:mode==='backissue'?filtered()[picked]:mode==='practice'||mode==='crop'?puzzleAt():mode==='received'?custom||examplePuzzle():today()){
  if(!p) return
  // The same puzzle may belong to more than one book. Each volume has its own progress.
  const store=mode==='practice'||mode==='crop'?(practiceMap[volume]??={}):progress
  const playing=store[p.id]||empty(p)
  if(play)playing.playedOn=getLocalDateKey(edition)
  g={mode,p,state:playing,store,keyMode:'letters',caps:!playing.draft,info:false,shown:0,hold:false}
  store[p.id]=playing;priorAward=playing.award||null;view=mode;sheet='';currentHint=''
}
function sync(label,body,how='push'){
  if (how==='push')historyPath.push({view,g,scroll:$('.scroll')?.scrollTop||0,level,articleNo})
  sheet='';currentHint='';indexOpen=false
  body();render(label)
}
function clearSheet(){
  sheet='';render('')
}
function showPanel(kind){
  if(!sheet)savedScroll=$('.scroll')?.scrollTop||0
  if(kind==='filters')filterDraft={...filter}
  if(kind==='pieces')tools=Math.max(0,edit.scene.tokens.length-1)
  sheet=kind;render(kind)
}
function navigate(id,how='push'){
 if(id==='unlocked'&&priorAward?.unlocked)locked=priorAward.unlocked.number-1
 if(loadSheet(id))return showPanel(id)
 const before=view
 if(id==='inbox'){historyPath=[];how='replace'}
 sync(id,()=>{
   view=id
   if(games.includes(id))game(id)
   if(['info','source','help','stats','settings','guide'].includes(id))backFrom=before
   if(id==='create'&&before==='inbox')edit={...example(),clue:'',answer:'',author:'',explanation:'',scene:{layout:'row',tokens:[]}}
   if(id==='article')pageFrom=before
   if(id==='booklet')tab='all'
 },how)
}
const defaults={daily:'inbox',mission:'level',level:'story',story:'inbox',page:'level',album:'story',newspaper:'album',article:'newspaper',print:'newspaper',archive:'inbox',backissue:'archive',source:'backissue',classics:'inbox',volume:'classics',practice:'volume',booklet:'volume',crop:'booklet',create:'inbox',details:'create',preview:'details',received:'inbox',settings:'inbox',stats:'settings',guide:'settings',info:'daily',help:'info'}
function back(){
 if(indexOpen){indexOpen=false;return render('')}
 if(sheet)return clearSheet()
 const prev=historyPath.pop()
 if(!prev)return navigate(defaults[view]||'inbox','replace')
 view=prev.view;g=prev.g;level=prev.level;articleNo=prev.articleNo;priorAward=g?.state.award||null
 if(g)g.shown=1e9
 render('',prev.scroll)
}
function menuActive(){
  if(sheet)return sheet
  if(view==='daily'){
    if(g.state.status==='won')return 'win'
    if(g.state.status==='lost')return 'loss'
    if(prefs.contrast)return 'contrast'
    if(prefs.theme==='dark')return 'dark'
    if(prefs.lang==='es')return 'castellano'
    if(g.state.revealedIndices.length)return 'letter'
    if(g.state.extraHintUsed)return 'clue'
    if(g.state.guesses.length)return 'wrong'
    if(g.state.draft)return 'typing'
  }
  if(view==='mission'&&g.state.status==='won')return 'solved'
  if(view==='archive'&&Object.values(filter).some((v,i)=>v!==Object.values(baseFilter())[i]))return 'search'
  if(view==='practice'&&g.info)return 'solution'
  return view
}
// Each entry in the artboard picker is reproducible and isolated from game saves.
function sample(id){
  if(!list.some(x=>x.id===id))id='inbox'
  Object.assign(prefs,{lang:id==='castellano'?'es':'ca',contrast:id==='contrast',theme:id==='dark'?'dark':'light'})
  fresh();view=id
  const guess=value=>{g.state.draft=value;submit(true)}
  if(['daily','typing','wrong','hints','clue','letter','win','share','loss','dark','contrast','castellano','info','help'].includes(id)){
    game('daily')
    if(id==='typing')g.state.draft='Els Pe'
    if(['wrong','clue','letter','win','share','contrast','dark'].includes(id))guess('Els Pets')
    if(id==='hints')sheet='hints'
    if(id==='clue')hint('author',true)
    if(id==='letter'){hint('letter',true);g.state.draft='la'}
    if(['win','share'].includes(id))guess('Blaumut')
    if(id==='win')party=true
    if(id==='share')sheet='share'
    if(id==='loss') ['Els Pets','Mishima','Sidonie','Blauson','Blaumar','Blaucel'].forEach(guess)
    if(['info','help'].includes(id))view=id
  }else if(['mission','skip','solved','page','unlocked'].includes(id)){
    if(id==='page'){fillStory(12);slot=3}
    if(id==='unlocked'){fillStory(13);slot=4}
    game('mission')
    if(id==='skip')sheet='skip'
    if(['page','unlocked','solved'].includes(id))guess(g.p.answer)
    if(id==='page')view='page'
    if(id==='unlocked'){sheet='unlocked';locked=3}
  }else if(id==='locked'){view='story';sheet=id}
  else if(['newspaper','article','print'].includes(id))fillStory(36)
  else if(['filters','search','backissue','source'].includes(id)){
    view='archive'
    const f={...baseFilter(),press:true,difficulty:3,pending:true}
    if(id==='filters'){filterDraft=f;sheet=id}
    else filter=f
    if(id==='backissue'||id==='source'){
      game('backissue')
      if(id==='source'){guess(g.p.answer);view='source'}
    }
  }else if(id==='practice'||id==='solution'||id==='crop'){
    game(id==='crop'?'crop':'practice')
    if(id==='solution')g.info=true
  }else if(id==='booklet')tab='all'
  else if(id==='pieces'){view='create';sheet=id}
  else if(id==='invite'){view='preview';sheet=id}
  else if(id==='received')game(id)
  else if(id==='install'){view='settings';sheet=id}
  if(g)g.shown=1e9
  render(id)
}

/* ---------- Shared pieces ---------- */
const backBtn=()=>glass('back','ChevronLeft',t('Enrere','Volver'),28,'back')
const top=(title='',right='',left=backBtn(),cls='')=>`<header class="nav ${cls}"><div class="side">${left}</div><b class="navTitle">${title}</b><div class="side end">${right}</div></header>`
const head=(title,desc='',kicker='',cls='')=>`<div class="bigTitle ${cls}">${kicker?`<small class="kicker">${kicker}</small>`:''}<h1>${title}</h1>${desc?`<p>${desc}</p>`:''}</div>`
const page=(nav,content,foot='',cls='')=>`<section class="page ${cls}">${nav}<div class="scroll" tabindex="0">${content}</div>${foot?`<div class="foot">${foot}</div>`:''}</section>`
const navPage=(title,content,foot='',desc='',right='',cls='',kicker='')=>page(top(title,right),head(title,desc,kicker)+content,foot,'titled '+cls)
const paragraph=(p,cls='')=>`<p class="note ${cls}">${p}</p>`
const tick=(flag)=>flag?icon('Check',18,2.6):''
const bar=(id,pairs,val)=>`<div class="segment">${pairs.map(([label,code])=>btn(id+':'+code,label,val===code?'chosen':'','','aria-pressed="'+(val===code)+'"')).join('')}</div>`
const check=(action,text,v,ico='',tone='')=>btn(action,`${ico?`<span class="glyph ${tone}">${icon(ico,18,2.1)}</span>`:''}<span class="label">${text}</span><b class="switch"></b>`,'line toggle','','role="switch" aria-checked="'+v+'"')
const group=(html,cls='')=>`<div class="group ${cls}">${html}</div>`
const thread=(action,avatar,title,time,preview,cls='',meta='')=>btn(action,`${avatar}<span class="tm"><span class="tl"><b>${title}</b>${time?`<time>${time}</time>`:''}${icon('ChevronRight',15,2.6)}</span>${preview?`<span class="pv">${preview}</span>`:''}${meta?`<span class="meta">${meta}</span>`:''}</span>`,'thread '+cls)
const breaksOf=p=>{const w=p.answer.trim().split(/\s+/).map(letters).filter(Boolean);let s=0;return w.slice(0,-1).map(x=>s+=x.length)}
const pips=(n,on,cls='')=>`<span class="pips ${cls}">${Array.from({length:n},(_,i)=>`<i class="${i<on?'on':''}"></i>`).join('')}</span>`

/* ---------- Inbox ---------- */
function inbox(){
 const p=today(),day=progress[p.id],won=day?.status==='won',lost=day?.status==='lost',done=won||lost
 const line=won?t('L’has encertat · ','Acertado · ')+day.guesses.length+'/6':lost?t('Era ','Era ')+esc(p.answer)+'.':day?.draft?`<span class="draftLabel">${t('Esborrany','Borrador')}</span> ${esc(day.draft)}`:esc(p.clue)
 const peek=done?'':art(p,'peek')
 const dailyThread=btn(go('daily'),`${face('daily')}<span class="tm"><span class="tl"><b>${name(2)}</b><time>8:34</time>${icon('ChevronRight',13,3)}</span><span class="pv">${line}</span>${peek}</span>`,'thread today'+(!day?' unread':''))
 const j=journey(),cur=j.levels[Math.max(0,j.currentLevel-1)]
 const entries=thread(go('story'),face('map'),name(3),'',`${esc(cur.title)} · ${j.totalSolved} de 36`)+
   thread(go('archive'),face('calendar'),name(4),'',t('366 reptes','366 retos'))+
   thread(go('classics'),face('book'),name(5),'',t('9 col·leccions','9 colecciones'))
 const language=play?btn('switchLang',prefs.lang.toUpperCase(),'langBtn',t('Canvia al castellà','Cambiar a catalán')):''
 const nav=top(name(1),language+glass(go('create'),'SquarePen',t('Crea un jeroglífic','Crear un jeroglífico'),23),btn(go('settings'),name(7),'navLink'))
 const search=t('Cerca','Buscar')
 const bar=`<form class="inboxSearch" role="search"><label>${icon('Search',18,2.3)}<input type="search" placeholder="${search}" aria-label="${t('Cerca missatges','Buscar mensajes')}" enterkeyhint="search" autocomplete="off"></label>${btn('cancelSearch',t('Cancel·la','Cancelar'),'cancelSearch')}</form>`
 const threads=`<div class="mailList"><div class="threads">${dailyThread}</div>${sub(t('Col·leccions','Colecciones'))}<div class="threads">${entries}</div></div><div class="mailMatches" hidden></div>`
 return page(nav,head(name(1),'','','brand')+bar+threads,'','inbox titled')
}
// Search previews only. Never match against an unpublished answer.
function searchInbox(value){
 const terms=fold(value),list=$('.mailList'),results=$('.mailMatches')
 list.hidden=!!terms
 results.hidden=!terms
 if(!terms){results.innerHTML='';return}
 const chats=Array.from(list.querySelectorAll('.thread')).filter(el=>fold(el.textContent).includes(terms))
 const dailyId=chats.some(el=>el.matches('.today'))?today().id:null
 const issues=getPuzzlesByLang(prefs.lang).filter(p=>p.id!==dailyId&&(/^\d+$/.test(terms)?p.number===Number(terms):terms.split(' ').every(term=>fold(p.clue).includes(term))))
 const options=issues.slice(0,8).map(p=>thread('openIssue:'+p.number,face('calendar'),name(4)+' · '+p.number,'',esc(p.clue))).join('')
 results.innerHTML=chats.map(el=>el.outerHTML).join('')+(options?sub(name(4))+options:'')+(issues.length>8?btn('moreResults',t('Veure tots els resultats','Ver todos los resultados')+' ('+issues.length+')','navLink'):'')||paragraph(t('Cap resultat','Sin resultados'),'center')
 fit()
}
function words(p){
 const arr=p.answer.trim().split(/\s+/).map(letters).filter(Boolean)
 return arr.length>1?arr.map(w=>w.length).join(' + ')+t(' lletres',' letras'):nLetters(letters(p.answer).length)
}

/* ---------- Conversation ---------- */
const sender=(title,avatar='daily',left=backBtn(),action=go('info'),right=glass(go('info'),'Info',t('Informació','Información'),20))=>`<header class="nav chatNav"><div class="side">${left}</div><button type="button" class="contact" data-do="${action}">${face(avatar,'small')}<span class="name">${title}${icon('ChevronRight',11,3)}</span></button><div class="side end">${right}</div></header>`
const meaning=key=>({correct:t('Al seu lloc','En su lugar'),present:t('En un altre lloc','En otro lugar'),absent:t('No hi és','No está')})[key]
const capText=value=>value.charAt(0).toUpperCase()+value.slice(1).toLowerCase()
const M=(k,html='',o={})=>({k,html,...o})
const free=()=>['practice','crop'].includes(g.mode)
// The chat replies with a reaction on the message, a word when it matters.
function reaction(record){
 if(record.isWin)return '❤️'
 const n=record.evaluation.length,c=record.evaluation.filter(e=>e.status==='correct').length,pr=record.evaluation.filter(e=>e.status==='present').length
 if(n>3&&c>=n-2)return '🔥'
 if(!c&&!pr)return '🥶'
 return ''
}
function remark(record){
 if(free())return t('Encara no. Prova una altra lectura.','Aún no. Prueba otra lectura.')
 const c=record.evaluation.filter(e=>e.status==='correct').length,pr=record.evaluation.filter(e=>e.status==='present').length
 if(!c&&!pr)return t('Fred, fred.','Frío, frío.')
 if(g.mode==='daily')return t('No, però vas bé.','No, pero vas bien.')
 return t('Calent, calent.','Caliente, caliente.')
}
function attemptMessages(record,label,p){
 const message=M('b',esc(label),{mine:true,tap:reaction(record)})
 if(record.isWin)return [message]
 // Keep the player's words intact. The coloured letters belong to the reply.
 const feedback=tiles(record,{breaks:breaksOf(p),symbols:prefs.contrast,wrap:true})
 const description=record.evaluation.map(e=>e.char+' · '+meaning(e.status)).join(', ')
 return [message,M('t',feedback,{label:description})]
}
function history(){
 const {state:s,p}=g
 const out=[]
 let i=0
 for (const e of s.events){
   if(e.kind==='attempt'){
      const {record}=e
      i++
      out.push(...attemptMessages(record,e.label,p))
      if(!record.isWin&&i===1)out.push(M('b',remark(record)))
   }else if(e.kind==='hint'){
      out.push(M('b',t('Una pista?','¿Una pista?'),{mine:true}),M('b',esc(e.text)))
   }else out.push(M('b',t('Una lletra, va.','Dame una letra.'),{mine:true}),M('b',esc(e.text)))
 }
 return out
}
function firstMessages(){
 const {p,mode}=g
 const daily=mode==='daily',story=mode==='mission',reader=mode==='practice'||mode==='crop'
 const out=[]
 if(daily)out.push(M('s',`<div class="smsType">${t('Missatge de text','Mensaje de texto')} · SMS</div>`+stamp(deliveryDay(),'8:34')))
 else if(story)out.push(M('s',stamp(t('Avui','Hoy'),msgTime('10:12'))),M('p',btn('photo',photo(level,'attached',chapter().title),'attachment',chapter().title)))
 else if(reader)out.push(M('s',stamp(`N.º ${issue}`,p.lang==='ca'?'· Català':'· Castellano')))
 else if(mode==='received')out.push(M('s',stamp(t('Avui','Hoy'),msgTime('18:07'))),M('b',t('A veure si el treus!','¡A ver si lo sacas!')))
 else out.push(M('s',stamp('N.º '+p.number,'· '+t(...categories[p.category]))))
 if(mode==='crop')out.push(M('x',`<div class="drawing"><div class="paperMeta"><b>${issue}</b><span>${t('Mostra','Muestra')}</span></div><p>${esc(p.clue)}</p>${art(p,'inked')}</div>`))
 else out.push(M('b',esc(p.clue)),M('j',art(p,'jumbo')))
 return out
}
function explanation(p){
 let exp=esc(p.explanation)
 if(p.answer==='Blaumut'&&prefs.lang==='ca')exp='El cercle és <b>blau</b> i, si no dius res, et quedes <b>mut</b>. Tot junt, Blaumut.'
 if(g.mode==='mission'&&p.answer==='Besòs')exp='Un <b>bes</b> i un <b>os</b>. Només hi falta l’accent. Ja som al riu!'
 return exp
}
function result(){
 const {p,state,mode}=g
 const won=state.status==='won',reveal=g.info,story=mode==='mission',reader=free()
 const out=[]
 if(reveal)out.push(M('b',t('M’ensenyes la solució?','¿Me enseñas la solución?'),{mine:true}))
 if(!won)out.push(M('b',(reveal?'':t('S’han acabat els intents. ','Se acabaron los intentos. '))+t('Era ','Era ')+'<strong>'+esc(p.answer)+'</strong>.'))
 else if(mode==='daily'){
   out.push(M('b',state.guesses.length===1?t('A la primera! 👏','¡A la primera! 👏'):t('Ara sí! 👏','¡Ahora sí! 👏')))
 }else out.push(M('b',(t('Sí! ','¡Sí! '))+'<strong>'+esc(p.answer)+'</strong>.'))
 out.push(M('b',explanation(p)))
 if(p.source)out.push(M('l',btn(go('source'),`<span class="lk">${icon('Newspaper',18,1.9)}</span><span><b>${esc(p.source.publication||p.source.title)}</b><small>${t('La lectura i la font','La lectura y la fuente')}</small></span>${icon('ChevronRight',15,2.6)}`,'linkCard')))
 if(story){
   const l=chapter()
   out.push(M('a',`<span class="progressNote">${pips(6,l.solved)}<b>${esc(l.title)}</b> · ${l.solved} de 6${l.complete?'':' · '+t('pàgina a ','página a ')+4+t(' encerts',' aciertos')}</span>`))
   if(priorAward?.page)out.push(M('f',fileLink(go('page'),'paper',l.headline,t('Pàgina recuperada','Página recuperada')+' · '+(level+1)+'/6')))
   if(priorAward?.unlocked)out.push(M('f',fileLink('go:unlocked',priorAward.unlocked.number-1,priorAward.unlocked.title,t('Missatge nou','Mensaje nuevo'))))
 }else if(mode==='daily')out.push(M('a',play&&getLocalDateKey(edition)!==getLocalDateKey()?t('Un altre avui a les 8:34.','Otro hoy a las 8:34.'):t('Demà, un altre a les 8:34.','Mañana, otro a las 8:34.')))
 else if(reader)out.push(M('a',t('Pràctica lliure · Sense límit d’intents','Práctica libre · Sin límite de intentos')))
 return out
}
function fileLink(action,avatar,title,mini){
 return btn(action,`${Number.isInteger(avatar)?face(avatar,'mini'):`<span class="doc">${icon('Newspaper',22,1.8)}</span>`}<span><b>${esc(title)}</b><small>${mini}</small></span>${icon('ChevronRight',15,2.6)}`,'fileCard')
}
function renderMsgs(all){
 const side=m=>m&&!['s','a'].includes(m.k)?(m.mine?'mine':'theirs'):''
 let msgs=all
 if(g.hold){
   const k=msgs.map(m=>!!m.mine).lastIndexOf(true)
   msgs=msgs.slice(0,k+1).concat(M('y','<span></span><span></span><span></span>'))
 }else{
   const last=msgs.at(-1)
   if(last?.mine&&g.state.status==='playing'&&!g.info)msgs=msgs.concat(M('r',`<b>${t('Llegit','Leído')}</b> ${msgTime(g.mode==='mission'?'10:13':g.mode==='received'?'18:08':'8:35')}`,{mine:true}))
 }
 const start=g.shown
 g.shown=Math.max(g.shown,msgs.length)
 let delay=0
 return msgs.map((m,i)=>{
   const prev=msgs[i-1],next=msgs[i+1]
   const first=side(prev)!==side(m)
   const tail=['b','t'].includes(m.k)&&!(next&&['b','t'].includes(next.k)&&side(next)===side(m))
   const fresh=i>=start&&!calm.matches
   if(fresh&&m.k!=='s')delay+=m.mine?0:i===start||prev?.k==='s'?35:180
   const cls=['msg','k'+m.k,side(m),first?'first':'',tail?'tail':'',fresh?'enter':''].join(' ')
   const style=fresh?` style="--d:${delay}ms"`:''
   if(m.k==='b')return `<div class="${cls} bubble"${style}>${m.tap&&(!g.hold||i<msgs.length-2)?`<span class="tap" aria-hidden="true">${m.tap}</span>`:''}${m.html}</div>`
   if(m.k==='t')return `<div class="${cls} bubble"${style} role="img" aria-label="${esc(m.label)}">${m.html}</div>`
   if(m.k==='y')return `<div class="${cls} bubble typing" aria-label="${t('Està escrivint','Está escribiendo')}">${m.html}</div>`
   return `<div class="${cls}"${style}>${m.html}</div>`
 }).join('')
}
function messageHeader(){
 const {p,mode}=g
 if(mode==='mission')return sender(chapter().title,level,backBtn(),go('level'),glass(go('level'),'List',t('Tots els reptes','Todos los retos'),19))
 if(mode==='backissue')return sender(name(4)+' · '+p.number,'cal',backBtn(),go('archive'),glass(go('info'),'Info',t('Informació','Información'),20))
 if(mode==='received')return sender(esc(p.author)||t('Un amic','Un amigo'),esc([...p.author||'J'][0].toUpperCase()),backBtn(),go('info'))
 if(mode==='practice'||mode==='crop')return sender(esc(roster[volume][1]),roster[volume][0],backBtn(),go('volume'),glass(go('volume'),'BookOpen',name(5),19))
 return sender(name(0))
}
function gamePage(){
 const done=g.state.status!=='playing'||g.info
 const msgs=[...firstMessages(),...history(),...(done?result():[])]
 return page(messageHeader(),`<div class="messages" role="log" aria-label="${t('Missatges','Mensajes')}">${renderMsgs(msgs)}</div>`,done?resultNav():composer(),'chat '+(done?'done ':'')+(g.mode==='mission'?'quest ':'')+(g.state.events.length?'later ':'')+(g.mode==='crop'?'cropped':''))
}
function resultNav(){
 const {mode}=g
 if(mode==='mission'){
   const next=nextInLevel(chapter(),g.p,progress)
   return big(next?'nextSlot':go('level'),next?t('Següent repte','Siguiente reto'):chapter().title,'ArrowRight',true)
 }
 if(mode==='practice'||mode==='crop')return `<div class="pair">${g.info?btn('retry',t('Torna-hi','Reintentar'),'big glassy'):''}${big('nextIssue',t('Següent fitxa','Siguiente ficha'),'ArrowRight',true)}</div>`
 const daily=mode==='daily'
 const timer=daily?`<div class="countdown"><span>${face('daily','tiny')}${t('Pròxim missatge','Próximo mensaje')}</span><b>${nextMessage()} · 8:34</b><time>${play?remaining():'23 h 59 min'}</time></div>`:''
 const second=mode==='received'?btn(go('create'),t('Respon amb un repte','Responde con un reto'),'big glassy'):daily&&g.state.status==='won'?btn(go('story'),t('La història','La historia'),'big glassy'):btn('nextArchive',t('Un altre','Otro'),'big glassy')
 return timer+`<div class="pair">${second}${big(go('share'),t('Comparteix','Compartir'),'Share',true)}</div>`
}

function combined(draft=g.state.draft,showAll=false){
 const target=letters(g.p.answer),got=letters(draft),known=g.state.revealedIndices
 let out='',used=0
 for(let i=0;i<target.length;i++){
    if(known.includes(i))out+=target[i]
    else if(used<got.length)out+=got[used++]
    else if(showAll)out+='_'
    else break
 }
 return out
}
function hint(kind,quiet=false){
 const {p,state:s}=g
 if(kind==='letter'){
    const target=letters(p.answer),width=target.length
    if(s.revealedIndices.length>=Math.min(3,width))return
    const skip=s.revealedIndices
    const i=Array.from(target).findIndex((_,j)=>!skip.includes(j)&&!s.guesses.some(r=>r.evaluation[j]?.status==='correct'))
    const idx=i>=0?i:Array.from(target).findIndex((_,k)=>!skip.includes(k))
    const current=combined(s.draft,true)
    s.revealedIndices.push(idx)
    s.draft=Array.from(current).filter((c,i)=>!s.revealedIndices.includes(i)&&c!=='_').join('').toLowerCase()
    const c=target[idx]
    const which=idx===0?t('Comença per ','Empieza por '):t('La lletra '+(idx+1)+' és la ','La letra '+(idx+1)+' es la ')
    s.events.push({kind,text:which+c+'.'})
 }else if(!s.extraHintUsed){
    s.extraHintUsed=true
    const text=g.mode==='daily'&&p.answer==='Blaumut'&&prefs.lang==='ca'?'Primer el color. Després, com et quedes si no dius ni piu?':p.extraHint
    s.events.push({kind:'hint',text})
 }
 sheet=''
 if(!quiet)reply()
}
// The guess is delivered at once. Show the typing indicator until the response arrives.
function reply(win=false){
 if(calm.matches){party=win;render(menuActive());return}
 g.hold=true;render(menuActive())
 const mine=g
 setTimeout(()=>{
   mine.hold=false
   if(g!==mine||view!==mine.mode||sheet||indexOpen)return
   render(menuActive())
   if(win)confetti()
 },520)
}
let party=false
const colors=['#1f9d55','#f2b632','#e8572a','#2f7de1','#ec4f8a','#7fd1a8']
function stillConfetti(){
 let seed=834
 const r=()=>(seed=(seed*16807)%2147483647)/2147483647
 return `<div class="confetti still" aria-hidden="true">${Array.from({length:34},(_,i)=>{
   const y=Math.pow(r(),1.35)*58
   return `<i style="--x:${(r()*100).toFixed(1)}%;--y:${y.toFixed(1)}%;--r:${Math.round(r()*360)}deg;--c:${colors[i%colors.length]};--w:${(5+r()*6).toFixed(1)}px;--o:${(1-y/80).toFixed(2)}"></i>`
 }).join('')}</div>`
}
function edge(scroll){
 const page=scroll?.closest('.page')
 if(page)page.classList.toggle('scrolled',scroll.scrollTop>(page.classList.contains('chat')?4:34))
}
function confetti(){
 if(calm.matches||!phone.querySelector('.chat'))return
 const box=document.createElement('div');box.className='confetti';box.setAttribute('aria-hidden','true')
 box.innerHTML=Array.from({length:46},(_,i)=>`<i style="--x:${Math.random()*100}%;--r:${Math.random()*720-360}deg;--dx:${Math.random()*80-40}px;--c:${colors[i%colors.length]};--t:${1.6+Math.random()*1.4}s;--w:${6+Math.random()*6}px;--s:${Math.random()*.35}s"></i>`).join('')
 phone.append(box);setTimeout(()=>box.remove(),3400)
}
function submit(quiet=false){
 if(g.hold||g.info||g.state.status!=='playing')return
 const {state:s,p,mode,store}=g
 const guess=combined()
 if(guess.length!==letters(p.answer).length){
   if(!quiet){notify(t('Encara falten lletres.','Todavía faltan letras.'));const f=$('.field');f?.classList.remove('shake');void f?.offsetWidth;f?.classList.add('shake')}
   return
 }
 const prev=journey()
 const isFree=mode==='practice'||mode==='crop'
 const record=buildGuessRecord(guess,p)
 const label=record.isWin?p.answer:s.revealedIndices.length?capText(guess):s.draft.trim()
 const ev={kind:'attempt',label,record}
 const next=isFree?{...s,status:record.isWin?'won':'playing',guesses:[...s.guesses,record]}:applyGuess(p,s,guess)
 next.events=[...s.events,ev];next.draft=''
 g.state=store[p.id]=next
 g.caps=true;g.keyMode='letters';currentHint=''
 priorAward=null
 if(record.isWin&&mode==='mission'){
    priorAward=next.award=storyAward(prev,journey(),level+1)
    if(priorAward?.unlocked)locked=priorAward.unlocked.number-1
 }
 if(play){
    if(!isFree&&p.id===today().id)recordEdition(edition,prefs.lang,next,saveError)
 }else if(record.isWin&&!isFree&&mode!=='mission')statsDemo[next.guesses.length-1]++
 if(!quiet)reply(record.isWin)
}
function keypad(){
 const {p,keyMode,caps,state}=g
 const ca=(g.keyboardLang||p.lang)==='ca',alpha=keyMode==='letters'
 const map=getKeyboardStatuses(state.guesses,state.earlierKeys)
 const main=alpha?['QWERTYUIOP','ASDFGHJKL'+(ca?'Ç':'Ñ'),'ZXCVBNM']:['1234567890','-/:;()€&@"',".,?!'"]
 const ready=combined().length===letters(p.answer).length
 const key=(value,html,cls='',label='',extra='')=>btn('key:'+value,html,'key '+cls,label,extra)
 const keys=main.map((r,i)=>{
  let sequence=Array.from(r,c=>key(c,`<span>${esc(caps?c:c.toLowerCase())}</span>`,map[c]??'',map[c]?c+' · '+meaning(map[c]):c)).join('')
  if(i===2)sequence=key('shift',alpha?icon('ArrowBigUp',21,1.9):'ABC',alpha&&caps?'shift fn cap':'shift fn',t('Majúscules','Mayúsculas'))+sequence+key('del',icon('Delete',22,1.9),'del fn',t('Esborra','Borrar'))
  return `<div class="keyRow k${i+1}">${sequence}</div>`
 }).join('')
 const send=key('send',ready?t('envia','enviar'):ca?'retorn':'intro','fn return'+(ready?' ready':''))
 return `<div class="keyboard">${keys}<div class="keyRow k4">${key('toggle',alpha?'123':'ABC','fn')+key('space',ca?'espai':'espacio','space')+send}</div><div class="kbExtras">${btn('key:language',icon('Globe',24,1.65),'kx',t('Canvia el teclat','Cambiar teclado'))}${btn('foldKeyboard',icon('KeyboardOff',23,1.65),'kx',t('Amaga el teclat','Ocultar teclado'))}</div></div>`
}
function composerText(){
 const {p,state:s}=g
 if(!s.revealedIndices.length)return (s.draft?`<span class="typed">${esc(s.draft)}</span>`:'')+'<i class="caret"></i>'+(!s.draft?`<span class="placeholder">${words(p)}</span>`:'')
 const raw=combined(s.draft,true)
 let cursor=false
 return `<span class="slots">${Array.from(raw,(c,i)=>{
   const isKnown=s.revealedIndices.includes(i)
   const blank=c==='_'
   const here=blank&&!cursor?(cursor=true,' here'):''
   return `<span class="${isKnown?'known':blank?'blank'+here:'got'}">${blank?'':esc(c)}</span>`
 }).join('')}</span>`
}
function composer(){
 const {p,mode,state}=g
 const used=state.revealedIndices.length+letters(state.draft).length, len=letters(p.answer).length
 const isFree=free()
 const hintLink=isFree?btn('hint:author',t('Una pista','Una pista'),'chip'):btn(go('hints'),t('Demana una pista','Pide una pista'),'chip')
 const left=mode==='mission'?btn(go('skip'),t('Passa','Pasar'),'chip quiet'):isFree?btn('reveal',t('Solució','Solución'),'chip quiet'):`<span class="attempts">${t('Intent ','Intento ')+(state.guesses.length+1)} de 6</span>`
 const lower=`<div class="shortcuts">${left}${hintLink}</div>`
 const label=t('Resposta','Respuesta')+' · '+words(p)
 const input=`<label class="draft" data-do="focus"><span class="draftPreview" aria-hidden="true">${composerText()}</span><input class="smsInput" type="text" aria-label="${label}" placeholder="${words(p)}" value="${esc(state.draft)}" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="sentences" enterkeyhint="send"></label>`
 const field=`<form class="composer">${btn('extras',icon('Plus',22,2.1),'plus',t('Més opcions','Más opciones'))}<div class="field">${input}<span id="counter" class="${used===len?'full':''}">${used?used+'/'+len:''}</span>${btn('key:send',icon('ArrowUp',19,3.2),'send'+(used===len?' ready':''),t('Envia','Enviar'))}</div></form>`
 return lower+field+keypad()
}
function typeKey(c){
 const {p,state:s}=g
 const cap=letters(p.answer).length-s.revealedIndices.length
 if(c==='send')return submit()
 if(c==='del')s.draft=s.draft.slice(0,-1)
 else if(c==='space'){if(s.draft&&!s.draft.endsWith(' ')&&!s.revealedIndices.length&&letters(s.draft).length<cap)s.draft+=' '}
 else if(c==='shift'){g.caps=!g.caps;g.keyMode='letters'}
 else if(c==='toggle')g.keyMode=g.keyMode==='letters'?'numbers':'letters'
 else if(c==='language'){g.keyboardLang=(g.keyboardLang||p.lang)==='ca'?'es':'ca';g.keyMode='letters'}
 else if((letters(c)||/[-'.]/.test(c))&&letters(s.draft).length<cap&&s.draft.length<cap*3){
  s.draft+=g.caps?c.toUpperCase():c.toLowerCase()
  g.caps=false
 }
 if(!s.draft&&c!=='shift')g.caps=true
 updateDraft()
}
function updateDraft(){
 const s=g.state, input=$('.smsInput'),d=$('.draftPreview')
 if(input.value!==s.draft)input.value=s.draft
 d.innerHTML=composerText();followCaret(d)
 const count=s.revealedIndices.length+letters(s.draft).length,len=letters(g.p.answer).length
 const counter=$('#counter');counter.textContent=count?count+'/'+len:'';counter.classList.toggle('full',count===len)
 $('.composer .send').classList.toggle('ready',count===len)
 $('.keyboard').outerHTML=keypad()
 persist(true)
 paintStudio()
}
function followCaret(preview){
 const current=preview.querySelector('.here')
 preview.scrollLeft=current?Math.max(0,current.offsetLeft-preview.clientWidth*.68):preview.scrollWidth
}
// A tap in the message field invokes the phone's own keyboard. Keep the
// coloured one available when the browser has no on-screen keyboard.
let inputHeight=0
function editMessage(input){
 const {p,state:s}=g
 const cap=letters(p.answer).length-s.revealedIndices.length
 const text=input.value.normalize('NFC').slice(0,cap*3)
 if(letters(text).length>cap){
   input.value=s.draft
   return
 }
 s.draft=text
 g.caps=!s.draft
 updateDraft()
}
function sizeKeyboard(){
 const chat=$('.chat:not(.done)')
 if(!chat)return
 const h=window.visualViewport?.height||window.innerHeight
 const native=!!$('.smsInput:focus')&&h<inputHeight-90
 if(chat.classList.toggle('nativeKeys',native)){
   const scroll=chat.querySelector('.scroll')
   scroll.scrollTop=scroll.scrollHeight
 }
}
function shareText(invite=false){
 const p=invite?getDraft():g.p
 let link=''
 if(location.protocol!=='file:')link=challengeUrl(p,location.href)
 const score=invite?'':g.state.guesses.map(r=>r.evaluation.map(e=>({correct:'🟩',present:'🟧',absent:'⬜'})[e.status]).join('')).join('\n')
 const intro=invite?t('Et passo un jeroglífic.','Te paso un jeroglífico.'):name(1)+' · '+shortDate()+' · '+(g.state.status==='won'?g.state.guesses.length:'X')+'/6'
 return [intro,p.clue,p.scene.tokens.map(t=>t.content).join(' '),score,link].filter(Boolean).join('\n')
}
// The clipping people receive: question, drawing and colours. Never the answer.
function clipping(invite){
 const p=invite?getDraft():g.p
 const score=invite?'':`<div class="grid">${g.state.guesses.map(r=>tiles(r,{share:true,breaks:breaksOf(p)})).join('')}</div>`
 const result=invite?`<b>${t('Un jeroglífic de ','Un jeroglífico de ')}${esc(p.author)}</b>`:`<b>${name(1)}</b><span>${gameDate()}</span><strong>${g.state.status==='won'?g.state.guesses.length:'X'}/6</strong>`
 return `<div class="clipping"><header>${result}</header><p>${esc(p.clue)}</p>${art(p,'clip')}${score}<footer>${invite?t('Toca per jugar','Toca para jugar'):t('Cada matí a les 8:34','Cada mañana a las 8:34')}</footer></div>`
}
function sharing(invite){
 const targets=[['share-device','MessageCircle',t('Missatges','Mensajes'),'green'],['copy','Link',invite?t('Enllaç','Enlace'):t('Copia','Copiar'),'grey'],['share-device','Mail',t('Correu','Correo'),'sky'],['share-device','Ellipsis',t('Més','Más'),'grey']]
 const row=`<div class="targets">${targets.map(([a,i,l,c])=>btn(a,`<span class="target ${c}">${icon(i,24,1.9)}</span><small>${l}</small>`)).join('')}</div>`
 const actions=group(simple('copy','Copy',invite?t('Copia l’enllaç','Copiar enlace'):t('Copia el resultat','Copiar resultado'),'',false)+simple('share-device','Share',t('Comparteix…','Compartir…'),'',false)+(invite?simple('try','Play',t('Prova’l tu','Pruébalo tú'),'',false):''))
 return clipping(invite)+paragraph(invite?t('L’enllaç porta el repte i la resposta codificada.','El enlace lleva el reto y la respuesta codificada.'):t('La solució es queda aquí. Només viatgen la pregunta i els colors.','La solución se queda aquí. Solo viajan la pregunta y los colores.'),'center')+row+actions
}

/* ---------- Story ---------- */
function story(){
 const j=journey()
 const lines=j.levels.map((l,i)=>{
    const seen=l.available&&l.solved>0,fresh=l.available&&!seen
    const text=l.complete?`${icon('Newspaper',14,2)} ${t('Pàgina recuperada','Página recuperada')}`:seen?`${l.solved} de 6 · ${t('falten ','faltan ')}${4-l.solved}${t(' per a la pàgina',' para la página')}`:l.available?t('Tinc una pregunta per a tu.','Tengo una pregunta para ti.'):t('S’obre amb ','Se abre con ')+l.threshold+t(' encerts',' aciertos')
    const time=fresh?play?t('Nou','Nuevo'):'10:12':l.available?l.solved+'/6':icon('LockKeyhole',15,2.2)
    return btn('level:'+i,`<span class="stop">${face(i,'',fresh)}${l.available?`<svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" pathLength="6" style="--done:${l.solved}"/></svg>`:''}</span><span class="tm"><span class="tl"><b>${esc(l.title)}</b><time>${time}</time></span><span class="pv">${text}</span></span>`,'thread stopRow'+(fresh?' unread':'')+(l.available?'':' locked')+(l.complete?' complete':''))
 }).join('')
 const pages=`<div class="pagesBar">${j.levels.map((l,i)=>`<span class="leaf ${l.complete?'got':''}">${l.complete?photo(i,'',''):`<b>${i+1}</b>`}</span>`).join('')}<p><b>${j.pagesFound} ${t('de 6 pàgines','de 6 páginas')}</b>${j.totalSolved} ${t('encerts de 36','aciertos de 36')}</p></div>`
 return page(top(name(3),glass(go('album'),'Newspaper',name(6),19)),head(name(3),'',t('L’edició perduda','La edición perdida'),'storyTitle')+pages+`<div class="route">${lines}</div>`,big(go('album'),name(6),'Newspaper',false,'glassy'),'story titled')
}
function levelView(){
 const l=chapter()
 const options=l.puzzles.map((p,i)=>{
    const done=solved(p),started=progress[p.id]?.guesses?.length
    const status=done?`<span class="state ok">${icon('Check',15,3)}</span>`:started?`<span class="state half"></span>`:icon('ChevronRight',15,2.6)
    return btn('slot:'+i,`<span class="num">${i+1}</span><span class="tm"><b>${esc(p.clue)}</b><small>${done?esc(p.answer):t(...difficulty[p.difficulty])+' · '+words(p)}</small></span>${status}`,'ask'+(done?' finished':''))
 }).join('')
 const remain=l.puzzles.findIndex(p=>!solved(p))
 const info=l.complete?t('Pàgina recuperada','Página recuperada'):(4-l.solved)+t(' encerts per recuperar la pàgina',' aciertos para recuperar la página')
 const foot=remain>=0?big('slot:'+remain,l.solved?t('Continua','Continuar'):t('Comença','Empezar'),'MessageCircle',true):big('news:'+level,t('Llegeix la pàgina','Leer la página'),'Newspaper',true)
 const poster=`<div class="poster">${photo(level,'cover',l.title)}<div class="posterText"><small>${t('Parada ','Parada ')}${level+1} ${t('de','de')} 6</small><h1>${esc(l.title)}</h1><p>${pips(6,l.solved,'light')}${l.solved} de 6 · ${info}</p></div></div>`
 return page(top('',glass(go('album'),'Newspaper',name(6),19),backBtn(),'onPhoto'),poster+`<p class="intro">${esc(l.intro)}</p>`+sub(t('Sis preguntes','Seis preguntas'))+`<div class="asks">${options}</div>`,foot,'level')
}
function milestone(what){
 const j=journey(),l=j.levels[locked]
 if(what==='unlocked')return ''
 const gap=l.threshold-j.totalSolved
 const msg=gap===1?t('Et falta un encert','Te falta un acierto'):t('Et falten ','Te faltan ')+gap+t(' encerts',' aciertos')
 return `<div class="lockCard">${photo(locked,'blurred',l.title)}<span class="lockBadge">${icon('LockKeyhole',22,2)}</span></div><div class="centerText"><small class="kicker">${t('Propera parada','Próxima parada')}</small><h2>${esc(l.title)}</h2><p>${msg}.</p></div><div class="meter"><div><b>${j.totalSolved}</b><span>/ ${l.threshold} ${t('encerts','aciertos')}</span></div><span class="track"><i style="width:${Math.round(j.totalSolved/l.threshold*100)}%"></i></span></div>${paragraph(t('Compta qualsevol repte pendent de les parades anteriors.','Cuenta cualquier reto pendiente de las paradas anteriores.'),'center')}${big('suggest',t('Ves a un repte pendent','Ir a un reto pendiente'),'ArrowRight',true)}`
}
const headline=(i)=>chapters[prefs.lang][i]
const paperName=()=>t('El Colom','El Palomo')
const journalHeader=(compact=false)=>`<div class="masthead${compact?' compact':''}"><div class="mastTop"><span>${t('Barcelona','Barcelona')}</span><span>${t('Diari de les 8:34','Diario de las 8:34')}</span><span>${journey().totalSolved}/36</span></div><strong>${paperName()}</strong><div class="mastBottom"><span>${journey().allSolved?t('Edició d’or','Edición de oro'):t('Edició especial','Edición especial')}</span><span>${dailyDate(true)}</span></div></div>`
function pagePrize(){
 const l=chapter()
 const piece=btn('news:'+level,`<div class="pageThumb">${journalHeader(true)}${photo(level,'front',l.title)}<b>${esc(l.headline)}</b><i></i><i></i><i class="short"></i></div><div class="docMeta"><b>${paperName()} · ${t('pàgina ','página ')}${level+1}</b><small>${esc(l.title)} · PDF · 1 ${t('pàgina','página')}</small></div>`,'paperBtn')
 const msgs=[M('s',stamp(t('Avui','Hoy'),msgTime('10:31'))),M('a',`<span class="progressNote">${pips(6,l.solved)}<b>${esc(l.title)}</b> · ${l.solved} de 6</span>`),M('b',t('Ja tenim la pàgina del barri!','¡Ya tenemos la página del barrio!')),M('x',piece),M('b',journey().bookComplete?t('Ja les tenim totes. Obrim el diari?','Ya las tenemos todas. ¿Abrimos el periódico?'):journey().pagesFound===5?t('En falta una i ja tindrem el diari.','Nos falta una y ya tendremos el periódico.'):t('La deso amb les altres. Encara en falten ','La guardo con las demás. Aún faltan ')+(6-journey().pagesFound)+'.')]
 g.shown=1e9
 return page(sender(l.title,level,backBtn(),go('level'),glass(go('album'),'Files',name(6),19)),`<div class="messages">${renderMsgs(msgs)}</div>`,big(go('album'),t('Mira les meves pàgines','Ver mis páginas'),'Newspaper',true),'chat done prize')
}
function album(){
 const j=journey()
 const cards=j.levels.map((l,i)=>l.complete
   ?btn('news:'+i,`<span class="leafCard">${journalHeader(true)}${photo(i,'',l.title)}<b>${esc(l.headline)}</b><i></i><i class="short"></i></span><small>${i+1} · ${esc(l.title)}</small>`,'albumItem got')
   :btn('level:'+i,`<span class="leafCard missing">${l.available?`<b>${4-l.solved}</b><span>${t('encerts','aciertos')}</span>`:icon('LockKeyhole',22,2)}</span><small>${i+1} · ${esc(l.title)}</small>`,'albumItem')).join('')
 return navPage(name(6),`<div class="albumGrid">${cards}</div>`,j.bookComplete?big(go('newspaper'),t('Obre el diari','Abrir el periódico'),'Newspaper',true):big(go('story'),t('Torna a la història','Volver a la historia'),'Map',false,'glassy'),j.pagesFound+t(' de 6 pàgines recuperades',' de 6 páginas recuperadas'),'','album')
}
function newspaper(){
 const j=journey(),[lead,...rest]=j.levels
 const leadHtml=btn('news:0',`${photo(0,'leadPhoto',lead.title)}<small>01 · ${esc(lead.title)}</small><h2>${esc(lead.headline)}</h2><p>${esc(lead.article)}</p>`,'lead')
 const items=rest.map((l,k)=>btn('news:'+(k+1),`${photo(k+1,'',l.title)}<div><small>${pad(k+2)} · ${esc(l.title)}</small><b>${esc(l.headline)}</b></div>`,'headline')).join('')
 return page(top(paperName(),glass(go('print'),'Printer',t('Imprimeix','Imprimir'),19)),`<article class="newspaper">${journalHeader()}${leadHtml}<div class="headlines">${items}</div><p class="colophon">${t('Recuperat per tu, encert a encert. ','Recuperado por ti, acierto a acierto. ')+j.totalSolved+' de 36.'}</p></article>`,big(go('print'),t('Imprimeix l’edició','Imprimir la edición'),'Printer',true),'edition paperWorld')
}
function article(){
 const l=headline(articleNo)
 const options=journey().levels.map((l,i)=>l.complete?i:-1).filter(i=>i>=0)
 const prev=options[(options.indexOf(articleNo)+options.length-1)%options.length], next=options[(options.indexOf(articleNo)+1)%options.length]
 const body=`<article class="article">${journalHeader(true)}<div class="byline"><span>${esc(l.title)}</span><span>${pad(articleNo+1)} / 06</span></div><h1>${esc(l.headline)}</h1><p class="dek">${esc(l.intro)}</p>${photo(articleNo,'wide',l.title)}<p class="body">${esc(l.article)}</p><p class="sign">— ${t('El colom de la redacció','El palomo de la redacción')}</p></article>`
 const foot=`<div class="pager">${glass('read:'+prev,'ChevronLeft',t('Anterior','Anterior'),20)}${btn(go('album'),name(6),'pagerLabel')}${glass('read:'+next,'ChevronRight',t('Següent','Siguiente'),20)}</div>`
 return page(top(paperName(),glass(go('album'),'Files',name(6),19)),body,foot,'articlePage paperWorld')
}
function printPage(){
 const articles=journey().levels.map((l,i)=>`<figure>${photo(i,'',l.title)}<small>${esc(l.title)} · ${l.solved}/6</small><b>${esc(l.headline)}</b><p>${esc(l.article)}</p></figure>`).join('')
 return page(top(t('Vista prèvia','Vista previa')),`<div class="printpage"><div class="sheetA4">${journalHeader()}<div class="cols">${articles}</div></div><p class="note center">A4 · ${t('1 full · 6 cròniques · El xat queda fora del paper','1 hoja · 6 crónicas · El chat queda fuera del papel')}</p></div>`,big('print',t('Imprimeix o desa en PDF','Imprimir o guardar en PDF'),'Printer',true),'print')
}

/* ---------- Archive ---------- */
const dots=d=>`<span class="diff" aria-label="${t(...difficulty[d])}">${[1,2,3].map(k=>`<i class="${k<=d?'on':''}"></i>`).join('')}</span>`
function archive(){
 const items=filtered()
 const tags=[filter.query?['query','«'+esc(filter.query)+'»']:'',filter.press?['press','La Vanguardia']:'',filter.category==='all'?'':['cat',t(...categories[filter.category])],filter.difficulty?['diff',t(...difficulty[filter.difficulty])]:'',filter.pending?['pending',t('Pendents','Pendientes')]:''].filter(Boolean)
 archivePage=Math.max(0,Math.min(archivePage,Math.ceil(items.length/8)-1))
 const start=archivePage*8
 const rows=items.slice(start,start+8).map((p,i)=>{
    const done=solved(p)
    return btn('archive:'+(i+start),`<span class="thumb">${art(p,'thumb')}</span><span class="tm"><small>N.º ${p.number} · ${t(...categories[p.category])}</small><b>${esc(p.clue)}</b></span><span class="side">${done?`<span class="state ok">${icon('Check',13,3)}</span>`:dots(p.difficulty)}</span>`,'issue')
 }).join('')
 const chips=tags.length?`<div class="chips">${btn('all',icon('X',15,2.6),'chip icon',t('Treu els filtres','Quitar los filtros'))}${tags.map(([key,label])=>btn(key==='query'?'find':'go:filters',label,'chip on')).join('')}</div>`:`<div class="chips">${btn('go:filters',icon('SlidersHorizontal',15,2.2)+t('Filtres','Filtros'),'chip')}${btn('random',icon('Shuffle',15,2.2)+t('A l’atzar','Al azar'),'chip')}${btn('jump',icon('Hash',15,2.2)+t('Número','Número'),'chip')}</div>`
 const search=btn('find',`${icon('Search',17,2.2)}<span>${t('Cerca un número o una pregunta','Busca un número o una pregunta')}</span>`,'searchField')
 const empty=paragraph(t('No hi ha cap repte que coincideixi amb la cerca.','No hay retos que coincidan con la búsqueda.'),'center')
 const pager=!items.length?big('all',t('Mostra tots els reptes','Ver todos los retos'),'ArrowRight',true):`<div class="pager">${glass('prevArchive','ChevronLeft',t('Anterior','Anterior'),20)}${btn('jump',`${start+1}–${Math.min(start+8,items.length)} <span>de ${items.length}</span>`,'pagerLabel')}${glass('nextPage','ChevronRight',t('Següent','Siguiente'),20)}</div>`
 return page(top(name(4),glass(go('filters'),'SlidersHorizontal',t('Filtres','Filtros'),18)),head(name(4),tags.length?items.length+(items.length===1?t(' repte en la selecció',' reto en la selección'):t(' reptes en la selecció',' retos en la selección')):t('366 reptes · el mateix catàleg que el diari','366 retos · el mismo catálogo que el diario'))+search+chips+`<div class="issues">${rows||empty}</div>`,pager,'archive titled')
}
function filters(){
 const before=filter
 filter=filterDraft
 const total=filtered().length
 filter=before
 const f=filterDraft
 const cats=Object.entries(categories).map(([k,v])=>btn('filter:'+k,(f.category===k?icon('Check',14,3):'')+t(...v),'chip'+(f.category===k?' on':''))).join('')
 return `<div class="filters"><h3>${t('Tema','Tema')}</h3><div class="chips wrap">${cats}</div><h3>${t('Dificultat','Dificultad')}</h3>${bar('difficulty',difficulty.map((d,i)=>[t(...d),i]),f.difficulty)}${group(check('press',t('Només La Vanguardia','Solo La Vanguardia'),f.press,'Newspaper','slate')+check('pending',t('Només pendents','Solo pendientes'),f.pending,'CircleDashed','green'))}</div>${btn('apply',t('Mostra ','Ver ')+total+(total===1?t(' repte',' reto'):t(' reptes',' retos')),'big solid','',!total?'disabled':'')}`
}
function source(){
 const {p}=g,ref=p.source
 const card=ref?`<a class="richLink" href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer"><span class="rlArt">${journalHeaderMini(ref)}</span><span class="rlText"><b>${esc(ref.title)}</b><small>${esc(new URL(ref.url).hostname.replace(/^www\./,''))}</small></span>${icon('ArrowUpRight',17,2.2)}</a>`:''
 return page(top(t('La lectura','La lectura')),`<div class="source">${art(p,'read')}<small class="kicker">N.º ${p.number} · ${t(...categories[p.category])}</small><h1>${esc(p.answer)}</h1>${p.reading?`<div class="decode">${esc(p.reading)}</div>`:''}<p>${esc(p.explanation)}</p></div>`+(ref?sub(t('Adaptació de','Adaptación de'))+card:''),big('back',t('Torna al missatge','Volver al mensaje'),'MessageCircle',false,'glassy'),'sourcePage')
}
const journalHeaderMini=ref=>`<span class="mini">${ref.publication==='La Vanguardia'?'LV':esc((ref.title||'?').slice(0,2))}</span>`

/* ---------- Classics ---------- */
function classics(){
 const entries=books.map(([key,b],i)=>{
    const value=(b.lang==='ca'?'Català':'Castellano')+' · '+b.size.toLocaleString('en-US').replace(',','.')+t(' fitxes',' fichas')
    const first=b.native.get(b.numbers[0])
    return thread('volume:'+i,face(roster[i][0],'',false,roster[i][2]),esc(b.title),'',first?esc(first.clue):'','book',value)
 }).join('')
 return navPage(name(5),`<div class="threads">${entries}</div>`,'',t('Nou col·leccions de premsa i aficionats. Pràctica lliure, sense ratxa.','Nueve colecciones de prensa y aficionados. Práctica libre, sin racha.'),'','library')
}
function volumePage(){
 const [,b]=books[volume]
 const at=b.numbers.indexOf(issue)
 const jump=`<div class="pager inline">${glass('issue:-1','ChevronLeft',t('Anterior','Anterior'),18)}${btn('jumpBook',t('Fitxa ','Ficha ')+issue,'pagerLabel')}${glass('issue:1','ChevronRight',t('Següent','Siguiente'),18)}</div>`
 const mode=!volume?bar('tab',[[t('Amb emojis','Con emojis'),'emoji'],[t('Tot el quadern','Todo el cuaderno'),'all']],tab):''
 const count=tab==='all'?b.size:b.numbers.length
 const active=puzzleAt()
 const info=`<div class="contactCard">${face(roster[volume][0],'xl',false,roster[volume][2])}<h1>${esc(b.title)}</h1><p>${b.lang==='ca'?'Català':'Castellano'} · ${count.toLocaleString('en-US').replace(',','.')} ${t('fitxes','fichas')}</p></div>`
 const content=tab==='all'?bookletInside():`${jump}<div class="preview messages">${renderStatic([M('b',esc(active.clue)),M('j',art(active,'jumbo small'))])}</div>${paragraph(t('Adaptació ','Adaptación ')+(at+1)+' de '+count+' · '+t('Intents il·limitats','Intentos ilimitados'),'center')}`
 return page(top('',glass('randomIssue','Shuffle',t('A l’atzar','Al azar'),18)),info+mode+content,tab==='all'?big(go('booklet'),t('Obre el quadern','Abrir el cuaderno'),'BookOpen',true):big(go('practice'),t('Respon','Responder'),'MessageCircle',true),'volume')
}
function renderStatic(msgs){const keep=g;g={shown:1e9,state:{status:'done'},mode:'static'};const html=renderMsgs(msgs);g=keep;return html}
function bookletInside(){
 const n=Math.ceil(issue/9),first=9*(n-1)+1
 const grid=`<div class="pdfGrid">${Array.from({length:9},(_,i)=>btn('pickIssue:'+(first+i),first+i,issue===first+i?'on':'')).join('')}</div>`
 if(issue>1161)return fileLink(go('practice'),'book',t('Versió amb emojis','Versión con emojis'),t('No hi ha dibuix original.','No hay dibujo original.'))
 return `<div class="pdfLocation"><div class="pdfPage"><span class="pdfHead"></span>${grid}</div><div><small class="kicker">jeropag.pdf</small><b>${t('Pàgina ','Página ')}${n}</b><span>${t('Casella ','Casilla ')}${issue-first+1} de 9</span></div></div>`
}
function booklet(){
 const file=`<div class="docCard"><span class="docIcon">${icon('FileText',30,1.6)}<small>PDF</small></span><span><b>jeropag.pdf</b><small>Ángel Montesdeoca · 129 ${t('pàgines','páginas')} · 1.161 ${t('vinyetes','viñetas')}</small></span></div>`
 const nav=`<div class="pager inline">${glass('issue:-1','ChevronLeft',t('Anterior','Anterior'),18)}${btn('jumpBook',t('Fitxa ','Ficha ')+issue+' <span>de 1.163</span>','pagerLabel')}${glass('issue:1','ChevronRight',t('Següent','Siguiente'),18)}</div>`
 if(play){
   const url='./clasico/?modo=clasicos&ficha='+issue
   return page(top(t('Quadern original','Cuaderno original')),`<div class="booklet">${file}${nav}${bookletInside()}${paragraph(t('Obre el lector per consultar la fitxa del quadern. El PDF es llegeix al teu dispositiu.','Abre el lector para consultar la ficha del cuaderno. El PDF se lee en tu dispositivo.'))}</div>`,`<a class="big solid" href="${url}">${icon('BookOpen',18,2)}${t('Obre la fitxa al lector','Abrir la ficha en el lector')}</a>`,'book')
 }
 const links=group(`<a class="line" target="_blank" rel="noopener noreferrer" href="https://amontes.webs.ull.es/latexps/jeropag.pdf#page=${Math.ceil(issue/9)}"><span class="glyph sky">${icon('BookOpen',18,2.1)}</span><span class="label">${t('Quadern de l’autor','Cuaderno del autor')}</span>${icon('ArrowUpRight',16,2.4)}</a>`+simple('viewSample','FileImage',t('Mostra de lectura','Ejemplo de lectura'),'N.º 123',true,'green'))
 return page(top(t('Quadern original','Cuaderno original')),`<div class="booklet">${file}${nav}${bookletInside()}${links}${paragraph(t('El PDF es llegeix al teu dispositiu i es tanca en sortir. No es puja enlloc. La mostra fa servir un dibuix propi.','El PDF se lee en tu dispositivo y se cierra al salir. No se sube a ningún sitio. El ejemplo usa un dibujo propio.'))}</div>`,big('viewSample',t('Prova la vista del PDF','Probar la vista del PDF'),'FileUp',true),'book')
}

/* ---------- Creator ---------- */
const field=(key,label,value,placeholder,textarea=false,limit=110)=>`<label class="field"><b>${label}</b>${textarea?`<textarea rows="2" data-field="${key}" maxlength="${limit}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`:`<input type="text" data-field="${key}" maxlength="${limit}" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off">`}</label>`
const getDraft=()=>({...edit,id:'draft',lang:prefs.lang,isCustom:true,author:edit.author.trim()||t('Un amic','Un amigo'),extraHint:t('Digues els dibuixos en veu alta.','Di los dibujos en voz alta.'),explanation:edit.explanation.trim()||edit.answer})
function creator(){
 const tokens=edit.scene.tokens
 const to=`<label class="toLine"><span>${t('Per a:','Para:')}</span><input type="text" data-field="to" placeholder="${t('Nom o grup','Nombre o grupo')}" value="${esc(edit.to||'')}" autocomplete="off">${icon('CirclePlus',22,1.7)}</label>`
 const question=`<label class="draftBubble"><textarea rows="2" data-field="clue" maxlength="110" placeholder="${t('Escriu la pregunta…','Escribe la pregunta…')}">${esc(edit.clue)}</textarea></label>`
 const drawing=tokens.length?btn('go:pieces',art(edit,'jumbo'),'buildArt'):btn('go:pieces',`<span class="blank">${icon('SmilePlus',30,1.5)}<b>${t('Afegeix emojis i lletres','Añade emojis y letras')}</b></span>`,'buildArt empty')
 const tools=`<div class="toolStrip">${btn('go:pieces',`${icon('Smile',19,2)}<span>${t('Peces','Piezas')}</span>${tokens.length?`<b>${tokens.length}</b>`:''}`,'tool')}${btn('go:pieces',`${icon('FlipHorizontal2',19,2)}<span>${t('Gira','Girar')}</span>`,'tool')}${btn('go:pieces',`${icon('Strikethrough',19,2)}<span>${t('Ratlla','Tachar')}</span>`,'tool')}${btn('signs',`${icon('CircleHelp',19,2)}<span>${t('Signes','Signos')}</span>`,'tool')}</div>`
 return page(top(t('Missatge nou','Mensaje nuevo'),btn('continue',t('Següent','Siguiente'),'navLink'),glass('back','X',t('Surt','Salir'),18)),`${to}<div class="composeArea">${stamp(t('Esborrany','Borrador'),'')}${question}${drawing}${paragraph(t('Qui el rebi veurà primer la pregunta i després el dibuix. La resposta, al final.','Quien lo reciba verá primero la pregunta y después el dibujo. La respuesta, al final.'),'center')}</div>`,tools+big('continue',t('Escriu la solució','Escribir la solución'),'ArrowRight',true),'create')
}
function pieces(){
 const items=edit.scene.tokens.map((p,i)=>btn('token:'+i,esc(p.content),tools===i?'on':'')).join('')
 const palette=['🍯','🍞','🧀','🍋','🐟','🍐','🌊','🍵','🌞','🌙','🌧️','🔥','🏠','🚪','👁️','🖐️','🥚','🦁','🐦','🦴','🗝️','💌','💋','💙','⚓','🐂','🎭','⛪','+','−','×','=']
 const cats=['Clock','Smile','Cat','Apple','Bike','Plane','Lightbulb','Hash'].map((n,i)=>`<span class="${i===1?'on':''}">${icon(n,17,1.9)}</span>`).join('')
 return `<div class="picker">${edit.scene.tokens.length?art(edit,'jumbo small'):''}<div class="tokens">${items}</div>${items?`<div class="tools">${btn('flip',icon('FlipHorizontal2',17,2.1)+t('Gira','Girar'),'chip')}${btn('strike',icon('Strikethrough',17,2.1)+t('Ratlla','Tachar'),'chip')}${btn('remove',icon('Trash2',17,2.1)+t('Treu','Quitar'),'chip danger')}</div>`:''}<form id="tokenForm"><input name="token" autocomplete="off" maxlength="12" placeholder="${t('Lletra, emoji o paraula','Letra, emoji o palabra')}" aria-label="${t('Peça','Pieza')}">${btn('add',icon('ArrowUp',17,3),'send ready',t('Afegeix','Añadir'))}</form><div class="emojiPad"><small>${t('Freqüents','Frecuentes')}</small><div class="palette">${palette.map(x=>btn('add:'+x,x)).join('')}</div><div class="cats">${cats}</div></div></div>`
}
function details(){
 const type=`<label class="line"><span class="label">${t('Categoria','Categoría')}</span><select data-field="category">${Object.keys(categories).slice(1).map(k=>`<option value="${k}" ${edit.category===k?'selected':''}>${t(...categories[k])}</option>`).join('')}</select>${icon('ChevronsUpDown',15,2.2)}</label>`
 const answer=`<div class="answerPreview">${art(edit,'jumbo small')}<span>=</span><b>${esc(edit.answer)||'?'}</b></div>`
 const inputs=group(field('answer',t('Resposta','Respuesta'),edit.answer,t('Quina és la solució?','¿Cuál es la solución?'),false,46))+group(field('explanation',t('Com es llegeix?','¿Cómo se lee?'),edit.explanation,t('Explica el truc…','Explica el truco…'),true,230))+group(type+field('author',t('Signatura','Firma'),edit.author,t('El teu nom','Tu nombre'),false,26))
 return navPage(t('La solució','La solución'),`${answer}<div class="form">${inputs}${paragraph(t('La resposta només apareix quan l’altra persona acaba la partida.','La respuesta solo aparece cuando la otra persona termina la partida.'))}</div>`,big('review',t('Revisa el missatge','Revisar el mensaje'),'Eye',true),'','','details')
}
function preview(){
 const p=getDraft()
 g&&(g.shown=1e9)
 const msgs=[M('s',stamp(t('Vista prèvia','Vista previa'),'· '+t('així ho rebrà','así lo recibirá'))),M('b',t('A veure si el treus!','¡A ver si lo sacas!')),M('b',esc(p.clue)),M('j',art(p,'jumbo'))]
 return page(sender(esc(p.author),esc(Array.from(p.author)[0].toUpperCase()),backBtn(),go('details'),glass(go('create'),'Pencil',t('Edita','Editar'),18)),`<div class="messages">${renderStatic(msgs)}</div><div class="fauxComposer"><span>${words(p)}</span>${icon('ArrowUp',15,3)}</div>`,`<div class="pair">${btn('try',t('Prova’l','Pruébalo'),'big glassy')}${big(go('invite'),t('Envia’l','Envíalo'),'Send',true)}</div>`,'chat done preview')
}

/* ---------- Daily thread, rules and preferences ---------- */
function notificationOption(){
 return play?'':check('alarm',t('Avisa’m a les 8:34','Avísame a las 8:34'),prefs.alarm,'Bell','green')
}
function info(){
 const daily=!g||g.mode==='daily'
 const avatar=daily?'daily':g.mode==='backissue'?'cal':esc(Array.from(g.p.author||'J')[0].toUpperCase())
 const text=daily?name(0):g.mode==='backissue'?name(4):esc(g.p.author)
 const title=daily?t('Cada matí a les 8:34','Cada mañana a las 8:34'):words(g.p)
 const about=daily?t('Tens sis intents per resoldre el jeroglífic d’avui. Si t’encalles, demana una pista.','Tienes seis intentos para resolver el jeroglífico de hoy. Si te atascas, pide una pista.'):t('Tens sis intents per trobar la resposta.','Tienes seis intentos para dar con la respuesta.')
 const action=(id,ico,label)=>btn(go(id),`${icon(ico,21,2)}<span>${label}</span>`,'action')
 const actions=`<div class="actions">${action('help','CircleHelp',t('Regles','Reglas'))}${action('stats','ChartNoAxesColumn',t('Ratxa','Racha'))}${action('archive','Calendar',name(4))}${action('guide','Lightbulb',t('Exemple','Ejemplo'))}</div>`
 return page(top(''),`<div class="contactCard">${face(avatar,'xl')}<h1>${text}</h1><p>${title}</p></div>${actions}<div class="quoteCard">${bubble(about,false,'tail solo')}</div>${group(notificationOption()+simple(go('help'),'CircleHelp',t('Com s’hi juga?','¿Cómo se juega?'),'',true,'sky')+simple(go('stats'),'ChartNoAxesColumn',t('Estadístiques','Estadísticas'),(play?historyForPlayer().streak:6)+' '+t('dies','días'),true,'ochre')+simple(go('guide'),'Lightbulb',t('Un exemple resolt','Un ejemplo resuelto'),'',true,'coral'))}`,'','infoPage')
}
function help(){
 const eg=example()
 const guess=t('More','Caminaré')
 const rec=buildGuessRecord(guess,{...eg,id:'x'})
 const legend=['correct','present','absent'].map((s,i)=>`<div class="legend"><span class="tiles mini"><span class="t ${s}">${['M','O','R'][i]}${prefs.contrast?`<em>${['✓','↔','·'][i]}</em>`:''}</span></span><span><b>${meaning(s)}</b><small>${[t('La lletra ja és on toca.','La letra ya está en su sitio.'),t('Hi és, però en una altra casella.','Está, pero en otra casilla.'),t('No surt a la resposta.','No sale en la respuesta.')][i]}</small></span></div>`).join('')
 const msgs=[M('b',t('Llegeix les peces d’esquerra a dreta. Mira aquest exemple.','Lee las piezas de izquierda a derecha. Mira este ejemplo.')),M('j',art(eg,'jumbo small')),...attemptMessages(rec,guess,eg),M('b',t('El color de cada lletra et dona una pista. Prova amb mel i una O.','El color de cada letra te da una pista. Prueba con cama y león.'))]
 const body=`<div class="messages">${renderStatic(msgs)}</div>${sub(t('Després de cada intent','Después de cada intento'))}<div class="legends">${legend}</div>${group(simple('signs','ArrowLeftRight',t('Girs, ratlles i signes','Giros, tachados y signos'),'',true,'lilac')+simple(go('guide'),'Lightbulb',t('Un exemple resolt','Un ejemplo resuelto'),'',true,'coral'))}${paragraph(t('Sis intents al repte diari. A la història i als clàssics, tants com vulguis.','Seis intentos en el reto diario. En la historia y los clásicos, tantos como quieras.'))}`
 return navPage(t('Com s’hi juga?','¿Cómo se juega?'),body,big('back',t('Entesos','Entendido'),'',true),'','','howto')
}
function settings(){
 const items=group(simple(go('stats'),'ChartNoAxesColumn',t('Estadístiques','Estadísticas'),'',true,'ochre')+simple(go('help'),'CircleHelp',t('Com s’hi juga?','¿Cómo se juega?'),'',true,'sky')+simple(go('guide'),'Lightbulb',t('Un exemple resolt','Un ejemplo resuelto'),'',true,'coral')+simple(go('install'),'Smartphone',t('A la pantalla d’inici','En la pantalla de inicio'),'',true,'green'))
 const classic=play?group(`<a href="./clasico/" class="line"><span class="glyph slate">${icon('BookOpen',18,2.1)}</span><span class="label">${t('Versió clàssica','Versión clásica')}</span>${icon('ArrowUpRight',16,2.4)}</a>`):''
 const langs=bar('lang',[['Català','ca'],['Castellano','es']],prefs.lang)
 const themes=bar('theme',[[t('Clar','Claro'),'light'],[t('Fosc','Oscuro'),'dark'],[t('Sistema','Sistema'),'system']],prefs.theme)
 const sampleRow=`<div class="hcSample">${tiles({evaluation:[{char:'B',status:'correct'},{char:'L',status:'present'},{char:'A',status:'absent'},{char:'U',status:'correct'}]},{symbols:prefs.contrast,cls:'mini'})}<span>${prefs.contrast?t('Blau, taronja i símbols','Azul, naranja y símbolos'):t('Verd, ambre i gris','Verde, ámbar y gris')}</span></div>`
 return navPage(name(7),`<h3 class="groupTitle">${t('Idioma','Idioma')}</h3>${langs}<p class="note">${t('Cada idioma té el seu repte, la seva història i el seu teclat.','Cada idioma tiene su reto, su historia y su teclado.')}</p><h3 class="groupTitle">${t('Aparença','Aspecto')}</h3>${themes}${group(check('contrast',t('Contrast alt','Alto contraste'),prefs.contrast,'Contrast','slate')+sampleRow)}${play?'':group(notificationOption())}${items}${classic}<div class="colophon">${face('daily','tiny')}<span>${name(1)} · 8:34</span>${play?`<a href="./propuesta/" class="textLink">${t('Veure el disseny','Ver el diseño')}</a>`:btn('index',t('Les 48 pantalles','Las 48 pantallas'),'textLink')}</div>`,'','','','settings')
}
function statistics(){
 const history=play?historyForPlayer():null
 const scores=history?.distribution||statsDemo
 const wins=scores.reduce((a,b)=>a+b,0),total=history?.total??wins+4
 const run=history?.streak??6
 const nums=[[total,t('Jugades','Jugadas')],[Math.round(wins*100/Math.max(1,total))+'%',t('Encerts','Aciertos')],[history?.best??12,t('Millor ratxa','Mejor racha')]]
 const week=history?.week??[['dj','jue',1],['dv','vie',1],['ds','sáb',1],['dg','dom',1],['dl','lun',1],['dt','mar',1],['dc','mié',2]]
 const streak=`<div class="streak"><div class="big"><b>${run}</b><span>${run===1?t('dia seguit','día seguido'):t('dies seguits','días seguidos')}<small>${t('al repte diari','en el reto diario')}</small></span></div><div class="week">${week.map(([ca,es,v])=>`<span class="${v===2?'today':v===1?'on':''}"><i>${v===2?'8:34':v===1?icon('Check',12,3.2):'·'}</i><small>${t(ca,es)}</small></span>`).join('')}</div></div>`
 const strip=`<div class="statsStrip">${nums.map(([n,w])=>`<span><b>${n}</b>${w}</span>`).join('')}</div>`
 const max=Math.max(1,...scores)
 const response=play?(run?t('Un altre demà?','¿Otro mañana?'):t('Encerta el repte del dia per començar una ratxa.','Acierta el reto del día para empezar una racha.')):t('Sis dies seguits! Un altre encert i ja en tindràs set.','¡Seis días seguidos! Un acierto más y completas la semana.')
 const chart=scores.map((val,i)=>`<div class="bar${val===max?' best':''}"><span>${i+1}</span><div><i style="width:${Math.max(9,val/max*100)}%"><b>${val}</b></i></div></div>`).join('')
 return navPage(t('Estadístiques','Estadísticas'),`${streak}<div class="messages">${renderStatic([M('b',response)])}</div>${strip}${sub(t('Encerts per intent','Aciertos por intento'))}<div class="distribution">${chart}</div>${sub(name(3))}<div class="threads">${thread(go('story'),face('story'),t('L’edició perduda','La edición perdida'),journey().totalSolved+'/36',`${pips(6,journey().pagesFound,'pages')} ${journey().pagesFound} ${t('de 6 pàgines','de 6 páginas')}`)}</div>`,'','','','stats')
}
function guide(){
 const pieces={scene:{layout:'row',tokens:[
   {content:t('🦆','🐈'),kind:'emoji'},{content:'−',kind:'operator'},
   {content:t('EC','TO'),kind:'text'},{content:'+',kind:'operator'},
   {content:t('🧊','🦁'),kind:'emoji'}
 ]}}
 const msgs=[
   M('b',t('Qui té ales i una aurèola?','¿Qué barco transportaba tesoros por el Atlántico?')),
   M('j',art(pieces,'jumbo small')),
   M('b',t('Un ànec i un glaçó?','¿Un gato y un león?'),{mine:true}),
   M('b',t('Llegeix el signe menys. Treu <b>EC</b> d’<b>ÀNEC</b>. Què queda?','Fíjate en el signo menos. Quita <b>TO</b> de <b>GATO</b>. ¿Qué queda?')),
   M('b',t('ÀN','GA'),{mine:true}),
   M('b',t('Ara afegeix-hi el que hi ha al glaçó, <b>GEL</b>.','Ahora añade <b>LEÓN</b>.')),
   M('b',t('ÀN + GEL = ÀNGEL','GA + LEÓN = GALEÓN'),{mine:true}),
   M('b',t('Exacte! 👏','¡Eso es! 👏'))
 ]
 return page(top(t('Un exemple resolt','Un ejemplo resuelto')),`<div class="messages">${renderStatic(msgs)}</div>`,big(go('daily'),t('Juga al d’avui','Jugar al de hoy'),'MessageCircle',true),'guide')
}

/* ---------- Sheets, menus and banners ---------- */
function overlays(id){
 const actionClose=()=>glass('close','X',t('Tanca','Cerrar'),16,'close')
 let title='',content='',action=actionClose(),kind='sheet'
 if(id==='hints'||id==='extras'){
   kind='menu'
   const s=g.state,limit=Math.min(3,letters(g.p.answer).length)
   const opt=(code,av,text,muted,disabled)=>btn(code,`${av}<span><b>${text}</b><small>${muted}</small></span>`,'menuItem','',disabled?'disabled':'')
   const hintItems=opt('hint:author',face('daily','mini'),g.mode==='daily'?t('Una pista escrita','Una pista escrita'):t('Una pista del repte','Una pista del reto'),s.extraHintUsed?t('Ja és al xat','Ya está en el chat'):t('Una altra manera de mirar-ho','Otra manera de verlo'),s.extraHintUsed)+opt('hint:letter',face('Aa','mini'),t('Descobreix una lletra','Descubre una letra'),s.revealedIndices.length+' de '+limit+t(' utilitzades',' usadas'),s.revealedIndices.length>=limit)
   if(id==='hints'){title=t('Una pista?','¿Una pista?');content=hintItems}
   else{title=t('Al missatge','En el mensaje');content=hintItems+opt(go('help'),face('help','mini'),t('Com s’hi juga?','¿Cómo se juega?'),t('Les regles en un minut','Las reglas en un minuto'))+opt(go('create'),face('pen','mini'),t('Crea’n un','Crea uno'),t('Envia-li un repte','Envíale un reto'))}
   return `<div class="veil menuVeil" role="dialog" aria-modal="true" aria-labelledby="sheetTitle"><button type="button" class="underlay" aria-label="${t('Tanca','Cerrar')}" data-do="close" tabindex="-1"></button><section class="menu"><h2 id="sheetTitle">${title}</h2>${content}</section>${btn('close',t('Cancel·la','Cancelar'),'menuDismiss')}</div>`
 }
 if(id==='unlocked'){
   const j=journey(),l=j.levels[locked]
   return `<div class="veil bannerVeil"><button type="button" class="underlay" aria-label="${t('Tanca','Cerrar')}" data-do="close"></button><section class="banner" role="dialog" aria-modal="true" aria-labelledby="sheetTitle"><header><span class="appIcon">${dayMark}</span><b>${name(1)}</b><time>${t('ara','ahora')}</time></header><div class="bannerBody">${face(locked,'mini')}<span><b id="sheetTitle">${esc(l.title)}</b><p>${esc(l.intro)}</p></span></div>${photo(locked,'bannerPhoto',l.title)}<small>${t('Nova parada · ','Nueva parada · ')}${j.totalSolved} ${t('encerts en total','aciertos en total')}</small></section><div class="bannerActions">${btn('level:'+locked,icon('MessageCircle',18,2.1)+t('Obre el missatge','Abrir el mensaje'),'big solid')}${btn('close',t('Més tard','Más tarde'),'big glassy')}</div></div>`
 }
 if(id==='filters'){
   title=t('Filtres','Filtros');content=filters();action=btn('reset',t('Neteja','Limpiar'),'navLink')
 }else if(id==='share'||id==='invite'){
   title=id==='invite'?t('Envia el repte','Envía el reto'):t('Comparteix','Compartir');content=sharing(id==='invite')
 }else if(id==='locked'){
   title='';content=milestone(id)
 }else if(id==='pieces'){
   title=t('Peces','Piezas');content=pieces();action=btn('close',t('Fet','Listo'),'navLink strong')
 }else if(id==='skip'){
   title=t('El deixem per després?','¿Lo dejamos para después?')
   const other=nextInLevel(chapter(),g.p,progress)
   content=paragraph(t('Et guardo els intents i les pistes. Pots tornar-hi quan vulguis.','Te guardo los intentos y las pistas. Puedes volver cuando quieras.'))+big(other?'nextSlot':go('level'),other?t('Passa al següent','Pasar al siguiente'):chapter().title,'ArrowRight',true)+btn('close',t('M’ho torno a mirar','Voy a pensarlo'),'big glassy')
 }else if(id==='install'){
   title=t('A la pantalla d’inici','En la pantalla de inicio')
   const apps=Array.from({length:7},(_,i)=>`<span class="ghost g${i}"></span>`)
   apps.splice(5,0,`<span class="mine"><span class="appIcon">${dayMark}</span><small>${name(1)}</small></span>`)
   content=`<div class="homeScreen">${apps.join('')}</div>${paragraph(t('Obre el joc des de la seva icona i jugaràs a pantalla completa, sense barres del navegador.','Abre el juego desde su icono y jugarás a pantalla completa, sin barras del navegador.'),'center')}<ol class="steps"><li>${btn('installHelp',`<span class="glyph sky">${icon('Share',17,2.1)}</span><span>${t('Toca <b>Comparteix</b> al navegador','Toca <b>Compartir</b> en el navegador')}</span>`)}</li><li>${btn('installHelp',`<span class="glyph green">${icon('SquarePlus',17,2.1)}</span><span>${t('Tria <b>Afegeix a la pantalla d’inici</b>','Elige <b>Añadir a pantalla de inicio</b>')}</span>`)}</li></ol>${big('close',t('Entesos','Entendido'),'',true)}`
 }else if(id==='photo'){
   title=chapter().title;content=photo(level,'wide',title)+paragraph(chapter().intro)
 }else if(id==='signs'){
   title=t('Com es llegeix?','¿Cómo se lee?')
   content=group([[t('ROC ←','SOL ←'),t('Del revés: COR','Al revés: LOS')],['<s>☕</s>',t('Treu aquesta peça','Quita esa pieza')],['A / B',t('A sobre de B','A sobre B')],['²He',t('Pot ser heli o He','Puede ser helio o He')],['🫙 🐟',t('Mira què hi ha a dins','Fíjate en lo que hay dentro')]].map(([a,b])=>`<div class="line sign"><strong>${a}</strong><span class="label">${b}</span></div>`).join(''))
 }else if(id==='find'){
   title=t('Cerca a l’arxiu','Buscar en el archivo')
   const caption=t('Número o paraules de la pregunta','Número o palabras de la pregunta')
   content=`<form id="jumpForm"><input name="query" type="search" enterkeyhint="search" value="${esc(filter.query||'')}" maxlength="80" autocomplete="off" placeholder="${caption}" aria-label="${caption}"><button class="big solid" type="submit"><span>${t('Cerca','Buscar')}</span></button></form>`
 }else if(id==='jump'||id==='jumpBook'){
   title=t('Ves al número','Ir al número')
   const max=id==='jump'?filtered().length:books[volume][1].size
   content=`<form id="jumpForm"><input name="number" inputmode="numeric" type="number" min="1" max="${max}" placeholder="1 – ${max}" aria-label="Número" required><button class="big solid" type="submit"><span>${t('Ves-hi','Ir')}</span></button></form>`
 }else if(id==='copyText'){
   title=t('Copia el text','Copia el texto');content=`<textarea class="manual" readonly>${esc(currentHint)}</textarea>`
 }else return ''
 return `<div class="veil"><button type="button" class="underlay" aria-label="${t('Tanca','Cerrar')}" data-do="close"></button><section class="sheet ${id}" role="dialog" aria-modal="true" aria-labelledby="sheetTitle"><div class="handle"></div><header><h2 id="sheetTitle">${title}</h2>${action}</header>${content}</section></div>`
}

const views={inbox,info,story,level:levelView,page:pagePrize,album,newspaper,article,print:printPage,archive,source,classics,volume:volumePage,booklet,create:creator,details,preview,stats:statistics,settings,help,guide}
let lastStudio=''
function paintStudio(){
 if(flat)return
 const active=list.find(x=>x.id===menuActive())||list.find(x=>x.id===view)||list[0]
 if(lastStudio===active.id+prefs.lang)return
 lastStudio=active.id+prefs.lang
 const chapterNo=Math.ceil(active.n/3)
 studio.innerHTML=`<div class="studioMain">
  ${btn('sample:inbox',`<span class="appIcon">${dayMark}</span><span><b>Jeroglífics</b><small>8:34 · propuesta SMS</small></span>`,'studioBrand')}
  <div class="chapterName"><span>${pad(chapterNo)}</span>${active.group}</div><h1>${active.title}</h1>
  <p>${active.copy}</p>
  <div class="move">${ib('prevSample','ArrowLeft','Vista anterior',20)}<span><b>${pad(active.n)}</b> / ${list.length}</span>${ib('nextSample','ArrowRight','Vista siguiente',20)}</div>
  <div class="dotsNav">${spreads.map((s,j)=>`<i class="${j+1===chapterNo?'on':''}"></i>`).join('')}</div>
  <button type="button" class="studioIndex" data-do="index">${icon('LayoutGrid',17)} Todas las pantallas</button>
 </div>
 <div class="tip">Toca, escribe y responde dentro del teléfono. Con ← y → recorres las 48 vistas.</div>`
}
function picker(){
 const contents=spreads.map(([title,items],j)=>`<h2><span>${pad(j+1)}</span>${title}</h2>${items.map(([id,n],i)=>btn('sample:'+id,'<small>'+pad(j*3+i+1)+'</small><span>'+n+'</span>'+icon('ChevronRight',15,2.4),id===menuActive()?'active':'')).join('')}`).join('')
 return `<aside class="pickerIndex" lang="es"><header><b>Todas las pantallas</b>${glass('index','X','Cerrar',16)}</header><div>${contents}</div></aside>`
}
function fit(){
 for (const el of phone.querySelectorAll('.rebus')){
   const child=el.firstElementChild
   child.style.fontSize=''
   if(!el.clientWidth)continue
   const maxH=parseFloat(getComputedStyle(el).maxHeight)||900
   for(let pass=0;pass<4;pass++){
     const ref=parseFloat(getComputedStyle(child).fontSize)
     const scale=Math.min(1,(el.clientWidth-2)/child.scrollWidth,maxH/child.scrollHeight)
     if(scale>=.995)break
     child.style.fontSize=Math.floor(ref*scale*10)/10+'px'
   }
 }
 for(const el of phone.querySelectorAll('.tiles:not(.mini)')){
   const box=el.closest('.messages,.grid,.peek,.thread,.hcSample')||el.parentNode
   const n=el.querySelectorAll('.t').length,gaps=el.querySelectorAll('.gap').length
   const room=(box.clientWidth||300)*(el.closest('.grid,.thread')?1:.82)
   const groups=Array.from(el.querySelectorAll('.feedbackWord'),w=>w.childElementCount)
   if(groups.length){
     const single=(room-8*(groups.length-1)-2*(n-groups.length))/n
     const longest=Math.max(...groups)
     const size=single>=18?single:(room-2*(longest-1))/longest
     el.style.setProperty('--tile',Math.max(15,Math.min(24,Math.floor(size)))+'px')
   }else{
     const size=Math.min(el.closest('.grid')?24:34,(room-gaps*8-3*(n-1))/n)
     el.style.setProperty('--tile',Math.max(8,size)+'px')
   }
 }
}
function resize(){
 if(!flat&&window.innerWidth>=830&&window.innerHeight>=520){
   document.body.style.setProperty('--scale',Math.min(1,(window.innerHeight-70)/876,(window.innerWidth-440)/417))
 }
 if(window.visualViewport)document.documentElement.style.setProperty('--win',visualViewport.height+'px')
 sizeKeyboard()
 fit()
}
function render(chosen='',returnTo){
 const editing=!!$('.smsInput:focus')&&!sheet&&phone.dataset.view===view
 const active=menuActive()
 const dark=prefs.theme==='dark'||prefs.theme==='system'&&useDark.matches
 if(play)setCalendarDate(edition,prefs.lang)
 phone.classList.toggle('dark',dark);phone.classList.toggle('hc',prefs.contrast)
 document.body.classList.toggle('darkStage',dark)
 phone.dataset.view=view
 document.documentElement.lang=prefs.lang
 document.querySelector('meta[name=theme-color]').content=dark?'#000000':'#ffffff'
 document.title=name(1)+' · '+(play?'8:34':list.find(x=>x.id===active)?.title||'8:34')
 const content=games.includes(view)?gamePage():(views[view]||inbox)()
 const clock=['mission','page','story','level','album','newspaper','article','print'].includes(view)?(view==='page'?'10:31':'10:12'):['create','details','preview','received'].includes(view)?'18:07':view==='daily'&&g.state.events.length?'8:35':'8:34'
 phone.innerHTML=status(clock)+content+`<div class="home" aria-hidden="true"></div>`+(sheet?overlays(sheet):'')+(indexOpen?picker():'')
 phone.classList.toggle('sheetOpen',!!sheet)
 if(sheet||indexOpen)phone.querySelector('.page').inert=true
 if(indexOpen&&sheet)phone.querySelector('.veil').inert=true
 if(editing)phone.querySelector('.smsInput')?.focus({preventScroll:true})
 const preview=phone.querySelector('.draftPreview')
 if(preview)followCaret(preview)
 const scroll=phone.querySelector('.scroll'),foot=phone.querySelector('.page:not(.chat) .foot')
 if(foot)scroll.style.setProperty('--footH',foot.offsetHeight+'px')
 fit()
 if(party&&!sheet&&games.includes(view)&&g.state.status==='won'){
   if(calm.matches)phone.querySelector('.page').insertAdjacentHTML('beforeend',stillConfetti())
   else setTimeout(confetti,350)
 }
 party=false
 if(returnTo!=null)scroll.scrollTop=returnTo
 else if(games.includes(view)||view==='page')scroll.scrollTop=scroll.scrollHeight
 else if(sheet)scroll.scrollTop=savedScroll
 if(indexOpen)phone.querySelector('.pickerIndex .active')?.scrollIntoView({block:'center'})
 edge(scroll)
 if(sheet==='copyText')phone.querySelector('textarea').select()
 if(sheet==='find'||sheet==='jump'||sheet==='jumpBook')phone.querySelector('#jumpForm input')?.focus({preventScroll:true})
 paintStudio()
 if(play){
   persist()
   updateLocation()
   return
 }
 const id=list.some(x=>x.id===active)?active:view
 if(location.hash!=='#'+id){
   try {window.history.replaceState(null,'','#'+id)}catch{}
 }
}
function selectSample(dir){
 const i=list.findIndex(x=>x.id===menuActive())
 sample(list[(i+dir+list.length)%list.length].id)
}
function changeSlot(l,k){
 level=l;slot=k
 if(view==='mission')navigate('mission','replace')
 else navigate('mission')
}
function selectArchive(i){
 picked=i;archivePage=Math.floor(i/8)
 navigate('backissue',view==='backissue'?'replace':'push')
}
function changeIssue(dir){
 const b=books[volume][1],arr=tab==='all'?b.all:b.numbers
 issue=arr[(arr.indexOf(issue)+dir+arr.length)%arr.length]
 if(view==='practice'||view==='crop')navigate('practice','replace')
 else render()
}
function editToken(name){
 const token=edit.scene.tokens[tools]
 if(!token)return
 if(name==='remove'){edit.scene.tokens.splice(tools,1);tools=Math.max(0,tools-1)}
 else token[name]=!token[name]
 render()
}
function addToken(s){
 if(!s||!s.trim())return
 if(edit.scene.tokens.length>=10)return notify(t('Fins a 10 peces','Hasta 10 piezas'))
 const c=s.trim().slice(0,12)
 const kind=/^[+−=×÷-]$/.test(c)?'operator':/\p{Extended_Pictographic}/u.test(c)?'emoji':'text'
 tools=edit.scene.tokens.push({content:c.toUpperCase(),kind})-1;render()
}
async function shareOrCopy(id){
 const invite=sheet==='invite'
 const text=invite&&id==='copy'&&location.protocol!=='file:'?challengeUrl(getDraft(),location.href):shareText(invite)
 if(id==='share-device'&&navigator.share){
   try{await navigator.share({text});return}catch(err){if(err.name==='AbortError')return}
 }
 if(id==='copy'){
   try{await navigator.clipboard.writeText(text);notify(t('Copiat','Copiado'));return}catch{}
 }
 currentHint=text;showPanel('copyText')
}
function dispatch(cmd){
 const [id,v]=cmd.split(':')
 const num=Number(v)
 switch(id){
  case 'sample':return sample(v)
  case 'index':indexOpen=!indexOpen;return render()
  case 'prevSample':return selectSample(-1)
  case 'nextSample':return selectSample(1)
  case 'go':if(v==='hints'&&g?.hold)return;return navigate(v)
  case 'close':return clearSheet()
  case 'back':return back()
  case 'cancelSearch':{
    const search=$('.inboxSearch input')
    search.value='';search.blur();searchInbox('')
    return
  }
  case 'openIssue':filter=baseFilter();return selectArchive(num-1)
  case 'moreResults':{
    filter={...baseFilter(),query:$('.inboxSearch input').value.trim()}
    archivePage=0
    return navigate('archive')
  }
  case 'focus':{
    const input=$('.smsInput')
    if(input&&!input.matches(':focus'))input.focus({preventScroll:true})
    return
  }
  case 'foldKeyboard':{
    $('.smsInput')?.blur()
    $('.chat').classList.add('folded')
    return
  }
  case 'key':return typeKey(cmd.slice(4))
  case 'hint':if(g.hold)return;return hint(v)
  case 'copy':case 'share-device':return shareOrCopy(id)
  case 'level':if(!chapter(num).available){locked=num;return showPanel('locked')};level=num;return navigate('level')
  case 'suggest':{
    const p=journey().suggested
    if(p){level=p.story.level-1;slot=p.story.slot-1;return navigate('mission')}
    return navigate('story')
  }
  case 'slot':return changeSlot(level,num)
  case 'nextSlot':{
    const p=nextInLevel(chapter(),g.p,progress)
    if(!p)return navigate('level')
    return changeSlot(level,p.story.slot-1)
  }
  case 'news':articleNo=num;return navigate('article')
  case 'read':articleNo=num;return render()
  case 'print':return window.print()
  case 'filter':filterDraft.category=v;break
  case 'difficulty':filterDraft.difficulty=num;break
  case 'press':case 'pending':filterDraft[id]=!filterDraft[id];break
  case 'reset':filterDraft=baseFilter();break
  case 'all':filter=baseFilter();archivePage=0;break
  case 'apply':filter={...filterDraft};archivePage=0;return clearSheet()
  case 'prevArchive':case 'nextPage':{
    const count=Math.ceil(filtered().length/8)
    if(!count)return
    archivePage=(archivePage+count+(id==='prevArchive'?-1:1))%count
    break
  }
  case 'archive':return selectArchive(num)
  case 'random':{
    const n=filtered().length
    if(n)return selectArchive(Math.floor(Math.random()*n))
    return
  }
  case 'nextArchive':{
    if(g.mode==='daily')filter=baseFilter()
    const items=filtered()
    if(!items.length){filter=baseFilter();return navigate('archive')}
    if(g.mode==='daily')return selectArchive((g.p.number)%items.length)
    const idx=items.findIndex(p=>p.id===g.p.id)
    return selectArchive(idx<0?picked%items.length:(idx+1)%items.length)
  }
  case 'volume':volume=num;issue=practiceMap['last'+volume]||(volume?books[num][1].numbers[0]:123);tab='emoji';return navigate('volume')
  case 'tab':tab=v;if(tab==='emoji'&&!books[volume][1].native.has(issue))issue=123;break
  case 'issue':return changeIssue(num)
  case 'randomIssue':return changeIssue(Math.floor(Math.random()*(tab==='all'?books[volume][1].size:books[volume][1].numbers.length)))
  case 'pickIssue':issue=num;break
  case 'nextIssue':tab='emoji';return changeIssue(1)
  case 'viewSample':issue=123;volume=0;return navigate('crop')
  case 'reveal':g.info=true;g.shown=Math.min(g.shown,999);break
  case 'retry':g.info=false;break
  case 'continue':{
    if(!edit.clue.trim())return notify(t('Escriu la pregunta','Escribe la pregunta'))
    if(!edit.scene.tokens.length)return showPanel('pieces')
    return navigate('details')
  }
  case 'review':{
    if(!letters(edit.answer))return notify(t('Falta la resposta','Falta la respuesta'))
    return navigate('preview')
  }
  case 'try':custom=getDraft();delete progress.draft;return navigate('received')
  case 'add':return addToken(v||$('#tokenForm input').value)
  case 'token':tools=num;break
  case 'remove':case 'strike':return editToken(id)
  case 'flip':return editToken('flipX')
  case 'switchLang':case 'lang':{
    const lang=id==='switchLang'?t('es','ca'):v
    if(lang===prefs.lang)return
    persist()
    prefs.lang=lang;fresh();view=id==='switchLang'?'inbox':'settings';break
  }
  case 'theme':prefs.theme=v;break
  case 'contrast':prefs.contrast=!prefs.contrast;break
  case 'alarm':prefs.alarm=!prefs.alarm;notify(t('Avís de mostra · no s’enviarà cap notificació','Aviso de muestra · no se enviarán notificaciones'));break
  case 'installHelp':return notify(t('Fes-ho des del menú del navegador.','Usa el menú del navegador.'))
  default:return showPanel(id)
 }
 render()
}
document.addEventListener('click',e=>{
 const hit=e.target.closest('[data-do]')
 if(hit&&!hit.disabled)dispatch(hit.dataset.do)
})
document.addEventListener('focusin',e=>{
 if(!e.target.matches('.smsInput'))return
 inputHeight ||= window.visualViewport?.height||window.innerHeight
 $('.chat')?.classList.remove('folded')
 sizeKeyboard()
})
document.addEventListener('focusout',e=>{
 if(!e.target.matches('.smsInput'))return
 requestAnimationFrame(()=>{
   if(!$('.smsInput:focus')){inputHeight=0;sizeKeyboard()}
 })
})
document.addEventListener('pointerdown',e=>{
 if(e.target.closest('.composer .send')&&$('.smsInput:focus'))e.preventDefault()
})
document.addEventListener('input',e=>{
 if(e.target.matches('.smsInput'))return !e.isComposing&&editMessage(e.target)
 if(e.target.closest('.inboxSearch'))return searchInbox(e.target.value)
 const key=e.target.dataset.field
 if(['clue','answer','category','author','explanation','to'].includes(key))edit[key]=e.target.value
})
document.addEventListener('compositionend',e=>{
 if(e.target.matches('.smsInput'))editMessage(e.target)
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 if(e.target.matches('.composer'))return submit()
 if(e.target.matches('.inboxSearch'))return e.target.querySelector('input').blur()
 if(e.target.id==='tokenForm')return dispatch('add')
 const input=new FormData(e.target)
 if(sheet==='find'){
   filter={...filter,query:String(input.get('query')||'').trim()}
   archivePage=0
   return clearSheet()
 }
 const i=Number(input.get('number'))
 if(sheet==='jump'){archivePage=Math.floor((i-1)/8)}
 else {
   const b=books[volume][1]
   if(tab==='emoji'&&!b.native.has(i))return notify(t('Aquesta fitxa no té emojis.','Esta ficha no tiene emojis.'))
   issue=i
 }
 clearSheet()
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&e.target.closest('.inboxSearch')){e.preventDefault();return dispatch('cancelSearch')}
 if(e.key==='Escape'){e.preventDefault();return back()}
 if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing||e.target.matches('input,textarea,select'))return
 if(!play&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();return selectSample(e.key==='ArrowLeft'?-1:1)}
 if(sheet||indexOpen||!games.includes(view)||g.state.status!=='playing'||g.info||g.hold)return
 if(e.target.closest('button')&&(e.key==='Enter'||e.key===' '))return
 const k=e.key==='Enter'?'send':e.key==='Backspace'?'del':e.key===' '?'space':e.key.length===1?e.key:null
 if(k){e.preventDefault();typeKey(k)}
})
let startX
phone.addEventListener('touchstart',e=>{startX=e.touches[0]?.clientX},{passive:true})
phone.addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].clientX-startX
 if(Math.abs(dx)>72&&view==='article'&&!sheet&&!indexOpen)swipeArticle(dx)
},{passive:true})
function swipeArticle(dx){const arrows=phone.querySelectorAll('.pager .glassBtn');arrows[dx<0?1:0]?.click()}
phone.addEventListener('scroll',e=>{if(e.target.classList?.contains('scroll'))edge(e.target)},{capture:true,passive:true})
window.addEventListener('resize',resize)
window.visualViewport?.addEventListener('resize',resize)
useDark.addEventListener('change',()=>{if(prefs.theme==='system')render()})
// Only real game routes can be opened in the published PWA. A link such as
// #win or #solved must never create a win or unlock a neighbourhood.
const publicScreens=['inbox','daily','archive','story','classics','stats','settings','guide','help','album','create']
function updateLocation(){
 const url=new URL(location.href)
 url.search=''
 url.hash=''
 if(view==='received'&&custom&&custom.id!=='draft')url.searchParams.set('custom',params.get('custom'))
 else if(view==='backissue')url.searchParams.set('reto',prefs.lang+'-'+g.p.number)
 else if(view==='mission'||view==='level'){
   url.searchParams.set('modo','historia')
   url.searchParams.set('l',prefs.lang)
   url.searchParams.set('nivel',level+1)
   if(view==='mission')url.searchParams.set('j',slot+1)
 }else if(view==='practice'||view==='volume'||view==='booklet'){
   url.searchParams.set('libro',volume+1)
   url.searchParams.set('ficha',issue)
   url.hash=view
 }else if(view!=='inbox'&&publicScreens.includes(view))url.hash=view
 else if(view==='article'||view==='newspaper'||view==='page'||view==='print')url.hash='album'
 if(location.href!==url.href){
   try{window.history.replaceState(null,'',url.href)}catch{}
 }
}
function refreshDay(){
 const next=editionDate()
 if(getLocalDateKey(next)===getLocalDateKey(edition)){
   const countdown=phone.querySelector('.countdown time')
   if(countdown)countdown.textContent=remaining()
   const info=phone.querySelector('.countdown>b')
   if(info)info.textContent=nextMessage()+' · 8:34'
   return
 }
 persist()
 edition=next
 progress=progressForDay(progress,today(),edition)
 // A previous day's game can still be found in the archive. Keep a draft open
 // in the creator or a different adventure thread when the new edition arrives.
 if(view==='daily'){sheet='';game('daily')}
 for(const entry of historyPath){
   if(entry.view==='daily'){entry.g=null;entry.view='inbox'}
 }
 if(['daily','inbox','stats','archive'].includes(view))render()
 notify(t('Ja tens el repte d’avui.','Ya tienes el reto de hoy.'))
}
function startPlayer(received,linked){
 const requestedLang=params.get('l')
 if(received||linked)prefs.lang=received?.lang||linked[1]
 else if(['ca','es'].includes(requestedLang))prefs.lang=requestedLang
 fresh()
 view='inbox'
 const first=hash()
 if(received){
   custom=received;game('received')
 }else if(linked&&Number(linked[2])>0&&Number(linked[2])<=366){
   picked=Number(linked[2])-1;archivePage=Math.floor(picked/8)
   game('backissue')
 }else if(params.get('modo')==='historia'){
   const n=Number(params.get('nivel'))-1,k=Number(params.get('j'))-1
   view='story'
   if(Number.isInteger(n)&&n>=0&&n<6){
     if(chapter(n).available){
       level=n;view='level'
       if(Number.isInteger(k)&&k>=0&&k<6){slot=k;game('mission')}
     }else{locked=n;sheet='locked'}
   }
 }else if(params.has('libro')){
   const n=Number(params.get('libro'))-1
   if(Number.isInteger(n)&&books[n]){
     volume=n
     const book=books[volume][1],q=Number(params.get('ficha'))
     const full=first==='booklet'&&volume===0
     tab=full?'all':'emoji'
     issue=book.native.has(q)||full&&Number.isInteger(q)&&q>=1&&q<=book.size?q:book.numbers[0]
     view=full?'booklet':'volume'
     if(first==='practice')game('practice')
   }
 }else if(publicScreens.includes(first)){
   view=first
   if(view==='daily')game('daily')
   if(view==='create')edit={...example(),clue:'',answer:'',author:'',explanation:'',scene:{layout:'row',tokens:[]}}
 }else if(first==='install'){view='settings';sheet='install'}
 render()
}
function watchEdition(){
 window.addEventListener('pagehide',()=>persist())
 window.addEventListener('pageshow',refreshDay)
 document.addEventListener('visibilitychange',()=>document.hidden?persist():refreshDay())
 setInterval(refreshDay,30000)
}

const hash=()=>location.hash.replace('#','')
window.addEventListener('hashchange',()=>{
 if(play){
   persist()
   startPlayer(null,null)
 }else sample(hash())
})
resize()
const received=params.get('custom')&&decodeCustomPuzzle(params.get('custom'))
const linked=/^(ca|es)-(\d+)$/.exec(params.get('reto')||'')
if(play){
 startPlayer(received,linked)
 watchEdition()
}else if(received){
 prefs.lang=received.lang;fresh();custom=received;game('received');render()
}else if(linked&&Number(linked[2])>0&&Number(linked[2])<=366){
 prefs.lang=linked[1];fresh();picked=Number(linked[2])-1;archivePage=Math.floor(picked/8);game('backissue');render()
}else sample(hash()||'inbox')
document.fonts?.ready.then(fit)
if(location.protocol!=='file:'&&'serviceWorker' in navigator&&window.isSecureContext&&!shot&&!document.querySelector('script[src*="@vite/client"]')){
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{})
}
