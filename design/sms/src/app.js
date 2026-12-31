import spreads from './guion.json'
import {getDailyPuzzle,getLocalDateKey} from '../../../src/lib/gameEngine'
import {progressForDay} from '../../../src/lib/rotation'
import {tourKept,keepTour,editionDate,label,loadBook,saveBook,recordEdition,historyStats,localPlayer,wildcards,addWildcards,videosLeft,countVideo,helpsLeft,countHelp,HELPS_A_DAY,startWildcards,startDays,countDay,brokenStreak,saveStreak,calendarDue,calendarSeen,golden,keepGolden,goldenAfterWin,drawPrize} from './play'
import {tellFirst,rateOf,lookForRates} from './rates'
import {rateLine} from '../../../src/lib/rates'
import {CALENDAR_DAYS,calendarPrize,nextCalendarPrize,FEVER,SOLVE_PRICE,helpPrice} from '../../../src/lib/rewards'
import {appIcon,boxes} from './appIcon'
import {icon,status,esc,btn,ib,big,sub,row,photo,art,labelled,plain} from './graphics'
import {getPuzzlesByLang,puzzleByNumber} from '../../../src/data/puzzles'
import {storyPuzzles,chapters} from '../../../src/data/story'
import {SOLVES_PER_PAGE} from '../../../src/data/story/collection'
import {journeyFor,storyAward,applyGuess,nextInLevel} from '../../../src/lib/story'
import {numberedJourney} from '../../../src/lib/numberedStory'
import {normalizeToInputLetters as letters, buildGuessRecord} from '../../../src/lib/gameEngine'
import {films,rooms,cineDaysLeft,pack} from '../../../src/data/cine'
import {givenLetters,withoutGiven} from '../../../src/lib/givenWords'
import {creditOf} from '../../../src/lib/credit'
import {planNotices,nextIsToday,NOTICE_TIMES} from '../../../src/lib/notices'
import {layPile,isPile,frontIsDown,openSheet,holdPile,stepPile,hintPile,resetPile} from './home'
import {sheetOf,sheetName,moveSheet,sendAway,comeUp,settle,placesOf,backTo,SHEET_TIME} from './sheets'
import {isNativeApp,hideSplash,syncStatusBar,haptic,allowNotices,scheduleNotices,onNoticeTap,restoreSaves,isAndroid,onBack,keepBack,openKeyboard,askForReview,canInvite,sendInvite,PUBLIC_WEB_URL} from './native'
import {SUPPORT_EMAIL,APP_STORE_URL} from '../../../src/lib/site'
import {count,countOpen,letUsage,measuresUsage} from './usage'
import {hintsOf} from '../../../src/data/hints'
import {whyOf,piecesOf} from '../../../src/data/why'
import {content,contentWorks} from '../../../src/data/content'
import {lookForContent,newContent} from './updates'
import {startAds,offersVideo,watchForLetter,watchVideo,countWin,pauseDue,takePause,hasAdChoices,openAdChoices,QUIET_WINS} from './ads'
import {startTour,stopTour,skipTour,touring} from './tour'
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
document.body.classList.toggle('android',isAndroid())
// What the player's store and phone are called in the texts.
const onPhone=(iphone,android)=>isAndroid()?android:iphone
const useDark=matchMedia('(prefers-color-scheme: dark)')
const calm=matchMedia('(prefers-reduced-motion: reduce)')
document.body.classList.toggle('shot',shot)
document.body.classList.toggle('flat',flat)
const pad=n=>String(n).padStart(2,'0')
const names={ca:['Avui','Jeroglífics','Avui','Història','Arxiu','Les meves pàgines','Ajustos'],es:['Hoy','Jeroglíficos','Hoy','Historia','Archivo','Mis páginas','Ajustes']}
const categories={all:['Tots els temes','Todos los temas'],phrase:['Frases','Frases'],word:['Paraules','Palabras'],movie:['Cinema','Cine'],person:['Persones','Personas'],place:['Llocs','Lugares'],culture:['Cultura','Cultura']}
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
 const day=progress[today().id],{streak,played}=historyForPlayer()
 scheduleNotices(planNotices({now:new Date(),edition,status:day?.status||'playing',streak,played,
   morning:prefs.alarm?prefs.alarmTime:'',evening:prefs.alarmStreak,
   clueOn:date=>getDailyPuzzle(getPuzzlesByLang(prefs.lang),date).clue}))
}
const dailyDate=(full=false)=>play?label(edition,prefs.lang,{weekday:'long',day:'numeric',month:'long',...(full?{year:'numeric'}:{})}):full?t('dimecres, 16 de desembre de 2026','miércoles, 16 de diciembre de 2026'):t('dimecres, 16 de desembre','miércoles, 16 de diciembre')
const stats=[3,8,7,5,2,1]
const example=()=>puzzleByNumber('es',357)
const examplePuzzle=example
let view, sheet, g, progress, statsDemo, historyPath=[], level, slot, locked, film=0, room=0, articleNo, custom, currentHint, indexOpen, priorAward, practiceMap
// The film pack is only on offer until its last day, and never in the historical edition.
const daysOfCine=()=>play&&!__SEPARATE_ARCHIVE__?cineDaysLeft(edition):0
const cineOpen=()=>daysOfCine()>0
const filmsWon=()=>films.filter(solved).length
const roomOf=i=>rooms.findIndex(r=>r.films.includes(films[i]))
const nextFilm=()=>nextInLevel({available:true,puzzles:films},g.p,progress)
const loadSheet=(id)=>['locked','unlocked','install','puzzleArt','video','noAds','wildcard','wildcards','remind','invite','racha'].includes(id)
const games=['daily','mission','backissue','received','film']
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
/* ---------- Colour sheets ---------- */
// Every puzzle has its own colour: the same in its level, on the home screen and while it is
// played. The puzzle of the day is always coral and the films are always lilac.
const SHEETS=['#ffd21f','#86d8ff','#ffa9d8','#a9e34b','#5fe3c5','#ffc078','#9cc2ff','#f4e04d','#ff9fc0','#7fe08a']
const LILACS=['#cdb4ff','#bda0fb','#d9c6ff','#c4aafd','#b596f7','#d2bcff']
const CORAL='#ff8f70',GREY='#e4e0ea'
// A golden puzzle keeps its colour once it is won. No other sheet is as deep.
const GOLD='#f2b816'
// Deeper than any level. It belongs to the sheet of the home screen that leads to them all.
const SKY='#5fc0ff'
const levelTone=i=>SHEETS[i%SHEETS.length]
const toneOf=p=>progress[p.id]?.golden||progress[p.id]?.goldenWon?GOLD:!p.story?CORAL:p.story.level?levelTone(p.story.level+p.story.slot-2):LILACS[(p.number-1)%LILACS.length]
// The level in play wears the colour of its next puzzle. A level nearby in that colour, or in one
// too close to it, takes the colour the level in play has left free.
const KIN=[0,1,2,3,4,5,1,0,2,4]
function levelTones(){
 const {levels,suggested:p}=journey(),here=p?p.story.level-1:-1,now=p&&toneOf(p),kin=i=>KIN[i%KIN.length]
 return levels.map((_,i)=>i===here?now:p&&Math.abs(i-here)<=5&&kin(i)===kin(SHEETS.indexOf(now))?levelTone(here):levelTone(i))
}
const tint=tone=>`style="--tone:${tone}"`
const bars=(list,now)=>`<span class="bars" aria-hidden="true">${list.map(p=>`<i class="${solved(p)?'on':''}${p===now?' now':''}"></i>`).join('')}</span>`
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
  articleNo=2;custom=null;sheet='';g=null;historyPath=[];savedScroll=0
  currentHint='';indexOpen=false;priorAward=null;practiceMap={}
  if(play){
    const saved=loadBook(prefs.lang)
    progress=progressForDay(saved.progress,today(),edition)
    practiceMap=saved.practice
    startWildcards(progress);startDays(progress)
    level=journey().currentLevel-1
    locked=journey().nextLevel?.number-1||0
    statsDemo=historyForPlayer().distribution
  }else fillStory(9)
}
function game(mode,p=mode==='mission'?chapter().puzzles[slot]:mode==='backissue'?g?.p:mode==='received'?custom||examplePuzzle():mode==='film'?films[film]:today()){
  if(!p) return
  const store=progress
  const playing=store[p.id]||empty(p)
  if(play)playing.playedOn=getLocalDateKey(edition)
  g={mode,p,state:playing,store}
  // The level and its position travel with the puzzle, so going back finds them.
  if(mode==='mission')Object.assign(g,{level,slot})
  if(mode==='film'){g.film=film;room=roomOf(film)}
  // A draft from before the small words were given no longer fits.
  if(playing.draft&&known().length+letters(playing.draft).length>letters(p.answer).length)playing.draft=''
  store[p.id]=playing;priorAward=awardOf(playing);view=mode;sheet='';currentHint=''
}
function sync(label,body,how='push',dir='push'){
  const from=view
  if (how==='push')historyPath.push({view,g,scroll:$('.scroll')?.scrollTop||0,level,room,articleNo,sheet:touched&&sheetName(touched)})
  const won=games.includes(from)&&g?.state.status!=='playing'
  sheet='';currentHint='';indexOpen=false
  body()
  if(games.includes(view)&&g.state.golden)haptic('unlock')
  // The next puzzle rises from the sheet that was already in sight.
  motion=dir==='push'&&games.includes(from)&&games.includes(view)?turned<0?'sink':won||turned>0?'rise':'swap':dir==='push'&&touched?'open':dir
  render(label,0)
}
function clearSheet(){
  sheet='';render('',savedScroll)
}
function showPanel(kind){
  if(!sheet)savedScroll=$('.scroll')?.scrollTop||0
  sheet=kind;render(kind)
  if(kind==='noAds')askPrice()
}
function navigate(id,how='push',dir=how==='push'?'push':'pop'){
 // Older links and the walkthrough opened a contact card. The rules replace it.
 if(id==='info')id='help'
 if(play&&['album','page','newspaper','article','print','archive'].includes(id))id='story'
 if(['cine','room'].includes(id)&&!cineOpen())id='inbox'
 if(id==='unlocked'&&priorAward?.unlocked)locked=priorAward.unlocked.number-1
 if(loadSheet(id))return showPanel(id)
 if(id==='inbox'){historyPath=[];how='replace'}
 // A list that is already behind this screen is a step back, never a second copy.
 const behind=how==='push'&&['story','level','cine','room'].includes(id)?historyPath.findLastIndex(e=>e.view===id):-1
 if(behind>=0){
   const there=historyPath[behind]
   if(id==='level'?there.level===level:id!=='room'||there.room===room){historyPath.length=behind+1;return back()}
   historyPath.length=behind;how='replace'
 }
 sync(id,()=>{
   view=id
   if(games.includes(id))game(id)
 },how,dir)
}
const defaults={daily:'inbox',mission:'level',level:'story',story:'inbox',page:'level',album:'story',newspaper:'album',article:'newspaper',print:'newspaper',backissue:'inbox',cine:'inbox',room:'cine',film:'room',source:'backissue',received:'inbox',settings:'inbox',stats:'inbox',guide:'help',help:'inbox'}
function show(entry){
 view=entry.view;g=entry.g;level=entry.level;room=entry.room;articleNo=entry.articleNo
 if(view==='mission')({level,slot}=g)
 if(view==='film')film=g.film
 priorAward=awardOf(g?.state)
}
function back(dir='pop'){
 if(indexOpen){indexOpen=false;return render('')}
 if(sheet)return clearSheet()
 const prev=historyPath.pop()
 if(!prev)return navigate(defaults[view]||'inbox','replace',dir)
 // The puzzle on screen may not be the one that was opened: its own sheet takes it back.
 if(prev.sheet&&view==='mission')prev.sheet=prev.sheet.replace(/slot:\d+/,'slot:'+slot)
 if(prev.sheet&&view==='film')prev.sheet=prev.sheet.replace(/film:\d+/,'film:'+film)
 // The films go on from one room to the next. Going back leads to the last one.
 if(view==='film'&&prev.view==='room'&&prev.room!==room){prev.room=room;prev.scroll=0}
 show(prev)
 motion=dir==='pop'&&prev.sheet?'close':dir
 closing=prev.sheet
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
  return view
}
// Each entry in the walkthrough is reproducible and isolated from game saves.
function sample(id){
  if(id==='info')id='help'
  if(!list.some(x=>x.id===id))id='inbox'
  Object.assign(prefs,{lang:'es',contrast:id==='contrast',theme:id==='dark'?'dark':'light'})
  fresh();view=id
  const guess=value=>{g.state.draft=value;submit(true)}
  if(['daily','typing','wrong','clue','letter','win','loss','dark','contrast','next'].includes(id)){
    game('daily')
    if(id==='typing')g.state.draft='Magda'
    if(['wrong','clue','letter','win','contrast','dark','next'].includes(id))guess('Magdalena')
    if(id==='clue')hint('author',true)
    if(id==='letter'){hint('letter',true);g.state.draft='ho'}
    if(['win','next'].includes(id))guess('Chocolate')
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
  else if(id==='received')game(id)
  else if(id==='install'){view='settings';sheet=id}
  render(id)
}

/* ---------- Shared pieces ---------- */
const backBtn=()=>ib('back','ChevronLeft',t('Enrere','Volver'),26,'back')
// One header for every screen: a way back, the title and its action. Where there are puzzles
// to solve, the wildcards left are always in the corner.
const bar=(title='',right='',left=backBtn(),cls='',top='')=>`<header class="bar ${cls}">${top}<div class="side">${left}</div><h1 class="barTitle">${title}</h1><div class="side end">${right}</div></header>`
const page=(header,content,foot='',cls='',tone='')=>`<section class="page ${cls}${tone?' toned':''}" ${tone?tint(tone):''}>${header}<div class="scroll">${content}${foot?`<div class="foot">${foot}</div>`:''}</div></section>`
const paragraph=(p,cls='')=>`<p class="note ${cls}">${p}</p>`
const intro=(text,kicker='')=>`<div class="intro">${kicker?`<p class="kicker">${kicker}</p>`:''}<p>${text}</p></div>`
const segment=(id,pairs,val)=>`<div class="segment">${pairs.map(([label,code])=>btn(id+':'+code,label,val===code?'chosen':'','','aria-pressed="'+(val===code)+'"')).join('')}</div>`
const check=(action,text,v,ico='',detail='')=>btn(action,`${ico?`<span class="rowIcon">${icon(ico,20,2)}</span>`:''}<span class="rowText"><b>${text}</b>${detail?`<small>${detail}</small>`:''}</span><b class="switch"></b>`,'row toggle','','role="switch" aria-checked="'+v+'"')
const group=(html,cls='')=>`<div class="list ${cls}">${html}</div>`
const pips=(n,on,cls='')=>`<span class="pips ${cls}" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i class="${i<on?'on':''}"></i>`).join('')}</span>`
const meter=(value,total)=>`<span class="meter" aria-hidden="true"><i style="width:${Math.round(value*100/total)}%"></i></span>`

/* ---------- Today ---------- */
const countWildcards=n=>n===1?t('un comodí','un comodín'):n+t(' comodins',' comodines')
const nextOne=()=>nextIsToday(edition,new Date())?t('El següent, avui a les 8:34','El siguiente, hoy a las 8:34'):t('El següent, demà a les 8:34','El siguiente, mañana a las 8:34')
// The home screen is a pile of sheets. The level in play is in front and fills the screen;
// the puzzle of the day, the films and all the levels show their edge behind it, and dragging the pile down
// opens them (home.js): what they have to say then is their sheetMore. Once the puzzle of the day
// is over its sheet leaves until the next one arrives: Settings still leads to it.
const todayDone=()=>['won','lost'].includes(progress[today().id]?.status)
const sheetMore=(drawing,action,note)=>`<span class="sheetMore" aria-hidden="true"><span class="frontArt">${drawing}</span><span class="goOn"><span class="goLabel">${action}</span>${icon('ArrowRight',24,2.8)}</span>${note?`<span class="sheetNote">${note}</span>`:''}</span>`
function todaySheet(){
 const p=today(),day=progress[p.id]
 const tries=day?.guesses?.length||0
 const state=tries?t(', intent ',', intento ')+(tries+1)+' de 6':day?.draft||day?.events?.length?t(', a mitges',', a medias'):''
 const prize=`<span class="bonus"><span class="sr">${t('Resol-lo i guanya ','Resuélvelo y gana ')+countWildcards(dailyPrize())}</span><span aria-hidden="true">+${dailyPrize()} ${icon('Wand',18)}</span></span>`
 return btn(go('daily'),`<span class="sheetText"><small><span class="when">${name(0)}${state}</span>${prize}</small><strong>${esc(p.clue)}</strong></span>${sheetMore(art(p,'cover'),state?t('Continua','Continuar'):t('Juga','Jugar'),nextOne())}`,'peekSheet today'+(day?'':' unread'),'',tint(CORAL))
}
function cineSheet(){
 if(!cineOpen())return ''
 const next=films.find(p=>progress[p.id]?.status!=='won')
 const more=sheetMore(next?art(next,'cover'):`<b class="allDone">${t('Les tens totes!',pack.allDone)}</b>`,t('Entra','Entrar'),`${filmsWon()} de ${films.length} ${t('pel·lícules',pack.many)}`)
 return btn(go('cine'),`<span class="sheetText"><small>${cineUntil()}</small><strong>${t('Cinema',pack.name)}</strong></span>${more}`,'peekSheet cineSheet','',tint(LILACS[0]))
}
// What a level says of itself in one line: here and in its list.
const levelMark=l=>!l.available?icon('LockKeyhole',21,2.5):l.solved===l.puzzles.length?icon('Check',25,4):`${l.solved} de ${l.puzzles.length}`
// All the levels, right behind the one in play. The rows are only a sample of the list.
function allSheet(){
 const j=journey(),p=j.suggested,total=j.levels.length,here=p?p.story.level-1:total-1,tones=levelTones()
 const from=Math.max(0,Math.min(here-1,total-5)),near=j.levels.slice(from,from+5).map((l,i)=>[l,tones[from+i]])
 // Beside a level that is blue as well, it takes a colour that is not in sight.
 const tone=['#86d8ff','#9cc2ff'].includes(p?toneOf(p):levelTone(here))?['#5fe3c5','#ffc078','#ffd21f','#a9e34b','#ff9fc0'].find(c=>!near.some(n=>n[1]===c))||'#5fe3c5':SKY
 const rows=`<span class="sample">${near.map(([l,c])=>`<span class="${l.available?'':'locked'}" ${tint(c)}><b>${l.number}</b><span class="levelMark">${levelMark(l)}</span></span>`).join('')}</span>`
 return btn(go('story'),`<span class="sheetText"><small>${p?t('Vas pel ','Vas por el ')+`${here+1} de ${total}`:t('Els tens tots','Los tienes todos')}</small><strong>${t('Tots els nivells','Todos los niveles')}</strong></span>${sheetMore(rows,t('Mira els ','Ver los ')+total,'')}`,'peekSheet allSheet','',tint(tone))
}
function levelSheet(){
 const j=journey(),p=j.suggested,l=p?chapter(p.story.level-1):j.levels.at(-1)
 const head=btn('level:'+(l.number-1),`<strong>${esc(l.title)}</strong><small>${l.solved} de ${l.puzzles.length}</small>${bars(l.puzzles)}`,'frontHead')
 const body=p?btn('suggest',art(p,'cover'),'frontArt',t('Juga al repte ','Jugar al reto ')+p.story.slot)+goOn('suggest',l.solved||j.totalSolved?t('Continua','Continuar'):t('Comença','Empezar'))
   :`<p class="frontArt allDone">${t('Els tens tots!','¡Los tienes todos!')}</p>`
 return `<section class="front${p&&isGolden(p)?' gold':''}" ${tint(p?toneOf(p):levelTone(l.number-1))}>${head}${body}</section>`
}
// The days in a row, always in sight. Pale until today has its puzzle.
function flame(){
 if(!play)return ''
 const {streak,played,best}=historyForPlayer()
 return best?btn(go('racha'),icon('Flame',22,2.4)+`<b>${streak}</b>`,'flame'+(played?' lit':''),t('Ratxa: ','Racha: ')+inARow(streak)):''
}
// What there is to spend, next to it.
const purse=()=>play?btn(go('wildcards'),icon('Wand',20,2.4)+`<b>${wildcards()}</b>`,'flame lit purseChip',t('Els teus comodins: ','Tus comodines: ')+wildcards()):''
const inARow=n=>n===1?t('1 dia','1 día'):n+t(' dies seguits',' días seguidos')
const goOn=(action,text)=>btn(action,`<span class="goLabel">${text}</span>${icon('ArrowRight',24,2.8)}`,'goOn')
function inbox(){
 return page(bar(name(1),flame()+purse()+ib(go('settings'),'Settings',name(6),24),'','brandBar'),`<div class="pile">${todayDone()?'':todaySheet()}${cineSheet()}${allSheet()}${levelSheet()}</div>`,'','inbox')
}

/* ---------- Cinema, for a limited time ---------- */
const cineUntil=()=>{
 const left=daysOfCine()
 if(left===1)return t('Últim dia','Último día')
 if(left<=7)return t(`En queden ${left} dies`,`Quedan ${left} días`)
 return t('Fins al ','Hasta el ')+label(new Date(pack.lastDay+'T12:00:00'),prefs.lang,{day:'numeric',month:'long'})
}
// Six rooms, one sheet each. All of them are open from the start.
function cine(){
 const sheets=rooms.map((r,i)=>{
   const won=r.films.filter(solved).length,next=r.films.find(p=>!solved(p))
   return btn('room:'+i,`<span class="sheetText"><strong>${r.title}</strong><small>${won} de ${r.films.length}</small></span>${next?art(next,'peek'):`<span class="tick" aria-hidden="true">${icon('Check',20,4)}</span>`}`,'roomSheet',`${r.title} · ${won} de ${r.films.length}`,tint(LILACS[i]))
 }).join('')
 return page(bar(t('Cinema',pack.name)),`<p class="cineHead"><span>${cineUntil()}</span><span>${filmsWon()} de ${films.length}</span></p><div class="pile rooms">${sheets}</div>`,'','cine')
}
function roomView(){
 const r=rooms[room],won=r.films.filter(solved).length
 const sheets=stack(r.films,p=>['film:'+(p.number-1),t('Pel·lícula ',pack.one+' ')+p.number])
 const foot=won<r.films.length?'':goOn(go('cine'),t('Totes les sales','Todas las salas'))
 return page(bar(r.title),`${bars(r.films)}<p class="sr">${won} de ${r.films.length}</p>${sheets}${foot&&`<div class="goBar">${foot}</div>`}`,'','roomPage')
}

/* ---------- Puzzle ---------- */
const capText=value=>value.charAt(0).toUpperCase()+value.slice(1).toLowerCase()
// An answer is right or it is not. A miss is not shown on screen: the boxes shake and empty.
// Only a screen reader is told what it was, with nothing said about its letters. Written without spaces, it borrows the answer's.
function written(e,p){
 const lengths=p.answer.trim().split(/\s+/).map(w=>letters(w).length).filter(Boolean)
 const own=e.label.trim().split(/\s+/).map(w=>letters(w).length).filter(Boolean)
 if(own.join()===lengths.join())return e.label
 const chars=e.record.evaluation.map(x=>x.char)
 return capText(lengths.map(n=>chars.splice(0,n).join('')).join(' '))
}
// Only a row that has just been added slides in. Reopening a puzzle shows the board at rest.
let justAdded=false
function board(){
 const {state:s,p}=g
 const items=s.events.map(e=>e.kind==='attempt'
   // The right answer is shown by the result, not among the misses.
   ?e.record.isWin?'':`<li class="sr">${t('No és: ','No es: ')+esc(written(e,p))}</li>`
   // A revealed letter is already in its box: only a screen reader needs to be told.
   :e.kind==='letter'?`<li class="sr">${esc(e.text)}</li>`
   :`<li class="hintNote">${icon('Bulb',22)}<span>${esc(e.text)}</span></li>`).join('')
 return `<ol class="board${justAdded?' added':''}" aria-label="${t('Intents i pistes','Intentos y pistas')}">${items}</ol>`
}
// The puzzles of a level, or the films, one after another: up for the next, down for the last one.
const sequence=()=>g.mode==='mission'?[chapter().puzzles,slot]:g.mode==='film'?[films,film]:null
// Only a swipe down shows the way back. This is the same for a keyboard or a screen reader.
function turnBack(){
 const [list,at]=sequence()||[]
 return list?.[at-1]?btn('turn:-1',g.mode==='film'?t('Pel·lícula anterior',pack.one+' anterior'):t('Repte anterior','Reto anterior'),'sr'):''
}
function puzzleBlock(){
 const {p}=g
 const drawing=btn(go('puzzleArt'),art(p,'hero'),'rebusButton',t('Amplia el jeroglífic','Amplía el jeroglífico'))
 // A film has no question: the emojis say it all.
 const clue=p.clue?`<h2 class="clue${p.clue.length>32?' long':''}">${esc(p.clue)}</h2>`:`<h2 class="sr">${t('Endevina la pel·lícula',pack.guess)}</h2>`
 return `<div class="puzzle">${clue}${drawing}</div>`
}
// The words that make up the answer stand out. The answer itself is already on screen, in
// large type, so a text that ends by repeating it loses that part.
function explanation(p){
 const answer=p.answer.toUpperCase()
 let text=p.explanation
 for(const end of [`. Todo junto, ${answer}.`,`: ${answer}.`])if(text.endsWith(end))text=text.slice(0,-end.length)+'.'
 return esc(text).replace(/[A-ZÁÉÍÓÚÜÑ]{2,}(?: (?:[AEOY] )?[A-ZÁÉÍÓÚÜÑ]{2,})*/g,words=>words===answer?words:`<mark>${words}</mark>`)
   // GA-VIO-TA stays on one line.
   .replace(/<mark>[^<]{1,5}<\/mark>(?:-<mark>[^<]{1,5}<\/mark>){1,2}/g,'<span class="whole">$&</span>')
}
function reward(action,ico,title,mini,cls=''){
 return btn(action,`<span class="rowIcon">${icon(ico,20,2)}</span><span class="rowText"><b>${esc(title)}</b><small>${mini}</small></span>${icon('ChevronRight',18,2.2)}`,'row reward '+cls)
}
// The pieces of the puzzle fly around the answer: where from left and from top, size and turn.
const SPOTS=[[[3,8,84,-16],[70,5,90,14],[42,5,56,24],[25,54,44,-28],[57,52,42,-10]],[[4,30,60,20],[72,18,84,-14],[37,40,70,10],[22,4,40,-24],[57,2,42,26]]]
// About how wide a word is in this type, so the longest one always fits on its line.
const inEms=word=>[...word].reduce((sum,c)=>sum+(/[mw]/i.test(c)?.9:/[A-ZÁÉÍÓÚÑ]/.test(c)?.68:/[iljtfrí.,]/.test(c)?.4:.56),0)
const oneByOne=text=>Intl.Segmenter?Array.from(new Intl.Segmenter().segment(text),x=>x.segment):[text]
function scatter(p,k){
 const all=[...p.scene.tokens,...(p.scene.bottomTokens||[])].filter(o=>o.content!=='□')
 const emojis=all.filter(o=>(o.kind??'emoji')==='emoji'||/\p{Extended_Pictographic}/u.test(o.kind==='drawing'?plain(o):'')),pieces=[...new Set(emojis.length?emojis.flatMap(o=>oneByOne(plain(o))):all.map(plain))]
 return `<div class="bits" aria-hidden="true">${SPOTS[k].map(([x,y,size,turn],i)=>{
   const piece=pieces[(i+k)%pieces.length],text=!emojis.length
   return `<i class="${text?'text':''}" style="left:${x}%;top:${y}%;--size:${Math.round(size/(text?Math.max(1,piece.length*.6):1))};rotate:${turn}deg;--i:${i+k*5}">${esc(piece)}</i>`
 }).join('')}</div>`
}
// The subject says what helps to find a fault: which puzzle, where it is played and with which revision.
const mailTo=what=>`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`${what} (${isNativeApp()?onPhone('iPhone','Android'):'web'}, retos ${content.revision})`)}`
// The number of a puzzle. The films have their own.
const keyOf=p=>p.story?.level===0?'C'+p.number:p.id.split('-').at(-1)
// At the first try and with no help at all.
const cleanWin=s=>s.status==='won'&&!s.wildcard&&s.guesses.length===1&&!s.extraHintUsed&&!s.revealedIndices.length
// Where the wildcards of a win come from. The plain one of the daily puzzle needs no words.
function whyGained(state){
 const names={clean:t('A la primera i sense pistes','A la primera y sin pistas'),golden:t('Repte daurat','Reto dorado'),fever:t('Febre daurada','Fiebre dorada'),streak:inARow(state.day)}
 const list=(state.gains||(state.clean?[['clean',1]]:[])).filter(([kind])=>names[kind])
 if(list.length>1)names.clean=t('A la primera','A la primera')
 return list.map(([kind,n])=>`<span>${names[kind]}${list.length>1?': '+n:''} ·</span> `).join('')
}
function result(){
 const {p,state,mode}=g
 const won=state.status==='won',n=state.guesses.length,clean=mode==='mission'&&cleanWin(state)
 const verdict=!won?t('S’han acabat els intents. Era…','Se acabaron los intentos. Era…')
   :state.wildcard?t('Resolt amb un comodí','Resuelto con comodín')
   :mode==='daily'||clean?(n===1?t('A la primera!','¡A la primera!'):t(`Encertat en ${n} intents`,`Acertado en ${n} intentos`))
   :t('Encertat!','¡Acertado!')
 let more=''
 if(state.gained)more+=reward(go('wildcards'),'Wand',t('Has guanyat ','Has ganado ')+countWildcards(state.gained),whyGained(state)+`<span>${t('En tens ','Tienes ')+wildcards()}</span>`,state.goldenWon?'golden':'')
 if(state.goldenWon==='fever')more+=reward(go('wildcards'),'Flame',t('Febre daurada','Fiebre dorada'),t(`Un comodí més per cada un dels ${FEVER} pròxims encerts`,`Un comodín más por cada uno de tus ${FEVER} próximos aciertos`),'golden')
 if(state.day){
   const next=nextCalendarPrize(state.day)
   more+=reward(go('racha'),'Flame',state.day===1?t('Primer dia de ratxa','Primer día de racha'):inARow(state.day),(next.left===1?t('Demà en guanyes ','Mañana ganas '):t(`En ${next.left} dies guanyes `,`En ${next.left} días ganas `))+countWildcards(next.wildcards))
 }
 if(mode==='mission'&&priorAward?.unlocked)more+=reward('go:unlocked','ArrowRight',journey().levels[priorAward.unlocked.number-1].title,t('Nivell desbloquejat','Nivel desbloqueado'))
 if(mode==='daily')more+=`<p class="nextOne">${nextOne()}</p>`
 const from=creditOf(p.source)
 if(from)more+=btn(go('source'),icon('Newspaper',19,2.2)+`<span>${esc(from.name)}, ${from.year}<br>${from.what}</span>`,'credit from')
 else if(p.source)more+=btn(go('source'),t('La lectura i la font','La lectura y la fuente'),'credit')
 more+=SUPPORT_EMAIL?`<a class="credit" href="${mailTo(`Reto ${keyOf(p)}: ${p.answer}`)}">${t('Alguna cosa estranya en aquest repte?','¿Algo raro en este reto?')}</a>`:''
 const long=Math.max(...p.answer.split(/\s+/).map(inEms)).toFixed(2),size=p.answer.length>30?46:p.answer.length>18?56:92
 // The question comes back with its answer, so that one can see why it was that one: how each
 // drawing is read goes under it, and one line says what the answer has to do with the question.
 const words=piecesOf(p),why=whyOf(p),how=explanation(p)
 const rare=rateLine(rateOf(keyOf(p)))
 const drawing=btn(go('puzzleArt'),words?labelled(p,words,'recap'):art(p,'recap'),'recapButton',t('Amplia el jeroglífic','Amplía el jeroglífico'))
 const reading=why&&(words||!how.includes('<mark>'))?'':`<p class="explanation${why?' minor':''}">${how}</p>`
 return `<section class="result ${won?'won':'lost'}${state.wildcard?' wild':''}" tabindex="-1">${won?scatter(p,0):''}<div class="reveal"><div class="said"><p class="verdict${mode!=='daily'&&!state.wildcard?' sr':''}">${verdict}</p>${p.clue?`<p class="asked">${esc(p.clue)}</p>`:''}${drawing}<p class="answer" style="--long:${long};--most:${size}">${esc(p.answer)}</p>${rare?`<p class="rare">${rare}</p>`:''}</div><div class="why">${why?`<p class="because">${esc(why)}</p>`:''}${reading}${canInvite()?btn(go('invite'),icon('Share',21,2.5)+`<span>${t('Repta algú','Retar a alguien')}</span>`,'inviteBtn'):''}${more}</div></div>${won?scatter(p,1):''}</section>`
}
// What the other person gets: the question, the drawing and the empty boxes. Never the answer,
// nor the letters this player has uncovered.
function inviteCard(){
 const {p}=g,given=givenIn(p)
 let i=0
 const lengths=p.answer.trim().split(/\s+/).map(w=>letters(w)).filter(Boolean)
 const boxes=lengths.map(word=>`<span class="slotWord">${[...word].map(c=>given.includes(i++)?`<span class="known given">${c}</span>`:'<span class="blank"></span>').join('')}</span>`).join('')
 return `<div class="inviteCard" ${tint(toneOf(p))}><h3${p.clue.length>32?' class="long"':''}>${esc(p.clue||t('Endevina la pel·lícula',pack.guess))}</h3>${art(p,'inviteArt')}<div class="cardSlots"><span class="slots" style="--longest:${Math.max(...lengths.map(w=>w.length))}">${boxes}</span></div><p><b>${name(1)}</b> · ${t('Gratis a l’App Store','Gratis en la App Store')}</p></div>`
}
let sending=false
async function invite(){
 const card=phone.querySelector('.inviteCard')
 if(!card||sending)return
 sending=true
 count('share_tapped',where())
 // Square corners for the picture: the phone and the chats round them on their own.
 card.classList.add('plain')
 await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
 try{
   const answer=sendInvite(card.getBoundingClientRect(),(rateOf(keyOf(g.p))<=40?rateLine(rateOf(keyOf(g.p)))+'. ':'')+t('El treus?','¿Lo sacas?')+' '+APP_STORE_URL)
   setTimeout(()=>card.classList.remove('plain'),600)
   if((await answer).sent&&sheet==='invite')clearSheet()
 }catch{notify(t('Ara no es pot compartir.','Ahora no se puede compartir.'))}
 card.classList.remove('plain')
 sending=false
}
function gameHeader(){
 const {p,mode}=g
 const part=(where,what)=>`<span class="sr">${esc(where)} · </span>${what}`
 const title=g.state.golden?part(mode==='mission'?chapter().title+' · '+t('Repte ','Reto ')+(slot+1):rooms[room].title,t('Repte daurat','Reto dorado')):mode==='mission'?part(chapter().title,t('Repte ','Reto ')+(slot+1)):mode==='film'?part(rooms[room].title,t('Pel·lícula ',pack.one+' ')+p.number)
   :mode==='daily'?name(0):mode==='received'?t('Repte rebut','Reto recibido'):t('Jeroglífic','Jeroglífico')
 const progressBars=mode==='mission'?bars(chapter().puzzles,p):mode==='film'?bars(rooms[room].films,p):''
 const right=sequence()?turnBack():ib(go('help'),'CircleHelp',t('Com s’hi juga','Cómo se juega'),23)
 // Stuck, or just amused: the drawing can go to somebody else at any time.
 const ask=canInvite()&&g.state.status==='playing'&&!touring()?ib(go('invite'),'Share',t('Repta algú','Retar a alguien'),23):''
 return bar(title,ask+right,backBtn(),'gameBar',progressBars)
}
function gamePage(){
 const done=g.state.status!=='playing',tone=g.state.status==='lost'?GREY:toneOf(g.p)
 if(done)return page(gameHeader(),result(),resultNav(tone),'game done '+g.mode+(tone===GOLD?' gold':''),tone)
 return page(gameHeader(),puzzleBlock()+board()+(g.state.golden?glints():''),composer()+(sequence()?ahead(tone,'slim'):''),'game '+g.mode+(tone===GOLD?' gold':'')+(g.state.events.some(e=>e.kind==='hint')?' later':''),tone)
}
// What comes next is already in sight: the edge of its sheet, with its drawing.
function nextSheet(action,label,p,tone,under,cls=''){
 const gold=p&&isGolden(p)
 if(gold)label=t('Repte daurat','Reto dorado')
 return btn(action,`<span class="goLabel">${label}</span>${p?art(p,'peek'):icon('ArrowRight',28,2.8)}`,'nextSheet '+(gold?'gold ':'')+cls,label,tint(tone===under&&!gold?'#fff':tone))
}
// It is there from the start, solved or not: that is how one knows that the puzzles go up and
// down. Right after solving one comes the next to solve; otherwise, simply the one after it.
function ahead(under,cls=''){
 const film=g.mode==='film',[list,at]=sequence()
 const follows=g.solvedNow?null:list[at+1]
 const p=follows||(film?cineOpen()&&nextFilm():nextInLevel(chapter(),g.p,progress))
 if(p&&p!==g.p)return nextSheet(follows?'turn:1':film?'nextFilm':'nextSlot',t('Següent','Siguiente'),p,toneOf(p),under,cls)
 if(film)return nextSheet(cineOpen()?go('cine'):go('inbox'),cineOpen()?t('Totes les sales','Todas las salas'):name(1),null,'#fff',under,cls)
 const next=chapter(level+1)
 if(next?.available)return nextSheet('level:'+(level+1),next.title,null,levelTone(level+1),under,cls)
 return nextSheet(go('story'),name(3),null,'#fff',under,cls)
}
function resultNav(under){
 if(sequence())return ahead(under)
 const p=journey().suggested
 return (p?nextSheet('suggest',t('Segueix al ','Seguir en ')+chapter(p.story.level-1).title,p,toneOf(p),under):nextSheet(go('story'),name(3),null,'#fff',under))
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
function hint(kind,quiet=false,paid=false){
 const {p,state:s}=g
 if(s.golden)return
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
    count('help_used',{kind:'letter',number:s.revealedIndices.length,paid:Number(paid),...where()})
 }else{
    const used=hintsUsed(s),text=hintsOf(p)[used]
    if(!text)return
    s.extraHintUsed=true
    s.events.push({kind:'hint',text})
    count('help_used',{kind:'hint',number:used+1,paid:Number(paid),...where()})
 }
 sheet=''
 if(!quiet){
   haptic('hint');justAdded=true
   // Revealing a letter can take it out of the draft. The field stays mounted.
   // After a video the panel is gone too, and the field is a new one.
   const field=$('.answerInput')
   if(field)field.value=s.draft
   render(menuActive())
   if(field&&!quietKeyboard())resumeDraft($('.answerInput'))
 }
}
const lettersLeft=()=>Math.min(3,letters(g.p.answer).length)-g.state.revealedIndices.length
// Up to three hints, each one more helpful. The first is always free.
const hintsUsed=s=>s.extraHintUsed?Math.max(1,s.events.filter(e=>e.kind==='hint').length):0
const hintsLeft=()=>Math.max(0,hintsOf(g.p).length-hintsUsed(g.state))
const hintNeedsVideo=()=>hintsUsed(g.state)>0&&hintsLeft()>0&&offersVideo()
// The panel says what the video is for, and stays until it can be shown.
let videoWait=false,videoFor='letter'
const priceOfHelp=()=>videoFor==='author'?helpPrice('hint',hintsUsed(g.state)):helpPrice('letter',g.state.revealedIndices.length)
// A video or wildcards, more of them each time. Six videos a day; after that, only wildcards.
function helpPanel(){
 const isClue=videoFor==='author',left=isClue?hintsLeft():lettersLeft(),videos=helpsLeft(edition)
 const price=priceOfHelp(),n=wildcards(),enough=n>=price
 const pay=enough?btn('payHelp',icon('Wand',22)+`<span>${t('Fes servir ','Usar ')+countWildcards(price)}</span>`,'big '+(videos?'soft':'solid'),'',videoWait?'disabled':''):''
 const costs=enough?t('En tens ','Tienes ')+countWildcards(n)+'.':t(`Amb comodins en costa ${price} i `,`Con comodines cuesta ${price} y `)+(n?t(`en tens ${n}.`,`tienes ${n}.`):t('no te’n queden.','no te quedan.'))
 const how=!videos?t('Fes servir comodins','Usa comodines'):t('Mira un anunci en vídeo fins al final','Mira un anuncio en vídeo hasta el final')+(enough?t(' o fes servir comodins',' o usa comodines'):'')
 const what=how+(isClue?t(' i et donem una pista més clara.',' y te damos una pista más clara.'):t(' i et donem una lletra.',' y te damos una letra.'))+' '+(left===1?t('És l’última d’aquest repte.','Es la última de este reto.'):t(`En queden ${left} en aquest repte.`,`Quedan ${left} en este reto.`))
 const day=videos>2?'':videos===2?t('Avui et queden 2 vídeos.','Hoy te quedan 2 vídeos.'):videos?t('És l’últim vídeo d’avui.','Es el último vídeo de hoy.'):t(`Ja has vist els ${HELPS_A_DAY} vídeos d’avui. Demà en tindràs ${HELPS_A_DAY} més.`,`Ya has visto los ${HELPS_A_DAY} vídeos de hoy. Mañana tendrás otros ${HELPS_A_DAY}.`)
 return (videos||enough?paragraph(what):'')+(day?paragraph(day):'')
   +(videos?btn('video',icon('Play',20,2.1)+`<span>${videoWait?t('Carregant…','Cargando…'):t('Veure l’anunci','Ver el anuncio')}</span>`,'big solid','',videoWait?'disabled':''):'')
   +pay+btn('close',t('Continua pensant','Seguir pensando'),'big '+(videos||enough?'soft':'solid'))
   +paragraph(costs,'center')
   +btn(go('noAds'),t('Ajudes sense vídeos ni límit','Ayudas sin vídeos ni límite'),'textLink adFreeLink')
}
function payHelp(){
 if(videoWait||sheet!=='video')return
 const kind=videoFor
 if((kind==='author'?hintsLeft():lettersLeft())>0&&addWildcards(-priceOfHelp(),saveError))hint(kind,false,true)
}
async function helpForVideo(){
 if(videoWait)return
 const asked=g,kind=videoFor
 const wanted=()=>g===asked&&sheet==='video'
 videoWait=true;render(sheet)
 const outcome=await watchForLetter(wanted)
 videoWait=false
 if(outcome==='letter'&&wanted())countHelp(edition)
 if(!wanted())return
 if(outcome==='letter')return hint(kind)
 clearSheet()
 resumeDraft($('.answerInput'))
}
/* ---------- Wildcards ---------- */
const dailyPrize=()=>isAdFree()?2:1
// They solve levels and films at any time, never the puzzle everybody shares that day.
const takesWildcard=()=>play&&['mission','film'].includes(g.mode)
const videoSolves=()=>wildcards()<SOLVE_PRICE&&videosLeft(edition)>0&&offersVideo()
// Whoever paid gets the same three a day, without the video.
const freeSolves=()=>isAdFree()&&wildcards()<SOLVE_PRICE&&videosLeft(edition)>0
function solveFree(){
 if(sheet!=='wildcard'||!canSolve()||!freeSolves())return
 countVideo(edition);solveIt()
}
function solveIt(){
 const {p,state:s,store}=g,prev=journey()
 g.state=store[p.id]={...s,status:'won',wildcard:true,draft:'',completedAt:new Date().toISOString()}
 count('help_used',{kind:'wildcard',...where()})
 settleWin(prev)
 g.solvedNow=true
 sheet='';justAdded=true
 haptic(priorAward?.unlocked?'unlock':'win')
 render(menuActive())
 phone.querySelector('.result')?.focus({preventScroll:true})
}
const canSolve=()=>takesWildcard()&&g.state.status==='playing'&&!g.state.golden
function useWildcard(){
 if(sheet==='wildcard'&&canSolve()&&addWildcards(-SOLVE_PRICE,saveError))solveIt()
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
 const n=wildcards(),enough=n>=SOLVE_PRICE
 const what=t('Et diem la resposta i per què ho és.','Te decimos la respuesta y por qué lo es.')+(g.mode==='mission'?' '+t('Compta per obrir nivells.','Cuenta para abrir niveles.'):'')
 const later=btn('close',t('Ara no','Ahora no'),'big soft')
 if(enough)return paragraph(what)+btn('useWildcard',icon('Wand',22)+`<span>${t('Fes servir ','Usar ')+countWildcards(SOLVE_PRICE)}</span>`,'big solid')+later+paragraph(t('En tens ','Tienes ')+countWildcards(n)+'.','center')
 const short=t(`Resoldre costa ${SOLVE_PRICE} comodins i `,`Resolver cuesta ${SOLVE_PRICE} comodines y `)+(n?t('en tens ','tienes ')+n:t('no te’n queden','no te quedan'))+'. '
 const status=progress[today().id]?.status,open=status!=='won'&&status!=='lost'
 const prize=countWildcards(dailyPrize())
 const earn=open?t('Resol el repte d’avui i guanya ','Resuelve el reto de Hoy y gana ')+prize+'.'
   :t('Amb el pròxim repte del dia en pots guanyar més.','Con el próximo reto del día puedes ganar más.')
 const toDaily=solid=>open?btn(go('daily'),`<span>${t('Ves al repte d’avui','Ir al reto de Hoy')}</span>`,'big '+(solid?'solid':'soft')):''
 if(freeSolves()){
   const left=videosLeft(edition)
   return paragraph(short+t('Sense anuncis, pots resoldre fins a tres reptes al dia sense pagar-los.','Sin anuncios, puedes resolver gratis hasta tres retos al día.')+' '+what)
     +btn('solveFree',icon('Wand',22)+`<span>${t('Resol el repte','Resolver el reto')}</span>`,'big solid')+toDaily(false)+later
     +paragraph(left===1?t('És l’últim d’avui.','Es el último de hoy.'):t(`En queden ${left} avui.`,`Quedan ${left} hoy.`),'center')
 }
 if(!videoWait&&!videoSolves())return paragraph(short+earn)+toDaily(true)+later
 const left=videosLeft(edition)
 return paragraph(short+t('O mira un anunci en vídeo fins al final i el resolem.','O mira un anuncio en vídeo hasta el final y lo resolvemos.')+' '+what)
   +btn('wildcardVideo',icon('Play',20,2.1)+`<span>${videoWait?t('Carregant…','Cargando…'):t('Veure l’anunci','Ver el anuncio')}</span>`,'big solid','',videoWait?'disabled':'')
   +toDaily(false)+later
   +paragraph(left===1?t('És l’últim vídeo d’avui.','Es el último vídeo de hoy.'):t(`En queden ${left} avui.`,`Quedan ${left} vídeos hoy.`),'center')
}
function wildcardsPanel(){
 const item=(ico,text)=>`<div class="row"><span class="rowIcon">${icon(ico,20,2)}</span><span class="rowText">${text}</span></div>`
 return `<p class="purse"><b>${wildcards()}</b></p>`+paragraph(t(`Amb ${SOLVE_PRICE} resols un repte dels nivells`,`Con ${SOLVE_PRICE} resuelves un reto de Niveles`)+(cineOpen()?t(' o de Cinema',' o de '+pack.name):'')+'.'+(isNativeApp()&&!isAdFree()?' '+t('Amb menys, una lletra o una pista sense veure cap anunci.','Con menos, una letra o una pista sin ver un anuncio.'):''),'center')
   +group(item('CalendarDays',t('Cada repte d’avui que resols: ','Cada reto de Hoy que resuelves: ')+dailyPrize())+item('Check',t('A la primera i sense pistes, a Avui o als nivells: un més','A la primera y sin pistas, en Hoy o en Niveles: uno más'))+item('Flame',t('Als 3, 7, 15 i 30 dies seguits: 1, 2, 3 i 5','A los 3, 7, 15 y 30 días seguidos: 1, 2, 3 y 5'))+item('Sparkles',t('El repte daurat, que surt per sorpresa','El reto dorado, que sale por sorpresa'))+item('Infinity',t('No caduquen','No caducan')))
   +big('close',t('Entesos','Entendido'),'',true)
}
/* ---------- Days in a row ---------- */
// One page of the calendar: thirty days, in the colours of the sheets. The black ones are the
// prizes to come. Today opens by solving any puzzle, never by just being here.
function calendarPanel(){
 const broken=brokenStreak(edition),{streak:run,played}=historyForPlayer()
 const count=broken?broken.streak:run,lost=broken?.missed.length||0,now=broken||!played?count+1:count
 const from=Math.floor((now-1)/CALENDAR_DAYS)*CALENDAR_DAYS
 const cells=Array.from({length:CALENDAR_DAYS},(_,i)=>{
   const n=from+i+1,prize=calendarPrize(n),done=n<=count,missed=!done&&n<=count+lost
   const inside=missed?icon('X',20,3.4):prize&&(!done||n===now)?`${icon('Wand',18)}+${prize}`:prize?icon('Wand',18):done?icon('Check',20,4):n
   return `<li class="${[done?'done':missed?'missed':prize?'gift':'',n===now&&!missed?'now':''].join(' ')}" ${done?tint(levelTone(i)):''}>${inside}</li>`
 }).join('')
 const next=nextCalendarPrize(count),wild=countWildcards(next.wildcards)
 const says=lost===1?t('dies, i ahir no vas jugar','días, y ayer no jugaste'):lost?t('dies, i en fa dos que no jugues','días, y llevas dos sin jugar'):count===1?t('dia seguit','día seguido'):t('dies seguits','días seguidos')
 const enough=wildcards()>=lost,prize=played&&calendarPrize(count)
 const goal=broken&&!enough?t(`Salvar-la costa ${countWildcards(lost)}. Guanya’n avui i encara hi seràs a temps.`,`Salvarla cuesta ${countWildcards(lost)}. Gana ${lost-wildcards()===1?'uno':'dos'} hoy y aún estarás a tiempo.`)
   :broken?t(`Salva la ratxa i segueix cap al premi del dia ${next.day}.`,`Salva la racha y sigue hacia ${next.wildcards===1?'el comodín':`los ${wild}`} del día ${next.day}.`)
   :prize?t('Has guanyat ','Has ganado ')+countWildcards(prize)+'. '+t('El pròxim premi, el dia ','El próximo premio, el día ')+next.day+'.'
   :!played&&next.left===1?t('Encerta un repte avui i guanyes ','Acierta un reto hoy y ganas ')+wild+'.'
   :!played?t('Encerta un repte avui. El pròxim premi, el dia ','Acierta un reto hoy. El próximo premio, el día ')+next.day+'.'
   :next.left===1?t('Demà guanyes ','Mañana ganas ')+wild+'.'
   :t(`Et falten ${next.left} dies per guanyar `,`Te faltan ${next.left} días para ganar `)+wild+'.'
 const save=broken&&enough
 return `<div class="runTop"><b>${count}</b><strong>${says}</strong><p>${goal}</p></div><ol class="calendar" aria-label="${t('Ratxa: ','Racha: ')+inARow(count)}">${cells}</ol>`
   +(save?btn('saveStreak',icon('Wand',22)+`<span>${t('Salva-la amb ','Salvarla con ')+(lost===1?t('1 comodí','1 comodín'):countWildcards(lost))}</span>`,'big solid')+btn('close',played?t('Ara no','Ahora no'):t('Comença de zero','Empezar de cero'),'big soft'):playNow())
}
const playNow=()=>view==='inbox'?btn(todayDone()?'suggest':go('daily'),`<span>${historyForPlayer().played?t('Continua jugant','Seguir jugando'):t('Juga','Jugar')}</span>`,'big solid'):btn('close',t('Continua jugant','Seguir jugando'),'big solid')
// The day that has a prize opens by itself, once the answer has been seen.
function openDay(){
 const won=g
 setTimeout(()=>{if(g===won&&!sheet&&!indexOpen&&games.includes(view)&&!touring()&&!document.hidden)showPanel('racha')},calm.matches?400:2200)
}
function rescue(){
 const days=brokenStreak(edition)?.missed.length,done=days&&saveStreak(edition,saveError)
 if(!done)return
 count('streak_saved',{days})
 haptic('win')
 render(sheet)
 notify(t('Ratxa salvada.','Racha salvada.')+(done.prize?t(' I guanyes ',' Y ganas ')+countWildcards(done.prize)+'.':''))
}
// Once a day, over the home screen, and never on the first one.
function greet(){
 if(!play||view!=='inbox'||sheet||indexOpen||touring()||tourWaits||drag||document.hidden||!calendarDue(edition))return
 calendarSeen(edition)
 showPanel('racha')
}

/* ---------- The golden puzzle ---------- */
// By chance, the next puzzle is golden: its sheet is already shining under the answer. Inside
// there is one go, no helps and a prize nobody knows until it is won.
const untouched=p=>{const s=progress[p.id];return !s||s.status==='playing'&&!s.golden&&!s.guesses.length&&!s.extraHintUsed&&!s.revealedIndices.length}
const isGolden=p=>!!progress[p.id]?.golden
function placeGolden(){
 goldenAfterWin()
 if(!golden().waiting)return
 const p=g.mode==='film'?cineOpen()&&nextFilm():g.mode==='mission'?nextInLevel(chapter(),g.p,progress):journey().suggested
 // The last one of a level opens the next level, not a puzzle, and one already begun has no
 // first go left. The next win will find another.
 if(!p||!untouched(p))return
 // What is inside is decided now: leaving and coming back does not change it.
 progress[p.id]={...(progress[p.id]||empty(p)),golden:drawPrize()}
 keepGolden({waiting:false})
 count('golden',{step:'came'})
}
const glints=()=>`<span class="glints" aria-hidden="true">${icon('Sparkles',30,2.2).repeat(6)}</span>`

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
 if(outcome==='owned'){
   if(kind==='buy')count('adfree_bought')
   return adsGone()
 }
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
function edge(scroll){
 const page=scroll?.closest('.page')
 if(page)page.classList.toggle('scrolled',scroll.scrollTop>4)
}
// Pulled past its end, the list shows what is behind it: the colour of its last sheet goes on.
const LAST='.levelTile:last-child,.challenge:last-child,.roomSheet:last-child'
function endless(scroll){
 if(!scroll||scroll.closest('.ghost')||scroll.closest('.page')?.querySelector('.moving'))return
 const last=[...scroll.querySelectorAll(LAST)].at(-1),a=last?.getBoundingClientRect(),b=scroll.getBoundingClientRect()
 const whole=last&&scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<600&&a.width>=b.width-2&&Math.abs(a.bottom-b.top+scroll.scrollTop-scroll.scrollHeight)<2
 scroll.style.background=whole?`linear-gradient(transparent 50%,${getComputedStyle(last).backgroundColor} 50%)`:''
}
function shake(){
 const f=$('.composer')
 f?.classList.remove('shake');void f?.offsetWidth;f?.classList.add('shake')
}
// Level 1, the daily puzzle and the first puzzles anybody solves never lead to a full-screen ad.
const winsSoFar=()=>Object.values(progress).filter(saved=>saved?.status==='won').length
const pausesHere=()=>(g.mode==='film'||g.mode==='mission'&&level>0)&&winsSoFar()>QUIET_WINS
// A word in the App Store, asked for with the phone's own window and only right after solving
// something without a wildcard. Apple decides whether it comes up, three times a year at most.
const REVIEW_REST=120*864e5
function maybeReview(){
 if(!isNativeApp()||isAndroid()||g.state.wildcard||Date.now()-(prefs.reviewed||0)<REVIEW_REST)return
 if(winsSoFar()<8&&!(g.mode==='daily'&&historyForPlayer().streak>1))return
 const won=g
 setTimeout(()=>{
   if(g!==won||!games.includes(view)||g.state.status!=='won'||sheet||indexOpen||touring()||document.hidden)return
   prefs.reviewed=Date.now()
   persist()
   askForReview()
 },calm.matches?300:2600)
}
// Which puzzle it was, for the anonymous counts. Never what was typed.
const where=()=>({mode:g.mode==='mission'?'level':g.mode,puzzle:g.p.id,...(g.mode==='mission'?{level:level+1}:{})})
// What a puzzle solved in a level or in Cinema opens, whoever solved it.
function settleWin(prev){
 priorAward=null
 if(g.mode==='mission'){
    priorAward=g.state.award=storyAward(prev,journey(),level+1)
    if(priorAward){priorAward.of=journey().levels.length;if(priorAward.unlocked)locked=priorAward.unlocked.number-1}
 }
 countWin()
 count('puzzle_solved',{...where(),how:g.state.wildcard?'wildcard':'typed',tries:g.state.guesses.length})
}
// In a long sentence a miss may be one slip: what was written stays, to be corrected.
const keepsMiss=p=>letters(p.answer).length>15
// Every box is full. The answer that just failed, still written there, is not worth checking again:
// the helps stay in sight until a letter changes.
function canCheck(){
 const guess=combined()
 return guess.length===letters(g.p.answer).length&&!(keepsMiss(g.p)&&g.state.guesses.some(old=>old.letters===guess))
}
function submit(quiet=false){
 if(g.state.status!=='playing')return
 const {state:s,p,mode,store}=g
 const guess=combined()
 if(guess.length!==letters(p.answer).length){
   if(!quiet){haptic('error');notify(t('Encara falten lletres.','Todavía faltan letras.'));shake()}
   return
 }
 const prev=journey()
 const record=buildGuessRecord(guess,p)
 // What has been tried is not on screen: trying it again must not cost another go.
 if(!record.isWin&&s.guesses.some(old=>old.letters===record.letters)){
   if(!quiet){
     // The boxes empty as after any other miss, ready for the next idea.
     const editor=$('.answerInput')
     if(!keepsMiss(p)){
       if(editor)editor.value=''
       s.draft=''
     }
     render(menuActive());haptic('error');notify(t('Això ja ho has provat.','Eso ya lo has probado.'));shake()
   }
   return
 }
 const label=record.isWin?p.answer:capText(known().length?guess:s.draft.trim())
 const ev={kind:'attempt',label,record}
 if(play&&prefs.usage&&!s.guesses.length&&mode!=='received')tellFirst(keyOf(p),record.isWin)
 const next=applyGuess(p,s,guess)
 // One go at the prize. The puzzle goes on without it.
 if(s.golden){
   delete next.golden
   if(record.isWin)next.goldenWon=s.golden
   count('golden',{step:record.isWin?'won':'lost'})
 }
 next.events=[...s.events,ev];next.draft=next.status==='playing'&&keepsMiss(p)?s.draft:''
 g.state=store[p.id]=next
 currentHint=''
 priorAward=null
 if(record.isWin){settleWin(prev);g.solvedNow=true}
 const clean=cleanWin(next)
 if(play){
    const daily=p.id===today().id&&recordEdition(edition,prefs.lang,next,saveError)
    if(record.isWin){
      const gains=[],fever=golden().fever
      if(daily)gains.push(['daily',dailyPrize()])
      if(clean&&(daily||mode==='mission'))gains.push(['clean',1])
      if(next.goldenWon>0)gains.push(['golden',next.goldenWon])
      if(fever)gains.push(['fever',1])
      if(fever||next.goldenWon==='fever')keepGolden({fever:Math.max(0,fever-1)+(next.goldenWon==='fever'?FEVER:0)})
      const day=countDay(edition)
      if(day)next.day=day.streak
      if(day?.prize){gains.push(['streak',day.prize]);if(!quiet)openDay()}
      const gained=gains.reduce((sum,[,n])=>sum+n,0)
      if(gained&&addWildcards(gained,saveError))Object.assign(next,{gained,gains})
      if(['daily','mission','film'].includes(mode))placeGolden()
      if(daily&&mode==='daily'&&!quiet)offerNotices()
    }
 }else if(record.isWin&&mode!=='mission')statsDemo[next.guesses.length-1]++
 if(!quiet){
   const editor=$('.answerInput')
   if(editor)editor.value=g.state.draft
   haptic(record.isWin?(priorAward?.unlocked?'unlock':'win'):next.status==='lost'?'loss':'error')
   justAdded=true
   render(menuActive())
   if(record.isWin)maybeReview()
   if(g.state.status==='playing'){
     shake()
     // Without the movement, words have to say it.
     if(s.golden)notify(t('S’ha escapat el premi. El repte continua.','Se escapó el premio. El reto sigue.'))
     else if(calm.matches)notify(t('No és aquesta.','No es esa.'))
     setTimeout(explainHelps,700)
   }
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
const tool=(code,ico,text,label,off=false,count='')=>btn(code,`<span class="toolIcon">${icon(ico,26)}${count!==''?`<i>${count}</i>`:''}</span><small>${text}</small>`,'tool',label,off?'disabled':'')
function composer(){
 const {p,mode,state}=g
 const left=lettersLeft(),video=left>0&&offersVideo()&&!touring()
 const clues=hintsLeft(),clueVideo=hintNeedsVideo()
 // One tap each, with no panel in between.
 const tools=tool('hint:author','Bulb',t('Pista','Pista'),t(`Pista escrita, en queden ${clues}`,`Pista escrita, quedan ${clues}`)+(clueVideo?t('. Amb un anunci','. Con un anuncio'):''),!clues,clueVideo?icon('Play',9,3):clues||'')
   +tool('hint:letter','LetterTile',t('Lletra','Letra'),t(`Lletra: descobreix-ne una, en queden ${left}`,`Letra: descubre una, quedan ${left}`)+(video?t('. Amb un anunci','. Con un anuncio'):''),!left,video?icon('Play',9,3):left||'')
 const cards=wildcards()
 const right=['mission','film'].includes(mode)?tool(go('wildcard'),'Wand',t('Resol','Resolver'),t(`Resol per ${SOLVE_PRICE} comodins`,`Resolver por ${SOLVE_PRICE} comodines`)+'. '+(cards?t(`En tens ${cards}`,`Tienes ${cards}`):t('No te’n queden','No te quedan')),false,videoSolves()?icon('Play',9,3):cards)
   :`<span class="attempts"><span class="sr">${t('Intent ','Intento ')+(state.guesses.length+1)} ${t('de','de')} 6</span><b aria-hidden="true">${state.guesses.length+1}/6</b><small aria-hidden="true">${t('Intent','Intento')}</small></span>`
 const slots=`<div class="draftPreview" aria-hidden="true">${answerSlots()}</div>`
 const label=t('Resposta','Respuesta')+' · '+words(p)+givenLabel(p)
 const input=`<input id="puzzleAnswer" class="answerInput" lang="${p.lang==='ca'?'ca':'es'}" type="text" inputmode="text" enterkeyhint="send" aria-label="${label}" value="${esc(state.draft)}" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="sentences">`
 const send=`<button type="submit" class="send${canCheck()?' ready':''}">${t('Comprova','Comprobar')}</button>`
 const rule=state.golden&&`<p class="goldRule"><b>${t('Un sol intent','Un solo intento')}</b><span>${t('Premi sorpresa','Premio sorpresa')}</span></p>`+btn('dropGold',t('Prefereixo ajudes','Prefiero ayudas'),'dropGold')
 return `<form class="composer"><div class="field">${slots}${input}</div><div class="shortcuts${rule?' golden':''}">${rule||tools+right}${send}</div></form>`
}
// A box with a letter has been touched: the next letter typed takes its place, and deleting
// only empties that box. The cursor waits right behind it. A real selection would bring up the
// handles and the menu of the phone.
let swap=null
function swapLetter(typed){
 const {at,end,text}=swap,extra=typed.length-text.length
 swap=null
 if(extra<1||!typed.startsWith(text.slice(0,end))||!typed.endsWith(text.slice(end)))return null
 const letter=typed.slice(end,end+extra)
 return letters(letter).length===1?text.slice(0,at)+letter+text.slice(end):text
}
function editMessage(input){
 const swapped=swap&&swapLetter(input.value.normalize('NFC'))
 // From there one goes on writing at the end.
 if(swapped!=null){input.value=swapped;input.setSelectionRange(swapped.length,swapped.length)}
 const {p,state:s}=g
 const len=letters(p.answer).length, fixed=known().length
 const typed=input.value.normalize('NFC')
 const atEnd=input.selectionStart===input.value.length&&typed.length>s.draft.length
 const whole=onlyMissing(typed),text=atEnd?withoutGiven(p,whole,s.revealedIndices):whole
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
 $('.composer .send')?.classList.toggle('ready',canCheck())
 persist(true)
 paintStudio()
}
let lastSelection=''
function paintAnswerSelection(input){
 if(swap&&(!input.isConnected||swap.text!==g.state.draft))swap=null
 if(swap&&input.value===swap.text&&(input.selectionStart!==swap.end||input.selectionEnd!==swap.end)){
   // The phone puts its own cursor a moment after the tap. Later on, it is the player who moves it.
   if(performance.now()<swap.until)input.setSelectionRange(swap.end,swap.end)
   else swap=null
 }
 const taken=swap&&input.value===swap.text?letters(swap.text.slice(0,swap.at)).length:-1
 const start=letters(input.value.slice(0,input.selectionStart)).length
 const end=letters(input.value.slice(0,input.selectionEnd)).length
 const cells=[...input.parentNode.querySelectorAll('.slotWord > span:not(.known)')]
 const key=start+':'+end+':'+cells.length+':'+taken+':'+(document.activeElement===input)
 if(key===lastSelection&&cells[0]?.isConnected&&cells[0].dataset.painted)return
 lastSelection=key
 const set=(cell,name,on)=>{if(cell.classList.contains(name)!==on)cell.classList.toggle(name,on)}
 for(const [i,cell] of cells.entries()){
   if(!cell.dataset.painted)cell.dataset.painted='1'
   set(cell,'selectedCell',start<=i&&i<end||i===taken)
   set(cell,'activeCell',taken<0&&start===end&&i===start)
 }
}
function positionAnswerCursor(input,x,y){
 swap=null
 const cells=[...input.parentNode.querySelectorAll('.slotWord > span')]
 const index=cells.findIndex(cell=>{
   const rect=cell.getBoundingClientRect()
   return x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom
 })
 if(index===-1)return
 const cell=cells[index],rect=cell.getBoundingClientRect()
 if(cell.classList.contains('got')){
   const nth=cells.slice(0,index).filter(c=>!c.classList.contains('known')).length
   let at=0,seen=0
   for(const char of input.value){
     const now=seen+letters(char).length
     if(now>nth){
       const end=at+char.length
       swap={at,end,text:input.value,until:performance.now()+400}
       input.setSelectionRange(end,end)
       return paintAnswerSelection(input)
     }
     seen=now;at+=char.length
   }
 }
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

/* ---------- The guide ---------- */
// Whoever plays for the first time gets a word only when it is of use: how to open a puzzle and
// read it, what the helps do if they get stuck, and what is behind once they are back home.
// The whole tour is in the rules, for anybody who wants it.
const quietKeyboard=()=>touring()&&!helping
const tourWords=()=>({skip:t('Salta','Saltar'),next:t('Següent','Siguiente'),done:t('Entesos','Entendido')})
const everPlayed=()=>Object.values(progress).some(s=>s?.status==='won'||s?.guesses?.length)
const toursSeen=()=>tourKept().seen??(everPlayed()?2:0)
let tourWaits=false,helping=false,stuckFor=0
const startStep=()=>({at:'.front .goOn',tap:true,leaves:true,wait:1300})
function guideNewcomer(){
 if(tourWaits||__SEPARATE_ARCHIVE__||view!=='inbox'||sheet||touring())return
 const seen=toursSeen()
 if(seen>1)return
 if(journey().totalSolved||filmsWon()){
   openSheet(0,{still:true})
   const behind=[t('tots els nivells','todos los niveles'),...cineOpen()?[t('els reptes de temps limitat','los retos de tiempo limitado')]:[],...todayDone()?[]:[t('el repte d’avui','el reto de Hoy')]]
   const drag=dragStep(t('<b>Arrossega cap avall.</b> Al darrere hi ha ','<b>Arrastra hacia abajo.</b> Detrás están ')+behind.join(', ').replace(/, ([^,]*)$/,t(' i $1',' y $1'))+'.')
   keepTour({seen:2})
   return startTour(phone,drag.map(step=>({...step,wait:700})),tourWords())
 }
 if(seen)return
 startTour(phone,[
   {...startStep(),say:t('Toca aquí per obrir el teu <b>primer jeroglífic</b>.','Toca aquí para abrir tu <b>primer jeroglífico</b>.')},
   {at:'.rebus.hero',wait:500,then:()=>{resumeDraft($('.answerInput'));waitStuck()},say:t('<b>Mira els emojis</b>, ajunta les idees i escriu la resposta.','<b>Mira los emojis</b>, junta las ideas y escribe la respuesta.')},
 ],tourWords(),skipped=>keepTour(skipped?{seen:2}:{seen:1,helps:false}))
}
// Twenty seconds with nothing written, or a miss, and the helps introduce themselves. Once.
function waitStuck(){
 clearTimeout(stuckFor)
 stuckFor=setTimeout(()=>{if(g?.state.draft)return waitStuck();explainHelps()},20000)
}
function explainHelps(){
 if(tourKept().helps!==false)return
 if(view!=='mission'||sheet||touring()||g.state.status!=='playing')return
 keepTour({helps:true})
 if(g.state.extraHintUsed||g.state.revealedIndices.length)return
 helping=true
 startTour(phone,[{at:'.shortcuts',clear:'.composer',until:()=>!games.includes(view)||g.state.status!=='playing',say:t('T’encalles? <b>Pista</b> t’ajuda, <b>Lletra</b> destapa una casella i <b>Resol</b> et dona la resposta amb un comodí.','¿Te atascas? <b>Pista</b> te ayuda, <b>Letra</b> destapa una casilla y <b>Resolver</b> te da la respuesta con un comodín.')}],tourWords(),()=>{helping=false})
}
// With no finger there is nothing to drag, and side by side there is nothing behind.
const dragStep=say=>isPile()&&(navigator.maxTouchPoints||'ontouchstart' in window)?[{at:'.front',edge:true,drag:true,until:frontIsDown,say}]:[]
// The whole tour. Nothing is spent.
function repeatTour(){
 const n=wildcards(),prize=countWildcards(dailyPrize())
 resetPile()
 tourWaits=true
 navigate('inbox','replace','pop')
 const puzzle=!journey().suggested?[]:[
   {...startStep(),say:t('Aquest és <b>el teu nivell</b>. Toca aquí per obrir un repte.','Este es <b>tu nivel</b>. Toca aquí para abrir un reto.')},
   {at:'.rebus.hero',wait:500,say:t('Això és el jeroglífic. <b>Digues el que veus i ajunta-ho.</b>','Esto es el jeroglífico. <b>Di lo que ves y júntalo.</b>')},
   {at:'[data-do="hint:author"]',say:t('<b>Pista</b> et dona una ajuda escrita. N’hi ha tres per repte.','<b>Pista</b> te da una ayuda escrita. Hay tres por reto.')},
   {at:'[data-do="hint:letter"]',say:t('<b>Lletra</b> destapa una casella.','<b>Letra</b> destapa una casilla.')},
   {at:'[data-do="go:wildcard"]',say:t('<b>Resol</b> gasta un comodí i et dona la resposta.','<b>Resolver</b> gasta un comodín y te da la respuesta.')+(n>1?t(` En tens ${n}.`,` Tienes ${n}.`):'')},
   {at:'.field',say:t('Escriu aquí la resposta i toca <b>Comprova</b>. Només val sencera.','Escribe aquí la respuesta y toca <b>Comprobar</b>. Solo vale entera.')},
   {at:'.nextSheet.slim',say:t('<b>Llisca cap amunt</b> per passar al següent i cap avall per tornar a l’anterior.','<b>Desliza hacia arriba</b> para pasar al siguiente y hacia abajo para volver al anterior.')},
   {at:'.bar [data-do="back"]',tap:true,leaves:true,say:t('Amb aquesta fletxa <b>tornes a la portada</b>. Toca-la.','Con esta flecha <b>vuelves a la portada</b>. Tócala.')},
 ]
 startTour(phone,[...puzzle,
   {at:'.allSheet',edge:true,wait:700,say:t('<b>Tots els nivells.</b> Cada vuit encerts se n’obre un altre.','<b>Todos los niveles.</b> Cada ocho aciertos se abre otro.')},
   ...cineOpen()?[{at:'.cineSheet',edge:true,say:t('<b>Reptes de temps limitat.</b> La temàtica va canviant. Ara toca cinema.','<b>Retos de tiempo limitado.</b> La temática va cambiando. Ahora toca cine.')}]:[],
   ...todayDone()?[]:[{at:'.today',edge:true,say:t('<b>Avui.</b> Un repte nou cada dia a les 8:34. Si el resols, guanyes ','<b>Hoy.</b> Un reto nuevo cada día a las 8:34. Si lo resuelves, ganas ')+prize+'.'}],
   ...dragStep(t('<b>Arrossega cap avall</b> i veuràs per dins els fulls del darrere.','<b>Arrastra hacia abajo</b> y verás por dentro las hojas de detrás.')),
 ],tourWords(),()=>{tourWaits=false;keepTour({seen:2})})
}

/* ---------- Story ---------- */
// Every level is a sheet of the pile. The one in play is open, with its next puzzle.
function story(){
 const j=journey()
 if(play){
   const next=j.suggested,tones=levelTones()
   const sheets=j.levels.map((l,i)=>{
     const size=l.puzzles.length,done=l.available&&l.solved===size,current=next?.story.level===l.number
     const caption=l.available?t(`${l.solved} de ${size} resolts`,`${l.solved} de ${size} resueltos`)
       :t(`S’obre amb ${l.threshold} encerts`,`Se abre con ${l.threshold} aciertos`)
     const inside=current?`<span class="openHead"><strong>${esc(l.title)}</strong><small>${l.solved} de ${size}</small></span>${bars(l.puzzles)}${art(next,'cover')}`
       :`<b>${l.number}</b><span class="levelMark" aria-hidden="true">${levelMark(l)}</span>`
     return btn('level:'+i,inside,'levelTile'+(!l.available?' locked':done?' done':current?' current':''),l.title+' · '+caption,tint(tones[i]))
   }).join('')
   return page(bar(name(3)),`<p class="sr">${t(`${j.totalSolved} de ${j.totalPuzzles} reptes resolts`,`${j.totalSolved} de ${j.totalPuzzles} retos resueltos`)}</p><div class="levelList">${sheets}</div>`,'','story')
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
// The puzzles of a level or a room, one sheet each. Full colour means solved and nothing else:
// a solved one shrinks and says its answer after a tick. The others are tall and pale.
function stack(list,name){
 const now=list.find(p=>!solved(p))
 return `<div class="stack">${list.map((p,i)=>{
   const saved=progress[p.id],done=solved(p),[action,label]=name(p,i)
   const started=saved?.draft||saved?.events?.length||saved?.guesses?.length
   const state=done?solvedLabel(saved):started?t('Començat','Empezado'):''
   const head=done?`<em>${icon('Check',24,4.2)}${esc(p.answer)}${saved.wildcard?icon('Wand',17):''}</em>`:`<b aria-hidden="true">${p.story.slot}</b>`
   return btn(action,`${head}<span class="challengeDrawing" aria-hidden="true">${art(p,'storyIcon')}</span>`,
     'challenge'+(done?' solved':p===now?' now':''),label+(done?' · '+esc(p.answer):'')+(state?' · '+state:''),tint(toneOf(p)))
 }).join('')}</div>`
}
function levelView(){
 const l=chapter(),size=l.puzzles.length,next=chapter(level+1)
 const sheets=stack(l.puzzles,(p,i)=>['slot:'+i,t('Repte ','Reto ')+(i+1)])
 const foot=l.solved<size?'':next?.available?goOn('level:'+(level+1),t('Següent nivell','Siguiente nivel')):goOn(go('story'),t('Tots els nivells','Todos los niveles'))
 return page(bar(esc(l.title)),`${bars(l.puzzles)}<p class="sr">${t(`${l.solved} de ${size} resolts`,`${l.solved} de ${size} resueltos`)}</p>${sheets}${foot&&`<div class="goBar">${foot}</div>`}`,'','levelPage')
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

/* ---------- Where it comes from ---------- */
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
  <li><b>3</b><div><h3>${t('Tot o res','Todo o nada')}</h3><p>${t('Només val la resposta sencera. Si no ho és, no et direm quines lletres van bé.','Solo vale la respuesta entera. Si no lo es, no te diremos qué letras van bien.')}</p></div></li>
  <li><b>4</b><div><h3>${t('Sis intents','Seis intentos')}</h3><p>${t('Sis intents al repte diari. Als nivells, tants com vulguis. Si t’encalles, demana una pista o fes servir comodins.','Seis intentos en el reto diario. En los niveles, tantos como quieras. Si te atascas ahí, pide una pista o usa comodines.')}</p></div></li>
 </ol>`
 return page(bar(t('Com s’hi juga','Cómo se juega')),steps+group(row('signs','ArrowLeftRight',t('Què vol dir cada signe','Qué significa cada signo'))+row(go('guide'),'Lightbulb',t('Un exemple resolt','Un ejemplo resuelto'))+(play?row('tour','Play',t('La guia del principi','La guía del principio')):'')),big('back',t('Entesos','Entendido'),'',true),'howto')
}
function settings(){
 const native=isNativeApp()
 const installRow=native?'':row(go('install'),'Smartphone',t('A la pantalla d’inici','En la pantalla de inicio'))
 // Both stores ask for the policy inside the app, not only in the store listing.
 const privacy=`<a class="row richLink" href="${PUBLIC_WEB_URL}privacidad.html" target="_blank" rel="noopener noreferrer"><span class="rowIcon">${icon('ShieldCheck',20,2)}</span><span class="rowText"><b>${t('Privadesa','Privacidad')}</b></span>${icon('ArrowUpRight',18,2.2)}</a>`
 const contact=SUPPORT_EMAIL?`<a class="row richLink" href="${mailTo('Jeroglíficos')}"><span class="rowIcon">${icon('Mail',20,2)}</span><span class="rowText"><b>${t('Escriu-nos','Escríbenos')}</b><small>${SUPPORT_EMAIL}</small></span>${icon('ArrowUpRight',18,2.2)}</a>`:''
 const seeToday=play&&todayDone()?row(go('daily'),'CalendarCheck',t('El repte d’avui','El reto de hoy'),esc(today().answer)):''
 const items=group(seeToday+row(go('wildcards'),'Wand',t('Comodins','Comodines'),t('En tens ','Tienes ')+wildcards())+row(go('stats'),'ChartNoAxesColumn',t('Estadístiques','Estadísticas'))+row(go('help'),'CircleHelp',t('Com s’hi juga','Cómo se juega'))+row(go('guide'),'Lightbulb',t('Un exemple resolt','Un ejemplo resuelto'))+installRow+contact+privacy)
   +(measuresUsage?group(check('usage',t('Dades d’ús anònimes','Datos de uso anónimos'),prefs.usage,'ChartNoAxesColumn',t('Ens diuen quins reptes costen més. Res sobre tu.','Nos dicen qué retos cuestan más. Nada sobre ti.'))):'')
 const ads=!native?'':`<h2 class="groupTitle">${t('Anuncis','Anuncios')}</h2>`+group((isAdFree()
   ?`<div class="row"><span class="rowIcon">${icon('Check',20,2)}</span><span class="rowText"><b>${t('Sense anuncis','Sin anuncios')}</b><small>${t('Per sempre. Gràcies!','Para siempre. ¡Gracias!')}</small></span></div>`
   :row(go('noAds'),'Sparkles',t('Treu els anuncis','Quitar los anuncios'),t('Un sol pagament, per sempre','Un solo pago, para siempre')))
   +(hasAdChoices()?row('adChoices','SlidersHorizontal',t('Privadesa dels anuncis','Privacidad de los anuncios')):''))
 const hour=`<label class="row choice"><span class="rowIcon">${icon('Clock',20,2)}</span><span class="rowText"><b>${t('Hora','Hora')}</b></span><select data-set="alarmTime">${NOTICE_TIMES.map(time=>`<option${time===prefs.alarmTime?' selected':''}>${time}</option>`).join('')}</select></label>`
 const alarm=play&&!native?'':`<h2 class="groupTitle">${t('Avisos','Avisos')}</h2>`+group(check('alarm',t('El repte de cada dia','El reto de cada día'),prefs.alarm,'Bell')+(play&&prefs.alarm?hour:'')+(play?check('alarmStreak',t('Ratxa a punt d’acabar','Racha a punto de acabar'),prefs.alarmStreak,'Flame',t('A les 20:30, si no has jugat','A las 20:30, si no has jugado')):''))
 // The idea arrived in a message at 8:34:30 one morning.
 const origin=`<p class="why834"><b>${t('Per què a les 8:34?','¿Por qué a las 8:34?')}</b> ${t('Un matí, a aquesta hora, un pare va enviar per WhatsApp la idea d’aquest joc.','Una mañana, a esa hora, un padre mandó por WhatsApp la idea de este juego.')}</p>`
 const colophon=`<div class="colophon"><span>${name(1)} · 8:34</span>${__SEPARATE_ARCHIVE__?'<span>Edición histórica</span>':__HISTORICAL__?'':play?`<a href="./historicos/" class="textLink">Edición histórica</a><a href="./propuesta/" class="textLink">${t('Veure el disseny','Ver el diseño')}</a>`:btn('index',t(`Les ${list.length} pantalles`,`Las ${list.length} pantallas`),'textLink')}</div>`
 return page(bar(name(6)),`<h2 class="groupTitle">${t('Aparença','Aspecto')}</h2>${group(check('contrast',t('Contrast alt','Alto contraste'),prefs.contrast,'Contrast'))}${alarm}${ads}<h2 class="groupTitle">${t('Més','Más')}</h2>${items}${origin}${colophon}`,'','settings')
}
function statistics(){
 const history=play?historyForPlayer():null
 const scores=history?.distribution||statsDemo
 const wins=scores.reduce((a,b)=>a+b,0),total=history?.total??wins+4
 const run=history?.streak??6
 const nums=[[total,t('Jugades','Jugadas')],[Math.round(wins*100/Math.max(1,total))+'%',t('Encerts','Aciertos')],[history?.best??12,t('Millor ratxa','Mejor racha')]]
 const week=history?.week??[['dj','jue',1],['dv','vie',1],['ds','sáb',1],['dg','dom',1],['dl','lun',1],['dt','mar',1],['dc','mié',2]]
 const streak=`<div class="streak"><div class="streakTop"><b class="streakCount">${run}</b><span>${run===1?t('dia seguit','día seguido'):t('dies seguits','días seguidos')}<small>${t('encertant algun repte','acertando algún reto')}</small></span></div><div class="week">${week.map(([ca,es,v])=>`<span class="${v===2?'now':v===1?'on':''}"><i>${v===2?'8:34':v===1?icon('Check',12,3.2):''}</i><small>${t(ca,es)}</small></span>`).join('')}</div></div>`
 const strip=`<div class="statsStrip">${nums.map(([n,w])=>`<span><b>${n}</b>${w}</span>`).join('')}</div>`
 const max=Math.max(1,...scores)
 const response=play?(run?t('Un altre demà?','¿Otro mañana?'):t('Encerta un repte per començar una ratxa.','Acierta un reto para empezar una racha.')):t('Sis dies seguits. Un encert més i en tindràs set.','Seis días seguidos. Un acierto más y completas la semana.')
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
 }else if(id==='locked'){
   title=esc(journey().levels[locked].title);content=lockedMessage()
 }else if(id==='install'){
   title=t('A la pantalla d’inici','En la pantalla de inicio')
   content=`<div class="installIcon">${appIcon}<small>${name(1)}</small></div>${paragraph(t('Obre el joc des de la seva icona i jugaràs a pantalla completa, també sense connexió.','Abre el juego desde su icono y jugarás a pantalla completa, también sin conexión.'),'center')}<ol class="installSteps"><li>${icon('Share',18,2.1)}<span>${t('Toca <b>Comparteix</b> al navegador','Toca <b>Compartir</b> en el navegador')}</span></li><li>${icon('SquarePlus',18,2.1)}<span>${t('Tria <b>Afegeix a la pantalla d’inici</b>','Elige <b>Añadir a pantalla de inicio</b>')}</span></li></ol>${big('close',t('Entesos','Entendido'),'',true)}`
 }else if(id==='puzzleArt'){
   title=t('Jeroglífic','Jeroglífico')
   content=`${g.p.clue?`<p class="rebusQuestion">${esc(g.p.clue)}</p>`:''}<div class="rebusCanvas">${art(g.p,'fullRebus')}</div>`
 }else if(id==='invite'){
   title=t('Repta algú','Retar a alguien')
   content=inviteCard()+btn('sendInvite',icon('Share',20,2.4)+`<span>${t('Envia','Enviar')}</span>`,'big solid')
 }else if(id==='signs'){
   title=t('Com es llegeix?','¿Cómo se lee?')
   // The same signs mean the same in every puzzle.
   content=group([['✖️',t('Es llegeix POR','Se lee POR')],['➕',t('MÁS, o la i que uneix','MÁS, o la «y» que une')],['➖','MENOS'],['🟰',t('Es llegeix ES','Se lee ES')],['🔁',t('Repetir: RE','Repetir: RE')],['🏞️',t('El riu: RÍO o RÍA','El río: RÍO o RÍA')],['🐕',t('Sovint és un CAN','A menudo es un CAN')],['TA',t('Les lletres es llegeixen tal com són','Las letras se leen tal cual')],[art({scene:{tokens:[{kind:'drawing',content:'MI'}]}},'staff'),t('Una nota musical. Compta des de baix: DO, RE, MI…','Una nota musical. Cuenta desde abajo: DO, RE, MI…')],[art({scene:{tokens:[{kind:'drawing',content:'OJO'}]}},'staff'),t('L’ull de Ra: RA','El ojo de Ra: RA')],['<s>🔗</s>',t('Ratllat: DES o SIN','Tachado: DES o SIN')],['📦 🦖',t('Si va a dins, es llegeix EN','Si va dentro, se lee EN')],[art({scene:{tokens:[{content:'🐘',crop:[0,50]},{content:'⭐'},{content:'🐘',crop:[50,100]}]}},'thumb'),t('Partit: la paraula també es parteix','Partido: la palabra también se parte')],[art({scene:{tokens:[{content:'🚗',crop:[0,60],ghost:true}]}},'thumb'),t('Mig esborrat: li falten lletres','Medio borrado: le faltan letras')],['<big>U</big>',t('Enorme: es llegeix GRAN','Enorme: se lee GRAN')]].map(([a,b])=>`<div class="row sign"><strong>${a}</strong><span class="rowText">${b}</span></div>`).join(''))
 }else if(id==='video'){
   title=videoFor==='author'?t('Una altra pista','Otra pista'):t('Descobreix una lletra','Descubre una letra')
   content=helpPanel()
 }else if(id==='wildcard'){
   title=t('Resol el repte','Resolver el reto');content=wildcardPanel()
 }else if(id==='wildcards'){
   title=t('Els teus comodins','Tus comodines');content=wildcardsPanel()
 }else if(id==='racha'){
   title=t('La teva ratxa','Tu racha');content=calendarPanel()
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
   content=paragraph(t('Un sol pagament i no en veuràs cap més. Les pistes i les lletres surten sense vídeo, no hi ha pauses entre reptes i cada repte d’avui et dona un comodí més.','Un solo pago y no verás ninguno más. Las pistas y las letras salen sin vídeo, no hay pausas entre retos y cada reto de Hoy te da un comodín más.'))
     +(price||shopping?'':paragraph(t('Ara no es pot connectar amb ','Ahora no se puede conectar con ')+onPhone(t('l’App Store.','la App Store.'),'Google Play.')))
     +btn(price?'buyAdFree':'noAdsPrice',`<span>${label}</span>`,'big solid','',shopping?'disabled':'')
     +btn('restoreAdFree',t('Ja l’havia comprat: restaura-la','Ya lo compré: restaurar'),'big soft','',shopping?'disabled':'')
 }else return ''
 return `<div class="veil"><button type="button" class="underlay" aria-label="${t('Tanca','Cerrar')}" data-do="close" tabindex="-1"></button><section class="sheet ${id}" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" tabindex="-1"><header><h2 id="sheetTitle">${title}</h2>${action}</header>${content}</section></div>`
}

