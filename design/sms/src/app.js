import spreads from './guion.json'
import {getDailyPuzzle,getLocalDateKey} from '../../../src/lib/gameEngine'
import {progressForDay} from '../../../src/lib/rotation'
import {editionDate,label,loadBook,saveBook,recordEdition,historyStats,localPlayer,wildcards,addWildcards,videosLeft,countVideo} from './play'
import {icon,dayMark,status,esc,btn,ib,big,sub,row,photo,art} from './graphics'
import {getPuzzlesByLang,puzzleByNumber} from '../../../src/data/puzzles'
import {storyPuzzles,chapters} from '../../../src/data/story'
import {SOLVES_PER_PAGE} from '../../../src/data/story/collection'
import {journeyFor,storyAward,applyGuess,nextInLevel} from '../../../src/lib/story'
import {numberedJourney} from '../../../src/lib/numberedStory'
import {normalizeToInputLetters as letters, buildGuessRecord} from '../../../src/lib/gameEngine'
import {films,rooms,cineDaysLeft,CINE_LAST_DAY} from '../../../src/data/cine'
import {givenLetters} from '../../../src/lib/givenWords'
import {creditOf} from '../../../src/lib/credit'
import {planNotices,nextIsToday,NOTICE_TIMES} from '../../../src/lib/notices'
import {challengeUrl} from '../../../src/lib/challenge'
import {isNativeApp,hideSplash,syncStatusBar,haptic,nativeShare,allowNotices,scheduleNotices,onNoticeTap,restoreSaves,updateWidget,onWidgetTap,isAndroid,onBack,keepBack,openKeyboard,PUBLIC_WEB_URL} from './native'
import {startAds,offersVideo,watchForLetter,watchVideo,countWin,pauseDue,takePause,hasAdChoices,openAdChoices} from './ads'
import {isAdFree,adFreePrice,checkAdFree,onAdFreeChange,loadAdFreePrice,buyAdFree,restoreAdFree} from './adfree'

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
document.body.classList.toggle('native',isNativeApp())
// What the player's store and phone are called in the texts.
const onPhone=(iphone,android)=>isAndroid()?android:iphone
const useDark=matchMedia('(prefers-color-scheme: dark)')
const calm=matchMedia('(prefers-reduced-motion: reduce)')
document.body.classList.toggle('shot',shot)
document.body.classList.toggle('flat',flat)
const pad=n=>String(n).padStart(2,'0')
const names={ca:['Avui','Jeroglífics','Avui','Història','Arxiu','Les meves pàgines','Ajustos'],es:['Hoy','Jeroglíficos','Hoy','Historia','Archivo','Mis páginas','Ajustes']}
const categories={all:['Tots els temes','Todos los temas'],phrase:['Frases','Frases'],word:['Paraules','Palabras'],movie:['Cinema','Cine'],person:['Persones','Personas'],place:['Llocs','Lugares'],culture:['Cultura','Cultura']}
const difficulty=[['Tots','Todos'],['Fàcil','Fácil'],['Mitjà','Medio'],['Difícil','Difícil']]
const prefs = play?localPlayer():{lang:'es', theme:'light', contrast:false, alarm:true}
const t=(ca,es)=>prefs.lang==='ca'?ca:es
const name=n=>play&&n===3?t('Nivells','Niveles'):names[prefs.lang][n]
const go=(id)=>'go:'+id
const today=()=>play?getDailyPuzzle(getPuzzlesByLang(prefs.lang),edition):puzzleByNumber('es',16)
const historyForPlayer=()=>historyStats(edition,prefs.lang)
const saveError=()=>notify(t('No s’ha pogut desar la partida en aquest dispositiu.','No se ha podido guardar la partida en este dispositivo.'))
function persist(typing=false){
 if(!play||!progress)return
 saveBook(prefs,progress,practiceMap,saveError,typing)
 if(typing||!isNativeApp())return
 const day=progress[today().id],{streak,lastWin}=historyForPlayer()
 scheduleNotices(planNotices({now:new Date(),edition,status:day?.status||'playing',streak,
   morning:prefs.alarm?prefs.alarmTime:'',evening:prefs.alarmStreak,
   clueOn:date=>getDailyPuzzle(getPuzzlesByLang(prefs.lang),date).clue}))
 updateWidget({day:getLocalDateKey(edition),status:day?.status||'playing',tries:day?.guesses?.length||0,streak,...(lastWin?{lastWin}:{})})
}
const dailyDate=(full=false)=>play?label(edition,prefs.lang,{weekday:'long',day:'numeric',month:'long',...(full?{year:'numeric'}:{})}):full?t('dimecres, 16 de desembre de 2026','miércoles, 16 de diciembre de 2026'):t('dimecres, 16 de desembre','miércoles, 16 de diciembre')
const shortDate=()=>play?getLocalDateKey(edition).split('-').reverse().slice(0,2).join('/'):'16/12'
const gameDate=()=>play?label(edition,prefs.lang,{year:'2-digit',day:'2-digit',month:'2-digit'}).replaceAll('/','.'):'16.12.26'
const stats=[3,8,7,5,2,1]
const baseFilter=()=>({category:'all',difficulty:0,pending:false,press:false,query:''})
const example=()=>puzzleByNumber('es',357)
const examplePuzzle=example
let view, sheet, g, progress, statsDemo, historyPath=[], level, slot, locked, filter, filterDraft, picked, film=0, articleNo, custom, currentHint, indexOpen, priorAward, practiceMap
// The film pack is only on offer until its last day, and never in the historical edition.
const daysOfCine=()=>play&&!__SEPARATE_ARCHIVE__?cineDaysLeft(edition):0
const cineOpen=()=>daysOfCine()>0
const filmsWon=()=>films.filter(solved).length
const nextFilm=()=>nextInLevel({available:true,puzzles:films},g.p,progress)
const loadSheet=(id)=>['share','locked','filters','unlocked','install','puzzleArt','video','noAds','wildcard','wildcards','remind'].includes(id)
const games=['daily','mission','backissue','replay','received','film']
let savedScroll=0, toastTimer
function notify(text){
 const note=$('#toast')
 clearTimeout(toastTimer)
 note.textContent=text;note.classList.add('visible')
 toastTimer=setTimeout(()=>note.classList.remove('visible'),2300)
}
const allStory=()=>storyPuzzles(prefs.lang)
const journey=()=>play?numberedJourney(progress):journeyFor(prefs.lang,progress)
// Saved notices about a new level only make sense with the levels they were won in.
const awardOf=state=>state?.award&&(!play||state.award.of===journey().levels.length)?state.award:null
const chapter=(i=level)=>journey().levels[i]
const solved=(p)=>progress[p.id]?.status==='won'
const solvedLabel=saved=>saved.wildcard?t('Resolt amb un comodí','Resuelto con comodín'):t('Resolt','Resuelto')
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
  filter=baseFilter();filterDraft=baseFilter()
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
// The archive holds what the player has already solved in the levels.
const unlockedPuzzles=()=>journey().levels.flatMap(l=>l.puzzles.filter(solved))
const archivePool=()=>play?unlockedPuzzles():getPuzzlesByLang(prefs.lang)
// Search the question only, so a word in the answer never spoils a puzzle.
// A number means a level in the game, and an issue in the design walkthrough.
const fold=value=>value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/['’.,?!·¿¡]/g,' ').replace(/\s+/g,' ').trim()
function filtered(){
 const query=fold(filter.query||'')
 const number=query.match(/^(?:nivell? )?(\d+)$/)?.[1]
 const matches=p=>!query||(number?(play?p.story.level:p.number)===Number(number):query.split(' ').every(term=>fold(p.clue).includes(term)))
 return archivePool().filter(p=>matches(p)&&(filter.category==='all'||filter.category===p.category)&&(!filter.press||p.source?.publication==='La Vanguardia')&&(!filter.difficulty||filter.difficulty===p.difficulty)&&(!filter.pending||!progress[p.id]?.guesses?.length||progress[p.id].status==='playing'))
}
function game(mode,p=mode==='mission'?chapter().puzzles[slot]:mode==='backissue'||mode==='replay'?filtered()[picked]:mode==='received'?custom||examplePuzzle():mode==='film'?films[film]:today()){
  if(!p) return
  // Replaying a solved puzzle from the archive never touches its win in the levels.
  const store=mode==='replay'?(practiceMap.archive??={}):progress
  const playing=store[p.id]||empty(p)
  if(play)playing.playedOn=getLocalDateKey(edition)
  const started=playing.status==='playing'&&(playing.events.length||playing.draft)
  g={mode,p,state:playing,store,info:mode==='replay'&&!started}
  // The level and its position travel with the puzzle, so going back finds them.
  if(mode==='mission')Object.assign(g,{level,slot})
  if(mode==='film')g.film=film
  // A draft from before the small words were given no longer fits.
  if(playing.draft&&known().length+letters(playing.draft).length>letters(p.answer).length)playing.draft=''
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
  if(kind==='noAds')askPrice()
}
function navigate(id,how='push',dir=how==='push'?'push':'pop'){
 // Older links and the walkthrough opened a contact card. The rules replace it.
 if(id==='info')id='help'
 if(play&&['album','page','newspaper','article','print'].includes(id))id='story'
 if(id==='cine'&&!cineOpen())id='inbox'
 if(id==='unlocked'&&priorAward?.unlocked)locked=priorAward.unlocked.number-1
 if(loadSheet(id))return showPanel(id)
 if(id==='inbox'){historyPath=[];how='replace'}
 // A list that is already behind this screen is a step back, never a second copy.
 const behind=how==='push'&&['story','level','archive','cine'].includes(id)?historyPath.findLastIndex(e=>e.view===id):-1
 if(behind>=0){
   if(id!=='level'||historyPath[behind].level===level){historyPath.length=behind+1;return back()}
   historyPath.length=behind;how='replace'
 }
 sync(id,()=>{
   view=id
   if(games.includes(id))game(id)
 },how,dir)
}
const defaults={daily:'inbox',mission:'level',level:'story',story:'inbox',page:'level',album:'story',newspaper:'album',article:'newspaper',print:'newspaper',archive:'inbox',backissue:play?'inbox':'archive',replay:'archive',cine:'inbox',film:'cine',source:'backissue',received:'inbox',settings:'inbox',stats:'inbox',guide:'help',help:'inbox'}
function show(entry){
 view=entry.view;g=entry.g;level=entry.level;articleNo=entry.articleNo
 if(view==='mission')({level,slot}=g)
 if(view==='film')film=g.film
 priorAward=awardOf(g?.state)
}
function back(dir='pop'){
 if(indexOpen){indexOpen=false;return render('')}
 if(sheet)return clearSheet()
 const prev=historyPath.pop()
 if(!prev)return navigate(defaults[view]||'inbox','replace',dir)
 show(prev)
 motion=dir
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
    if(g.state.revealedIndices.length)return 'letter'
    if(g.state.extraHintUsed)return 'clue'
    if(g.state.guesses.length)return 'wrong'
    if(g.state.draft)return 'typing'
  }
  if(view==='inbox'&&progress[today().id]&&progress[today().id].status!=='playing')return 'next'
  if(view==='mission'&&g.state.status==='won')return 'solved'
  if(view==='archive'&&Object.values(filter).some((v,i)=>v!==Object.values(baseFilter())[i]))return 'search'
  return view
}
// Each entry in the walkthrough is reproducible and isolated from game saves.
function sample(id){
  if(id==='info')id='help'
  if(!list.some(x=>x.id===id))id='inbox'
  Object.assign(prefs,{lang:'es',contrast:id==='contrast',theme:id==='dark'?'dark':'light'})
  fresh();view=id
  const guess=value=>{g.state.draft=value;submit(true)}
  if(['daily','typing','wrong','clue','letter','win','share','loss','dark','contrast','next'].includes(id)){
    game('daily')
    if(id==='typing')g.state.draft='Magda'
    if(['wrong','clue','letter','win','share','contrast','dark','next'].includes(id))guess('Magdalena')
    if(id==='clue')hint('author',true)
    if(id==='letter'){hint('letter',true);g.state.draft='ho'}
    if(['win','share','next'].includes(id))guess('Chocolate')
    if(id==='win')party=true
    if(id==='share')sheet='share'
    if(id==='loss') ['Magdalena','Caramelos','Croquetas','Mermelada','Berenjena','Galletita'].forEach(guess)
    if(id==='next'){view='inbox';g=null}
  }else if(['mission','solved','page','unlocked'].includes(id)){
    if(id==='page'){fillStory(12);slot=3}
    if(id==='unlocked'){fillStory(13);slot=4}
    game('mission')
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
  }
  else if(id==='received')game(id)
  else if(id==='install'){view='settings';sheet=id}
  render(id)
}

