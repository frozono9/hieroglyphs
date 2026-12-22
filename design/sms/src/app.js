import spreads from './guion.json'
import {getDailyPuzzle,getLocalDateKey} from '../../../src/lib/gameEngine'
import {progressForDay} from '../../../src/lib/rotation'
import {editionDate,label,loadBook,saveBook,recordEdition,historyStats,localPlayer} from './play'
import {icon,dayMark,status,esc,btn,ib,big,sub,row,photo,art,tiles} from './graphics'
import {getPuzzlesByLang,puzzleByNumber} from '../../../src/data/puzzles'
import {storyPuzzles,chapters} from '../../../src/data/story'
import {SOLVES_PER_PAGE} from '../../../src/data/story/collection'
import {journeyFor,storyAward,applyGuess,nextInLevel} from '../../../src/lib/story'
import {numberedJourney} from '../../../src/lib/numberedStory'
import {normalizeToInputLetters as letters, buildGuessRecord, decodeCustomPuzzle} from '../../../src/lib/gameEngine'
import {library} from '../../../src/data/classics/library'
import {challengeUrl} from '../../../src/lib/challenge'

const list=spreads.flatMap(([group,items],j)=>items.map(([id,title,copy])=>({id,title,copy,group,chapter:j+1})))
list.forEach((item,i)=>{item.n=i+1})
const $=q=>document.querySelector(q)
const phone=$('#phone'), studio=$('#studio')
const params=new URLSearchParams(location.search)
// The exported walkthrough keeps every fixture. GitHub Pages builds a separate game.
const play=__PLAY__
let edition=play?editionDate():new Date(2026,11,16,8,34)
const shot=!play&&params.has('shot')
const flat=play||params.has('phone')||shot||matchMedia('(pointer:coarse)').matches
document.body.classList.toggle('playingApp',play)
const useDark=matchMedia('(prefers-color-scheme: dark)')
const calm=matchMedia('(prefers-reduced-motion: reduce)')
document.body.classList.toggle('shot',shot)
document.body.classList.toggle('flat',flat)
const pad=n=>String(n).padStart(2,'0')
const names={ca:['Avui','Jeroglífics','Avui','Història','Arxiu','Clàssics','Les meves pàgines','Ajustos'],es:['Hoy','Jeroglíficos','Hoy','Historia','Archivo','Clásicos','Mis páginas','Ajustes']}
const categories={all:['Tots els temes','Todos los temas'],phrase:['Frases','Frases'],word:['Paraules','Palabras'],movie:['Cinema','Cine'],person:['Persones','Personas'],place:['Llocs','Lugares'],culture:['Cultura','Cultura']}
const difficulty=[['Tots','Todos'],['Fàcil','Fácil'],['Mitjà','Medio'],['Difícil','Difícil']]
const prefs = play?localPlayer():{lang:'ca', theme:'light', contrast:false, alarm:true}
const t=(ca,es)=>prefs.lang==='ca'?ca:es
const name=n=>play&&n===3?t('Nivells','Niveles'):names[prefs.lang][n]
const go=(id)=>'go:'+id
const today=()=>play?getDailyPuzzle(getPuzzlesByLang(prefs.lang),edition):getPuzzlesByLang(prefs.lang)[prefs.lang==='ca'?30:0]
const historyForPlayer=()=>historyStats(edition,prefs.lang)
const saveError=()=>notify(t('No s’ha pogut desar la partida en aquest dispositiu.','No se ha podido guardar la partida en este dispositivo.'))
function persist(typing=false){
 if(play&&progress)saveBook(prefs,progress,practiceMap,saveError,typing)
}
const dailyDate=(full=false)=>play?label(edition,prefs.lang,{weekday:'long',day:'numeric',month:'long',...(full?{year:'numeric'}:{})}):full?t('dimecres, 16 de desembre de 2026','miércoles, 16 de diciembre de 2026'):t('dimecres, 16 de desembre','miércoles, 16 de diciembre')
const shortDate=()=>play?getLocalDateKey(edition).split('-').reverse().slice(0,2).join('/'):'16/12'
const gameDate=()=>play?label(edition,prefs.lang,{year:'2-digit',day:'2-digit',month:'2-digit'}).replaceAll('/','.'):'16.12.26'
const books=Object.entries(library)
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
let view, sheet, g, progress, statsDemo, historyPath=[], level, slot, locked, filter, filterDraft, archivePage, volume, issue, tab, picked, articleNo, custom, currentHint, indexOpen, priorAward, practiceMap
const loadSheet=(id)=>['hints','share','locked','filters','skip','unlocked','install','puzzleArt'].includes(id)
const games=['daily','mission','backissue','replay','practice','crop','received']
let savedScroll=0, toastTimer
function notify(text){
 const note=$('#toast')
 clearTimeout(toastTimer)
 note.textContent=text;note.classList.add('visible')
 toastTimer=setTimeout(()=>note.classList.remove('visible'),2300)
}
const allStory=()=>storyPuzzles(prefs.lang)
const journey=()=>play?numberedJourney(prefs.lang,progress):journeyFor(prefs.lang,progress)
// Saved notices about a new level only make sense with the levels they were won in.
const awardOf=state=>state?.award&&(!play||state.award.of===journey().levels.length)?state.award:null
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
  picked=0;articleNo=2;custom=null;sheet='';g=null;historyPath=[];savedScroll=0
  currentHint='';indexOpen=false;priorAward=null;practiceMap={}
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
// The archive holds what the player has already solved in the levels.
const unlockedPuzzles=()=>journey().levels.flatMap(l=>l.available?l.puzzles.filter(solved):[])
const archivePool=()=>play?unlockedPuzzles():getPuzzlesByLang(prefs.lang)
// Search the question only, so a word in the answer never spoils a puzzle.
const fold=value=>value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/['’.,?!·¿¡]/g,' ').replace(/\s+/g,' ').trim()
function filtered(){
 const query=fold(filter.query||'')
 const matches=p=>!query||(/^\d+$/.test(query)?p.number===Number(query):query.split(' ').every(term=>fold(p.clue).includes(term)))
 return archivePool().filter(p=>matches(p)&&(filter.category==='all'||filter.category===p.category)&&(!filter.press||p.source?.publication==='La Vanguardia')&&(!filter.difficulty||filter.difficulty===p.difficulty)&&(!filter.pending||!progress[p.id]?.guesses?.length||progress[p.id].status==='playing'))
}
function game(mode,p=mode==='mission'?chapter().puzzles[slot]:mode==='backissue'||mode==='replay'?filtered()[picked]:mode==='practice'||mode==='crop'?puzzleAt():mode==='received'?custom||examplePuzzle():today()){
  if(!p) return
  // The same puzzle may belong to more than one book. Each volume has its own progress.
  // Replaying a solved puzzle from the archive never touches its win in the levels.
  const store=mode==='replay'?(practiceMap.archive??={}):mode==='practice'||mode==='crop'?(practiceMap[volume]??={}):progress
  const playing=store[p.id]||empty(p)
  if(play)playing.playedOn=getLocalDateKey(edition)
  const started=playing.status==='playing'&&(playing.events.length||playing.draft)
  g={mode,p,state:playing,store,info:mode==='replay'&&!started}
  store[p.id]=playing;priorAward=awardOf(playing);view=mode;sheet='';currentHint=''
}
function sync(label,body,how='push',dir='push'){
  const from=view
  if (how==='push')historyPath.push({view,g,scroll:$('.scroll')?.scrollTop||0,level,articleNo})
  sheet='';currentHint='';indexOpen=false
  body()
  motion=dir==='push'&&games.includes(from)&&games.includes(view)?'swap':dir
  render(label,0)
}
function clearSheet(){
  sheet='';render('',savedScroll)
}
function showPanel(kind){
  if(!sheet)savedScroll=$('.scroll')?.scrollTop||0
  if(kind==='filters')filterDraft={...filter}
  sheet=kind;render(kind)
}
function navigate(id,how='push',dir=how==='push'?'push':'pop'){
 // Older links and the walkthrough opened a contact card. The rules replace it.
 if(id==='info')id='help'
 if(play&&['album','page','newspaper','article','print'].includes(id))id='story'
 if(id==='unlocked'&&priorAward?.unlocked)locked=priorAward.unlocked.number-1
 if(loadSheet(id))return showPanel(id)
 if(id==='inbox'){historyPath=[];how='replace'}
 sync(id,()=>{
   view=id
   if(games.includes(id))game(id)
   if(id==='booklet')tab='all'
 },how,dir)
}
const defaults={daily:'inbox',mission:'level',level:'story',story:'inbox',page:'level',album:'story',newspaper:'album',article:'newspaper',print:'newspaper',archive:'inbox',backissue:play?'inbox':'archive',replay:'archive',source:'backissue',classics:'inbox',volume:'classics',practice:'volume',booklet:'volume',crop:'booklet',received:'inbox',settings:'inbox',stats:'inbox',guide:'help',help:'inbox'}
function back(){
 if(indexOpen){indexOpen=false;return render('')}
 if(sheet)return clearSheet()
 const prev=historyPath.pop()
 if(!prev)return navigate(defaults[view]||'inbox','replace')
 view=prev.view;g=prev.g;level=prev.level;articleNo=prev.articleNo;priorAward=awardOf(g?.state)
 motion='pop'
 render('',prev.scroll)
}
// The walkthrough names each state of the game. The published game never uses these names.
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
  if(view==='inbox'&&progress[today().id]&&progress[today().id].status!=='playing')return 'next'
  if(view==='mission'&&g.state.status==='won')return 'solved'
  if(view==='archive'&&Object.values(filter).some((v,i)=>v!==Object.values(baseFilter())[i]))return 'search'
  if(view==='practice'&&g.info)return 'solution'
  return view
}
// Each entry in the walkthrough is reproducible and isolated from game saves.
function sample(id){
  if(id==='info')id='help'
  if(!list.some(x=>x.id===id))id='inbox'
  Object.assign(prefs,{lang:id==='castellano'?'es':'ca',contrast:id==='contrast',theme:id==='dark'?'dark':'light'})
  fresh();view=id
  const guess=value=>{g.state.draft=value;submit(true)}
  if(['daily','typing','wrong','hints','clue','letter','win','share','loss','dark','contrast','castellano','next'].includes(id)){
    game('daily')
    if(id==='typing')g.state.draft='Els Pe'
    if(['wrong','clue','letter','win','share','contrast','dark','next'].includes(id))guess('Els Pets')
    if(id==='hints')sheet='hints'
    if(id==='clue')hint('author',true)
    if(id==='letter'){hint('letter',true);g.state.draft='la'}
    if(['win','share','next'].includes(id))guess('Blaumut')
    if(id==='win')party=true
    if(id==='share')sheet='share'
    if(id==='loss') ['Els Pets','Mishima','Sidonie','Blauson','Blaumar','Blaucel'].forEach(guess)
    if(id==='next'){view='inbox';g=null}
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
  else if(id==='received')game(id)
  else if(id==='install'){view='settings';sheet=id}
  render(id)
}

/* ---------- Shared pieces ---------- */
const backBtn=()=>ib('back','ChevronLeft',t('Enrere','Volver'),26,'back')
// One header for every screen: a way back, the title and at most one action.
const bar=(title='',right='',left=backBtn(),cls='')=>`<header class="bar ${cls}"><div class="side">${left}</div><h1 class="barTitle">${title}</h1><div class="side end">${right}</div></header>`
const page=(header,content,foot='',cls='')=>`<section class="page ${cls}">${header}<div class="scroll">${content}${foot?`<div class="foot">${foot}</div>`:''}</div></section>`
const paragraph=(p,cls='')=>`<p class="note ${cls}">${p}</p>`
const intro=(text,kicker='')=>`<div class="intro">${kicker?`<p class="kicker">${kicker}</p>`:''}<p>${text}</p></div>`
const segment=(id,pairs,val)=>`<div class="segment">${pairs.map(([label,code])=>btn(id+':'+code,label,val===code?'chosen':'','','aria-pressed="'+(val===code)+'"')).join('')}</div>`
const check=(action,text,v,ico='')=>btn(action,`${ico?`<span class="rowIcon">${icon(ico,20,2)}</span>`:''}<span class="rowText"><b>${text}</b></span><b class="switch"></b>`,'row toggle','','role="switch" aria-checked="'+v+'"')
const group=(html,cls='')=>`<div class="list ${cls}">${html}</div>`
const breaksOf=p=>{const w=p.answer.trim().split(/\s+/).map(letters).filter(Boolean);let s=0;return w.slice(0,-1).map(x=>s+=x.length)}
const pips=(n,on,cls='')=>`<span class="pips ${cls}" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i class="${i<on?'on':''}"></i>`).join('')}</span>`
const meter=(value,total)=>`<span class="meter" aria-hidden="true"><i style="width:${Math.round(value*100/total)}%"></i></span>`

const archiveNote=()=>{
 const n=unlockedPuzzles().length
 return n?n+(n===1?t(' repte desbloquejat',' reto desbloqueado'):t(' reptes desbloquejats',' retos desbloqueados')):t('Aquí es guarden els que resols','Aquí se guardan los que resuelves')
}

/* ---------- Today ---------- */
// The daily puzzle comes first. One tap opens it, whatever state it is in.
function inbox(){
 const p=today(),day=progress[p.id],won=day?.status==='won',lost=day?.status==='lost',done=won||lost
 const tries=day?.guesses?.length||0
 const state=won?t('Encertat · ','Acertado · ')+tries+'/6'
   :lost?t('Era ','Era ')+esc(p.answer)
   :tries?t('Intent ','Intento ')+(tries+1)+t(' de 6',' de 6')
   :day?.draft?t('Tens un esborrany','Tienes un borrador'):''
 const action=done?t('Mira el resultat','Ver el resultado'):tries||day?.draft||day?.events?.length?t('Continua','Continuar'):t('Juga','Jugar')
 const card=btn(go('daily'),`<span class="kicker">${name(0)} · ${dailyDate()}</span><span class="clue">${esc(p.clue)}</span>${art(p,'cover')}${state?`<span class="state">${state}</span>`:''}<span class="cta">${action}${icon('ArrowRight',20,2.2)}</span>`,'today'+(day?'':' unread')+(done?' done':''))
 const j=journey(),cur=j.levels[Math.max(0,j.currentLevel-1)]
 const modes=group(
   row(go('story'),play?'LayoutGrid':'Map',name(3),`${esc(cur.title)} · ${j.totalSolved} ${t('de','de')} ${j.totalPuzzles}`)+
   row(go('archive'),'CalendarDays',name(4),play?archiveNote():getPuzzlesByLang(prefs.lang).length+t(' reptes',' retos'))+
   row(go('classics'),'BookOpen',name(5),t('9 col·leccions','9 colecciones')),'modes')
 const language=play?btn('switchLang',prefs.lang==='ca'?'ES':'CA','langBtn',t('Canvia al castellà','Cambiar a catalán')):''
 const links=`<div class="homeLinks">${btn(go('help'),t('Com s’hi juga','Cómo se juega'),'textLink')}${btn(go('stats'),t('Estadístiques','Estadísticas'),'textLink')}</div>`
 return page(bar(name(1),ib(go('settings'),'Settings',name(7),22),language,'brandBar'),card+sub(t('Més jocs','Más juegos'))+modes+links,'','inbox')
}

/* ---------- Puzzle ---------- */
const meaning=key=>({correct:t('Al seu lloc','En su lugar'),present:t('En un altre lloc','En otro lugar'),absent:t('No hi és','No está')})[key]
const capText=value=>value.charAt(0).toUpperCase()+value.slice(1).toLowerCase()
const free=()=>['practice','crop','replay'].includes(g.mode)
function attemptRow(record,label,p){
 const description=record.evaluation.map(e=>e.char+' '+meaning(e.status)).join(', ')
 return `<li class="attempt${record.isWin?' win':''}"><span class="sr">${esc(label)}. ${description}</span><div aria-hidden="true">${tiles(record,{breaks:breaksOf(p),symbols:prefs.contrast,wrap:true})}</div></li>`
}
// Only a row that has just been added slides in. Reopening a puzzle shows the board at rest.
let justAdded=false
function board(){
 const {state:s,p}=g
 const items=s.events.map(e=>e.kind==='attempt'?attemptRow(e.record,e.label,p)
   :`<li class="hintNote">${icon(e.kind==='hint'?'Lightbulb':'Type',18,2)}<span>${esc(e.text)}</span></li>`).join('')
 return `<ol class="board${justAdded?' added':''}" aria-label="${t('Intents i pistes','Intentos y pistas')}">${items}</ol>`
}
function kicker(){
 const {p,mode}=g
 if(mode==='daily')return name(0)+' · '+dailyDate()
 if(mode==='mission')return t('Repte ','Reto ')+(slot+1)+' de '+chapter().puzzles.length+' · '+t(...difficulty[p.difficulty||1])
 if(mode==='replay')return t('Nivell ','Nivel ')+p.story.level+' · '+t('Repte ','Reto ')+p.story.slot
 if(mode==='backissue')return 'N.º '+p.number+' · '+t(...categories[p.category]||categories.all)
 if(mode==='received')return t('Un repte de ','Un reto de ')+(esc(p.author)||t('un amic','un amigo'))
 return t('Fitxa ','Ficha ')+issue
}
function puzzleBlock(){
 const {p,mode}=g
 const drawing=mode==='crop'?`<div class="drawing">${art(p,'inked')}</div>`:btn(go('puzzleArt'),art(p,'hero'),'rebusButton',t('Amplia el jeroglífic','Amplía el jeroglífico'))
 return `<div class="puzzle"><p class="kicker">${kicker()}</p><h2 class="clue">${esc(p.clue)}</h2>${drawing}</div>`
}
function explanation(p){
 let exp=esc(p.explanation)
 if(p.answer==='Blaumut'&&prefs.lang==='ca')exp='El cercle és <b>blau</b> i, si no dius res, et quedes <b>mut</b>. Tot junt, Blaumut.'
 if(g.mode==='mission'&&p.answer==='Besòs')exp='Un <b>bes</b> i un <b>os</b>. Només hi falta l’accent. Ja som al riu!'
 return exp
}
function reward(action,ico,title,mini){
 return btn(action,`<span class="rowIcon">${icon(ico,20,2)}</span><span class="rowText"><b>${esc(title)}</b><small>${mini}</small></span>${icon('ChevronRight',18,2.2)}`,'row reward')
}
function result(){
 const {p,state,mode}=g
 const won=state.status==='won',n=state.guesses.length
 const verdict=g.info&&!won?t('La solució','La solución')
   :!won?t('S’han acabat els intents','Se acabaron los intentos')
   :mode==='daily'?(n===1?t('A la primera!','¡A la primera!'):t(`Encertat en ${n} intents`,`Acertado en ${n} intentos`))
   :t('Encertat!','¡Acertado!')
 let more=''
 if(p.source)more+=reward(go('source'),'Newspaper',p.source.publication||p.source.title,t('La lectura i la font','La lectura y la fuente'))
 if(mode==='mission'){
   const l=chapter()
   const size=l.puzzles.length
   more+=`<div class="progress">${pips(size,l.solved)}<span><b>${esc(l.title)}</b> · ${l.solved} de ${size}</span></div>`
   if(!play&&priorAward?.page)more+=reward(go('page'),'Newspaper',l.headline,t('Pàgina recuperada','Página recuperada')+' · '+(level+1)+'/6')
   if(priorAward?.unlocked)more+=reward('go:unlocked','ArrowRight',play?journey().levels[priorAward.unlocked.number-1].title:priorAward.unlocked.title,play?t('Nivell desbloquejat','Nivel desbloqueado'):t('Barri nou','Barrio nuevo'))
 }else if(free()&&mode!=='replay')more+=paragraph(t('Pràctica lliure · Sense límit d’intents','Práctica libre · Sin límite de intentos'),'center')
 return `<section class="result ${won?'won':'lost'}" tabindex="-1"><p class="verdict">${verdict}</p><p class="answer">${esc(p.answer)}</p><p class="explanation">${explanation(p)}</p>${more}</section>`
}
function gameHeader(){
 const {p,mode}=g
 const rules=ib(go('help'),'CircleHelp',t('Com s’hi juga','Cómo se juega'),22)
 if(mode==='mission')return bar(esc(chapter().title),ib(go('level'),'LayoutGrid',t('Tots els reptes','Todos los retos'),22),backBtn(),'gameBar')
 if(mode==='replay')return bar(name(4),rules,backBtn(),'gameBar')
 if(mode==='backissue')return bar(play?name(1):name(4),rules,backBtn(),'gameBar')
 if(mode==='practice'||mode==='crop')return bar(esc(books[volume][1].title),ib(go('volume'),'BookOpen',name(5),22),backBtn(),'gameBar')
 if(mode==='received')return bar(t('Repte rebut','Reto recibido'),rules,backBtn(),'gameBar')
 return bar(name(1),rules,backBtn(),'gameBar')
}
function gamePage(){
 const done=g.state.status!=='playing'||g.info
 const body=puzzleBlock()+board()+(done?result():'')
 return page(gameHeader(),body,done?resultNav():composer(),'game '+g.mode+(done?' done':'')+(g.state.events.length?' later':''))
}
function resultNav(){
 const {mode}=g
 if(mode==='mission'){
   const current=chapter()
   if(nextInLevel(current,g.p,progress))return big('nextSlot',t('Següent repte','Siguiente reto'),'ArrowRight',true)
   const next=play?chapter(level+1):null
   if(next?.available)return big('level:'+(level+1),next.title,'ArrowRight',true)
   return big(play?go('story'):go('level'),play?name(3):current.title,'ArrowRight',true)
 }
 if(mode==='replay'){
   const more=filtered().length>1
   return `<div class="pair">${btn('retry',t('Torna a jugar','Volver a jugar'),'big '+(more?'soft':'solid'))}${more?big('nextArchive',t('Següent','Siguiente'),'ArrowRight',true):''}</div>`
 }
 if(free())return `<div class="pair">${g.info?btn('retry',t('Torna-hi','Reintentar'),'big soft'):''}${big('nextIssue',t('Següent fitxa','Siguiente ficha'),'ArrowRight',true)}</div>`
 const second=btn(go('story'),name(3),'big soft')
 return `<div class="pair">${second}${big(go('share'),t('Comparteix','Compartir'),'Share',true)}</div>`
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
 if(!quiet){justAdded=true;render(menuActive())}
}
let party=false
const colors=['#1f9d55','#f2b632','#e8572a','#2f7de1','#ec4f8a','#7fd1a8']
function edge(scroll){
 const page=scroll?.closest('.page')
 if(page)page.classList.toggle('scrolled',scroll.scrollTop>4)
}
// A short burst that never blocks the next tap.
function confetti(){
 if(calm.matches||!phone.querySelector('.game'))return
 const box=document.createElement('div');box.className='confetti';box.setAttribute('aria-hidden','true')
 box.innerHTML=Array.from({length:40},(_,i)=>`<i style="--x:${Math.random()*100}%;--r:${Math.random()*720-360}deg;--dx:${Math.random()*80-40}px;--c:${colors[i%colors.length]};--t:${1.4+Math.random()*1.2}s;--w:${6+Math.random()*6}px;--s:${Math.random()*.3}s"></i>`).join('')
 phone.append(box);setTimeout(()=>box.remove(),3000)
}
function submit(quiet=false){
 if(g.info||g.state.status!=='playing')return
 const {state:s,p,mode,store}=g
 const guess=combined()
 if(guess.length!==letters(p.answer).length){
   if(!quiet){notify(t('Encara falten lletres.','Todavía faltan letras.'));const f=$('.composer');f?.classList.remove('shake');void f?.offsetWidth;f?.classList.add('shake')}
   return
 }
 const prev=journey()
 const isFree=free()
 const record=buildGuessRecord(guess,p)
 const label=record.isWin?p.answer:s.revealedIndices.length?capText(guess):s.draft.trim()
 const ev={kind:'attempt',label,record}
 const next=isFree?{...s,status:record.isWin?'won':'playing',guesses:[...s.guesses,record]}:applyGuess(p,s,guess)
 next.events=[...s.events,ev];next.draft=''
 g.state=store[p.id]=next
 currentHint=''
 priorAward=null
 if(record.isWin&&mode==='mission'){
    priorAward=next.award=storyAward(prev,journey(),level+1)
    if(priorAward){priorAward.of=journey().levels.length;if(priorAward.unlocked)locked=priorAward.unlocked.number-1}
 }
 if(play){
    if(!isFree&&p.id===today().id)recordEdition(edition,prefs.lang,next,saveError)
 }else if(record.isWin&&!isFree&&mode!=='mission')statsDemo[next.guesses.length-1]++
 if(!quiet){
   const editor=$('.answerInput')
   if(editor)editor.value=''
   party=record.isWin
   justAdded=true
   render(menuActive())
   // The field is gone once the puzzle ends. Keep the focus on the outcome.
   if(g.state.status!=='playing')phone.querySelector('.result')?.focus({preventScroll:true})
 }
}
// The boxes show the answer. One native text field, laid over them, does the editing.
function answerSlots(){
 const {p,state:s}=g
 const lengths=p.answer.trim().split(/\s+/).map(w=>letters(w).length).filter(Boolean)
 const raw=combined(s.draft,true)
 let i=0
 const groups=lengths.map(length=>{
   const cells=Array.from({length},()=>{
     const c=raw[i]
     const state=s.revealedIndices.includes(i++)?'known':c==='_'?'blank':'got'
     return `<span class="${state}">${c==='_'?'':esc(c)}</span>`
   }).join('')
   return `<span class="slotWord">${cells}</span>`
 }).join('')
 return `<span class="slots" style="--longest:${Math.max(...lengths)}">${groups}</span>`
}
// Typing changes letters in place. The boxes only rebuild when their number changes.
function paintSlots(){
 const box=$('.draftPreview')
 if(!box)return
 const raw=combined(g.state.draft,true),known=g.state.revealedIndices
 const cells=box.querySelectorAll('.slotWord > span')
 if(cells.length!==raw.length){box.innerHTML=answerSlots();fitSlots(box.firstElementChild);return}
 cells.forEach((cell,i)=>{
   const c=raw[i]==='_'?'':raw[i]
   const state=known.includes(i)?'known':c?'got':'blank'
   if(cell.textContent!==c){
     cell.textContent=c
     if(c&&!calm.matches)cell.animate([{transform:'scale(.72)'},{transform:'scale(1.08)',offset:.6},{transform:'none'}],{duration:150})
   }
   if(!cell.classList.contains(state)){cell.classList.remove('known','got','blank');cell.classList.add(state)}
 })
}
function words(p){
 const arr=p.answer.trim().split(/\s+/).map(letters).filter(Boolean)
 return arr.length>1?arr.map(w=>w.length).join(' + ')+t(' lletres',' letras'):arr[0].length+' '+(arr[0].length===1?t('lletra','letra'):t('lletres','letras'))
}
function composer(){
 const {p,mode,state}=g
 const used=state.revealedIndices.length+letters(state.draft).length, len=letters(p.answer).length
 const hintLink=free()?btn('hint:author','Pista','link'):btn(go('hints'),'Pista','link')
 const right=mode==='mission'?btn(go('skip'),t('Passa','Pasar'),'link quiet'):free()?btn('reveal',t('Solució','Solución'),'link quiet'):`<span class="attempts">${t('Intent ','Intento ')+(state.guesses.length+1)} ${t('de','de')} 6</span>`
 const reopen=mode==='crop'||!state.events.length?'':ib(go('puzzleArt'),'Image',t('Veure el jeroglífic','Ver el jeroglífico'),20,'rebusShortcut')
 const lower=`<div class="shortcuts">${hintLink}${reopen}${right}</div>`
 const slots=`<div class="draftPreview" aria-hidden="true">${answerSlots()}</div>`
 const label=t('Resposta','Respuesta')+' · '+words(p)
 const input=`<input id="puzzleAnswer" class="answerInput" lang="${p.lang==='ca'?'ca':'es'}" type="text" inputmode="text" enterkeyhint="send" aria-label="${label}" value="${esc(state.draft)}" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="sentences">`
 const send=`<button type="submit" class="send${used===len?' ready':''}" aria-label="${t('Comprova','Comprobar')}">${icon('ArrowRight',22,2.2)}</button>`
 return `<form class="composer"><div class="field">${slots}${input}</div>${send}</form>`+lower
}
function editMessage(input){
 const {p,state:s}=g
 const len=letters(p.answer).length, known=s.revealedIndices.length
 const text=input.value.normalize('NFC')
 const count=known+letters(text).length
 if(count>len||text.length>len*3){
   input.value=s.draft
   return
 }
 s.draft=text
 paintSlots()
 paintAnswerSelection(input)
 $('.composer .send')?.classList.toggle('ready',count===len)
 persist(true)
 paintStudio()
}
let lastSelection=''
function paintAnswerSelection(input){
 const start=letters(input.value.slice(0,input.selectionStart)).length
 const end=letters(input.value.slice(0,input.selectionEnd)).length
 const cells=[...input.parentNode.querySelectorAll('.slotWord > span:not(.known)')]
 const key=start+':'+end+':'+cells.length+':'+(document.activeElement===input)
 if(key===lastSelection&&cells[0]?.isConnected&&cells[0].dataset.painted)return
 lastSelection=key
 const set=(cell,name,on)=>{if(cell.classList.contains(name)!==on)cell.classList.toggle(name,on)}
 for(const [i,cell] of cells.entries()){
   if(!cell.dataset.painted)cell.dataset.painted='1'
   set(cell,'selectedCell',start<=i&&i<end)
   set(cell,'activeCell',start===end&&i===Math.min(start,cells.length-1))
   set(cell,'endCell',start===end&&start===cells.length&&i===start-1)
 }
}
function positionAnswerCursor(input,x,y){
 const cells=[...input.parentNode.querySelectorAll('.slotWord > span')]
 const index=cells.findIndex(cell=>{
   const rect=cell.getBoundingClientRect()
   return x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom
 })
 if(index===-1)return
 const cell=cells[index],rect=cell.getBoundingClientRect()
 const following=!cell.classList.contains('known')&&x>rect.left+rect.width/2
 const before=cells.slice(0,index+Number(following)).filter(c=>!c.classList.contains('known')).length
 let offset=0
 for(const char of input.value){
   if(letters(input.value.slice(0,offset)).length>=before)break
   offset+=char.length
 }
 input.setSelectionRange(offset,offset)
 paintAnswerSelection(input)
}
function resumeDraft(editor){
 editor.focus({preventScroll:true})
 editor.setSelectionRange(editor.value.length,editor.value.length)
}

/* ---------- Sharing ---------- */
function shareText(){
 const p=g.p
 let link=''
 if(location.protocol!=='file:')link=challengeUrl(p,location.href)
 const score=g.state.guesses.map(r=>r.evaluation.map(e=>({correct:'🟩',present:'🟧',absent:'⬜'})[e.status]).join('')).join('\n')
 const intro=name(1)+' · '+shortDate()+' · '+(g.state.status==='won'?g.state.guesses.length:'X')+'/6'
 return [intro,p.clue,p.scene.tokens.map(t=>t.content).join(' '),score,link].filter(Boolean).join('\n')
}
// What other people receive: the question, the drawing and the colours. Never the answer.
function shareCard(){
 const p=g.p
 const score=`<div class="grid">${g.state.guesses.map(r=>tiles(r,{share:true,breaks:breaksOf(p)})).join('')}</div>`
 const head=`<b>${name(1)}</b><span>${gameDate()}</span><strong>${g.state.status==='won'?g.state.guesses.length:'X'}/6</strong>`
 return `<div class="shareCard"><header>${head}</header><p>${esc(p.clue)}</p>${art(p,'clip')}${score}<footer>${t('Un repte nou cada dia a les 8:34','Un reto nuevo cada día a las 8:34')}</footer></div>`
}
function sharing(){
 const note=t('La solució no hi surt. Només viatgen la pregunta i els colors.','La solución no aparece. Solo viajan la pregunta y los colores.')
 const actions=`<div class="pair">${btn('copy',icon('Copy',19,2.1)+`<span>${t('Copia','Copiar')}</span>`,'big soft')}${btn('share-device',icon('Share',19,2.1)+`<span>${t('Comparteix','Compartir')}</span>`,'big solid')}</div>`
 return shareCard()+paragraph(note,'center')+actions
}

/* ---------- Story ---------- */
function story(){
 const j=journey()
 if(play){
   const cards=j.levels.map((l,i)=>{
     const size=l.puzzles.length,done=l.available&&l.solved===size
     const caption=l.available?t(`${l.solved} de ${size} resolts`,`${l.solved} de ${size} resueltos`)
       :t(`S’obre amb ${l.threshold} encerts`,`Se abre con ${l.threshold} aciertos`)
     const mark=!l.available?icon('LockKeyhole',12,2.4):done?icon('Check',14,3):meter(l.solved,size)
     const state=!l.available?' locked':done?' done':j.suggested?.story.level===l.number?' current':''
     return btn('level:'+i,`<b>${l.number}</b><span class="levelMark" aria-hidden="true">${mark}</span>`,'levelTile'+state,l.title+' · '+caption,`style="--i:${Math.min(i,30)}"`)
   }).join('')
   const description=t(`${j.totalSolved} de ${j.totalPuzzles} reptes resolts`,`${j.totalSolved} de ${j.totalPuzzles} retos resueltos`)
   const resume=j.suggested?big('suggest',j.totalSolved?t('Continua','Continuar'):t('Comença','Empezar'),'ArrowRight',true,'inline'):''
   return page(bar(name(3)),`<div class="levelsHead"><p>${description}</p>${resume}</div><div class="levelGrid">${cards}</div>`,'','story')
 }
 const cards=j.levels.map((l,i)=>{
   const label=l.available?(l.complete?t('Pàgina recuperada · ','Página recuperada · '):'')+t(`${l.solved} de 6 resolts`,`${l.solved} de 6 resueltos`)
     :t(`S’obre amb ${l.threshold} encerts`,`Se abre con ${l.threshold} aciertos`)
   return btn('level:'+i,`${photo(i,'thumbPhoto')}<span class="rowText"><b>${esc(l.title)}</b><small>${label}</small>${l.available?pips(6,l.solved):''}</span>${icon(l.available?(l.complete?'Check':'ChevronRight'):'LockKeyhole',18,2.2)}`,'row level'+(l.available?'':' locked'))
 }).join('')
 const head=`<div class="intro"><p class="kicker">${t('L’edició perduda','La edición perdida')}</p><p>${t('Sis barris de Barcelona, sis reptes a cada barri. Amb quatre encerts recuperes una pàgina del diari.','Seis barrios de Barcelona, seis retos en cada barrio. Con cuatro aciertos recuperas una página del periódico.')}</p>${meter(j.totalSolved,36)}<small>${j.totalSolved} ${t('de','de')} 36 · ${j.pagesFound} ${t('de 6 pàgines','de 6 páginas')}</small></div>`
 const next=j.suggested?big('suggest',t('Continua','Continuar'),'ArrowRight',true):''
 return page(bar(name(3),ib(go('album'),'Newspaper',name(6),22)),head+group(cards,'levels'),next,'story')
}
function levelView(){
 const l=chapter()
 const left=SOLVES_PER_PAGE-l.solved
 const goal=l.complete?t('Pàgina recuperada','Página recuperada')
   :left===1?t('Amb un encert més recuperes la pàgina.','Con un acierto más recuperas la página.')
   :t(`Amb ${left} encerts recuperes la pàgina.`,`Con ${left} aciertos recuperas la página.`)
 const pageLink=!play&&l.complete?reward('news:'+level,'Newspaper',paperName()+' · '+t('pàgina ','página ')+(level+1),esc(l.headline)):''
 const options=l.puzzles.map((p,i)=>{
   const done=solved(p),saved=progress[p.id]
   const started=saved?.draft||saved?.events?.length||saved?.guesses?.length
   const state=done?t('Resolt','Resuelto'):started?t('Començat','Empezado'):''
   const label=t('Repte ','Reto ')+(i+1)+(state?' · '+state:'')
   const number=`<span class="num" aria-hidden="true">${i+1}</span>`
   const drawing=`<span class="challengeDrawing" aria-hidden="true">${art(p,'storyIcon')}</span>`
   const mark=done?`<span class="challengeMark" aria-hidden="true">${icon('Check',14,2.5)}</span>`:''
   return btn('slot:'+i,number+drawing+mark,'row challenge'+(done?' solved':''),label,`style="--i:${i}"`)
 }).join('')
 const size=l.puzzles.length
 const status=t(`${l.solved} de ${size} resolts`,`${l.solved} de ${size} resueltos`)
 const head=play?intro(status):`<div class="intro"><p>${esc(l.intro)}</p><div class="progress">${pips(size,l.solved)}<span>${status} · ${goal}</span></div></div>`
 return page(bar(esc(l.title),play?'':ib(go('album'),'Newspaper',name(6),22)),head+pageLink+group(options,'challenges'),'','levelPage')
}
function lockedMessage(){
 const j=journey(),l=j.levels[locked]
 const gap=l.threshold-j.totalSolved
 const prompt=gap===1?t('Et falta un encert per obrir el nivell.','Te falta un acierto para abrir el nivel.')
   :t(`Et falten ${gap} encerts per obrir el nivell.`,`Te faltan ${gap} aciertos para abrir el nivel.`)
 return paragraph(prompt)+big('suggest',t('Ves a un repte pendent','Ir a un reto pendiente'),'ArrowRight',true)
}

const headline=(i)=>chapters[prefs.lang][i]
const paperName=()=>t('El Colom','El Palomo')
const journalHeader=(compact=false)=>`<div class="masthead${compact?' compact':''}"><div class="mastTop"><span>${t('Barcelona','Barcelona')}</span><span>${t('Diari de les 8:34','Diario de las 8:34')}</span><span>${journey().totalSolved}/36</span></div><strong>${paperName()}</strong><div class="mastBottom"><span>${journey().allSolved?t('Edició d’or','Edición de oro'):t('Edició especial','Edición especial')}</span><span>${dailyDate(true)}</span></div></div>`
function pagePrize(){
 const l=chapter(),j=journey()
 const piece=btn('news:'+level,`<div class="pageThumb">${journalHeader(true)}${photo(level,'front',l.title)}<b>${esc(l.headline)}</b><i></i><i></i><i class="short"></i></div>`,'paperBtn',t('Llegeix la pàgina','Leer la página'))
 const text=j.bookComplete?t('Ja les tens totes. Pots llegir el diari sencer.','Ya las tienes todas. Puedes leer el periódico entero.'):j.pagesFound===5?t('En falta una per tenir el diari.','Falta una para tener el periódico.'):t(`Encara en falten ${6-j.pagesFound}.`,`Aún faltan ${6-j.pagesFound}.`)
 return page(bar(esc(l.title)),`<div class="prize"><p class="kicker">${t('Pàgina recuperada','Página recuperada')} · ${level+1}/6</p>${piece}<p class="note center">${text}</p></div>`,big(go('album'),t('Mira les meves pàgines','Ver mis páginas'),'Newspaper',true),'prizePage')
}
function album(){
 const j=journey()
 const cards=j.levels.map((l,i)=>l.complete
   ?btn('news:'+i,`<span class="leafCard">${journalHeader(true)}${photo(i,'',l.title)}<b>${esc(l.headline)}</b><i></i><i class="short"></i></span><small>${i+1} · ${esc(l.title)}</small>`,'albumItem got')
   :btn('level:'+i,`<span class="leafCard missing">${l.available?`<b>${Math.max(0,SOLVES_PER_PAGE-l.solved)}</b><span>${t('encerts','aciertos')}</span>`:icon('LockKeyhole',22,2)}</span><small>${i+1} · ${esc(l.title)}</small>`,'albumItem')).join('')
 const foot=j.bookComplete?big(go('newspaper'),t('Obre el diari','Abrir el periódico'),'Newspaper',true):big(go('story'),t('Torna a la història','Volver a la historia'),'Map')
 return page(bar(name(6)),intro(j.pagesFound+t(' de 6 pàgines recuperades',' de 6 páginas recuperadas'))+`<div class="albumGrid">${cards}</div>`,foot,'album')
}
function newspaper(){
 const j=journey(),[lead,...rest]=j.levels
 const leadHtml=btn('news:0',`${photo(0,'leadPhoto',lead.title)}<small>01 · ${esc(lead.title)}</small><h2>${esc(lead.headline)}</h2><p>${esc(lead.article)}</p>`,'lead')
 const items=rest.map((l,k)=>btn('news:'+(k+1),`${photo(k+1,'',l.title)}<div><small>${pad(k+2)} · ${esc(l.title)}</small><b>${esc(l.headline)}</b></div>`,'headline')).join('')
 return page(bar(paperName(),ib(go('print'),'Printer',t('Imprimeix','Imprimir'),22)),`<article class="newspaper">${journalHeader()}${leadHtml}<div class="headlines">${items}</div><p class="colophon">${t('Recuperat per tu, encert a encert. ','Recuperado por ti, acierto a acierto. ')+j.totalSolved+' de 36.'}</p></article>`,big(go('print'),t('Imprimeix l’edició','Imprimir la edición'),'Printer',true),'edition paperWorld')
}
function article(){
 const l=headline(articleNo)
 const options=journey().levels.map((l,i)=>l.complete?i:-1).filter(i=>i>=0)
 const prev=options[(options.indexOf(articleNo)+options.length-1)%options.length], next=options[(options.indexOf(articleNo)+1)%options.length]
 const body=`<article class="article">${journalHeader(true)}<div class="byline"><span>${esc(l.title)}</span><span>${pad(articleNo+1)} / 06</span></div><h2>${esc(l.headline)}</h2><p class="dek">${esc(l.intro)}</p>${photo(articleNo,'wide',l.title)}<p class="body">${esc(l.article)}</p><p class="sign">— ${t('El colom de la redacció','El palomo de la redacción')}</p></article>`
 const foot=`<div class="pager">${ib('read:'+prev,'ChevronLeft',t('Anterior','Anterior'),22,'pagerBtn')}${btn(go('album'),name(6),'pagerLabel')}${ib('read:'+next,'ChevronRight',t('Següent','Siguiente'),22,'pagerBtn')}</div>`
 return page(bar(paperName()),body,foot,'articlePage paperWorld')
}
function printPage(){
 const articles=journey().levels.map((l,i)=>`<figure>${photo(i,'',l.title)}<small>${esc(l.title)} · ${l.solved}/6</small><b>${esc(l.headline)}</b><p>${esc(l.article)}</p></figure>`).join('')
 return page(bar(t('Vista prèvia','Vista previa')),`<div class="printpage"><div class="sheetA4">${journalHeader()}<div class="cols">${articles}</div></div><p class="note center">A4 · ${t('1 full · 6 cròniques','1 hoja · 6 crónicas')}</p></div>`,big('print',t('Imprimeix o desa en PDF','Imprimir o guardar en PDF'),'Printer',true),'print')
}

/* ---------- Archive ---------- */
const dots=d=>`<span class="diff" role="img" aria-label="${t(...difficulty[d])}">${[1,2,3].map(k=>`<i class="${k<=d?'on':''}"></i>`).join('')}</span>`
function archive(){
 if(play&&!unlockedPuzzles().length){
   const text=t('L’arxiu encara és buit. Cada repte que resolguis als nivells es desbloqueja aquí, per tornar-hi quan vulguis.','El archivo aún está vacío. Cada reto que resuelvas en los niveles se desbloquea aquí, para volver cuando quieras.')
   return page(bar(name(4)),`<div class="emptyArchive"><span>${icon('LockKeyhole',30,1.8)}</span>${paragraph(text,'center')}${big(go('story'),t('Ves als nivells','Ir a los niveles'),'ArrowRight',true,'inline')}</div>`,'','archive')
 }
 const search=`<form class="searchBox" role="search"><label>${icon('Search',18,2.3)}<input type="search" name="query" value="${esc(filter.query||'')}" maxlength="80" placeholder="${t('Número o paraules de la pregunta','Número o palabras de la pregunta')}" aria-label="${t('Cerca a l’arxiu','Buscar en el archivo')}" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false"></label></form>`
 return page(bar(name(4),ib('random','Shuffle',t('A l’atzar','Al azar'),22)),search+`<div class="archiveResults">${archiveResults()}</div>`,'','archive')
}
// Typing in the search box only redraws this part. The field keeps its focus.
function archiveResults(){
 const items=filtered()
 const tags=[filter.press?['press','La Vanguardia']:'',filter.category==='all'?'':['cat',t(...categories[filter.category])],filter.difficulty?['diff',t(...difficulty[filter.difficulty])]:'',filter.pending?['pending',t('Pendents','Pendientes')]:''].filter(Boolean)
 archivePage=Math.max(0,Math.min(archivePage,Math.ceil(items.length/8)-1))
 const start=archivePage*8
 const rows=items.slice(start,start+8).map((p,i)=>{
    const done=solved(p)
    return btn('archive:'+(i+start),`<span class="num">${p.number}</span><span class="rowText"><small>${play?t('Nivell ','Nivel ')+p.story.level+' · ':''}${t(...categories[p.category])}</small><b>${esc(p.clue)}</b></span><span class="mark">${done&&!play?`<span class="okMark" role="img" aria-label="${t('Resolt','Resuelto')}">${icon('Check',13,3)}</span>`:dots(p.difficulty)}</span>`,'row issue')
 }).join('')
 const chips=`<div class="chips">${btn('go:filters',icon('SlidersHorizontal',15,2.2)+t('Filtres','Filtros'),'chip'+(tags.length?' on':''))}${tags.map(([,label])=>btn('go:filters',label,'chip on')).join('')}${tags.length||filter.query?btn('all',icon('X',15,2.6),'chip icon',t('Treu els filtres','Quitar los filtros')):play?'':btn('jump',icon('Hash',15,2.2)+t('Número','Número'),'chip')}</div>`
 const count=`<p class="count">${tags.length||filter.query?items.length+(items.length===1?t(' repte',' reto'):t(' reptes',' retos')):play?t(`${items.length} de ${journey().totalPuzzles} desbloquejats`,`${items.length} de ${journey().totalPuzzles} desbloqueados`):items.length+t(' reptes · el mateix catàleg que el diari',' retos · el mismo catálogo que el diario')}</p>`
 const none=paragraph(t('No hi ha cap repte que coincideixi amb la cerca.','No hay retos que coincidan con la búsqueda.'),'center')+big('all',t('Mostra tots els reptes','Ver todos los retos'),'',true,'inline')
 const range=`${start+1}–${Math.min(start+8,items.length)} <span>${t('de','de')} ${items.length}</span>`
 const pager=items.length>8?`<div class="pager">${ib('prevArchive','ChevronLeft',t('Anterior','Anterior'),22,'pagerBtn')}${play?`<span class="pagerLabel">${range}</span>`:btn('jump',range,'pagerLabel')}${ib('nextPage','ChevronRight',t('Següent','Siguiente'),22,'pagerBtn')}</div>`:''
 return chips+count+(rows?group(rows,'issues')+pager:none)
}
function refreshArchive(slide=0){
 const box=$('.archiveResults')
 if(!box)return
 box.innerHTML=archiveResults()
 fit()
 if(slide&&!calm.matches)box.querySelector('.issues')?.animate([{opacity:0,transform:`translateX(${slide*24}px)`},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'})
}
function filters(){
 const before=filter
 filter=filterDraft
 const total=filtered().length
 filter=before
 const f=filterDraft
 const cats=Object.entries(categories).map(([k,v])=>btn('filter:'+k,(f.category===k?icon('Check',14,3):'')+t(...v),'chip'+(f.category===k?' on':''),'','aria-pressed="'+(f.category===k)+'"')).join('')
 return `<div class="filters"><h3>${t('Tema','Tema')}</h3><div class="chips wrap">${cats}</div><h3>${t('Dificultat','Dificultad')}</h3>${segment('difficulty',difficulty.map((d,i)=>[t(...d),i]),f.difficulty)}${group(check('press',t('Només La Vanguardia','Solo La Vanguardia'),f.press,'Newspaper')+(play?'':check('pending',t('Només pendents','Solo pendientes'),f.pending,'CircleDashed')))}</div>${btn('apply',t('Mostra ','Ver ')+total+(total===1?t(' repte',' reto'):t(' reptes',' retos')),'big solid','',!total?'disabled':'')}`
}
function source(){
 const {p}=g,ref=p.source
 const card=ref?`<a class="row richLink" href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer"><span class="rowIcon">${icon('Newspaper',20,2)}</span><span class="rowText"><b>${esc(ref.title)}</b><small>${esc(new URL(ref.url).hostname.replace(/^www\./,''))}</small></span>${icon('ArrowUpRight',18,2.2)}</a>`:''
 return page(bar(t('La lectura','La lectura')),`<div class="source">${art(p,'read')}<p class="kicker">N.º ${p.number} · ${t(...categories[p.category])}</p><h2>${esc(p.answer)}</h2>${p.reading?`<div class="decode">${esc(p.reading)}</div>`:''}<p>${esc(p.explanation)}</p></div>`+(ref?sub(t('Adaptació de','Adaptación de'))+group(card):''),big('back',t('Torna al repte','Volver al reto'),'ArrowLeft'),'sourcePage')
}

/* ---------- Classics ---------- */
const sizeOf=n=>n.toLocaleString('en-US').replace(',','.')
function classics(){
 const entries=books.map(([,b],i)=>{
    const first=b.native.get(b.numbers[0])
    return row('volume:'+i,'',esc(b.title),(b.lang==='ca'?'Català':'Castellano')+' · '+sizeOf(b.size)+t(' fitxes',' fichas')+(first?`<span class="peek">${esc(first.clue)}</span>`:''),'book')
 }).join('')
 return page(bar(name(5)),intro(t('Nou col·leccions de premsa i d’aficionats. Pràctica lliure: sense límit d’intents i sense comptar per a la ratxa.','Nueve colecciones de prensa y aficionados. Práctica libre: sin límite de intentos y sin contar para la racha.'))+group(entries,'books'),'','library')
}
function volumePage(){
 const [,b]=books[volume]
 const at=b.numbers.indexOf(issue)
 const jump=`<div class="pager">${ib('issue:-1','ChevronLeft',t('Anterior','Anterior'),22,'pagerBtn')}${btn('jumpBook',t('Fitxa ','Ficha ')+issue,'pagerLabel')}${ib('issue:1','ChevronRight',t('Següent','Siguiente'),22,'pagerBtn')}</div>`
 const mode=!volume?segment('tab',[[t('Amb emojis','Con emojis'),'emoji'],[t('Tot el quadern','Todo el cuaderno'),'all']],tab):''
 const count=tab==='all'?b.size:b.numbers.length
 const active=puzzleAt()
 const info=intro((b.lang==='ca'?'Català':'Castellano')+' · '+sizeOf(count)+' '+t('fitxes','fichas'))
 const content=tab==='all'?bookletInside():`${jump}<div class="previewCard"><p class="clue">${esc(active.clue)}</p>${art(active,'cover')}</div>${paragraph(t('Adaptació ','Adaptación ')+(at+1)+' de '+count+' · '+t('Intents il·limitats','Intentos ilimitados'),'center')}`
 return page(bar(esc(b.title),ib('randomIssue','Shuffle',t('A l’atzar','Al azar'),22)),info+mode+content,tab==='all'?big(go('booklet'),t('Obre el quadern','Abrir el cuaderno'),'BookOpen',true):big(go('practice'),t('Juga aquesta fitxa','Jugar esta ficha'),'ArrowRight',true),'volume')
}
function bookletInside(){
 const n=Math.ceil(issue/9),first=9*(n-1)+1
 const grid=`<div class="pdfGrid">${Array.from({length:9},(_,i)=>btn('pickIssue:'+(first+i),first+i,issue===first+i?'on':'')).join('')}</div>`
 if(issue>1161)return group(row(go('practice'),'BookOpen',t('Versió amb emojis','Versión con emojis'),t('No hi ha dibuix original.','No hay dibujo original.')))
 return `<div class="pdfLocation"><div class="pdfPage"><span class="pdfHead"></span>${grid}</div><div><small class="kicker">jeropag.pdf</small><b>${t('Pàgina ','Página ')}${n}</b><span>${t('Casella ','Casilla ')}${issue-first+1} de 9</span></div></div>`
}
function booklet(){
 const file=`<div class="docCard"><span class="docIcon">${icon('FileText',30,1.6)}<small>PDF</small></span><span><b>jeropag.pdf</b><small>Ángel Montesdeoca · 129 ${t('pàgines','páginas')} · 1.161 ${t('vinyetes','viñetas')}</small></span></div>`
 const nav=`<div class="pager">${ib('issue:-1','ChevronLeft',t('Anterior','Anterior'),22,'pagerBtn')}${btn('jumpBook',t('Fitxa ','Ficha ')+issue+` <span>${t('de','de')} 1.163</span>`,'pagerLabel')}${ib('issue:1','ChevronRight',t('Següent','Siguiente'),22,'pagerBtn')}</div>`
 if(play){
   const url='./clasico/?modo=clasicos&ficha='+issue
   return page(bar(t('Quadern original','Cuaderno original')),`<div class="booklet">${file}${nav}${bookletInside()}${paragraph(t('Obre el lector per consultar la fitxa del quadern. El PDF es llegeix al teu dispositiu.','Abre el lector para consultar la ficha del cuaderno. El PDF se lee en tu dispositivo.'))}</div>`,`<a class="big solid" href="${url}">${icon('BookOpen',20,2.1)}<span>${t('Obre la fitxa al lector','Abrir la ficha en el lector')}</span></a>`,'book')
 }
 const links=group(`<a class="row" target="_blank" rel="noopener noreferrer" href="https://amontes.webs.ull.es/latexps/jeropag.pdf#page=${Math.ceil(issue/9)}"><span class="rowIcon">${icon('BookOpen',20,2)}</span><span class="rowText"><b>${t('Quadern de l’autor','Cuaderno del autor')}</b></span>${icon('ArrowUpRight',18,2.2)}</a>`+row('viewSample','FileImage',t('Mostra de lectura','Ejemplo de lectura'),'N.º 123'))
 return page(bar(t('Quadern original','Cuaderno original')),`<div class="booklet">${file}${nav}${bookletInside()}${links}${paragraph(t('El PDF es llegeix al teu dispositiu i es tanca en sortir. No es puja enlloc. La mostra fa servir un dibuix propi.','El PDF se lee en tu dispositivo y se cierra al salir. No se sube a ningún sitio. El ejemplo usa un dibujo propio.'))}</div>`,big('viewSample',t('Prova la vista del PDF','Probar la vista del PDF'),'FileUp',true),'book')
}

/* ---------- Rules, records and preferences ---------- */
function help(){
 const eg=example()
 const guess=t('More','Caminaré')
 const rec=buildGuessRecord(guess,{...eg,id:'x'})
 const legend=['correct','present','absent'].map((s,i)=>`<div class="legend"><span class="tiles mini"><span class="t ${s}">${['M','O','R'][i]}${prefs.contrast?`<em>${['✓','↔','·'][i]}</em>`:''}</span></span><span><b>${meaning(s)}</b><small>${[t('La lletra ja és on toca.','La letra ya está en su sitio.'),t('Hi és, però en una altra casella.','Está, pero en otra casilla.'),t('No surt a la resposta.','No sale en la respuesta.')][i]}</small></span></div>`).join('')
 const steps=`<ol class="steps">
  <li><b>1</b><div><h3>${t('Llegeix el dibuix','Lee el dibujo')}</h3><p>${t('Digues en veu alta el que veus, d’esquerra a dreta. La pregunta t’orienta.','Di en voz alta lo que ves, de izquierda a derecha. La pregunta te orienta.')}</p><div class="example"><p>${esc(eg.clue)}</p>${art(eg,'small')}</div></div></li>
  <li><b>2</b><div><h3>${t('Escriu la resposta','Escribe la respuesta')}</h3><p>${t('Les caselles et diuen quantes lletres té cada paraula. Els accents no compten.','Las casillas te dicen cuántas letras tiene cada palabra. Las tildes no cuentan.')}</p></div></li>
  <li><b>3</b><div><h3>${t('Mira els colors','Mira los colores')}</h3><div class="example" aria-hidden="true">${tiles(rec,{symbols:prefs.contrast,cls:'mini'})}</div><div class="legends">${legend}</div></div></li>
  <li><b>4</b><div><h3>${t('Sis intents','Seis intentos')}</h3><p>${t('Sis intents al repte diari. Als nivells i als clàssics, tants com vulguis. Si t’encalles, demana una pista.','Seis intentos en el reto diario. En los niveles y los clásicos, tantos como quieras. Si te atascas, pide una pista.')}</p></div></li>
 </ol>`
 return page(bar(t('Com s’hi juga','Cómo se juega')),steps+group(row('signs','ArrowLeftRight',t('Girs, ratlles i signes','Giros, tachados y signos'))+row(go('guide'),'Lightbulb',t('Un exemple resolt','Un ejemplo resuelto'))),big('back',t('Entesos','Entendido'),'',true),'howto')
}
function settings(){
 const items=group(row(go('stats'),'ChartNoAxesColumn',t('Estadístiques','Estadísticas'))+row(go('help'),'CircleHelp',t('Com s’hi juga','Cómo se juega'))+row(go('guide'),'Lightbulb',t('Un exemple resolt','Un ejemplo resuelto'))+row(go('install'),'Smartphone',t('A la pantalla d’inici','En la pantalla de inicio')))
 const langs=segment('lang',[['Català','ca'],['Castellano','es']],prefs.lang)
 const themes=segment('theme',[[t('Clar','Claro'),'light'],[t('Fosc','Oscuro'),'dark'],[t('Sistema','Sistema'),'system']],prefs.theme)
 const sampleRow=`<div class="hcSample">${tiles({evaluation:[{char:'B',status:'correct'},{char:'L',status:'present'},{char:'A',status:'absent'},{char:'U',status:'correct'}]},{symbols:prefs.contrast,cls:'mini'})}<span>${prefs.contrast?t('Blau, taronja i símbols','Azul, naranja y símbolos'):t('Verd, ambre i gris','Verde, ámbar y gris')}</span></div>`
 const alarm=play?'':group(check('alarm',t('Avisa’m a les 8:34','Avísame a las 8:34'),prefs.alarm,'Bell'))
 const colophon=`<div class="colophon"><span>${name(1)} · 8:34</span>${play?`<a href="./propuesta/" class="textLink">${t('Veure el disseny','Ver el diseño')}</a>`:btn('index',t(`Les ${list.length} pantalles`,`Las ${list.length} pantallas`),'textLink')}</div>`
 return page(bar(name(7)),`<h2 class="groupTitle">${t('Idioma','Idioma')}</h2>${langs}<p class="note">${t('Cada idioma té el seu repte i els seus nivells.','Cada idioma tiene su reto y sus niveles.')}</p><h2 class="groupTitle">${t('Aparença','Aspecto')}</h2>${themes}${group(check('contrast',t('Contrast alt','Alto contraste'),prefs.contrast,'Contrast')+sampleRow)}${alarm}<h2 class="groupTitle">${t('Més','Más')}</h2>${items}${colophon}`,'','settings')
}
function statistics(){
 const history=play?historyForPlayer():null
 const scores=history?.distribution||statsDemo
 const wins=scores.reduce((a,b)=>a+b,0),total=history?.total??wins+4
 const run=history?.streak??6
 const nums=[[total,t('Jugades','Jugadas')],[Math.round(wins*100/Math.max(1,total))+'%',t('Encerts','Aciertos')],[history?.best??12,t('Millor ratxa','Mejor racha')]]
 const week=history?.week??[['dj','jue',1],['dv','vie',1],['ds','sáb',1],['dg','dom',1],['dl','lun',1],['dt','mar',1],['dc','mié',2]]
 const streak=`<div class="streak"><div class="streakTop"><b class="streakCount">${run}</b><span>${run===1?t('dia seguit','día seguido'):t('dies seguits','días seguidos')}<small>${t('al repte diari','en el reto diario')}</small></span></div><div class="week">${week.map(([ca,es,v])=>`<span class="${v===2?'now':v===1?'on':''}"><i>${v===2?'8:34':v===1?icon('Check',12,3.2):''}</i><small>${t(ca,es)}</small></span>`).join('')}</div></div>`
 const strip=`<div class="statsStrip">${nums.map(([n,w])=>`<span><b>${n}</b>${w}</span>`).join('')}</div>`
 const max=Math.max(1,...scores)
 const response=play?(run?t('Un altre demà?','¿Otro mañana?'):t('Encerta el repte del dia per començar una ratxa.','Acierta el reto del día para empezar una racha.')):t('Sis dies seguits. Un encert més i en tindràs set.','Seis días seguidos. Un acierto más y completas la semana.')
 const chart=scores.map((val,i)=>`<div class="dist${val===max?' best':''}"><span>${i+1}</span><div><i style="width:${Math.max(9,val/max*100)}%"><b>${val}</b></i></div></div>`).join('')
 const j=journey()
 return page(bar(t('Estadístiques','Estadísticas')),`${streak}${paragraph(response,'center')}${strip}${sub(t('Encerts per intent','Aciertos por intento'))}<div class="distribution">${chart}</div>${sub(name(3))}${group(row(go('story'),'List',name(3),`${j.totalSolved}/${j.totalPuzzles}`))}`,'','stats')
}
function guide(){
 const pieces={scene:{layout:'row',tokens:[
   {content:t('🦆','🐈'),kind:'emoji'},{content:'−',kind:'operator'},
   {content:t('EC','TO'),kind:'text'},{content:'+',kind:'operator'},
   {content:t('🧊','🦁'),kind:'emoji'}
 ]}}
 const steps=[
   t('Primer, digues què hi veus: un ànec i un glaçó.','Primero, di lo que ves: un gato y un león.'),
   t('El signe menys treu <b>EC</b> d’<b>ÀNEC</b>. Queda <b>ÀN</b>.','El signo menos quita <b>TO</b> de <b>GATO</b>. Queda <b>GA</b>.'),
   t('El signe més hi afegeix el que hi ha al glaçó, <b>GEL</b>.','El signo más añade <b>LEÓN</b>.'),
 ].map((s,i)=>`<li><b>${i+1}</b><div><p>${s}</p></div></li>`).join('')
 const body=`<div class="puzzle"><p class="kicker">${t('Exemple','Ejemplo')}</p><h2 class="clue">${t('Qui té ales i una aurèola?','¿Qué barco transportaba tesoros por el Atlántico?')}</h2>${art(pieces,'small')}</div><ol class="steps">${steps}</ol><p class="solution">${t('ÀN + GEL = ÀNGEL','GA + LEÓN = GALEÓN')}</p>`
 return page(bar(t('Un exemple resolt','Un ejemplo resuelto')),body,big(go('daily'),t('Juga al d’avui','Jugar al de hoy'),'ArrowRight',true),'guide')
}

/* ---------- Sheets ---------- */
function option(code,ico,text,muted,disabled){
 return btn(code,`<span class="rowIcon">${icon(ico,20,2)}</span><span class="rowText"><b>${text}</b><small>${muted}</small></span>`,'row option','',disabled?'disabled':'')
}
function overlays(id){
 let title='',content='',action=ib('close','X',t('Tanca','Cerrar'),18,'close')
 if(id==='hints'){
   const s=g.state,limit=Math.min(3,letters(g.p.answer).length)
   title=t('Una pista?','¿Una pista?')
   content=group(option('hint:author','Lightbulb',t('Una pista escrita','Una pista escrita'),s.extraHintUsed?t('Ja la tens a la llista','Ya la tienes en la lista'):t('Una altra manera de mirar-ho','Otra manera de verlo'),s.extraHintUsed)
     +option('hint:letter','Type',t('Descobreix una lletra','Descubre una letra'),s.revealedIndices.length+' de '+limit+t(' utilitzades',' usadas'),s.revealedIndices.length>=limit))
 }else if(id==='unlocked'){
   const j=journey(),l=j.levels[locked]
   title=play?t('Nivell desbloquejat','Nivel desbloqueado'):t('Barri nou','Barrio nuevo')
   const summary=play?'':`${photo(locked,'unlockPhoto',l.title)}${paragraph(esc(l.intro))}`
   const label=play?t('Ves al nivell','Ir al nivel'):t('Ves al barri','Ir al barrio')
   content=`<h3 class="sheetLead">${esc(l.title)}</h3>${summary}${big('level:'+locked,label,'ArrowRight',true)}${btn('close',t('Més tard','Más tarde'),'big soft')}`
 }else if(id==='filters'){
   title=t('Filtres','Filtros');content=filters();action=btn('reset',t('Neteja','Limpiar'),'barLink')
 }else if(id==='share'){
   title=t('Comparteix','Compartir');content=sharing()
 }else if(id==='locked'){
   title=esc(journey().levels[locked].title);content=lockedMessage()
 }else if(id==='skip'){
   title=t('El deixem per després?','¿Lo dejamos para después?')
   const other=nextInLevel(chapter(),g.p,progress)
   content=paragraph(t('Es guarden els intents i les pistes. Pots tornar-hi quan vulguis.','Se guardan los intentos y las pistas. Puedes volver cuando quieras.'))+big(other?'nextSlot':go('level'),other?t('Passa al següent','Pasar al siguiente'):chapter().title,'ArrowRight',true)+btn('close',t('M’ho torno a mirar','Voy a pensarlo'),'big soft')
 }else if(id==='install'){
   title=t('A la pantalla d’inici','En la pantalla de inicio')
   content=`<div class="installIcon"><span class="appIcon">${dayMark}</span><small>${name(1)}</small></div>${paragraph(t('Obre el joc des de la seva icona i jugaràs a pantalla completa, també sense connexió.','Abre el juego desde su icono y jugarás a pantalla completa, también sin conexión.'),'center')}<ol class="installSteps"><li>${icon('Share',18,2.1)}<span>${t('Toca <b>Comparteix</b> al navegador','Toca <b>Compartir</b> en el navegador')}</span></li><li>${icon('SquarePlus',18,2.1)}<span>${t('Tria <b>Afegeix a la pantalla d’inici</b>','Elige <b>Añadir a pantalla de inicio</b>')}</span></li></ol>${big('close',t('Entesos','Entendido'),'',true)}`
 }else if(id==='puzzleArt'){
   title=t('Jeroglífic','Jeroglífico')
   content=`<p class="rebusQuestion">${esc(g.p.clue)}</p><div class="rebusCanvas">${art(g.p,'fullRebus')}</div>`
 }else if(id==='signs'){
   title=t('Com es llegeix?','¿Cómo se lee?')
   content=group([[t('ROC ←','SOL ←'),t('Del revés: COR','Al revés: LOS')],['<s>☕</s>',t('Treu aquesta peça','Quita esa pieza')],['A / B',t('A sobre de B','A sobre B')],['²He',t('Pot ser heli o He','Puede ser helio o He')],['🫙 🐟',t('Mira què hi ha a dins','Fíjate en lo que hay dentro')]].map(([a,b])=>`<div class="row sign"><strong>${a}</strong><span class="rowText">${b}</span></div>`).join(''))
 }else if(id==='jump'||id==='jumpBook'){
   title=t('Ves al número','Ir al número')
   const max=id==='jump'?filtered().at(-1).number:books[volume][1].size
   content=`<form id="jumpForm"><input name="number" inputmode="numeric" type="number" min="1" max="${max}" placeholder="1 – ${max}" aria-label="Número" required><button class="big solid" type="submit"><span>${t('Ves-hi','Ir')}</span></button></form>`
 }else if(id==='copyText'){
   title=t('Copia el text','Copia el texto');content=`<textarea class="manual" readonly aria-label="${t('Text per copiar','Texto para copiar')}">${esc(currentHint)}</textarea>`
 }else return ''
 return `<div class="veil"><button type="button" class="underlay" aria-label="${t('Tanca','Cerrar')}" data-do="close" tabindex="-1"></button><section class="sheet ${id}" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" tabindex="-1"><header><h2 id="sheetTitle">${title}</h2>${action}</header>${content}</section></div>`
}

const views={inbox,story,level:levelView,page:pagePrize,album,newspaper,article,print:printPage,archive,source,classics,volume:volumePage,booklet,stats:statistics,settings,help,guide}
let lastStudio=''
function paintStudio(){
 if(flat)return
 const active=list.find(x=>x.id===menuActive())||list.find(x=>x.id===view)||list[0]
 if(lastStudio===active.id+prefs.lang)return
 lastStudio=active.id+prefs.lang
 const chapterNo=active.chapter
 studio.innerHTML=`<div class="studioMain">
  ${btn('sample:inbox',`<span class="appIcon">${dayMark}</span><span><b>Jeroglífics</b><small>8:34 · el juego</small></span>`,'studioBrand')}
  <div class="chapterName"><span>${pad(chapterNo)}</span>${active.group}</div><h1>${active.title}</h1>
  <p>${active.copy}</p>
  <div class="move">${ib('prevSample','ArrowLeft','Vista anterior',20)}<span><b>${pad(active.n)}</b> / ${list.length}</span>${ib('nextSample','ArrowRight','Vista siguiente',20)}</div>
  <div class="dotsNav">${spreads.map((s,j)=>`<i class="${j+1===chapterNo?'on':''}"></i>`).join('')}</div>
  <button type="button" class="studioIndex" data-do="index">${icon('LayoutGrid',17)} Todas las pantallas</button>
 </div>
 <div class="tip">Toca, escribe y responde dentro del teléfono. Con ← y → recorres las ${list.length} vistas.</div>`
}
function picker(){
 const contents=spreads.map(([title,items],j)=>`<h2><span>${pad(j+1)}</span>${title}</h2>${items.map(([id,n])=>btn('sample:'+id,'<small>'+pad(list.find(x=>x.id===id).n)+'</small><span>'+n+'</span>'+icon('ChevronRight',15,2.4),id===menuActive()?'active':'')).join('')}`).join('')
 return `<aside class="pickerIndex" lang="es"><header><b>Todas las pantallas</b>${ib('index','X','Cerrar',18,'close')}</header><div>${contents}</div></aside>`
}
function fit(){
 for (const el of phone.querySelectorAll('.rebus')){
   const child=el.firstElementChild
   child.style.fontSize=''
   if(!el.clientWidth)continue
   const maxH=parseFloat(getComputedStyle(el).maxHeight)||900
   const min=el.classList.contains('fullRebus')?56:0
   for(let pass=0;pass<4;pass++){
     const ref=parseFloat(getComputedStyle(child).fontSize)
     const scale=Math.min(1,(el.clientWidth-2)/child.scrollWidth,maxH/child.scrollHeight)
     if(scale>=.995||ref<=min)break
     child.style.fontSize=Math.max(min,Math.floor(ref*scale*10)/10)+'px'
   }
 }
 for(const el of phone.querySelectorAll('.slots'))fitSlots(el)
 for(const el of phone.querySelectorAll('.tiles:not(.mini)')){
   const n=el.querySelectorAll('.t').length,gaps=el.querySelectorAll('.gap').length
   const groups=Array.from(el.querySelectorAll('.feedbackWord'),w=>w.childElementCount)
   if(groups.length){
     // Measure the row after clearing the previous fit. The available
     // width changes between portrait and landscape.
     el.style.removeProperty('--tile')
     const room=el.clientWidth-1
     const single=(room-10*(groups.length-1)-3*(n-groups.length))/n
     const longest=Math.max(...groups)
     const size=single>=18?single:(room-3*(longest-1))/longest
     el.style.setProperty('--tile',Math.max(15,Math.min(34,Math.floor(size)))+'px')
   }else{
     const room=(el.closest('.grid')||el.parentNode).clientWidth||300
     const size=Math.min(el.closest('.grid')?24:34,(room-gaps*8-3*(n-1))/n)
     el.style.setProperty('--tile',Math.max(8,size)+'px')
   }
 }
}
// The largest boxes that keep the answer on one or two lines, each word whole.
function fitSlots(el){
 const room=el.clientWidth
 if(!room)return
 const lengths=Array.from(el.children,w=>w.childElementCount)
 const lines=c=>{
   let count=1,used=0
   for(const n of lengths){
     const w=n*c+(n-1)*4
     if(w>room)return Infinity
     if(used&&used+14+w>room){count++;used=w}else used+=(used?14:0)+w
   }
   return count
 }
 // Prefer a single row when the boxes can stay legible. On a short
 // screen, trade a little box size for room above the keyboard.
 const minimum=phone.clientHeight<460?20:25
 let size=0
 for(let c=34;c>=minimum&&!size;c--)if(lines(c)===1)size=c
 for(let c=34;c>=20&&!size;c--)if(lines(c)<=2)size=c
 if(!size){
   const longest=Math.max(...lengths)
   size=Math.max(14,Math.floor((room-(longest-1)*4)/longest))
 }
 el.style.setProperty('--cell',size+'px')
}
// In an installed iOS app the visual viewport can be shorter than the
// screen even at rest. Keep the canvas full size. Move the controls into
// the visible area only when a text editor has a software keyboard.
let restHeight=0,restWidth=0,resizeFrame=0
function syncViewport(){
 if(!flat||shot)return
 const root=document.documentElement,vv=window.visualViewport
 const editing=phone.querySelector('input:focus,textarea:focus,[contenteditable="true"]:focus')
 const layout=Math.max(root.clientHeight||0,window.innerHeight)
 const height=Math.round(vv?.height||window.innerHeight)
 if(!editing||restWidth!==window.innerWidth){
   restWidth=window.innerWidth
   restHeight=layout
 }
 const open=!!editing&&(vv?.scale??1)<1.02&&Math.max(restHeight,layout)-height>90
 document.body.classList.toggle('withKeyboard',open)
 if(open){
   root.style.setProperty('--view-height',height+'px')
   root.style.setProperty('--view-top',Math.max(0,Math.round(vv?.offsetTop||0))+'px')
 }else{
   root.style.removeProperty('--view-height')
   root.style.removeProperty('--view-top')
 }
}
let lastFit=''
function resize(){
 resizeFrame=0
 if(!flat&&window.innerWidth>=830&&window.innerHeight>=520){
   document.body.style.setProperty('--scale',Math.min(1,(window.innerHeight-70)/876,(window.innerWidth-440)/417))
 }
 const board=phone.querySelector('.game .scroll')
 const keyboardWasOpen=document.body.classList.contains('withKeyboard')
 syncViewport()
 const keyboardOpened=!keyboardWasOpen&&document.body.classList.contains('withKeyboard')
 // Only a new size can change the fit. Scrolling the visual viewport cannot.
 const size=phone.clientWidth+'x'+phone.clientHeight
 if(size!==lastFit){lastFit=size;fit()}
 if(keyboardOpened&&board?.querySelector('.answerInput:focus'))board.scrollTop=board.scrollHeight
}
function scheduleResize(){
 if(!resizeFrame)resizeFrame=requestAnimationFrame(resize)
}
// Screens slide like pages of one app. The outgoing page stays on top or
// underneath as a lifeless copy until the new one has settled.
let motion=play?'first':'',shownSheet=''
function leave(node,scroller,top,cls,time){
 node.querySelectorAll('.answerInput').forEach(n=>n.remove())
 node.inert=true;node.setAttribute('aria-hidden','true')
 node.classList.remove('in-push','in-pop','in-swap','in-fade','stagger','fresh','still')
 node.classList.add('ghost',cls)
 phone.append(node)
 const el=node.querySelector(scroller)
 if(el)el.scrollTop=top
 setTimeout(()=>node.remove(),time)
}
function animateScreen(old,oldTop,veil,veilTop,move){
 const page=phone.querySelector('.page')
 if(move){
   const lively=move!=='pop'&&move!=='fade'
   page.classList.add('in-'+move);page.classList.toggle('stagger',lively)
   setTimeout(()=>page.classList.remove('in-'+move,'stagger'),900)
 }
 if(old)leave(old,'.scroll',oldTop,'out-'+move,360)
 if(veil)leave(veil,'.sheet',veilTop,'leaving',240)
}
let mountedGame
function render(chosen='',returnTo){
 const dir=motion,move=calm.matches||shot?'':motion
 motion=''
 const old=move&&move!=='first'?phone.querySelector('.page'):null,oldTop=old?.querySelector('.scroll').scrollTop
 const veil=!calm.matches&&!shot&&shownSheet&&!sheet?phone.querySelector('.veil:not(.ghost)'):null,veilTop=veil?.querySelector('.sheet').scrollTop
 const settled=sheet&&sheet===shownSheet
 shownSheet=sheet
 const active=menuActive()
 const previousScroll=phone.dataset.view===view?$('.scroll')?.scrollTop:0
 const dark=prefs.theme==='dark'||prefs.theme==='system'&&useDark.matches
 phone.classList.toggle('dark',dark);phone.classList.toggle('hc',prefs.contrast)
 document.body.classList.toggle('darkStage',dark)
 phone.dataset.view=view
 document.documentElement.lang=prefs.lang
 document.title=name(1)+' · '+(play?'8:34':list.find(x=>x.id===active)?.title||'8:34')
 const content=games.includes(view)?gamePage():(views[view]||inbox)()
 const focusNewResult=justAdded
 justAdded=false
 const field=$('.answerInput')
 const thread=games.includes(view)&&!indexOpen&&!sheet&&!g.info&&g.state.status==='playing'?g:null
 if(thread&&thread===mountedGame&&field){
   // While a puzzle is open only the attempts, the boxes and the controls change.
   // The text field stays in the document with its cursor and any composition.
   const template=document.createElement('template')
   template.innerHTML=content
   const next=template.content
   $('.page').className=next.querySelector('.page').className
   for(const selector of ['.board','.shortcuts','.draftPreview','.send']){
     phone.querySelector(selector).replaceWith(next.querySelector(selector))
   }
   lastSelection=''
   paintAnswerSelection(field)
 }else{
   phone.innerHTML=status('8:34')+content+`<div class="home" aria-hidden="true"></div>`+(sheet?overlays(sheet):'')+(indexOpen?picker():'')
   if(settled)phone.querySelector('.veil').classList.add('still')
 }
 mountedGame=thread
 if(focusNewResult){
   phone.querySelector('.page').classList.add('fresh')
   phone.querySelectorAll('.board>li:last-child .t').forEach((el,i,all)=>el.style.setProperty('--d',Math.round(i*Math.min(55,500/all.length))+'ms'))
 }
 const background=getComputedStyle(phone.querySelector('.page')).backgroundColor
 const surface=background==='rgba(0, 0, 0, 0)'?getComputedStyle(phone).backgroundColor:background
 document.documentElement.style.colorScheme=dark?'dark':'light'
 document.documentElement.style.setProperty('--surface',surface)
 document.querySelector('meta[name=theme-color]').content=surface
 syncViewport()
 phone.classList.toggle('sheetOpen',!!sheet)
 if(sheet||indexOpen)phone.querySelector('.page').inert=true
 if(indexOpen&&sheet)phone.querySelector('.veil').inert=true
 const scroll=phone.querySelector('.scroll')
 fit()
 lastFit=phone.clientWidth+'x'+phone.clientHeight
 if(party&&!sheet&&games.includes(view)&&g.state.status==='won')setTimeout(confetti,600)
 party=false
 if(returnTo!=null)scroll.scrollTop=returnTo
 else if(sheet)scroll.scrollTop=savedScroll
 else if(focusNewResult)scroll.scrollTop=scroll.scrollHeight
 else scroll.scrollTop=previousScroll||0
 if(view==='story'&&play&&(dir==='push'||dir==='first')){
   // Open the grid at the level in play.
   const tile=phone.querySelector('.levelTile.current')
   if(tile)scroll.scrollTop=Math.max(0,tile.getBoundingClientRect().bottom-scroll.getBoundingClientRect().bottom+scroll.clientHeight*.4)
 }
 if(indexOpen)phone.querySelector('.pickerIndex .active')?.scrollIntoView({block:'center'})
 edge(scroll)
 if(sheet==='puzzleArt')phone.querySelector('.sheet .close').focus({preventScroll:true})
 else if(sheet&&!['copyText','jump','jumpBook'].includes(sheet))phone.querySelector('.sheet')?.focus({preventScroll:true})
 if(sheet==='copyText')phone.querySelector('textarea').select()
 if(sheet==='jump'||sheet==='jumpBook')phone.querySelector('#jumpForm input')?.focus({preventScroll:true})
 animateScreen(old,oldTop,veil,veilTop,move)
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
 if(view==='mission')navigate('mission','replace','push')
 else navigate('mission')
}
function selectArchive(i){
 picked=i;archivePage=Math.floor(i/8)
 const mode=play?'replay':'backissue'
 navigate(mode,view===mode?'replace':'push','push')
}
function changeIssue(dir){
 const b=books[volume][1],arr=tab==='all'?b.all:b.numbers
 issue=arr[(arr.indexOf(issue)+dir+arr.length)%arr.length]
 if(view==='practice'||view==='crop')navigate('practice','replace','push')
 else render()
}
async function shareOrCopy(id){
 const text=shareText()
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
  case 'go':return navigate(v)
  case 'close':return clearSheet()
  case 'back':return back()
  case 'hint':return hint(v)
  case 'copy':case 'share-device':return shareOrCopy(id)
  case 'level':{const target=chapter(num);if(!target)return;if(!target.available){locked=num;return showPanel('locked')}level=num;return navigate('level')}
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
  case 'apply':filter={...filterDraft,query:filter.query};archivePage=0;return clearSheet()
  case 'prevArchive':case 'nextPage':{
    const count=Math.ceil(filtered().length/8)
    if(!count)return
    archivePage=(archivePage+count+(id==='prevArchive'?-1:1))%count
    return refreshArchive(id==='prevArchive'?-1:1)
  }
  case 'archive':return selectArchive(num)
  case 'random':{
    const n=filtered().length
    if(n)return selectArchive(Math.floor(Math.random()*n))
    return
  }
  case 'nextArchive':{
    const items=filtered(),idx=items.findIndex(p=>p.id===g.p.id)
    return items.length?selectArchive((idx+1)%items.length):navigate('archive')
  }
  case 'volume':volume=num;issue=practiceMap['last'+volume]||(volume?books[num][1].numbers[0]:123);tab='emoji';return navigate('volume')
  case 'tab':tab=v;if(tab==='emoji'&&!books[volume][1].native.has(issue))issue=123;break
  case 'issue':return changeIssue(num)
  case 'randomIssue':return changeIssue(Math.floor(Math.random()*(tab==='all'?books[volume][1].size:books[volume][1].numbers.length)))
  case 'pickIssue':issue=num;break
  case 'nextIssue':tab='emoji';return changeIssue(1)
  case 'viewSample':issue=123;volume=0;return navigate('crop')
  case 'reveal':g.info=true;break
  case 'retry':
    if(g.mode==='replay')g.state=g.store[g.p.id]=empty(g.p)
    g.info=false;motion='swap';break
  case 'switchLang':case 'lang':{
    const lang=id==='switchLang'?t('es','ca'):v
    if(lang===prefs.lang)return
    persist()
    prefs.lang=lang;fresh();view=id==='switchLang'?'inbox':'settings';motion='fade';break
  }
  case 'theme':prefs.theme=v;motion='fade';break
  case 'contrast':prefs.contrast=!prefs.contrast;break
  case 'alarm':prefs.alarm=!prefs.alarm;notify(t('Avís de mostra · no s’enviarà cap notificació','Aviso de muestra · no se enviarán notificaciones'));break
  default:return showPanel(id)
 }
 render()
}
document.addEventListener('click',e=>{
 if(e.target.matches('.answerInput')&&e.detail===1)positionAnswerCursor(e.target,e.clientX,e.clientY)
 const hit=e.target.closest('[data-do]')
 if(!hit||hit.disabled)return
 const before=$('.answerInput')
 dispatch(hit.dataset.do)
 // iOS accepts focus during the original tap. Never open the keyboard from
 // a timer, a refresh or an incoming response.
 const after=$('.answerInput')
 if(after&&after!==before&&!sheet&&!indexOpen&&!(hit.dataset.do===go('daily')||hit.dataset.do==='suggest'||hit.dataset.do.startsWith('slot:')))resumeDraft(after)
})
document.addEventListener('pointerdown',e=>{
 if(e.target.closest('.composer .send')&&$('.answerInput:focus'))e.preventDefault()
})
document.addEventListener('input',e=>{
 if(e.target.matches('.answerInput'))return !e.isComposing&&editMessage(e.target)
 if(e.target.closest('.searchBox')){filter.query=e.target.value;archivePage=0;return refreshArchive()}
})
// The caret moves without an input event when the player taps or uses the arrows.
document.addEventListener('selectionchange',()=>{
 const input=$('.answerInput:focus')
 if(input)paintAnswerSelection(input)
})
document.addEventListener('compositionend',e=>{
 if(e.target.matches('.answerInput'))editMessage(e.target)
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 if(e.target.matches('.composer'))return submit()
 if(e.target.matches('.searchBox'))return e.target.querySelector('input').blur()
 const input=new FormData(e.target)
 const i=Number(input.get('number'))
 if(sheet==='jump'){archivePage=Math.floor(Math.max(0,filtered().findIndex(p=>p.number>=i))/8)}
 else {
   const b=books[volume][1]
   if(tab==='emoji'&&!b.native.has(i))return notify(t('Aquesta fitxa no té emojis.','Esta ficha no tiene emojis.'))
   issue=i
 }
 clearSheet()
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&e.target.closest('.searchBox')&&e.target.value){e.preventDefault();e.target.value='';filter.query='';return refreshArchive()}
 if(e.key==='Escape'){e.preventDefault();return back()}
 if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing||e.target.matches('input,textarea,select'))return
 if(!play&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();return selectSample(e.key==='ArrowLeft'?-1:1)}
 if(sheet||indexOpen||!games.includes(view)||g.state.status!=='playing'||g.info)return
 if(e.target.closest('button,a')&&(e.key==='Enter'||e.key===' '))return
 // A physical keystroke can begin an answer after a reload or a tap outside
 // the field. Once focused, normal text editing handles every key.
 if(e.key.length===1||e.key==='Backspace'||e.key==='Enter'){
   const editor=$('.answerInput')
   if(editor)resumeDraft(editor)
 }
})
let startX
phone.addEventListener('touchstart',e=>{startX=e.touches[0]?.clientX},{passive:true})
phone.addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].clientX-startX
 if(Math.abs(dx)>72&&view==='article'&&!sheet&&!indexOpen)swipeArticle(dx)
},{passive:true})
function swipeArticle(dx){const arrows=phone.querySelectorAll('.pager .pagerBtn');arrows[dx<0?1:0]?.click()}
phone.addEventListener('scroll',e=>{if(e.target.classList?.contains('scroll'))edge(e.target)},{capture:true,passive:true})
window.addEventListener('resize',scheduleResize)
window.addEventListener('pageshow',scheduleResize)
window.visualViewport?.addEventListener('resize',scheduleResize)
window.visualViewport?.addEventListener('scroll',scheduleResize)
phone.addEventListener('focusin',e=>{
 if(e.target.matches('.answerInput')){lastSelection='';paintAnswerSelection(e.target)}
 if(e.target.matches('input,textarea,[contenteditable="true"]'))resize()
})
phone.addEventListener('focusout',e=>{
 if(e.target.matches('.answerInput')){lastSelection='';paintAnswerSelection(e.target)}
 scheduleResize()
})
useDark.addEventListener('change',()=>{if(prefs.theme==='system')render()})
// Only real game routes can be opened in the published PWA. A link such as
// #win or #solved must never create a win or unlock a neighbourhood.
const publicScreens=['inbox','daily','archive','story','classics','stats','settings','guide','help','album']
function updateLocation(){
 const url=new URL(location.href)
 url.search=''
 url.hash=''
 if(view==='received'&&custom)url.searchParams.set('custom',params.get('custom'))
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
 else if(view==='replay')url.hash='archive'
 else if(view==='article'||view==='newspaper'||view==='page'||view==='print')url.hash='album'
 if(location.href!==url.href){
   try{window.history.replaceState(null,'',url.href)}catch{}
 }
}
function refreshDay(){
 const next=editionDate()
 if(getLocalDateKey(next)===getLocalDateKey(edition))return
 persist()
 edition=next
 progress=progressForDay(progress,today(),edition)
 // A previous day's game can still be found in the archive. Keep a draft open
 // in a level when the new edition arrives.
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
 const first=hash()==='info'?'help':hash()==='album'?'story':hash()
 if(received){
   custom=received;game('received')
 }else if(linked&&puzzleByNumber(linked[1],Number(linked[2]))){
   // A shared link always opens, whether or not the puzzle is in the archive yet.
   game('backissue',puzzleByNumber(linked[1],Number(linked[2])))
 }else if(params.get('modo')==='historia'){
   const n=Number(params.get('nivel'))-1,k=Number(params.get('j'))-1
   view='story'
   const target=Number.isInteger(n)&&n>=0?chapter(n):null
   if(target){
     if(target.available){
       level=n;view='level'
       if(Number.isInteger(k)&&k>=0&&k<target.puzzles.length){slot=k;game('mission')}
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
}else if(linked&&puzzleByNumber(linked[1],Number(linked[2]))){
 prefs.lang=linked[1];fresh();picked=filtered().findIndex(p=>p.number===Number(linked[2]));archivePage=Math.floor(picked/8);game('backissue');render()
}else sample(hash()||'inbox')
document.fonts?.ready.then(fit)
if(location.protocol!=='file:'&&'serviceWorker' in navigator&&window.isSecureContext&&!shot&&!document.querySelector('script[src*="@vite/client"]')){
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{})
}