const views={inbox,cine,room:roomView,story,level:levelView,page:pagePrize,album,newspaper,article,print:printPage,source,stats:statistics,settings,help,guide}
let lastStudio=''
function paintStudio(){
 if(flat)return
 const active=list.find(x=>x.id===menuActive())||list.find(x=>x.id===view)||list[0]
 if(lastStudio===active.id+prefs.lang)return
 lastStudio=active.id+prefs.lang
 const chapterNo=active.chapter
 studio.innerHTML=`<div class="studioMain">
  ${btn('sample:inbox',`${appIcon}<span><b>Jeroglífics</b><small>8:34 · el juego</small></span>`,'studioBrand')}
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
 // Measure every drawing before resizing any. A list can hold dozens, and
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
 // A tablet has room for larger boxes.
 const wide=phone.clientWidth>=680
 const budget=phone.clientHeight<300?30:screen<460?40:wide?Math.min(180,screen*.17):Math.max(84,Math.min(100,screen*.108))
 let size=0
 for(let c=wide?68:46;c>=22&&!size;c--){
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
// A puzzle opens with everything already where it will be once the keyboard is up, and both
// come up together. For that its height has to be known: it is the one it had the last time.
let typing=false,awaited=false,noKeyboard=0,without=false
function usualKeyboard(){
 const known=prefs.keyboard?.[window.innerWidth]
 if(without||known)return without?0:known
 // The first time ever, what an iPhone usually has. An error here is put right once.
 if(isAndroid()||window.innerWidth>=500)return 0
 return window.innerHeight/window.innerWidth<1.9?216:window.innerWidth>=414?301:291
}
function awaitKeyboard(before){
 clearTimeout(noKeyboard);awaited=false
 const input=$('.answerInput')
 if(!typing||!isNativeApp()||shot||!input||input===before||sheet||indexOpen||quietKeyboard()||keyboardInset>90)return
 const height=usualKeyboard()
 if(!height)return
 keyboardInset=height;awaited=true
 // With a keyboard of its own, an iPad shows none on the screen.
 noKeyboard=setTimeout(()=>{
   if(!awaited)return
   awaited=false;without=true
   window.dispatchEvent(Object.assign(new Event('nativeKeyboard'),{height:0,duration:250}))
 },1500)
}
// Until the keyboard has covered it, the page goes on down to the edge of the screen, and the
// one that is leaving keeps its size.
let reaching=0
function reachDown(page,old,full){
 const covered=full-phone.clientHeight
 if(!awaited||covered<=0)return 0
 Object.assign(page.style,{flex:'none',boxSizing:'border-box',height:full+'px',paddingBottom:covered+'px'})
 if(old){
   Object.assign(old.style,{bottom:'auto',height:full+'px',containerType:'size'})
   old.style.setProperty('--bottom','var(--safe-bottom)')
 }
 // What the keyboard has not covered yet goes on in the colour of the strip above it.
 const strip=page.querySelector('.nextSheet.slim')
 if(strip)page.style.background=`linear-gradient(${getComputedStyle(strip).backgroundColor} 0 0) bottom/100% ${covered}px no-repeat var(--bg)`
 document.body.classList.add('reaching')
 clearTimeout(reaching)
 reaching=setTimeout(()=>{
   document.body.classList.remove('reaching')
   Object.assign(page.style,{flex:'',boxSizing:'',height:'',paddingBottom:'',background:''})
 },620)
 return covered
}
function syncViewport(){
 if(!flat||shot)return
 const root=document.documentElement,vv=window.visualViewport
 const editing=awaited||phone.querySelector('input:focus,textarea:focus,[contenteditable="true"]:focus')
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
// Another size of screen, or the letters have just arrived: what was measured no longer counts.
const refit=()=>{fit();if(!drag?.on)layPile(phone.querySelector('.page:not(.ghost)'))}
// The iPhone says how much its bars take up a moment after the app has opened. The screen keeps
// its size and only the room for the pile changes, so it is the pile that has to be watched.
let pileRoom=0
const pileWatch=new ResizeObserver(([{target}])=>{
 if(!target.isConnected||target.clientHeight===pileRoom)return
 pileRoom=target.clientHeight
 refit()
})
function watchPile(){
 pileWatch.disconnect()
 const pile=phone.querySelector('.inbox:not(.ghost) .pile')
 if(!pile)return
 pileRoom=pile.clientHeight
 pileWatch.observe(pile)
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
 if(size!==lastFit){lastFit=size;refit()}
 if(keyboardOpened&&board?.querySelector('.answerInput:focus'))board.scrollTop=board.scrollHeight
}
// The question, the drawing and the boxes ride up and down with the keyboard, on the curve
// iOS uses for it. Nothing jumps to its new place.
let arrived=0
window.addEventListener('nativeKeyboard',e=>{
 if(e.height>90){
   without=false
   prefs.keyboard={...prefs.keyboard,[window.innerWidth]:e.height}
 }
 if(awaited){
   // The last one may still be saying goodbye.
   if(e.height<=90)return
   awaited=false;clearTimeout(noKeyboard)
   // Everything is in its place already. If it is not, it waits for the page to arrive.
   if(e.height!==keyboardInset)setTimeout(()=>{
     if($('.answerInput:focus'))window.dispatchEvent(Object.assign(new Event('nativeKeyboard'),{height:e.height,duration:200}))
   },SHEET_TIME)
   return
 }
 const page=phone.querySelector('.page:not(.ghost)'),foot=page?.querySelector('.composer')?.closest('.foot')
 if(foot)settle()
 const was=foot&&placesOf(page)
 keyboardInset=e.height
 resize()
 if(!foot||!e.duration||calm.matches)return
 const steps=backTo(page,was)
 if(!steps.length)return
 // On its way it is outside the page, which would cut it off. A page that scrolls keeps
 // its edges: without them it would jump back to the top.
 const board=foot.closest('.scroll')
 document.body.classList.toggle('keyboardMoving',!board||board.scrollHeight<=board.clientHeight+1)
 clearTimeout(arrived)
 arrived=setTimeout(()=>document.body.classList.remove('keyboardMoving'),e.duration)
 for(const {el,to,origin} of steps)el.animate([{transform:to,transformOrigin:origin},{transform:'none',transformOrigin:origin}],{duration:e.duration,easing:'cubic-bezier(.38,.7,.125,1)'})
})
function scheduleResize(){
 if(!resizeFrame)resizeFrame=requestAnimationFrame(resize)
}
// Screens slide like pages of one app. The outgoing page stays on top or
// underneath as a lifeless copy until the new one has settled.
let motion=play?'first':'',shownSheet=''
// The sheet under the finger, the one a screen goes back into, and whether the home screen
// has shown the puzzle of the day, so that its sheet can be seen leaving.
let touched=null,closing='',todayShown=false
function leave(node,scroller,top,cls,time){
 node.querySelectorAll('.answerInput').forEach(n=>n.remove())
 node.inert=true;node.setAttribute('aria-hidden','true')
 node.classList.remove('in-push','in-pop','in-swap','in-rise','in-sink','in-fade','stagger','fresh','still')
 node.classList.add('ghost',cls)
 phone.append(node)
 const el=node.querySelector(scroller)
 if(el){el.scrollTop=top;el.style.background=''}
 setTimeout(()=>node.remove(),time)
 return ()=>node.remove()
}
function animateScreen(old,oldTop,veil,veilTop,move,was,extra){
 const page=phone.querySelector('.page')
 if(view==='inbox'&&move==='first')comeUp(phone,page,isNativeApp()?`<svg viewBox="0 0 1024 1024" aria-hidden="true">${boxes}</svg>`:'')
 // Until it has been dragged once, the pile moves a little on its own to show that it can.
 if(play&&view==='inbox'&&move==='first'&&!prefs.dragged&&(prefs.shown||0)<3&&toursSeen()>1){
   prefs.shown=(prefs.shown||0)+1
   setTimeout(()=>{if(!sheet&&!drag)hintPile()},1900)
 }
 if(move==='open'||move==='close'){
   const opening=move==='open',target=opening?touched:closing&&page.querySelector(closing)
   if(old&&target){
     if(!opening)bring(target)
     // moveSheet takes it away as soon as it ends. The time is only for when it cannot.
     const gone=leave(old,'.scroll',oldTop,'out-sheet',2000)
     return moveSheet({phone,list:opening?old:page,detail:opening?page:old,sheet:target,opening,gone,was,extra})
   }
   move=opening?'push':'pop'
 }
 if(move){
   const lively=move!=='pop'&&move!=='fade'
   page.classList.add('in-'+move);page.classList.toggle('stagger',lively)
   setTimeout(()=>page.classList.remove('in-'+move,'stagger'),900)
 }
 if(old)leave(old,'.scroll',oldTop,'out-'+move,360)
 if(play&&view==='inbox'){
   if(todayShown&&todayDone()&&move)sendAway(page,todaySheet())
   todayShown=!todayDone()
 }
 if(veil)leave(veil,'.sheet',veilTop,'leaving',240)
}
// A sheet only opens or closes in plain sight.
function bring(el){
 const scroll=el.closest('.scroll'),a=el.getBoundingClientRect(),b=scroll.getBoundingClientRect()
 if(a.top<b.top||a.top>b.bottom-120)scroll.scrollTop+=a.top-b.top-b.height/3
}
let mountedGame
function render(chosen='',returnTo){
 if(raised&&motion)motion='rise'
 if(lowered)motion=''
 const dir=motion,move=calm.matches||shot?'':motion
 motion=''
 const full=phone.clientHeight,old=move&&move!=='first'?phone.querySelector('.page'):null,oldTop=old?.querySelector('.scroll').scrollTop
 const was=move==='close'?placesOf(old):null
 const veil=!calm.matches&&!shot&&shownSheet&&!sheet?phone.querySelector('.veil:not(.ghost)'):null,veilTop=veil?.querySelector('.sheet').scrollTop
 const settled=sheet&&sheet===shownSheet
 settle()
 // A new screen has to scroll, even if the keyboard of the last one is still leaving.
 if(old)document.body.classList.remove('keyboardMoving')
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
 const thread=games.includes(view)&&!indexOpen&&!sheet&&g.state.status==='playing'?g:null
 if(thread&&thread===mountedGame&&field){
   // While a puzzle is open only the attempts, the boxes and the controls change.
   // The text field stays in the document with its cursor and any composition.
   const template=document.createElement('template')
   template.innerHTML=content
   const next=template.content
   $('.page').className=next.querySelector('.page').className
   $('.page').style.setProperty('--tone',next.querySelector('.page').style.getPropertyValue('--tone'))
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
 awaitKeyboard(field)
 syncViewport()
 phone.classList.toggle('sheetOpen',!!sheet)
 if(sheet||indexOpen)phone.querySelector('.page').inert=true
 if(indexOpen&&sheet)phone.querySelector('.veil').inert=true
 const scroll=phone.querySelector('.scroll')
 fit()
 layPile(phone.querySelector('.page'))
 watchPile()
 lastFit=phone.clientWidth+'x'+phone.clientHeight
 if(returnTo!=null)scroll.scrollTop=returnTo
 else if(sheet)scroll.scrollTop=savedScroll
 else if(focusNewResult)scroll.scrollTop=g?.state.status==='playing'?scroll.scrollHeight:0
 else scroll.scrollTop=previousScroll||0
 if(view==='story'&&play&&['push','open','first'].includes(dir)){
   // Open the pile at the level in play.
   const tile=phone.querySelector('.levelTile.current')
   // One finished level stays in sight above it.
   if(tile)scroll.scrollTop=Math.max(0,tile.getBoundingClientRect().top-scroll.getBoundingClientRect().top-64)
 }
 if(['level','room'].includes(view)&&['push','open','first'].includes(dir)){
   // A level opens at the puzzle to play, with a couple of the solved ones above it.
   const now=phone.querySelector('.challenge.now')
   if(now)scroll.scrollTop=Math.max(0,now.getBoundingClientRect().top-scroll.getBoundingClientRect().top-110)
 }
 if(indexOpen)phone.querySelector('.pickerIndex .active')?.scrollIntoView({block:'center'})
 edge(scroll)
 if(sheet==='puzzleArt')phone.querySelector('.sheet .close').focus({preventScroll:true})
 else if(sheet)phone.querySelector('.sheet')?.focus({preventScroll:true})
 const extra=move?reachDown(phone.querySelector('.page'),old,full):0
 animateScreen(old,oldTop,veil,veilTop,move,was,extra)
 paintStudio()
 if(play){
   persist()
   updateLocation()
   if(!tourWaits)setTimeout(guideNewcomer)
   if(view==='inbox')setTimeout(greet,calm.matches?0:900)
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
// iOS accepts focus during the original touch. Open the keyboard as soon as the
// player enters a puzzle, never from a timer or background refresh.
// Inside the app there is no such limit, so there it waits for the sheet to arrive.
function typeIn(before,wait=0){
 const after=$('.answerInput')
 if(!after||after===before||sheet||indexOpen||quietKeyboard())return
 if(wait&&!awaited&&isNativeApp()&&!calm.matches)setTimeout(()=>{if(after.isConnected&&!sheet)resumeDraft(after)},wait)
 else resumeDraft(after)
}
// Which way the puzzles are turning: 1 for the next one, -1 for the last one.
let turned=0
function dispatch(cmd){
 const [id,v]=cmd.split(':')
 const num=Number(v)
 if(['contrast','alarm','alarmStreak','usage'].includes(id))haptic('select')
 else if(id!=='hint')haptic('tap')
 switch(id){
  case 'sample':return sample(v)
  case 'index':indexOpen=!indexOpen;return render()
  case 'prevSample':return selectSample(-1)
  case 'nextSample':return selectSample(1)
  case 'go':return navigate(v)
  case 'close':return clearSheet()
  case 'back':return back()
  case 'hint':
    if(touring()||(v==='letter'?!offersVideo():!hintNeedsVideo()))return hint(v)
    videoFor=v
    return showPanel('video')
  case 'tour':return repeatTour()
  case 'dropGold':delete g.state.golden;return render(menuActive())
  case 'saveStreak':return rescue()
  case 'sendInvite':return invite()
  case 'video':return helpForVideo()
  case 'payHelp':return payHelp()
  case 'solveFree':return solveFree()
  case 'noAdsPrice':return askPrice()
  case 'buyAdFree':return shop('buy')
  case 'restoreAdFree':return shop('restore')
  case 'adChoices':return openAdChoices().catch(()=>notify(t('Ara no es pot obrir. Torna-ho a provar amb connexió.','Ahora no se puede abrir. Prueba otra vez con conexión.')))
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
    if(num>0&&g.state.status==='playing')count('puzzle_skipped',where())
    turned=num
    try{
      if(g.mode==='mission')return changeSlot(level,at+num)
      film=at+num
      return navigate('film','replace','push')
    }finally{turned=0}
  }
  case 'nextSlot':{
    const p=nextInLevel(chapter(),g.p,progress)
    if(!p)return navigate('level')
    return changeSlot(level,p.story.slot-1)
  }
  case 'film':film=num;return navigate('film',view==='film'?'replace':'push','push')
  case 'room':room=num;return navigate('room')
  case 'nextFilm':{
    const p=cineOpen()&&nextFilm()
    if(!p)return navigate('cine')
    film=p.number-1
    return navigate('film','replace','push')
  }
  case 'news':articleNo=num;return navigate('article')
  case 'read':articleNo=num;return render()
  case 'print':return window.print()
  case 'theme':prefs.theme=v;motion='fade';break
  case 'contrast':prefs.contrast=!prefs.contrast;break
  case 'alarm':case 'alarmStreak':
    if(isNativeApp())return switchNotice(id)
    prefs[id]=!prefs[id];notify(t('Avís de mostra · no s’enviarà cap notificació','Aviso de muestra · no se enviarán notificaciones'));break
  case 'usage':prefs.usage=!prefs.usage;break
  case 'acceptNotices':return acceptNotices()
  case 'useWildcard':return useWildcard()
  case 'wildcardVideo':return solveForVideo()
  default:return showPanel(id)
 }
 render()
}
// Where the page that comes up starts from: the place of its own sheet.
let risen=0
function riseFrom(y){
 clearTimeout(risen)
 phone.style.setProperty('--rise-from',y+'px')
 risen=setTimeout(()=>phone.style.removeProperty('--rise-from'),420)
}
let pausing=false,lastKey=-Infinity
document.addEventListener('click',e=>{
 if(e.target.matches('.answerInput')&&e.detail===1)positionAnswerCursor(e.target,e.clientX,e.clientY)
 // Down at the edge, the sheet of the level only comes back up.
 if(!sheet&&frontIsDown()&&e.target.closest('.front')){haptic('select');return openSheet(0,{still:calm.matches})}
 const hit=e.target.closest('[data-do]')
 if(!hit||hit.disabled)return
 // The strip of the next puzzle is right above the keyboard: a key that is missed is not a tap on it.
 if(hit.matches('.slim')&&!raised&&performance.now()-lastKey<500)return
 if(hit.matches('.nextSheet'))lastKey=-Infinity
 const before=$('.answerInput')
 if(hit.matches('.nextSheet')&&!raised)riseFrom(hit.getBoundingClientRect().top-hit.closest('.page').getBoundingClientRect().top)
 const go=()=>{
   touched=sheet?null:sheetOf(hit)
   const opens=!!touched
   typing=true
   try{dispatch(hit.dataset.do)}finally{typing=false}
   touched=null
   typeIn(before,opens?SHEET_TIME-160:0)
 }
 // A full-screen ad only fits between two puzzles, on the way to the next one.
 if(/^(nextSlot|nextFilm|turn:1|level:)/.test(hit.dataset.do)&&view===g?.mode&&pausesHere()&&!sheet&&g.state.status==='won'&&pauseDue()){
   if(pausing)return
   pausing=true
   // The very first time, Google's form takes a few seconds to arrive.
   hit.disabled=true
   const text=hit.querySelector('.goLabel')
   if(text)text.textContent=t('Un moment…','Un momento…')
   takePause().finally(()=>{pausing=false;go()})
   return
 }
 go()
})
// The controls beside the answer never take the focus, so the keyboard stays up.
for(const kind of ['pointerdown','mousedown'])document.addEventListener(kind,e=>{
 if(e.target.closest('.composer .send,.shortcuts .tool,.nextSheet.slim')&&$('.answerInput:focus'))e.preventDefault()
})
document.addEventListener('input',e=>{
 if(e.target.matches('.answerInput')){lastKey=performance.now();return !e.isComposing&&editMessage(e.target)}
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
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();return touring()?skipTour():back()}
 if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return
 // With a keyboard, the arrows go through the puzzles while there is nothing written to move in.
 const step={ArrowLeft:'[data-do="turn:-1"]',ArrowUp:'[data-do="turn:-1"]',ArrowRight:'.nextSheet',ArrowDown:'.nextSheet'}[e.key]
 if(play&&step&&!sheet&&!indexOpen&&games.includes(view)&&!(g.state.status==='playing'&&g.state.draft)&&!e.target.matches('textarea,select')){
   e.preventDefault()
   lastKey=-Infinity
   phone.querySelector(`.page:not(.ghost) ${step}:not(:disabled)`)?.click()
   return
 }
 if(e.target.matches('input,textarea,select'))return
 // On the answer, Enter opens the sheet that is coming up.
 if(play&&e.key==='Enter'&&!sheet&&games.includes(view)&&g.state.status!=='playing'&&!e.target.closest('button,a')){
   e.preventDefault()
   phone.querySelector('.page:not(.ghost) .nextSheet')?.click()
   return
 }
 if(!play&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();return selectSample(e.key==='ArrowLeft'?-1:1)}
 if(sheet||indexOpen||!games.includes(view)||g.state.status!=='playing')return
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
// In a puzzle, dragging up lifts the sheet of the next one, the same as tapping it, and
// dragging down lowers the page and uncovers the one before.
const PARALLAX=.26, SETTLE='cubic-bezier(.22,.8,.3,1)'
const installed=isNativeApp()||matchMedia('(display-mode:standalone)').matches
let drag=null,raised=false,lowered=false
function peek(){
 const id=defaults[view]
 if(historyPath.length)return historyPath.at(-1)
 if(!id)return null
 if(!games.includes(id))return {view:id,g:null,scroll:0,level,room,articleNo}
 return g?{view:g.mode,g,scroll:0,level,room,articleNo}:null
}
// The screen underneath is a lifeless copy. The real one is drawn on release.
function placeUnder(entry){
 const now=[view,g,level,slot,film,room,articleNo,priorAward]
 show(entry)
 const template=document.createElement('template')
 template.innerHTML=screen()
 ;[view,g,level,slot,film,room,articleNo,priorAward]=now
 const under=template.content.querySelector('.page')
 under.querySelectorAll('.answerInput').forEach(n=>n.remove())
 under.inert=true;under.setAttribute('aria-hidden','true')
 under.classList.add('ghost','under')
 phone.append(under)
 fit()
 layPile(under)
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
 if(!sheet&&view==='inbox'&&isPile())drag={...start,kind:'pile',node:phone.querySelector('.page:not(.ghost)')}
 else if(sheet){
   const panel=phone.querySelector('.veil:not(.ghost) .sheet')
   if(!panel?.contains(e.target)||e.target.closest('textarea'))return
   for(let el=e.target;el!==phone;el=el.parentElement)if(el.scrollTop>0)return
   drag={...start,kind:'sheet',node:panel}
 }else{
   const node=phone.querySelector('.page:not(.ghost)')
   // In a browser tab the screen edge belongs to the browser's own gesture.
   const goesBack=view!=='article'&&peek()&&(installed||x>=24)&&!(x>28&&scrollsSideways(e.target))
   // A long answer scrolls to its end first.
   const scroll=node?.querySelector('.scroll'),atEnd=scroll&&scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<2
   const next=atEnd&&!pausing&&node.matches('.game')&&node.querySelector('.nextSheet:not(:disabled)')
   const last=scroll?.scrollTop<=0&&!pausing&&node.matches('.game')&&!!node.querySelector('[data-do="turn:-1"]')
   if(!goesBack&&!next&&!last)return
   drag={...start,kind:'page',node,goesBack,next,last}
 }
}
function follow(e){
 if(!drag)return
 if(!drag.node.isConnected||e.touches.length!==1)return release(true)
 const {clientX,clientY}=e.touches[0],sideways=drag.kind==='page'
 const along=sideways?clientX-drag.x:clientY-drag.y,across=Math.abs(sideways?clientY-drag.y:clientX-drag.x)
 if(drag.kind==='pile'){
   if(!drag.on){
     if(across>8&&across>=Math.abs(along)){drag=null;return}
     if(Math.abs(along)<=6)return
     if(!e.cancelable){drag=null;return}
     settle()
     Object.assign(drag,{on:true,offset:along,hold:holdPile()})
     prefs.dragged=true
   }
   e.preventDefault()
   drag.trail.push([e.timeStamp,along])
   while(drag.trail.length>2&&e.timeStamp-drag.trail[0][0]>90)drag.trail.shift()
   drag.hold?.move(along-drag.offset)
   return
 }
 if(drag.kind==='next'||!drag.on&&drag.next&&across>6&&clientY<drag.y&&across>Math.abs(along)*1.2)return raise(e,drag.y-clientY)
 if(drag.kind==='last'||!drag.on&&drag.last&&across>6&&clientY>drag.y&&across>Math.abs(along)*1.2)return lower(e,clientY-drag.y)
 if(!drag.on){
   if(across>8&&across>=along||along<-8||sideways&&!drag.goesBack&&along>8){drag=null;return}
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
function raise(e,up){
 const {next,node}=drag
 if(!drag.on){
   if(!e.cancelable){drag=null;return}
   settle()
   next.getAnimations().forEach(a=>a.cancel())
   next.classList.add('lifted')
   Object.assign(drag,{on:true,kind:'next',offset:up,size:next.getBoundingClientRect().top-node.getBoundingClientRect().top})
 }
 e.preventDefault()
 drag.at=Math.max(0,Math.min(drag.size,up-drag.offset))
 drag.trail.push([e.timeStamp,drag.at])
 while(drag.trail.length>2&&e.timeStamp-drag.trail[0][0]>90)drag.trail.shift()
 next.style.setProperty('--lift',drag.at+'px')
}
// The puzzle before this one, as it was left, under the page that goes down.
function lower(e,down){
 const {node}=drag
 if(!drag.on){
   if(!e.cancelable){drag=null;return}
   const [list,at]=sequence(),p=list[at-1],isFilm=g.mode==='film'
   const before={mode:g.mode,p,state:progress[p.id]||empty(p),store:progress,...(isFilm?{film:at-1}:{level,slot:at-1})}
   still(node)
   Object.assign(drag,{on:true,kind:'last',offset:down,at:0,size:phone.clientHeight,under:placeUnder({view:g.mode,g:before,scroll:0,level,room:isFilm?roomOf(at-1):room,articleNo})})
   node.classList.add('dragging','lowering')
 }
 e.preventDefault()
 drag.at=Math.max(0,Math.min(drag.size,down-drag.offset))
 drag.trail.push([e.timeStamp,drag.at])
 while(drag.trail.length>2&&e.timeStamp-drag.trail[0][0]>90)drag.trail.shift()
 node.style.transform=`translateY(${drag.at}px)`
 Object.assign(drag.under.style,behindAt(drag.at/drag.size))
}
const behindAt=p=>({transform:`scale(${.94+.06*p})`,opacity:.6+.4*p})
// The next screen goes on rising from where the finger left its sheet. It is a tap for all
// the rest: the ad between two puzzles, the keyboard and where it leads.
function letGo({next,at,size},speed,cancelled){
 if(!cancelled&&at>0&&(speed>.35||speed>-.2&&at>size*.22)){
   riseFrom(size-at)
   raised=true
   haptic('tap');next.click()
   raised=false
   if(next.closest('.ghost')||!next.isConnected)return
 }
 const rest=()=>{next.classList.remove('lifted');next.style.removeProperty('--lift')}
 if(calm.matches||!at)return rest()
 next.animate([{translate:`0 ${-at}px`},{translate:'0 0'}],{duration:240,easing:SETTLE}).finished.then(rest,()=>{})
}
// A new gesture completes whatever was still moving.
function still(node){
 settle()
 phone.querySelectorAll('.ghost').forEach(n=>n.remove())
 node.classList.remove('in-push','in-pop','in-swap','in-rise','in-sink','in-fade','stagger')
 node.getAnimations().forEach(a=>a.cancel())
}
const underAt=p=>({transform:`translateX(${-PARALLAX*100*(1-p)}%)`,opacity:.5+p/2})
function lift(along){
 const {node,kind}=drag
 Object.assign(drag,{on:true,offset:along,at:0})
 if(kind==='page'){
   still(node)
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
 if(kind==='pile'){if(d.hold?.drop(cancelled?0:speed,calm.matches))haptic('select');return}
 if(kind==='next')return letGo(d,speed,cancelled)
 const go=!cancelled&&(speed>.35||speed>-.2&&at>size*(kind==='page'?.42:kind==='last'?.22:.3))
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
 const last=kind==='last',place=last?behindAt:underAt,move=last?'translateY':'translateX'
 const under=place(at/size),from=`${move}(${at}px)`
 node.style.transform=''
 if(!go){
   if(!duration){d.under.remove();node.classList.remove('lowering');return}
   node.classList.add('dragging')
   node.animate([{transform:from},{transform:'none'}],timing)
   d.under.animate([under,place(0)],timing)
   setTimeout(()=>{d.under.remove();node.classList.remove('dragging','lowering')},duration-10)
   return
 }
 const top=node.querySelector('.scroll').scrollTop
 haptic('tap')
 d.under.remove()
 if(last){
   lowered=typing=true
   try{dispatch('turn:-1')}finally{lowered=typing=false}
 }else back('')
 if(duration){
   leave(node,'.scroll',top,'dragging',duration)
   node.animate([{transform:from},{transform:`${move}(100%)`}],{...timing,fill:'both'})
   phone.querySelector('.page').animate([under,{transform:'none',opacity:1}],timing)
 }
 typeIn(before)
}
phone.addEventListener('touchstart',grab,{passive:true})
phone.addEventListener('touchstart',e=>endless(e.target.closest?.('.scroll')),{passive:true})
phone.addEventListener('touchmove',follow,{passive:false})
phone.addEventListener('touchend',e=>release(false,e.timeStamp),{passive:true})
phone.addEventListener('touchcancel',()=>release(true),{passive:true})
// Tapping the clock scrolls to the top, as in any other iPhone app.
window.addEventListener('statusTap',()=>{
 (phone.querySelector('.veil:not(.ghost) .sheet')||phone.querySelector('.page:not(.ghost) .scroll'))?.scrollTo({top:0,behavior:calm.matches?'auto':'smooth'})
})
function swipeArticle(dx){const arrows=phone.querySelectorAll('.pager .pagerBtn');arrows[dx<0?1:0]?.click()}
phone.addEventListener('scroll',e=>{if(e.target.classList?.contains('scroll')){edge(e.target);endless(e.target)}},{capture:true,passive:true})
// The wheel and the trackpad turn one sheet at a time.
let wheeled=0
phone.addEventListener('wheel',e=>{
 if(sheet||view!=='inbox'||!isPile()||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return
 e.preventDefault()
 if(Math.abs(e.deltaY)<8||e.timeStamp-wheeled<520)return
 if(stepPile(e.deltaY<0?1:-1))wheeled=e.timeStamp
},{passive:false})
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
const publicScreens=['inbox','daily','cine','story','stats','settings','guide','help','album']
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
 else if(view==='film'||view==='room')url.hash='cine'
 else if(view==='article'||view==='newspaper'||view==='page'||view==='print')url.hash='album'
 if(location.href!==url.href){
   try{window.history.replaceState(null,'',url.href)}catch{}
 }
}
function refreshDay(){
 const next=editionDate()
 if(getLocalDateKey(next)===getLocalDateKey(edition)){
   // After midnight «mañana» becomes «hoy» under the answer.
   if(view==='daily'&&!sheet&&g.state.status!=='playing'&&$('.nextOne')?.textContent!==nextOne())render()
   return
 }
 persist()
 edition=next
 progress=progressForDay(progress,today(),edition)
 // Keep a draft open in a level when the new edition arrives.
 if(view==='daily'){sheet='';game('daily')}
 for(const entry of historyPath){
   if(entry.view==='daily'){entry.g=null;entry.view='inbox'}
 }
 // A film already on screen can be finished. The list closes with the pack.
 if(['cine','room'].includes(view)&&!cineOpen())return navigate('inbox','replace','pop')
 if(['daily','inbox','stats','cine','room'].includes(view))render()
 notify(t('Ja tens el repte d’avui.','Ya tienes el reto de hoy.'))
}
function startPlayer(received,linked){
 fresh()
 view='inbox'
 const first=hash()==='info'?'help':['album','archive'].includes(hash())?'story':hash()
 if(received){
   custom=received;game('received')
 }else if(linked&&puzzleByNumber(linked[1],Number(linked[2]))){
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
// A notice opens today's puzzle over the home screen, wherever the player was.
function openToday(){
 stopTour();helping=tourWaits=false
 refreshDay()
 if(view==='daily'&&!sheet)return
 historyPath=[{view:'inbox',g:null,scroll:0,level,articleNo}]
 game('daily')
 render()
 typeIn(null)
}
function watchEdition(){
 letUsage(()=>prefs.usage)
 const opened=()=>countOpen(prefs.since,getLocalDateKey(new Date()))
 // Coming back after a while is another visit.
 let leftAt=0
 opened()
 window.addEventListener('pagehide',()=>persist())
 window.addEventListener('pageshow',refreshDay)
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){leftAt=Date.now();return persist()}
   lookForContent();lookForRates()
   if(leftAt&&Date.now()-leftAt>30*60e3){
     // Nothing is open, so the new puzzles can come in now. Starting again counts the visit.
     if(newContent()&&view==='inbox'&&!sheet&&!touring())return location.reload()
     opened()
     resetPile()
     if(view==='inbox'&&!sheet)openSheet(0,{still:true})
   }
   refreshDay()
 })
 setInterval(refreshDay,30000)
 lookForRates()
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
   contentWorks()
   lookForContent()
   watchEdition()
   onNoticeTap(openToday)
   onBack(()=>{
     if(touring())return skipTour()
     const before=$('.answerInput')
     haptic('tap');back();typeIn(before)
   })
   // The letter button shows whether it leads to a video.
   let launching=true
   onAdFreeChange(()=>{
     if(!isAdFree())return void startAds()
     // At launch this is an old purchase, not news.
     if(launching)return void setTimeout(()=>{if(['inbox','daily','settings'].includes(view)&&!sheet)render(menuActive())},900)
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
 fresh();game('backissue',puzzleByNumber(linked[1],Number(linked[2])));render()
}else sample(hash()||'inbox')
document.fonts?.ready.then(refit)
// Android's emoji font arrives after the first drawings have been measured with another one.
document.fonts?.addEventListener?.('loadingdone',refit)
if(!isNativeApp()&&location.protocol!=='file:'&&'serviceWorker' in navigator&&window.isSecureContext&&!shot&&!document.querySelector('script[src*="@vite/client"]')){
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{})
}