/* ---------- Shared pieces ---------- */
const backBtn=()=>ib('back','ChevronLeft',t('Enrere','Volver'),26,'back')
// One header for every screen: a way back, the title and its action. Where there are puzzles
// to solve, the wildcards left are always in the corner.
const bar=(title='',right='',left=backBtn(),cls='')=>`<header class="bar ${cls}"><div class="side">${left}</div><h1 class="barTitle">${title}</h1><div class="side end">${right}</div></header>`
const pocket=()=>play?btn(go('wildcards'),`<span>${icon('JesterHat',20)}<b>${wildcards()}</b></span>`,'pocket',t('Comodins: ','Comodines: ')+wildcards()):''
const page=(header,content,foot='',cls='')=>`<section class="page ${cls}">${header}<div class="scroll">${content}${foot?`<div class="foot">${foot}</div>`:''}</div></section>`
const paragraph=(p,cls='')=>`<p class="note ${cls}">${p}</p>`
const intro=(text,kicker='')=>`<div class="intro">${kicker?`<p class="kicker">${kicker}</p>`:''}<p>${text}</p></div>`
const segment=(id,pairs,val)=>`<div class="segment">${pairs.map(([label,code])=>btn(id+':'+code,label,val===code?'chosen':'','','aria-pressed="'+(val===code)+'"')).join('')}</div>`
const check=(action,text,v,ico='',detail='')=>btn(action,`${ico?`<span class="rowIcon">${icon(ico,20,2)}</span>`:''}<span class="rowText"><b>${text}</b>${detail?`<small>${detail}</small>`:''}</span><b class="switch"></b>`,'row toggle','','role="switch" aria-checked="'+v+'"')
const group=(html,cls='')=>`<div class="list ${cls}">${html}</div>`
const pips=(n,on,cls='')=>`<span class="pips ${cls}" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i class="${i<on?'on':''}"></i>`).join('')}</span>`
const meter=(value,total)=>`<span class="meter" aria-hidden="true"><i style="width:${Math.round(value*100/total)}%"></i></span>`

const archiveNote=()=>{
 const n=unlockedPuzzles().length
 return n?n+(n===1?t(' repte desbloquejat',' reto desbloqueado'):t(' reptes desbloquejats',' retos desbloqueados')):t('Aquí es guarden els que resols','Aquí se guardan los que resuelves')
}

/* ---------- Today ---------- */
// The daily puzzle comes first. Once it is decided the card changes: the answer, when
// the next one arrives and the way to the levels.
const countWildcards=n=>n===1?t('un comodí','un comodín'):n+t(' comodins',' comodines')
const prizeLine=text=>`<span class="prizeLine">${icon('JesterHat',20)}${text}</span>`
let cardDay=''
function decidedCard(p,day){
 const won=day.status==='won',n=day.guesses.length,{streak}=historyForPlayer(),j=journey()
 cardDay=getLocalDateKey()
 const facts=won?[n===1?t('A la primera!','¡A la primera!'):t(`Encertat en ${n} intents`,`Acertado en ${n} intentos`),streak>1?t(`Ratxa de ${streak} dies`,`Racha de ${streak} días`):'']
   :[t('S’han acabat els intents','Se acabaron los intentos')]
 const next=nextIsToday(edition,new Date())?t('El següent, avui a les 8:34','El siguiente, hoy a las 8:34'):t('El següent, demà a les 8:34','El siguiente, mañana a las 8:34')
 const answer=`<span class="outcome">${won?`<span class="tick" aria-hidden="true">${icon('Check',26,3.2)}</span>`:''}<span><small>${won?t('Resolt','Resuelto'):t('Era…','Era…')}</small><b>${esc(p.answer)}</b></span></span>`
 const result=btn(go('daily'),`<span class="kicker">${name(0)} · ${dailyDate()}</span>${answer}<span class="state">${facts.filter(Boolean).join(' · ')}</span>${day.gained?prizeLine(t('Has guanyat ','Has ganado ')+countWildcards(day.gained)):''}<span class="next">${next}</span><span class="sr">${t('Mira el resultat','Ver el resultado')}</span>`,'todayResult')
 return `<div class="today done ${day.status}">${result}${btn('suggest',(j.totalSolved?t('Segueix als nivells','Seguir en Niveles'):t('Juga als nivells','Jugar en Niveles'))+icon('ArrowRight',20,2.2),'cta')}</div>`
}
function inbox(){
 const p=today(),day=progress[p.id],done=day?.status==='won'||day?.status==='lost'
 const tries=day?.guesses?.length||0
 const state=tries?t('Intent ','Intento ')+(tries+1)+t(' de 6',' de 6'):day?.draft?t('Tens un esborrany','Tienes un borrador'):''
 const action=tries||day?.draft||day?.events?.length?t('Continua','Continuar'):t('Juga','Jugar')
 const card=done?decidedCard(p,day)
   :btn(go('daily'),`<span class="kicker">${name(0)} · ${dailyDate()}</span><span class="clue">${esc(p.clue)}</span>${art(p,'cover')}${state?`<span class="state">${state}</span>`:''}${prizeLine(t('Resol-lo i guanya ','Resuélvelo y gana ')+countWildcards(dailyPrize()))}<span class="cta">${action}${icon('ArrowRight',20,2.2)}</span>`,'today'+(day?'':' unread'))
 const j=journey(),cur=j.levels[Math.max(0,j.currentLevel-1)]
 const modes=group(
   row(go('story'),play?'LayoutGrid':'Map',name(3),`${esc(cur.title)} · ${j.totalSolved} ${t('de','de')} ${j.totalPuzzles}`)+
   row(go('archive'),'CalendarDays',name(4),play?archiveNote():getPuzzlesByLang(prefs.lang).length+t(' reptes',' retos')),'modes')+cineCard()
 const links=`<div class="homeLinks">${btn(go('help'),t('Com s’hi juga','Cómo se juega'),'textLink')}${btn(go('stats'),t('Estadístiques','Estadísticas'),'textLink')}</div>`
 return page(bar(name(1),pocket(),ib(go('settings'),'Settings',name(6),22),'brandBar'),card+sub(t('Més jocs','Más juegos'))+modes+links,'','inbox')
}

/* ---------- Cinema, for a limited time ---------- */
const cineUntil=()=>{
 const left=daysOfCine()
 if(left===1)return t('Últim dia','Último día')
 if(left<=7)return t(`En queden ${left} dies`,`Quedan ${left} días`)
 return t('Fins al ','Hasta el ')+label(new Date(CINE_LAST_DAY+'T12:00:00'),prefs.lang,{day:'numeric',month:'long'})
}
const cineBadge=()=>`<span class="cineBadge">${icon('Clock',12,2.6)}${t('Temps limitat','Tiempo limitado')}</span>`
function cineCard(){
 if(!cineOpen())return ''
 const won=filmsWon()
 const detail=(won?`${won} ${t('de','de')} ${films.length}`:films.length+t(' pel·lícules',' películas'))+' · '+cineUntil()
 return btn(go('cine'),`<span class="rowIcon">${icon('Clapperboard',20,2)}</span><span class="rowText">${cineBadge()}<b>${t('Cinema','Cine')}</b><small>${detail}</small></span>${icon('ChevronRight',18,2.2)}`,'row cineCard')
}
function cine(){
 const won=filmsWon()
 const cards=rooms.map(room=>{
   const list=room.films.map((p,i)=>{
     const done=solved(p),saved=progress[p.id]
     const started=saved?.draft||saved?.events?.length||saved?.guesses?.length
     const state=done?solvedLabel(saved):started?t('Començat','Empezado'):''
     return challenge('film:'+(p.number-1),p,p.number,t('Pel·lícula ','Película ')+p.number+(state?' · '+state:''),done,i)
   }).join('')
   return `<section class="archiveLevel">${sub(room.title,`<span>${room.films.filter(solved).length} ${t('de','de')} ${room.films.length}</span>`)}${group(list,'challenges')}</section>`
 }).join('')
 const all=won===films.length
 const lead=all?t('Les tens totes!','¡Las tienes todas!'):t('Endevina la pel·lícula','Adivina la película')
 const resume=all?'':btn('resumeCine',(won?t('Continua','Continuar'):t('Comença','Empezar'))+icon('ArrowRight',18,2.2),'cineGo')
 const head=`<div class="cineHead">${cineBadge()}<p>${lead}</p>${meter(won,films.length)}<small>${won} ${t('de','de')} ${films.length} · ${cineUntil()}</small>${resume}</div>`
 return page(bar(t('Cinema','Cine'),pocket()),head+cards,'','cine')
}

/* ---------- Puzzle ---------- */
const capText=value=>value.charAt(0).toUpperCase()+value.slice(1).toLowerCase()
const free=()=>g.mode==='replay'
// An answer is right or it is not: a miss is listed as it was written, with
// nothing said about its letters. Written without spaces, it borrows the answer's.
function written(e,p){
 const lengths=p.answer.trim().split(/\s+/).map(w=>letters(w).length).filter(Boolean)
 const own=e.label.trim().split(/\s+/).map(w=>letters(w).length).filter(Boolean)
 if(own.join()===lengths.join())return e.label
 const chars=e.record.evaluation.map(x=>x.char)
 return capText(lengths.map(n=>chars.splice(0,n).join('')).join(' '))
}
const miss=text=>`${icon('X',14,2.8)}<span><span class="sr">${t('No és: ','No es: ')}</span>${esc(text)}</span>`
// Only a row that has just been added slides in. Reopening a puzzle shows the board at rest.
let justAdded=false
function board(){
 const {state:s,p}=g
 const items=s.events.map(e=>e.kind==='attempt'
   // The right answer is shown by the result, not among the misses.
   ?e.record.isWin?'':`<li class="attempt">${miss(written(e,p))}</li>`
   :`<li class="hintNote">${icon(e.kind==='hint'?'Lightbulb':'Type',18,2)}<span>${esc(e.text)}</span></li>`).join('')
 return `<ol class="board${justAdded?' added':''}" aria-label="${t('Intents i pistes','Intentos y pistas')}">${items}</ol>`
}
function kicker(){
 const {p,mode}=g
 if(mode==='daily')return name(0)+' · '+dailyDate()
 if(mode==='mission')return t('Repte ','Reto ')+(slot+1)+' de '+chapter().puzzles.length+' · '+t(...difficulty[p.difficulty||1])
 if(mode==='film')return rooms.find(room=>room.films.includes(p)).title+' · '+p.number+' de '+films.length
 if(mode==='replay')return t('Nivell ','Nivel ')+p.story.level+' · '+t('Repte ','Reto ')+p.story.slot
 if(mode==='backissue')return 'N.º '+p.number+' · '+t(...categories[p.category]||categories.all)
 if(mode==='received')return t('Un repte de ','Un reto de ')+(esc(p.author)||t('un amic','un amigo'))
 return ''
}
// Arrows on both sides of the drawing go through the level or the films, solved or not.
// They stay in sight with the keyboard up, when there is no room for another row.
const sequence=()=>g.mode==='mission'?[chapter().puzzles,slot]:g.mode==='film'?[films,film]:null
function withArrows(drawing){
 const run=sequence()
 if(!run)return drawing
 const [list,at]=run,isFilm=g.mode==='film'
 const arrow=(step,ico,label)=>btn('turn:'+step,icon(ico,26,2.4),'turn',label,list[at+step]?'':'disabled')
 return `<div class="turns">${arrow(-1,'ChevronLeft',isFilm?t('Pel·lícula anterior','Película anterior'):t('Repte anterior','Reto anterior'))}${drawing}${arrow(1,'ChevronRight',isFilm?t('Pel·lícula següent','Película siguiente'):t('Repte següent','Reto siguiente'))}</div>`
}
function puzzleBlock(){
 const {p,mode}=g
 const drawing=btn(go('puzzleArt'),art(p,'hero'),'rebusButton',t('Amplia el jeroglífic','Amplía el jeroglífico'))
 // A film has no question: the emojis say it all.
 const clue=p.clue?`<h2 class="clue">${esc(p.clue)}</h2>`:`<h2 class="sr">${t('Endevina la pel·lícula','Adivina la película')}</h2>`
 return `<div class="puzzle"><p class="kicker">${kicker()}</p>${clue}${withArrows(drawing)}</div>`
}
function explanation(p){
 let exp=esc(p.explanation)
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
   :state.wildcard?t('Resolt amb un comodí','Resuelto con comodín')
   :mode==='daily'?(n===1?t('A la primera!','¡A la primera!'):t(`Encertat en ${n} intents`,`Acertado en ${n} intentos`))
   :t('Encertat!','¡Acertado!')
 let more=''
 if(state.gained)more+=reward(go('wildcards'),'JesterHat',t('Has guanyat ','Has ganado ')+countWildcards(state.gained),(state.streakGift?t(`Un, per ${state.streakGift} dies seguits`,`Uno, por ${state.streakGift} días seguidos`)+' · ':'')+t('En tens ','Tienes ')+wildcards())
 const from=creditOf(p.source)
 if(from)more+=reward(go('source'),'Newspaper',t('Publicat el ','Publicado en ')+from.year,`${esc(from.name)}, ${from.what}`)
 else if(p.source)more+=reward(go('source'),'Newspaper',p.source.publication||p.source.title,t('La lectura i la font','La lectura y la fuente'))
 if(mode==='mission'){
   const l=chapter()
   const size=l.puzzles.length
   more+=`<div class="progress">${pips(size,l.solved)}<span><b>${esc(l.title)}</b> · ${l.solved} de ${size}</span></div>`
   if(!play&&priorAward?.page)more+=reward(go('page'),'Newspaper',l.headline,t('Pàgina recuperada','Página recuperada')+' · '+(level+1)+'/6')
   if(priorAward?.unlocked)more+=reward('go:unlocked','ArrowRight',play?journey().levels[priorAward.unlocked.number-1].title:priorAward.unlocked.title,play?t('Nivell desbloquejat','Nivel desbloqueado'):t('Barri nou','Barrio nuevo'))
 }
 return `<section class="result ${won?'won':'lost'}${state.wildcard?' wild':''}" tabindex="-1"><p class="verdict">${verdict}</p><p class="answer">${esc(p.answer)}</p><p class="explanation">${explanation(p)}</p>${more}</section>`
}
function gameHeader(){
 const {p,mode}=g
 const rules=ib(go('help'),'CircleHelp',t('Com s’hi juga','Cómo se juega'),22)
 if(mode==='mission')return bar(esc(chapter().title),ib(go('level'),'LayoutGrid',t('Tots els reptes','Todos los retos'),22)+pocket(),backBtn(),'gameBar')
 if(mode==='film')return bar(t('Cinema','Cine'),ib(go('cine'),'LayoutGrid',t('Totes les pel·lícules','Todas las películas'),22)+pocket(),backBtn(),'gameBar')
 if(mode==='replay')return bar(name(4),rules,backBtn(),'gameBar')
 if(mode==='backissue')return bar(play?name(1):name(4),rules,backBtn(),'gameBar')
 if(mode==='received')return bar(t('Repte rebut','Reto recibido'),rules,backBtn(),'gameBar')
 return bar(name(1),rules+pocket(),backBtn(),'gameBar')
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
 if(mode==='film'){
   if(cineOpen()&&nextFilm())return big('nextFilm',t('Següent pel·lícula','Siguiente película'),'ArrowRight',true)
   return big(cineOpen()?go('cine'):go('inbox'),cineOpen()?t('Totes les pel·lícules','Todas las películas'):name(0),'ArrowRight',true)
 }
 if(mode==='replay'){
   const more=filtered().length>1
   return `<div class="pair">${btn('retry',t('Torna a jugar','Volver a jugar'),'big '+(more?'soft':'solid'))}${more?big('nextArchive',t('Següent','Siguiente'),'ArrowRight',true):''}</div>`
 }
 const second=btn(go('story'),name(3),'big soft')
 return `<div class="pair">${second}${big(go('share'),t('Comparteix','Compartir'),'Share',true)}</div>`
}

// Letters nobody has to type: the small words of a long sentence and the revealed ones.
let givenFor,given=[]
function givenIn(p){
 if(givenFor!==p){givenFor=p;given=givenLetters(p)}
 return given
}
const known=()=>[...new Set([...givenIn(g.p),...g.state.revealedIndices])]
// The next box still to fill after box i.
const nextFree=(i,fixed)=>{while(fixed.includes(i))i++;return i}
// Any missing letter can come up. The one after it should differ, if possible: then typing
// the revealed letter again can only mean that box.
function randomLetter(){
 const target=letters(g.p.answer),fixed=known()
 const missing=[...target].map((_,i)=>i).filter(i=>!fixed.includes(i))
 const clear=missing.filter(i=>[...g.state.revealedIndices,i].every(j=>target[nextFree(j,[...fixed,i])]!==target[j]))
 const pool=clear.length?clear:missing
 return pool[Math.floor(Math.random()*pool.length)]
}
// People type the whole word, revealed letters included. Those are already in their box.
let passedAt=null,passed=0
function typedRevealed(text){
 const old=g.state.draft,c=letters(text.slice(old.length))
 if(c.length!==1||!text.startsWith(old))return false
 const here=g.p.id+' '+old
 if(passedAt!==here){passedAt=here;passed=0}
 const small=givenIn(g.p),fixed=known()
 let at=0
 for(let n=letters(old).length;n>0;n--)at=nextFree(at,fixed)+1
 at=nextFree(at,small)+passed
 if(!g.state.revealedIndices.includes(at)||letters(g.p.answer)[at]!==c)return false
 passed++
 return true
}
// A whole answer can be pasted or dictated. Some of its letters are already there.
function onlyMissing(text){
 const target=letters(g.p.answer),full=letters(text),fixed=known()
 if(!fixed.length||full.length!==target.length||fixed.some(i=>full[i]!==target[i]))return text
 return Array.from(full).filter((_,i)=>!fixed.includes(i)).join('').toLowerCase()
}
function combined(draft=g.state.draft,showAll=false){
 const target=letters(g.p.answer),got=letters(draft),fixed=known()
 let out='',used=0
 for(let i=0;i<target.length;i++){
    if(fixed.includes(i))out+=target[i]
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
    const idx=randomLetter()
    if(idx===undefined)return
    const current=combined(s.draft,true)
    s.revealedIndices.push(idx)
    s.draft=Array.from(current).filter((c,i)=>!known().includes(i)&&c!=='_').join('').toLowerCase()
    const c=target[idx]
    const which=t('La lletra '+(idx+1)+' és la ','La letra '+(idx+1)+' es la ')
    s.events.push({kind,text:which+c+'.'})
 }else if(!s.extraHintUsed){
    s.extraHintUsed=true
    const text=p.extraHint
    s.events.push({kind:'hint',text})
 }
 sheet=''
 if(!quiet){
   haptic('hint');justAdded=true
   // Revealing a letter can take it out of the draft. The field stays mounted.
   // After a video the panel is gone too, and the field is a new one.
   const field=$('.answerInput')
   if(field)field.value=s.draft
   render(menuActive())
   if(field)resumeDraft($('.answerInput'))
 }
}
const lettersLeft=()=>Math.min(3,letters(g.p.answer).length)-g.state.revealedIndices.length
// The panel says what the video is for, and stays until it can be shown.
let videoWait=false
async function letterForVideo(){
 if(videoWait)return
 const asked=g
 const wanted=()=>g===asked&&sheet==='video'
 videoWait=true;render(sheet)
 const outcome=await watchForLetter(wanted)
 videoWait=false
 if(!wanted())return
 if(outcome==='letter')return hint('letter')
 clearSheet()
 resumeDraft($('.answerInput'))
}
/* ---------- Wildcards ---------- */
const dailyPrize=()=>isAdFree()?2:1
// They solve levels and films at any time, never the puzzle everybody shares that day.
const takesWildcard=()=>play&&['mission','film'].includes(g.mode)
const videoSolves=()=>!wildcards()&&videosLeft(edition)>0&&offersVideo()
function solveIt(){
 const {p,state:s,store}=g,prev=journey()
 g.state=store[p.id]={...s,status:'won',wildcard:true,draft:'',completedAt:new Date().toISOString()}
 settleWin(prev)
 sheet='';justAdded=true
 haptic(priorAward?.unlocked?'unlock':'win')
 render(menuActive())
 phone.querySelector('.result')?.focus({preventScroll:true})
}
const canSolve=()=>takesWildcard()&&g.state.status==='playing'
function useWildcard(){
 if(sheet==='wildcard'&&canSolve()&&wildcards()&&addWildcards(-1,saveError))solveIt()
}
async function solveForVideo(){
 if(videoWait||!videoSolves())return
 const asked=g,wanted=()=>g===asked&&sheet==='wildcard'
 videoWait=true;render(sheet)
 const outcome=await watchVideo(wanted)
 videoWait=false
 if(outcome==='seen')countVideo(edition)
 if(!wanted())return
 if(outcome==='seen'&&canSolve())return solveIt()
 if(outcome==='none')notify(t('Ara no hi ha cap vídeo. Torna-ho a provar d’aquí a una estona.','Ahora no hay ningún vídeo. Prueba dentro de un rato.'))
 render(sheet)
}
function wildcardPanel(){
 const n=wildcards()
 const what=t('Et diem la resposta i per què ho és.','Te decimos la respuesta y por qué lo es.')+(g.mode==='mission'?' '+t('Compta per obrir nivells.','Cuenta para abrir niveles.'):'')
 const later=btn('close',t('Ara no','Ahora no'),'big soft')
 if(n)return paragraph(what)+btn('useWildcard',icon('JesterHat',22)+`<span>${t('Fes servir un comodí','Usar un comodín')}</span>`,'big solid')+later+paragraph(n===1?t('És l’últim que et queda.','Es el último que te queda.'):t(`En tens ${n}.`,`Tienes ${n}.`),'center')
 const status=progress[today().id]?.status,open=status!=='won'&&status!=='lost'
 const prize=countWildcards(dailyPrize())
 const earn=open?t('Resol el repte d’avui i guanya ','Resuelve el reto de Hoy y gana ')+prize+'.'
   :t('Amb el pròxim repte del dia en pots guanyar més.','Con el próximo reto del día puedes ganar más.')
 const toDaily=solid=>open?btn(go('daily'),`<span>${t('Ves al repte d’avui','Ir al reto de Hoy')}</span>`,'big '+(solid?'solid':'soft')):''
 if(!videoWait&&!videoSolves())return paragraph(t('No et queden comodins.','No te quedan comodines.')+' '+earn)+toDaily(true)+later
 const left=videosLeft(edition)
 return paragraph(t('No et queden comodins. Mira un anunci en vídeo fins al final i resolem aquest repte.','No te quedan comodines. Mira un anuncio en vídeo hasta el final y resolvemos este reto.')+' '+what)
   +btn('wildcardVideo',icon('Play',20,2.1)+`<span>${videoWait?t('Carregant…','Cargando…'):t('Veure l’anunci','Ver el anuncio')}</span>`,'big solid','',videoWait?'disabled':'')
   +toDaily(false)+later
   +paragraph(left===1?t('És l’últim vídeo d’avui.','Es el último vídeo de hoy.'):t(`En queden ${left} avui.`,`Quedan ${left} vídeos hoy.`),'center')
}
function wildcardsPanel(){
 const item=(ico,text)=>`<div class="row"><span class="rowIcon">${icon(ico,20,2)}</span><span class="rowText">${text}</span></div>`
 return `<p class="purse"><b>${wildcards()}</b></p>`+paragraph(cineOpen()?t('Un comodí resol un repte dels nivells o de Cinema i t’explica la resposta.','Un comodín resuelve un reto de Niveles o de Cine y te explica la respuesta.'):t('Un comodí resol un repte dels nivells i t’explica la resposta.','Un comodín resuelve un reto de Niveles y te explica la respuesta.'),'center')
   +group(item('CalendarDays',t('Cada repte d’avui que resols: ','Cada reto de Hoy que resuelves: ')+dailyPrize())+item('Flame',t('Cada 7 dies seguits: un més','Cada 7 días seguidos: uno más'))+item('Infinity',t('No caduquen','No caducan')))
   +big('close',t('Entesos','Entendido'),'',true)
}
/* ---------- Notices ---------- */
// Our question first, once and after a win: the phone only lets its own appear one time.
function offerNotices(){
 if(!isNativeApp()||prefs.asked||prefs.alarm||prefs.alarmStreak)return
 setTimeout(()=>{
   if(sheet||indexOpen||view!=='daily'||g.state.status!=='won')return
   prefs.asked=true
   showPanel('remind')
 },calm.matches?300:3400)
}
async function turnOn(names){
 const answer=await allowNotices()
 for(const id of names)prefs[id]=answer==='granted'
 if(answer==='denied')notify(t('Activa les notificacions als Ajustos del telèfon.','Activa las notificaciones en Ajustes del '+onPhone('iPhone.','teléfono.')))
 return answer==='granted'
}
function switchNotice(id){
 prefs.asked=true
 prefs[id]=!prefs[id]
 render()
 if(prefs[id])turnOn([id]).then(()=>render(menuActive()))
}
async function acceptNotices(){
 clearSheet()
 if(await turnOn(['alarm','alarmStreak']))notify(t('Fet. Fins demà a les 8:34.','Hecho. Hasta mañana a las 8:34.'))
 render(menuActive())
}
// What the store is doing: '', 'price', 'buy' or 'restore'.
let shopping=''
const repaintShop=()=>{if(sheet==='noAds')render(sheet)}
async function askPrice(){
 if(shopping||adFreePrice())return
 shopping='price';repaintShop()
 await loadAdFreePrice()
 shopping='';repaintShop()
}
async function shop(kind){
 if(shopping)return
 shopping=kind;repaintShop()
 const outcome=await(kind==='buy'?buyAdFree():restoreAdFree())
 shopping=''
 if(outcome==='owned')return adsGone()
 repaintShop()
 if(outcome==='pending')notify(t('Quan aprovin la compra, els anuncis desapareixeran sols.','Cuando aprueben la compra, los anuncios desaparecerán solos.'))
 else if(outcome==='none')notify(t('No hi ha cap compra en aquest compte ','No hay ninguna compra en esta cuenta ')+onPhone(t('d’Apple.','de Apple.'),'de Google.'))
 else if(outcome==='failed')notify(t('No s’ha pogut completar. Torna-ho a provar.','No se ha podido completar. Prueba otra vez.'))
}
function adsGone(){
 haptic('win')
 if(sheet==='noAds'||sheet==='video')clearSheet()
 else render(menuActive())
 notify(t('Fet. No veuràs més anuncis.','Listo. No verás más anuncios.'))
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
function shake(){
 const f=$('.composer')
 f?.classList.remove('shake');void f?.offsetWidth;f?.classList.add('shake')
}
// Level 1 and the daily puzzle never lead to a full-screen ad.
const pausesHere=()=>g.mode==='film'||g.mode==='mission'&&level>0
// What a puzzle solved in a level or in Cinema opens, whoever solved it.
function settleWin(prev){
 priorAward=null
 if(g.mode==='mission'){
    priorAward=g.state.award=storyAward(prev,journey(),level+1)
    if(priorAward){priorAward.of=journey().levels.length;if(priorAward.unlocked)locked=priorAward.unlocked.number-1}
 }
 if(pausesHere())countWin()
}
function submit(quiet=false){
 if(g.info||g.state.status!=='playing')return
 const {state:s,p,mode,store}=g
 const guess=combined()
 if(guess.length!==letters(p.answer).length){
   if(!quiet){haptic('error');notify(t('Encara falten lletres.','Todavía faltan letras.'));shake()}
   return
 }
 const prev=journey()
 const isFree=free()
 const record=buildGuessRecord(guess,p)
 const label=record.isWin?p.answer:capText(known().length?guess:s.draft.trim())
 const ev={kind:'attempt',label,record}
 const next=isFree?{...s,status:record.isWin?'won':'playing',guesses:[...s.guesses,record]}:applyGuess(p,s,guess)
 next.events=[...s.events,ev];next.draft=''
 g.state=store[p.id]=next
 currentHint=''
 priorAward=null
 if(record.isWin)settleWin(prev)
 if(play){
    if(!isFree&&p.id===today().id&&recordEdition(edition,prefs.lang,next,saveError)&&record.isWin){
      const {streak}=historyForPlayer(),gift=streak%7===0
      const gained=dailyPrize()+Number(gift)
      if(addWildcards(gained,saveError))Object.assign(next,{gained},gift?{streakGift:streak}:{})
      if(mode==='daily'&&!quiet)offerNotices()
    }
 }else if(record.isWin&&!isFree&&mode!=='mission')statsDemo[next.guesses.length-1]++
 if(!quiet){
   const editor=$('.answerInput')
   if(editor)editor.value=''
   haptic(record.isWin?(priorAward?.unlocked?'unlock':'win'):next.status==='lost'?'loss':'error')
   party=record.isWin
   justAdded=true
   render(menuActive())
   if(g.state.status==='playing')shake()
   // The field is gone once the puzzle ends. Keep the focus on the outcome.
   if(g.state.status!=='playing')phone.querySelector('.result')?.focus({preventScroll:true})
 }
}
// The boxes show the answer. One native text field, laid over them, does the editing.
function answerSlots(){
 const {p,state:s}=g
 const lengths=p.answer.trim().split(/\s+/).map(w=>letters(w).length).filter(Boolean)
 const raw=combined(s.draft,true),fixed=known(),given=givenIn(p)
 let i=0
 const groups=lengths.map(length=>{
   const cells=Array.from({length},()=>{
     const c=raw[i]
     const state=given.includes(i)?'known given':fixed.includes(i)?'known':c==='_'?'blank':'got'
     i++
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
 const raw=combined(g.state.draft,true),fixed=known()
 const cells=box.querySelectorAll('.slotWord > span')
 if(cells.length!==raw.length){box.innerHTML=answerSlots();fitSlots(box.firstElementChild);return}
 cells.forEach((cell,i)=>{
   const c=raw[i]==='_'?'':raw[i]
   const state=fixed.includes(i)?'known':c?'got':'blank'
   if(cell.textContent!==c){
     cell.textContent=c
     if(c&&!calm.matches)cell.animate([{transform:'none'},{transform:'scale(1.09)',offset:.4},{transform:'none'}],{duration:120})
   }
   if(!cell.classList.contains(state)){cell.classList.remove('known','got','blank');cell.classList.add(state)}
 })
}
function words(p){
 const arr=p.answer.trim().split(/\s+/).map(letters).filter(Boolean)
 return arr.length>1?arr.map(w=>w.length).join(' + ')+t(' lletres',' letras'):arr[0].length+' '+(arr[0].length===1?t('lletra','letra'):t('lletres','letras'))
}
// Screen readers hear which words are already in place.
function givenLabel(p){
 const there=givenIn(p)
 let i=0
 const list=p.answer.trim().split(/\s+/).filter(letters).filter(w=>{const at=i;i+=letters(w).length;return there.includes(at)})
 return list.length?t('. Ja hi són: ','. Ya están: ')+esc(list.map(w=>letters(w).toLowerCase()).join(', ')):''
}
const tool=(code,ico,text,label,off=false,count=0)=>btn(code,`<span class="toolIcon">${icon(ico,22,2)}${count?`<i>${count}</i>`:''}</span><small>${text}</small>`,'tool',label,off?'disabled':'')
function composer(){
 const {p,mode,state}=g
 const used=known().length+letters(state.draft).length, len=letters(p.answer).length
 const left=lettersLeft(),video=left>0&&offersVideo()
 // One tap each, with no panel in between.
 const tools=tool('hint:author','Lightbulb',t('Pista','Pista'),state.extraHintUsed?t('Pista escrita, ja la tens','Pista escrita, ya la tienes'):t('Pista escrita','Pista escrita'),state.extraHintUsed)
   +tool('hint:letter','Type',t('Lletra','Letra'),t(`Lletra: descobreix-ne una, en queden ${left}`,`Letra: descubre una, quedan ${left}`)+(video?t('. Amb un anunci','. Con un anuncio'):''),!left,video?icon('Play',9,3):left)
 const cards=wildcards()
 const right=['mission','film'].includes(mode)?tool(go('wildcard'),'JesterHat',t('Resol','Resolver'),t('Resol amb un comodí','Resolver con un comodín')+'. '+(cards?t(`En tens ${cards}`,`Tienes ${cards}`):t('No te’n queden','No te quedan')),false,videoSolves()?icon('Play',9,3):0)
   :free()?tool('reveal','Eye',t('Solució','Solución'),t('Solució: mostra-la','Solución: mostrarla'))
   :`<span class="attempts"><span class="sr">${t('Intent ','Intento ')+(state.guesses.length+1)} ${t('de','de')} 6</span><b aria-hidden="true">${state.guesses.length+1}/6</b><small aria-hidden="true">${t('Intent','Intento')}</small></span>`
 const slots=`<div class="draftPreview" aria-hidden="true">${answerSlots()}</div>`
 const label=t('Resposta','Respuesta')+' · '+words(p)+givenLabel(p)
 const input=`<input id="puzzleAnswer" class="answerInput" lang="${p.lang==='ca'?'ca':'es'}" type="text" inputmode="text" enterkeyhint="send" aria-label="${label}" value="${esc(state.draft)}" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="sentences">`
 const send=`<button type="submit" class="send${used===len?' ready':''}">${t('Comprova','Comprobar')}</button>`
 return `<form class="composer"><div class="field">${slots}${input}</div><div class="shortcuts">${tools}${right}${send}</div></form>`
}
function editMessage(input){
 const {p,state:s}=g
 const len=letters(p.answer).length, fixed=known().length
 const typed=input.value.normalize('NFC'),text=onlyMissing(typed)
 if(text!==typed)input.value=text
 if(typedRevealed(text)){input.value=s.draft;haptic('key');return}
 const count=fixed+letters(text).length
 if(count>len||text.length>len*3){
   input.value=s.draft
   haptic('error')
   return
 }
 if(text!==s.draft)haptic('key')
 s.draft=text
 passedAt=null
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
   set(cell,'activeCell',start===end&&i===start)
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
 openKeyboard()
}

/* ---------- Sharing ---------- */
function shareText(){
 const p=g.p
 let link=''
 if(location.protocol!=='file:')link=challengeUrl(p,isNativeApp()?PUBLIC_WEB_URL:location.href)
 const score=g.state.guesses.map(r=>r.isWin?'✅':'❌').join('')
 const intro=name(1)+' · '+shortDate()+' · '+(g.state.status==='won'?g.state.guesses.length:'X')+'/6'
 return [intro,p.clue,p.scene.tokens.map(t=>t.content).join(' '),score,link].filter(Boolean).join('\n')
}
// What other people receive: the question, the drawing and how many tries it took. Never the answer.
function shareCard(){
 const p=g.p
 const score=`<div class="tries" aria-hidden="true">${g.state.guesses.map(r=>r.isWin?`<i class="hit">${icon('Check',15,3)}</i>`:`<i>${icon('X',15,2.8)}</i>`).join('')}</div>`
 const head=`<b>${name(1)}</b><span>${gameDate()}</span><strong>${g.state.status==='won'?g.state.guesses.length:'X'}/6</strong>`
 return `<div class="shareCard"><header>${head}</header><p>${esc(p.clue)}</p>${art(p,'clip')}${score}<footer>${t('Un repte nou cada dia a les 8:34','Un reto nuevo cada día a las 8:34')}</footer></div>`
}
function sharing(){
 const note=t('La solució no hi surt. Només viatgen la pregunta, el dibuix i els intents.','La solución no aparece. Solo viajan la pregunta, el dibujo y los intentos.')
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
   return page(bar(name(3),pocket()),`<div class="levelsHead"><p>${description}</p>${resume}</div><div class="levelGrid">${cards}</div>`,'','story')
 }
 const cards=j.levels.map((l,i)=>{
   const label=l.available?(l.complete?t('Pàgina recuperada · ','Página recuperada · '):'')+t(`${l.solved} de 6 resolts`,`${l.solved} de 6 resueltos`)
     :t(`S’obre amb ${l.threshold} encerts`,`Se abre con ${l.threshold} aciertos`)
   return btn('level:'+i,`${photo(i,'thumbPhoto')}<span class="rowText"><b>${esc(l.title)}</b><small>${label}</small>${l.available?pips(6,l.solved):''}</span>${icon(l.available?(l.complete?'Check':'ChevronRight'):'LockKeyhole',18,2.2)}`,'row level'+(l.available?'':' locked'))
 }).join('')
 const head=`<div class="intro"><p class="kicker">${t('L’edició perduda','La edición perdida')}</p><p>${t('Sis barris de Barcelona, sis reptes a cada barri. Amb quatre encerts recuperes una pàgina del diari.','Seis barrios de Barcelona, seis retos en cada barrio. Con cuatro aciertos recuperas una página del periódico.')}</p>${meter(j.totalSolved,36)}<small>${j.totalSolved} ${t('de','de')} 36 · ${j.pagesFound} ${t('de 6 pàgines','de 6 páginas')}</small></div>`
 const next=j.suggested?big('suggest',t('Continua','Continuar'),'ArrowRight',true):''
 return page(bar(name(3),ib(go('album'),'Newspaper',name(5),22)),head+group(cards,'levels'),next,'story')
}
// The card for one puzzle, the same in a level and in the archive.
function challenge(action,p,number,label,done,i){
 const mark=done?`<span class="challengeMark" aria-hidden="true">${icon(progress[p.id]?.wildcard?'JesterHat':'Check',progress[p.id]?.wildcard?17:14,2.5)}</span>`:''
 return btn(action,`<span class="num" aria-hidden="true">${number}</span><span class="challengeDrawing" aria-hidden="true">${art(p,'storyIcon')}</span>${mark}`,'row challenge'+(done?' solved':''),label,`style="--i:${Math.min(i,20)}"`)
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
   const state=done?solvedLabel(saved):started?t('Començat','Empezado'):''
   const label=t('Repte ','Reto ')+(i+1)+(state?' · '+state:'')
   return challenge('slot:'+i,p,i+1,label,done,i)
 }).join('')
 const size=l.puzzles.length
 const status=t(`${l.solved} de ${size} resolts`,`${l.solved} de ${size} resueltos`)
 const head=play?intro(status):`<div class="intro"><p>${esc(l.intro)}</p><div class="progress">${pips(size,l.solved)}<span>${status} · ${goal}</span></div></div>`
 return page(bar(esc(l.title),play?pocket():ib(go('album'),'Newspaper',name(5),22)),head+pageLink+group(options,'challenges'),'','levelPage')
}
function lockedMessage(){
 const j=journey(),l=j.levels[locked]
 const gap=l.threshold-j.earned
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
 return page(bar(name(5)),intro(j.pagesFound+t(' de 6 pàgines recuperades',' de 6 páginas recuperadas'))+`<div class="albumGrid">${cards}</div>`,foot,'album')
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
 const foot=`<div class="pager">${ib('read:'+prev,'ChevronLeft',t('Anterior','Anterior'),22,'pagerBtn')}${btn(go('album'),name(5),'pagerLabel')}${ib('read:'+next,'ChevronRight',t('Següent','Siguiente'),22,'pagerBtn')}</div>`
 return page(bar(paperName()),body,foot,'articlePage paperWorld')
}
function printPage(){
 const articles=journey().levels.map((l,i)=>`<figure>${photo(i,'',l.title)}<small>${esc(l.title)} · ${l.solved}/6</small><b>${esc(l.headline)}</b><p>${esc(l.article)}</p></figure>`).join('')
 return page(bar(t('Vista prèvia','Vista previa')),`<div class="printpage"><div class="sheetA4">${journalHeader()}<div class="cols">${articles}</div></div><p class="note center">A4 · ${t('1 full · 6 cròniques','1 hoja · 6 crónicas')}</p></div>`,big('print',t('Imprimeix o desa en PDF','Imprimir o guardar en PDF'),'Printer',true),'print')
}

/* ---------- Archive ---------- */
function archive(){
 if(play&&!unlockedPuzzles().length){
   const text=t('L’arxiu encara és buit. Cada repte que resolguis als nivells es desbloqueja aquí, per tornar-hi quan vulguis.','El archivo aún está vacío. Cada reto que resuelvas en los niveles se desbloquea aquí, para volver cuando quieras.')
   return page(bar(name(4)),`<div class="emptyArchive"><span>${icon('LockKeyhole',30,1.8)}</span>${paragraph(text,'center')}${big(go('story'),t('Ves als nivells','Ir a los niveles'),'ArrowRight',true,'inline')}</div>`,'','archive')
 }
 const search=`<form class="searchBox" role="search"><label>${icon('Search',18,2.3)}<input type="search" name="query" value="${esc(filter.query||'')}" maxlength="80" placeholder="${play?t('Nivell o paraules de la pregunta','Nivel o palabras de la pregunta'):t('Número o paraules de la pregunta','Número o palabras de la pregunta')}" aria-label="${t('Cerca a l’arxiu','Buscar en el archivo')}" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false"></label></form>`
 return page(bar(name(4),ib('random','Shuffle',t('A l’atzar','Al azar'),22)),search+`<div class="archiveResults">${archiveResults()}</div>`,'','archive')
}
// Typing in the search box only redraws this part. The field keeps its focus.
function archiveResults(){
 const items=filtered()
 const tags=[filter.press?['press','La Vanguardia']:'',filter.category==='all'?'':['cat',t(...categories[filter.category])],filter.difficulty?['diff',t(...difficulty[filter.difficulty])]:'',filter.pending?['pending',t('Pendents','Pendientes')]:''].filter(Boolean)
 const searching=tags.length||filter.query
 const card=(p,i)=>play
   ?challenge('archive:'+i,p,p.story.slot,t('Repte ','Reto ')+p.story.slot+' · '+p.clue,true,i)
   :challenge('archive:'+i,p,p.number,p.number+' · '+p.clue,solved(p),i)
 // One long scroll, level by level, with the cards of each level under its name.
 const cards=play
   ?journey().levels.map(l=>{
     const own=items.flatMap((p,i)=>p.story.level===l.number?[card(p,i)]:[])
     return own.length?`<section class="archiveLevel">${sub(esc(l.title),searching?'':`<span>${own.length} ${t('de','de')} ${l.puzzles.length}</span>`)}${group(own.join(''),'challenges')}</section>`:''
   }).join('')
   :items.length?group(items.map(card).join(''),'challenges'):''
 const chips=`<div class="chips">${btn('go:filters',icon('SlidersHorizontal',15,2.2)+t('Filtres','Filtros'),'chip'+(tags.length?' on':''))}${tags.map(([,label])=>btn('go:filters',label,'chip on')).join('')}${searching?btn('all',icon('X',15,2.6),'chip icon',t('Treu els filtres','Quitar los filtros')):play?'':btn('jump',icon('Hash',15,2.2)+t('Número','Número'),'chip')}</div>`
 const count=`<p class="count">${searching?items.length+(items.length===1?t(' repte',' reto'):t(' reptes',' retos')):play?t(`${items.length} de ${journey().totalPuzzles} desbloquejats`,`${items.length} de ${journey().totalPuzzles} desbloqueados`):items.length+t(' reptes · el mateix catàleg que el diari',' retos · el mismo catálogo que el diario')}</p>`
 const none=paragraph(t('No hi ha cap repte que coincideixi amb la cerca.','No hay retos que coincidan con la búsqueda.'),'center')+big('all',t('Mostra tots els reptes','Ver todos los retos'),'',true,'inline')
 return chips+count+(cards||none)
}
function refreshArchive(){
 const box=$('.archiveResults')
 if(!box)return
 box.innerHTML=archiveResults()
 fit()
}
function filters(){
 const before=filter
 filter=filterDraft
 const total=filtered().length
 filter=before
 const f=filterDraft
 const cats=Object.entries(categories).filter(([k])=>!__HISTORICAL__||k!=='movie').map(([k,v])=>btn('filter:'+k,(f.category===k?icon('Check',14,3):'')+t(...v),'chip'+(f.category===k?' on':''),'','aria-pressed="'+(f.category===k)+'"')).join('')
 return `<div class="filters"><h3>${t('Tema','Tema')}</h3><div class="chips wrap">${cats}</div><h3>${t('Dificultat','Dificultad')}</h3>${segment('difficulty',difficulty.map((d,i)=>[t(...d),i]),f.difficulty)}${__HISTORICAL__?'':group(check('press',t('Només La Vanguardia','Solo La Vanguardia'),f.press,'Newspaper')+(play?'':check('pending',t('Només pendents','Solo pendientes'),f.pending,'CircleDashed')))}</div>${btn('apply',t('Mostra ','Ver ')+total+(total===1?t(' repte',' reto'):t(' reptes',' retos')),'big solid','',!total?'disabled':'')}`
}
function source(){
 const {p}=g,ref=p.source,from=creditOf(ref)
 const site=ref&&new URL(ref.url).hostname.replace(/^www\./,'')
 const story=from?paragraph(t(`Aquest jeroglífic va sortir el ${from.year} a`,`Este jeroglífico salió en ${from.year} en`)+` <b>${esc(from.name)}</b>, ${from.what}. `
   +(from.author?t(`El signava ${esc(from.author)}. `,`Lo firmaba ${esc(from.author)}. `):'')
   +t('Aquí l’hem adaptat i redibuixat amb emojis.','Aquí lo hemos adaptado y redibujado con emojis.'),'origin'):''
 const card=ref?`<a class="row richLink" href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer"><span class="rowIcon">${icon('Newspaper',20,2)}</span><span class="rowText"><b>${from?t('Veure la pàgina original','Ver la página original'):esc(ref.title)}</b><small>${esc(site)}</small></span>${icon('ArrowUpRight',18,2.2)}</a>`:''
 return page(bar(t('La lectura','La lectura')),`<div class="source">${art(p,'read')}<p class="kicker">N.º ${p.number} · ${t(...categories[p.category])}</p><h2>${esc(p.answer)}</h2>${p.reading&&p.reading!==p.answer.toUpperCase()?`<div class="decode">${esc(p.reading)}</div>`:''}<p>${esc(p.explanation)}</p></div>`+(ref?sub(from?t('D’on ve','De dónde viene'):t('Adaptació de','Adaptación de'))+story+group(card):''),big('back',t('Torna al repte','Volver al reto'),'ArrowLeft'),'sourcePage')
}

/* ---------- Rules, records and preferences ---------- */
function help(){
 const eg=example()
 const steps=`<ol class="steps">
  <li><b>1</b><div><h3>${t('Llegeix el dibuix','Lee el dibujo')}</h3><p>${t('Digues en veu alta el que veus, d’esquerra a dreta. La pregunta t’orienta.','Di en voz alta lo que ves, de izquierda a derecha. La pregunta te orienta.')}</p><div class="example"><p>${esc(eg.clue)}</p>${art(eg,'small')}</div></div></li>
  <li><b>2</b><div><h3>${t('Escriu la resposta','Escribe la respuesta')}</h3><p>${t('Les caselles et diuen quantes lletres té cada paraula. A les frases llargues, les paraules petites ja hi són. Els accents no compten.','Las casillas te dicen cuántas letras tiene cada palabra. En las frases largas, las palabras pequeñas ya están puestas. Las tildes no cuentan.')}</p></div></li>
  <li><b>3</b><div><h3>${t('Tot o res','Todo o nada')}</h3><p>${t('Només val la resposta sencera. Si no ho és, no et direm quines lletres van bé.','Solo vale la respuesta entera. Si no lo es, no te diremos qué letras van bien.')}</p><div class="example"><span class="attempt">${miss('Piedra')}</span></div></div></li>
  <li><b>4</b><div><h3>${t('Sis intents','Seis intentos')}</h3><p>${t('Sis intents al repte diari. Als nivells, tants com vulguis. Si t’encalles, demana una pista o fes servir un comodí.','Seis intentos en el reto diario. En los niveles, tantos como quieras. Si te atascas ahí, pide una pista o usa un comodín.')}</p></div></li>
 </ol>`
 return page(bar(t('Com s’hi juga','Cómo se juega')),steps+group(row('signs','ArrowLeftRight',t('Què vol dir cada signe','Qué significa cada signo'))+row(go('guide'),'Lightbulb',t('Un exemple resolt','Un ejemplo resuelto'))),big('back',t('Entesos','Entendido'),'',true),'howto')
}
function settings(){
 const native=isNativeApp()
 const installRow=native?'':row(go('install'),'Smartphone',t('A la pantalla d’inici','En la pantalla de inicio'))
 // Both stores ask for the policy inside the app, not only in the store listing.
 const privacy=`<a class="row richLink" href="${PUBLIC_WEB_URL}privacidad.html" target="_blank" rel="noopener noreferrer"><span class="rowIcon">${icon('ShieldCheck',20,2)}</span><span class="rowText"><b>${t('Privadesa','Privacidad')}</b></span>${icon('ArrowUpRight',18,2.2)}</a>`
 const items=group(row(go('wildcards'),'JesterHat',t('Comodins','Comodines'),t('En tens ','Tienes ')+wildcards())+row(go('stats'),'ChartNoAxesColumn',t('Estadístiques','Estadísticas'))+row(go('help'),'CircleHelp',t('Com s’hi juga','Cómo se juega'))+row(go('guide'),'Lightbulb',t('Un exemple resolt','Un ejemplo resuelto'))+installRow+privacy)
 const ads=!native?'':`<h2 class="groupTitle">${t('Anuncis','Anuncios')}</h2>`+group((isAdFree()
   ?`<div class="row"><span class="rowIcon">${icon('Check',20,2)}</span><span class="rowText"><b>${t('Sense anuncis','Sin anuncios')}</b><small>${t('Per sempre. Gràcies!','Para siempre. ¡Gracias!')}</small></span></div>`
   :row(go('noAds'),'Sparkles',t('Treu els anuncis','Quitar los anuncios'),t('Un sol pagament, per sempre','Un solo pago, para siempre')))
   +(hasAdChoices()?row('adChoices','SlidersHorizontal',t('Privadesa dels anuncis','Privacidad de los anuncios')):''))
 const hour=`<label class="row choice"><span class="rowIcon">${icon('Clock',20,2)}</span><span class="rowText"><b>${t('Hora','Hora')}</b></span><select data-set="alarmTime">${NOTICE_TIMES.map(time=>`<option${time===prefs.alarmTime?' selected':''}>${time}</option>`).join('')}</select></label>`
 const alarm=play&&!native?'':`<h2 class="groupTitle">${t('Avisos','Avisos')}</h2>`+group(check('alarm',t('El repte de cada dia','El reto de cada día'),prefs.alarm,'Bell')+(play&&prefs.alarm?hour:'')+(play?check('alarmStreak',t('Ratxa a punt d’acabar','Racha a punto de acabar'),prefs.alarmStreak,'Flame',t('A les 20:30, si no has jugat','A las 20:30, si no has jugado')):''))
 const colophon=`<div class="colophon"><span>${name(1)} · 8:34</span>${__SEPARATE_ARCHIVE__?'<span>Edición histórica</span>':__HISTORICAL__?'':play?`<a href="./historicos/" class="textLink">Edición histórica</a><a href="./propuesta/" class="textLink">${t('Veure el disseny','Ver el diseño')}</a>`:btn('index',t(`Les ${list.length} pantalles`,`Las ${list.length} pantallas`),'textLink')}</div>`
 return page(bar(name(6)),`<h2 class="groupTitle">${t('Aparença','Aspecto')}</h2>${group(check('contrast',t('Contrast alt','Alto contraste'),prefs.contrast,'Contrast'))}${alarm}${ads}<h2 class="groupTitle">${t('Més','Más')}</h2>${items}${colophon}`,'','settings')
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
 const pieces=example()
 const steps=[
   'El símbolo <b>π</b> se lee <b>PI</b>.',
   'A su derecha hay una <b>RATA</b>.',
   'Junta los dos sonidos para descubrir quién subió al barco.',
 ].map((s,i)=>`<li><b>${i+1}</b><div><p>${s}</p></div></li>`).join('')
 const body=`<div class="puzzle"><p class="kicker">Ejemplo</p><h2 class="clue">${esc(pieces.clue)}</h2>${art(pieces,'small')}</div><ol class="steps">${steps}</ol><p class="solution">PI + RATA = PIRATA</p>`
 return page(bar(t('Un exemple resolt','Un ejemplo resuelto')),body,big(go('daily'),t('Juga al d’avui','Jugar al de hoy'),'ArrowRight',true),'guide')
}

/* ---------- Sheets ---------- */
function overlays(id){
 let title='',content='',action=ib('close','X',t('Tanca','Cerrar'),18,'close')
 if(id==='unlocked'){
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
 }else if(id==='install'){
   title=t('A la pantalla d’inici','En la pantalla de inicio')
   content=`<div class="installIcon"><span class="appIcon">${dayMark}</span><small>${name(1)}</small></div>${paragraph(t('Obre el joc des de la seva icona i jugaràs a pantalla completa, també sense connexió.','Abre el juego desde su icono y jugarás a pantalla completa, también sin conexión.'),'center')}<ol class="installSteps"><li>${icon('Share',18,2.1)}<span>${t('Toca <b>Comparteix</b> al navegador','Toca <b>Compartir</b> en el navegador')}</span></li><li>${icon('SquarePlus',18,2.1)}<span>${t('Tria <b>Afegeix a la pantalla d’inici</b>','Elige <b>Añadir a pantalla de inicio</b>')}</span></li></ol>${big('close',t('Entesos','Entendido'),'',true)}`
 }else if(id==='puzzleArt'){
   title=t('Jeroglífic','Jeroglífico')
   content=`${g.p.clue?`<p class="rebusQuestion">${esc(g.p.clue)}</p>`:''}<div class="rebusCanvas">${art(g.p,'fullRebus')}</div>`
 }else if(id==='signs'){
   title=t('Com es llegeix?','¿Cómo se lee?')
   // The same signs mean the same in every puzzle.
   content=group([['✖️',t('Es llegeix POR','Se lee POR')],['➕',t('MÁS, o la i que uneix','MÁS, o la «y» que une')],['➖','MENOS'],['🟰',t('Es llegeix ES','Se lee ES')],['🔁',t('Repetir: RE','Repetir: RE')],['🏞️',t('El riu: RÍO o RÍA','El río: RÍO o RÍA')],['🐕',t('Sovint és un CAN','A menudo es un CAN')],['DO',t('Les lletres es llegeixen tal com són','Las letras se leen tal cual')],['<s>🔗</s>',t('Ratllat: DES o SIN','Tachado: DES o SIN')],['📦 🦖',t('Si va a dins, es llegeix EN','Si va dentro, se lee EN')],[art({scene:{tokens:[{content:'🐘',crop:[0,50]},{content:'⭐'},{content:'🐘',crop:[50,100]}]}},'thumb'),t('Partit: la paraula també es parteix','Partido: la palabra también se parte')],[art({scene:{tokens:[{content:'🚗',crop:[0,60],ghost:true}]}},'thumb'),t('Mig esborrat: li falten lletres','Medio borrado: le faltan letras')],['<big>U</big>',t('Enorme: es llegeix GRAN','Enorme: se lee GRAN')]].map(([a,b])=>`<div class="row sign"><strong>${a}</strong><span class="rowText">${b}</span></div>`).join(''))
 }else if(id==='video'){
   const left=lettersLeft()
   title=t('Descobreix una lletra','Descubre una letra')
   content=paragraph(t('Mira un anunci en vídeo fins al final i et donem una lletra.','Mira un anuncio en vídeo hasta el final y te damos una letra.')+' '+(left===1?t('És l’última d’aquest repte.','Es la última de este reto.'):t(`En queden ${left} en aquest repte.`,`Quedan ${left} en este reto.`)))
     +btn('video',icon('Play',20,2.1)+`<span>${videoWait?t('Carregant…','Cargando…'):t('Veure l’anunci','Ver el anuncio')}</span>`,'big solid','',videoWait?'disabled':'')
     +btn('close',t('Ara no','Ahora no'),'big soft')
     +btn(go('noAds'),t('Treu els anuncis per sempre','Quitar los anuncios para siempre'),'textLink adFreeLink')
 }else if(id==='wildcard'){
   title=t('Resol amb un comodí','Resolver con comodín');content=wildcardPanel()
 }else if(id==='wildcards'){
   title=t('Els teus comodins','Tus comodines');content=wildcardsPanel()
 }else if(id==='remind'){
   title=t('T’aviso demà?','¿Te aviso mañana?')
   content=paragraph(t('Quan surti el següent, a les 8:34. Si el resols, guanyes ','Cuando salga el siguiente, a las 8:34. Si lo resuelves, ganas ')+(dailyPrize()===1?t('un altre comodí','otro comodín'):countWildcards(dailyPrize()))+'. '+t('També et recordem la ratxa si està a punt d’acabar.','También te recordamos la racha si está a punto de acabar.'))
     +btn('acceptNotices',icon('Bell',20,2.1)+`<span>${t('Sí, avisa’m','Sí, avísame')}</span>`,'big solid')+btn('close',t('Ara no','Ahora no'),'big soft')
 }else if(id==='noAds'){
   title=t('Treu els anuncis','Quitar los anuncios')
   const price=adFreePrice()
   const label=shopping==='price'?t('Consultant el preu…','Consultando el precio…')
     :shopping?t('Un moment…','Un momento…')
     :price?t(`Compra per ${esc(price)}`,`Comprar por ${esc(price)}`):t('Torna-ho a provar','Volver a intentarlo')
   content=paragraph(t('Un sol pagament i no en veuràs cap més. Les lletres es descobreixen sense vídeo i no hi ha pauses entre reptes.','Un solo pago y no verás ninguno más. Las letras se descubren sin vídeo y no hay pausas entre retos.'))
     +(price||shopping?'':paragraph(t('Ara no es pot connectar amb ','Ahora no se puede conectar con ')+onPhone(t('l’App Store.','la App Store.'),'Google Play.')))
     +btn(price?'buyAdFree':'noAdsPrice',`<span>${label}</span>`,'big solid','',shopping?'disabled':'')
     +btn('restoreAdFree',t('Ja l’havia comprat: restaura-la','Ya lo compré: restaurar'),'big soft','',shopping?'disabled':'')
 }else if(id==='jump'){
   title=t('Ves al número','Ir al número')
   const max=filtered().at(-1).number
   content=`<form id="jumpForm"><input name="number" inputmode="numeric" type="number" min="1" max="${max}" placeholder="1 – ${max}" aria-label="Número" required><button class="big solid" type="submit"><span>${t('Ves-hi','Ir')}</span></button></form>`
 }else if(id==='copyText'){
   title=t('Copia el text','Copia el texto');content=`<textarea class="manual" readonly aria-label="${t('Text per copiar','Texto para copiar')}">${esc(currentHint)}</textarea>`
 }else return ''
 return `<div class="veil"><button type="button" class="underlay" aria-label="${t('Tanca','Cerrar')}" data-do="close" tabindex="-1"></button><section class="sheet ${id}" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" tabindex="-1"><header><h2 id="sheetTitle">${title}</h2>${action}</header>${content}</section></div>`
}

const views={inbox,cine,story,level:levelView,page:pagePrize,album,newspaper,article,print:printPage,archive,source,stats:statistics,settings,help,guide}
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
const screen=()=>games.includes(view)?gamePage():(views[view]||inbox)()
function fit(){
 // Measure every drawing before resizing any. The archive can hold hundreds, and
 // alternating reads and writes would lay out the whole page once per drawing.
 let drawings=Array.from(phone.querySelectorAll('.rebus'),el=>({el,child:el.firstElementChild}))
 for(const {child} of drawings)child.style.fontSize=''
 drawings=drawings.filter(({el})=>el.clientWidth)
 for(const a of drawings){
   a.maxH=parseFloat(getComputedStyle(a.el).maxHeight)||900
   a.min=a.el.classList.contains('fullRebus')?56:0
 }
 for(let pass=0;pass<4&&drawings.length;pass++){
   for(const a of drawings){
     a.ref=parseFloat(getComputedStyle(a.child).fontSize)
     a.scale=Math.min(1,(a.el.clientWidth-2)/a.child.scrollWidth,a.maxH/a.child.scrollHeight)
   }
   drawings=drawings.filter(a=>a.scale<.995&&a.ref>a.min)
   for(const a of drawings)a.child.style.fontSize=Math.max(a.min,Math.floor(a.ref*a.scale*10)/10)+'px'
 }
 for(const el of phone.querySelectorAll('.slots'))fitSlots(el)

}
// Boxes grow until the answer would take too much height. Words never split.
function fitSlots(el){
 const room=el.clientWidth
 if(!room)return
 const lengths=Array.from(el.children,w=>w.childElementCount)
 const spaces=c=>c>=30?[5,16]:[3,11]
 const lines=c=>{
   const [gap,space]=spaces(c)
   let count=1,used=0
   for(const n of lengths){
     const w=n*c+(n-1)*gap
     if(w>room)return Infinity
     if(used&&used+space+w>room){count++;used=w}else used+=(used?space:0)+w
   }
   return count
 }
 // Measure against the whole screen, so opening the keyboard changes nothing.
 const screen=Math.max(restHeight,phone.clientHeight)
 const budget=phone.clientHeight<300?30:screen<460?40:Math.max(84,Math.min(100,screen*.108))
 let size=0
 for(let c=46;c>=22&&!size;c--){
   const n=lines(c)
   if(n*c*1.15+(n-1)*7<=budget)size=c
 }
 // A long saying takes as few lines as it can while the letters stay legible.
 if(!size)for(let c=22;c>=20;c--)if(lines(c)<(size?lines(size):Infinity))size=c
 for(let c=19;c>=14&&!size;c--)if(lines(c)<Infinity)size=c
 const [gap,space]=spaces(size||=14)
 el.style.setProperty('--cell',size+'px')
 el.style.setProperty('--gap',gap+'px')
 el.style.setProperty('--space',space+'px')
}
// In an installed iOS app the visual viewport can be shorter than the
// screen even at rest. Keep the canvas full size. Move the controls into
// the visible area only when a text editor has a software keyboard.
let restHeight=0,restWidth=0,resizeFrame=0
// The app announces how much the keyboard will cover before it moves.
let keyboardInset=null
function syncViewport(){
 if(!flat||shot)return
 const root=document.documentElement,vv=window.visualViewport
 const editing=phone.querySelector('input:focus,textarea:focus,[contenteditable="true"]:focus')
 const layout=Math.max(root.clientHeight||0,window.innerHeight)
 if(!editing||restWidth!==window.innerWidth){
   restWidth=window.innerWidth
   restHeight=layout
 }
 const full=Math.max(restHeight,layout)
 const height=keyboardInset===null?Math.round(vv?.height||window.innerHeight):full-keyboardInset
 const open=!!editing&&(vv?.scale??1)<1.02&&full-height>90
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
// The boxes ride up and down with the keyboard, on the curve iOS uses for it.
let arrived=0
window.addEventListener('nativeKeyboard',e=>{
 const foot=phone.querySelector('.page:not(.ghost) .composer')?.closest('.foot')
 const before=foot?.getBoundingClientRect().top
 keyboardInset=e.height
 resize()
 const shift=foot?before-foot.getBoundingClientRect().top:0
 if(!shift||!e.duration||calm.matches)return
 // On its way it is outside the page, which would cut it off. A page that scrolls keeps
 // its edges: without them it would jump back to the top.
 const board=foot.closest('.scroll')
 document.body.classList.toggle('keyboardMoving',!board||board.scrollHeight<=board.clientHeight+1)
 clearTimeout(arrived)
 arrived=setTimeout(()=>document.body.classList.remove('keyboardMoving'),e.duration)
 foot.animate([{transform:`translateY(${shift}px)`},{transform:'none'}],{duration:e.duration,easing:'cubic-bezier(.38,.7,.125,1)'})
})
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
 const dark=false
 phone.classList.toggle('dark',false);phone.classList.toggle('hc',prefs.contrast)
 document.body.classList.toggle('darkStage',false)
 phone.dataset.view=view
 document.documentElement.lang=prefs.lang
 document.title=name(1)+' · '+(play?'8:34':list.find(x=>x.id===active)?.title||'8:34')
 const content=screen()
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
   for(const selector of ['.board','.shortcuts','.draftPreview']){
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
 }
 const background=getComputedStyle(phone.querySelector('.page')).backgroundColor
 const surface=background==='rgba(0, 0, 0, 0)'?getComputedStyle(phone).backgroundColor:background
 document.documentElement.style.colorScheme='light'
 document.documentElement.style.setProperty('--surface',surface)
 document.querySelector('meta[name=theme-color]').content=surface
 syncStatusBar()
 hideSplash()
 keepBack(!!(sheet||historyPath.length||defaults[view]))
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
 else if(sheet&&!['copyText','jump'].includes(sheet))phone.querySelector('.sheet')?.focus({preventScroll:true})
 if(sheet==='copyText')phone.querySelector('textarea').select()
 if(sheet==='jump')phone.querySelector('#jumpForm input')?.focus({preventScroll:true})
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
 picked=i
 const mode=play?'replay':'backissue'
 navigate(mode,view===mode?'replace':'push','push')
}
async function shareOrCopy(id){
 const text=shareText()
 if(id==='share-device'){
   if(await nativeShare({title:name(1),text}))return
   if(navigator.share){
     try{await navigator.share({text});return}catch(err){if(err.name==='AbortError')return}
   }
 }
 if(id==='copy'){
   try{await navigator.clipboard.writeText(text);notify(t('Copiat','Copiado'));return}catch{}
 }
 currentHint=text;showPanel('copyText')
}
// iOS accepts focus during the original touch. Open the keyboard as soon as the
// player enters a puzzle, never from a timer or background refresh.
function typeIn(before){
 const after=$('.answerInput')
 if(after&&after!==before&&!sheet&&!indexOpen)resumeDraft(after)
}
function dispatch(cmd){
 const [id,v]=cmd.split(':')
 const num=Number(v)
 if(id==='contrast'||id==='alarm'||id==='alarmStreak'||id==='filter'||id==='difficulty'||id==='press'||id==='pending')haptic('select')
 else if(id!=='hint')haptic('tap')
 switch(id){
  case 'sample':return sample(v)
  case 'index':indexOpen=!indexOpen;return render()
  case 'prevSample':return selectSample(-1)
  case 'nextSample':return selectSample(1)
  case 'go':return navigate(v)
  case 'close':return clearSheet()
  case 'back':return back()
  case 'hint':return v==='letter'&&offersVideo()?showPanel('video'):hint(v)
  case 'video':return letterForVideo()
  case 'noAdsPrice':return askPrice()
  case 'buyAdFree':return shop('buy')
  case 'restoreAdFree':return shop('restore')
  case 'adChoices':return openAdChoices().catch(()=>notify(t('Ara no es pot obrir. Torna-ho a provar amb connexió.','Ahora no se puede abrir. Prueba otra vez con conexión.')))
  case 'copy':case 'share-device':return shareOrCopy(id)
  case 'level':{const target=chapter(num);if(!target)return;if(!target.available){locked=num;return showPanel('locked')}level=num;return navigate('level')}
  case 'suggest':{
    const p=journey().suggested
    if(p){level=p.story.level-1;slot=p.story.slot-1;return navigate('mission')}
    return navigate('story')
  }
  case 'slot':return changeSlot(level,num)
  case 'turn':{
    const [list,at]=sequence()||[]
    if(!list?.[at+num])return
    if(g.mode==='mission')return changeSlot(level,at+num)
    film=at+num
    return navigate('film','replace','push')
  }
  case 'nextSlot':{
    const p=nextInLevel(chapter(),g.p,progress)
    if(!p)return navigate('level')
    return changeSlot(level,p.story.slot-1)
  }
  case 'film':film=num;return navigate('film',view==='film'?'replace':'push','push')
  case 'resumeCine':film=Math.max(0,films.findIndex(p=>!solved(p)));return navigate('film')
  case 'nextFilm':{
    const p=cineOpen()&&nextFilm()
    if(!p)return navigate('cine')
    film=p.number-1
    return navigate('film','replace','push')
  }
  case 'news':articleNo=num;return navigate('article')
  case 'read':articleNo=num;return render()
  case 'print':return window.print()
  case 'filter':filterDraft.category=v;break
  case 'difficulty':filterDraft.difficulty=num;break
  case 'press':case 'pending':filterDraft[id]=!filterDraft[id];break
  case 'reset':filterDraft=baseFilter();break
  case 'all':filter=baseFilter();$('.scroll').scrollTop=0;break
  case 'apply':filter={...filterDraft,query:filter.query};savedScroll=0;return clearSheet()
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
  case 'reveal':g.info=true;break
  case 'retry':
    if(g.mode==='replay')g.state=g.store[g.p.id]=empty(g.p)
    g.info=false;motion='swap';break
  case 'theme':prefs.theme=v;motion='fade';break
  case 'contrast':prefs.contrast=!prefs.contrast;break
  case 'alarm':case 'alarmStreak':
    if(isNativeApp())return switchNotice(id)
    prefs[id]=!prefs[id];notify(t('Avís de mostra · no s’enviarà cap notificació','Aviso de muestra · no se enviarán notificaciones'));break
  case 'acceptNotices':return acceptNotices()
  case 'useWildcard':return useWildcard()
  case 'wildcardVideo':return solveForVideo()
  default:return showPanel(id)
 }
 render()
}
let pausing=false
document.addEventListener('click',e=>{
 if(e.target.matches('.answerInput')&&e.detail===1)positionAnswerCursor(e.target,e.clientX,e.clientY)
 const hit=e.target.closest('[data-do]')
 if(!hit||hit.disabled)return
 const before=$('.answerInput')
 const go=()=>{dispatch(hit.dataset.do);typeIn(before)}
 // A full-screen ad only fits between two puzzles, on the way to the next one.
 if(/^(nextSlot|nextFilm|turn:1|level:)/.test(hit.dataset.do)&&view===g?.mode&&pausesHere()&&!sheet&&g.state.status==='won'&&pauseDue()){
   if(pausing)return
   pausing=true
   // The very first time, Google's form takes a few seconds to arrive.
   hit.disabled=true
   if(hit.lastElementChild&&!hit.matches('.turn'))hit.lastElementChild.textContent=t('Un moment…','Un momento…')
   takePause().finally(()=>{pausing=false;go()})
   return
 }
 go()
})
// The controls beside the answer never take the focus, so the keyboard stays up.
for(const kind of ['pointerdown','mousedown'])document.addEventListener(kind,e=>{
 if(e.target.closest('.composer .send,.shortcuts .tool,.turn')&&$('.answerInput:focus'))e.preventDefault()
})
document.addEventListener('input',e=>{
 if(e.target.matches('.answerInput'))return !e.isComposing&&editMessage(e.target)
 if(e.target.closest('.searchBox')){filter.query=e.target.value;return refreshArchive()}
})
// The caret moves without an input event when the player taps or uses the arrows.
document.addEventListener('selectionchange',()=>{
 const input=$('.answerInput:focus')
 if(input)paintAnswerSelection(input)
})
document.addEventListener('change',e=>{
 if(!e.target.matches('select[data-set]'))return
 prefs[e.target.dataset.set]=e.target.value
 haptic('select');persist()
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
 const target=sheet==='jump'?Math.max(0,filtered().findIndex(p=>p.number>=i)):-1
 clearSheet()
 if(target>=0)phone.querySelector(`[data-do="archive:${target}"]`)?.scrollIntoView({block:'center'})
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

/* ---------- Swiping ---------- */
// Drag a screen to the right to go back, or a sheet down to close it. Both follow
// the finger, can be cancelled halfway and settle at the speed of the gesture.
const PARALLAX=.26, SETTLE='cubic-bezier(.22,.8,.3,1)'
const installed=isNativeApp()||matchMedia('(display-mode:standalone)').matches
let drag=null
function peek(){
 const id=defaults[view]
 if(historyPath.length)return historyPath.at(-1)
 if(!id)return null
 if(!games.includes(id))return {view:id,g:null,scroll:0,level,articleNo}
 return g?{view:g.mode,g,scroll:0,level,articleNo}:null
}
// The screen underneath is a lifeless copy. The real one is drawn on release.
function placeUnder(entry){
 const now=[view,g,level,slot,articleNo,priorAward]
 show(entry)
 const template=document.createElement('template')
 template.innerHTML=screen()
 ;[view,g,level,slot,articleNo,priorAward]=now
 const under=template.content.querySelector('.page')
 under.querySelectorAll('.answerInput').forEach(n=>n.remove())
 under.inert=true;under.setAttribute('aria-hidden','true')
 under.classList.add('ghost','under')
 phone.append(under)
 fit()
 const scroll=under.querySelector('.scroll')
 scroll.scrollTop=entry.scroll||0
 edge(scroll)
 return under
}
const scrollsSideways=target=>{
 for(let el=target;el&&el!==phone;el=el.parentElement){
   if(el.scrollWidth>el.clientWidth+1&&/auto|scroll/.test(getComputedStyle(el).overflowX))return true
 }
 return false
}
function grab(e){
 if(drag?.on)release(true)
 drag=null
 if(e.touches.length!==1||indexOpen)return
 const {clientX:x,clientY:y}=e.touches[0]
 const start={x,y,on:false,trail:[],t:e.timeStamp}
 if(sheet){
   const panel=phone.querySelector('.veil:not(.ghost) .sheet')
   if(!panel?.contains(e.target)||e.target.closest('textarea'))return
   for(let el=e.target;el!==phone;el=el.parentElement)if(el.scrollTop>0)return
   drag={...start,kind:'sheet',node:panel}
 }else{
   if(view==='article'||!peek())return
   // In a browser tab the screen edge belongs to the browser's own gesture.
   if(!installed&&x<24)return
   if(x>28&&scrollsSideways(e.target))return
   drag={...start,kind:'page',node:phone.querySelector('.page:not(.ghost)')}
 }
}
function follow(e){
 if(!drag)return
 if(!drag.node.isConnected||e.touches.length!==1)return release(true)
 const {clientX,clientY}=e.touches[0],sideways=drag.kind==='page'
 const along=sideways?clientX-drag.x:clientY-drag.y,across=Math.abs(sideways?clientY-drag.y:clientX-drag.x)
 if(!drag.on){
   if(across>8&&across>=along||along<-8){drag=null;return}
   if(along<=(sideways?8:5)||along<across*1.2)return
   if(!e.cancelable){drag=null;return}
   lift(along)
 }
 e.preventDefault()
 drag.at=Math.max(0,Math.min(drag.size,along-drag.offset))
 drag.trail.push([e.timeStamp,drag.at])
 while(drag.trail.length>2&&e.timeStamp-drag.trail[0][0]>90)drag.trail.shift()
 const p=drag.at/drag.size
 if(sideways){
   drag.node.style.transform=`translateX(${drag.at}px)`
   Object.assign(drag.under.style,underAt(p))
 }else{
   drag.node.style.transform=`translateY(${drag.at}px)`
   drag.veil.style.opacity=1-p
 }
}
const underAt=p=>({transform:`translateX(${-PARALLAX*100*(1-p)}%)`,opacity:.5+p/2})
function lift(along){
 const {node,kind}=drag
 Object.assign(drag,{on:true,offset:along,at:0})
 if(kind==='page'){
   // A new gesture completes whatever was still moving.
   phone.querySelectorAll('.ghost').forEach(n=>n.remove())
   node.classList.remove('in-push','in-pop','in-swap','in-fade','stagger')
   node.getAnimations().forEach(a=>a.cancel())
   drag.size=phone.clientWidth
   drag.under=placeUnder(peek())
 }else{
   drag.size=node.offsetHeight
   drag.veil=phone.querySelector('.veil:not(.ghost) .underlay')
   node.style.animation=drag.veil.style.animation='none'
 }
 node.classList.add('dragging')
}
function release(cancelled=false,time=0){
 const d=drag;drag=null
 if(!d?.on)return
 const {node,kind,at,size,trail}=d
 node.classList.remove('dragging')
 if(!node.isConnected){d.under?.remove();return}
 const [t0,p0]=trail[0]||[0,0],[t1,p1]=trail.at(-1)||[0,0]
 // A finger that stops before lifting has no speed left.
 const speed=t1>t0&&time-t1<80?(p1-p0)/(t1-t0):0
 const go=!cancelled&&(speed>.35||speed>-.2&&at>size*(kind==='page'?.42:.3))
 const left=go?size-at:at
 const duration=calm.matches?0:Math.round(Math.max(140,Math.min(320,left/Math.max(.9,Math.abs(speed))*1.4)))
 const timing={duration,easing:SETTLE}
 const before=$('.answerInput')
 if(kind==='sheet'){
   if(go){
     node.style.animation=d.veil.style.animation=''
     haptic('tap');clearSheet()
     return typeIn(before)
   }
   const veiled=d.veil.style.opacity
   node.animate([{transform:`translateY(${at}px)`},{transform:'none'}],timing);node.style.transform=''
   d.veil.animate([{opacity:veiled},{opacity:1}],timing);d.veil.style.opacity=''
   return
 }
 const under=underAt(at/size),from=`translateX(${at}px)`
 node.style.transform=''
 if(!go){
   if(!duration){d.under.remove();return}
   node.classList.add('dragging')
   node.animate([{transform:from},{transform:'none'}],timing)
   d.under.animate([under,underAt(0)],timing)
   setTimeout(()=>{d.under.remove();node.classList.remove('dragging')},duration-10)
   return
 }
 const top=node.querySelector('.scroll').scrollTop
 haptic('tap')
 d.under.remove()
 back('')
 if(duration){
   leave(node,'.scroll',top,'dragging',duration)
   node.animate([{transform:from},{transform:'translateX(100%)'}],{...timing,fill:'both'})
   phone.querySelector('.page').animate([under,{transform:'none',opacity:1}],timing)
 }
 typeIn(before)
}
phone.addEventListener('touchstart',grab,{passive:true})
phone.addEventListener('touchmove',follow,{passive:false})
phone.addEventListener('touchend',e=>release(false,e.timeStamp),{passive:true})
phone.addEventListener('touchcancel',()=>release(true),{passive:true})
// Tapping the clock scrolls to the top, as in any other iPhone app.
window.addEventListener('statusTap',()=>{
 (phone.querySelector('.veil:not(.ghost) .sheet')||phone.querySelector('.page:not(.ghost) .scroll'))?.scrollTo({top:0,behavior:calm.matches?'auto':'smooth'})
})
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
const publicScreens=['inbox','daily','archive','cine','story','stats','settings','guide','help','album']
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
   if(view==='mission')url.searchParams.set('j',g.p.linkSlot??slot+1)
 }else if(view!=='inbox'&&publicScreens.includes(view))url.hash=view
 else if(view==='replay')url.hash='archive'
 else if(view==='film')url.hash='cine'
 else if(view==='article'||view==='newspaper'||view==='page'||view==='print')url.hash='album'
 if(location.href!==url.href){
   try{window.history.replaceState(null,'',url.href)}catch{}
 }
}
function refreshDay(){
 const next=editionDate()
 if(getLocalDateKey(next)===getLocalDateKey(edition)){
   // After midnight «mañana» becomes «hoy» on the card.
   if(view==='inbox'&&!sheet&&cardDay&&cardDay!==getLocalDateKey()&&$('.today.done'))render()
   return
 }
 persist()
 edition=next
 progress=progressForDay(progress,today(),edition)
 // A previous day's game can still be found in the archive. Keep a draft open
 // in a level when the new edition arrives.
 if(view==='daily'){sheet='';game('daily')}
 for(const entry of historyPath){
   if(entry.view==='daily'){entry.g=null;entry.view='inbox'}
 }
 // A film already on screen can be finished. The list closes with the pack.
 if(view==='cine'&&!cineOpen())return navigate('inbox','replace','pop')
 if(['daily','inbox','stats','archive','cine'].includes(view))render()
 notify(t('Ja tens el repte d’avui.','Ya tienes el reto de hoy.'))
}
function startPlayer(received,linked){
 fresh()
 view='inbox'
 const first=hash()==='info'?'help':hash()==='album'?'story':hash()
 if(received){
   custom=received;game('received')
 }else if(linked&&puzzleByNumber(linked[1],Number(linked[2]))){
   // A shared link always opens, whether or not the puzzle is in the archive yet.
   game('backissue',puzzleByNumber(linked[1],Number(linked[2])))
 }else if(params.get('modo')==='historia'&&params.get('l')!=='ca'){
   const n=Number(params.get('nivel'))-1,k=Number(params.get('j'))-1
   view='story'
   const target=Number.isInteger(n)&&n>=0?chapter(n):null
   if(target){
     if(target.available){
       level=n;view='level'
       const index=target.puzzles.findIndex((p,i)=>(p.linkSlot??i+1)===k+1)
       if(index>=0){slot=index;game('mission')}
     }else{locked=n;sheet='locked'}
   }
 }else if(publicScreens.includes(first)){
   view=first==='cine'&&!cineOpen()?'inbox':first
   if(view==='daily')game('daily')
 }else if(first==='install'){view='settings';sheet='install'}
 render()
}
// The widget opens today's puzzle over the home screen, wherever the player was.
function openToday(){
 refreshDay()
 if(view==='daily'&&!sheet)return
 historyPath=[{view:'inbox',g:null,scroll:0,level,articleNo}]
 game('daily')
 render()
 typeIn(null)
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
const received=null
const linked=/^(ca|es)-(\d+)$/.exec(params.get('reto')||'')
if(play&&isNativeApp()){
 restoreSaves().catch(()=>{}).then(()=>{
   Object.assign(prefs,localPlayer())
   startPlayer(received,linked)
   watchEdition()
   onWidgetTap(openToday)
   onNoticeTap(openToday)
   onBack(()=>{
     const before=$('.answerInput')
     haptic('tap');back();typeIn(before)
   })
   // The letter button shows whether it leads to a video.
   let launching=true
   onAdFreeChange(()=>{
     if(!isAdFree())return void startAds()
     // At launch this is an old purchase, not news.
     if(launching)return ['inbox','daily','settings'].includes(view)&&!sheet?render(menuActive()):undefined
     adsGone()
   })
   checkAdFree().then(()=>{launching=false;return startAds()}).then(()=>{if(games.includes(view)&&!sheet&&g.state.status==='playing')render(menuActive())})
 })
}else if(play){
 startPlayer(received,linked)
 watchEdition()
}else if(received){
 fresh();custom=received;game('received');render()
}else if(linked&&puzzleByNumber(linked[1],Number(linked[2]))){
 fresh();picked=filtered().findIndex(p=>p.number===Number(linked[2]));game('backissue');render()
}else sample(hash()||'inbox')
document.fonts?.ready.then(fit)
if(!isNativeApp()&&location.protocol!=='file:'&&'serviceWorker' in navigator&&window.isSecureContext&&!shot&&!document.querySelector('script[src*="@vite/client"]')){
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{})
}
