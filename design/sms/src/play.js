import { getLocalDateKey } from '../../../src/lib/gameEngine'
import { bestStreak, calendarPrize, firstGolden, goldenComes, goldenPrize, streakOf, toSave } from '../../../src/lib/rewards'
import { NOTICE_TIMES } from '../../../src/lib/notices'
import { keepSave } from './native'

// Each message belongs to the local calendar day it was sent, beginning at 08:34.
// Use calendar arithmetic so changes to daylight saving do not move the message.
export function editionDate(now=new Date()){
  const date=new Date(now)
  date.setHours(8,34,0,0)
  if(date>now)date.setDate(date.getDate()-1)
  return date
}

export function label(date,lang,options){
  return new Intl.DateTimeFormat(lang==='ca'?'ca-ES':'es-ES',options).format(date)
}

export function clockTime(){
  const date=new Date()
  return date.getHours()+':'+String(date.getMinutes()).padStart(2,'0')
}

export function relativeDay(date,lang){
  if(getLocalDateKey(date)===getLocalDateKey())return lang==='ca'?'Avui':'Hoy'
  return lang==='ca'?'Ahir':'Ayer'
}

// Keeps the published game and the standalone historical edition independent, including offline.
const prefix=__SEPARATE_ARCHIVE__?'jeroglifics-1880-v1:':'jeroglifics-sms-v1:'
function read(key){
  try{
    const item=JSON.parse(localStorage.getItem(prefix+key))
    if(item&&typeof item==='object'&&!Array.isArray(item))return item
  }catch{}
  return {}
}
export function localPlayer(){
  const saved=read('prefs')
  return {lang:'es',theme:'light',contrast:saved.contrast===true,alarm:saved.alarm===true,
    // Whoever had asked for the morning notice also gets the one about the streak.
    alarmStreak:saved.alarmStreak??saved.alarm===true,
    alarmTime:NOTICE_TIMES.includes(saved.alarmTime)?saved.alarmTime:NOTICE_TIMES[0],
    asked:saved.asked===true,
    // When a review was last asked for.
    reviewed:Number(saved.reviewed)||0,
    // Whether the pile of the home screen has been dragged, and how often it has been hinted.
    dragged:saved.dragged===true,shown:Number(saved.shown)||0,
    // How much of the screen the keyboard covers, for each width.
    keyboard:saved.keyboard&&typeof saved.keyboard==='object'?saved.keyboard:{},
    usage:saved.usage!==false,since:saved.since||getLocalDateKey()}
}
// The guide of the first visit. seen: 1 once a puzzle has been opened with it, 2 when it is all
// over. helps: false while the helps still have to be explained.
export const tourKept=()=>read('tour')
export function keepTour(more){
  try{write('tour',{...read('tour'),...more})}catch{}
}
export function loadBook(lang){
  const progress=read('games:'+lang),practice=read('books:'+lang)
  // These twelve puzzles used chapter IDs in the original game.
  if(!__SEPARATE_ARCHIVE__ && lang==='es'){
    const opening=['1-1','1-2','1-3','2-3','3-1','3-4','4-1','4-3','5-1','6-2','6-4','6-5']
    opening.forEach((slot,i)=>{
      const old=progress['story-v2-es-'+slot], puzzleId='level-v1-es-v2-'+(355+i)
      if(old && !progress[puzzleId])progress[puzzleId]={...old,puzzleId}
    })
  }
  return {progress,practice}
}

let delayed
let warned=false
const previous=new Map()
function write(name,value){
  // Omit addresses and answer keys from the stored bookmark for the next chapter.
  const text=JSON.stringify(value,(k,v)=>k==='unlocked'&&v?{number:v.number,title:v.title}:v)
  if(previous.get(name)===text)return
  keepSave(prefix+name,text)
  localStorage.setItem(prefix+name,text)
  previous.set(name,text)
}
export function saveBook(prefs,progress,practice,onError,typing=false){
  clearTimeout(delayed)
  const store=()=>{
    try{
      write('prefs',prefs)
      write('games:'+prefs.lang,progress)
      write('books:'+prefs.lang,practice)
    }catch{
      if(!warned){warned=true;onError()}
    }
  }
  if(typing)delayed=setTimeout(store,180)
  else store()
}
// True only the first time a day is decided, so nothing can be won twice with it.
export function recordEdition(date,lang,game,failed){
  if(game.status==='playing')return false
  const key=getLocalDateKey(date)+':'+lang
  const log=read('daily')
  if(Object.hasOwn(log,key))return false
  log[key]=game.status==='won'?game.guesses.length:0
  try{write('daily',log)}catch{failed();return false}
  return true
}
export function historyStats(date,lang){
  const log=read('daily'),distribution=[0,0,0,0,0,0]
  for(const n of Object.values(log))if(n>=1&&n<=6)distribution[n-1]++
  const days=daysKept(),key=getLocalDateKey(date)
  const week=Array.from({length:7},(_,i)=>{
    const day=new Date(date)
    day.setDate(date.getDate()-6+i)
    const word=label(day,lang,{weekday:'short'}).replace(/\.$/,'')
    return [word,word,getLocalDateKey(day) in days.won?1:i===6?2:0]
  })
  return {distribution,week,streak:streakOf(days,key),best:bestStreak(days),played:key in days.won,total:Object.keys(log).length}
}

/* ---------- Days in a row ---------- */
// Any puzzle solved counts for its day, which begins at 8:34 like the one of the day.
function daysKept(){
  const saved=read('racha')
  return {...saved,won:saved.won||{},saved:saved.saved||{}}
}
const keepDays=(more,failed=()=>{})=>{
  try{write('racha',{...daysKept(),...more})}catch{failed();return false}
  return true
}
// Before there was a calendar only the daily puzzle counted. The levels remember when they were solved.
export function startDays(progress){
  if(read('racha').won)return
  const won={}
  for(const [k,n] of Object.entries(read('daily')))if(n>=1&&n<=6)won[k.split(':')[0]]=1
  for(const {status,wildcard,completedAt} of Object.values(progress)){
    const at=new Date(completedAt)
    if(status==='won'&&!wildcard&&at>0)won[getLocalDateKey(editionDate(at))]=1
  }
  keepDays({won})
}
/** The first puzzle solved each day: how many days in a row, and the wildcards for it. */
export function countDay(date){
  const key=getLocalDateKey(date),{won}=daysKept()
  if(key in won||!keepDays({won:{...won,[key]:1}}))return null
  const streak=streakOf(daysKept(),key)
  return {streak,prize:calendarPrize(streak)}
}
export const brokenStreak=date=>toSave(daysKept(),getLocalDateKey(date))
/** Pays for the days missed. If today was solved already, the day it comes to may have a prize. */
export function saveStreak(date,failed){
  const broken=brokenStreak(date),{saved,won}=daysKept(),key=getLocalDateKey(date)
  if(!broken||!addWildcards(-broken.missed.length,failed))return null
  if(!keepDays({saved:{...saved,...Object.fromEntries(broken.missed.map(day=>[day,1]))}},failed)){addWildcards(broken.missed.length,failed);return null}
  const streak=streakOf(daysKept(),key),prize=key in won?calendarPrize(streak):0
  if(prize)addWildcards(prize,failed)
  return {streak,prize}
}
// The calendar comes up once a day, for whoever has played on another one.
export const calendarDue=date=>{
  const key=getLocalDateKey(date),{won,seen}=daysKept()
  return seen!==key&&Object.keys(won).some(day=>day<key)
}
export const calendarSeen=date=>keepDays({seen:getLocalDateKey(date)})

/* ---------- The golden puzzle ---------- */
// It is decided when a puzzle is solved, never when the game opens.
export function golden(){
  const saved=read('dorada')
  return {since:0,first:0,shown:0,waiting:false,fever:0,...saved}
}
export function keepGolden(more){
  try{write('dorada',{...golden(),...more})}catch{}
}
export function goldenAfterWin(){
  const now=golden(),first=now.shown?0:now.first||firstGolden(),since=now.since+1
  if(now.waiting)return
  const waiting=goldenComes(since,first)
  keepGolden({first,since:waiting?0:since,waiting,shown:now.shown+Number(waiting)})
}
export const drawPrize=()=>goldenPrize()

/* ---------- Wildcards ---------- */
// One solves a whole puzzle. They come from playing, pile up and never expire.
const FIRST_WILDCARDS=2, FIRST_BEFORE=10, VIDEOS_A_DAY=3
// Hints and letters behind a video: after these, a wildcard or the next day.
export const HELPS_A_DAY=6
function purse(){
  const saved=read('comodines')
  return {...saved,left:Number.isInteger(saved.left)&&saved.left>=0?saved.left:FIRST_WILDCARDS,day:saved.day||'',videos:saved.videos||0}
}
export const wildcards=()=>purse().left
// Up to version 1.1 everybody began with ten, and nothing was written until one was won or
// spent. Whoever had played by then keeps them.
export function startWildcards(progress){
  if(Number.isInteger(read('comodines').left))return
  const played=Object.keys(progress).length||Object.keys(read('daily')).length
  try{write('comodines',{...purse(),left:played?FIRST_BEFORE:FIRST_WILDCARDS})}catch{}
}
export function addWildcards(count,failed){
  const now=purse()
  if(now.left+count<0)return false
  try{write('comodines',{...now,left:now.left+count})}catch{failed();return false}
  return true
}
// Without any left, a video solves one puzzle. A few a day, or the levels would be skipped with ads.
export function videosLeft(date){
  const now=purse()
  return VIDEOS_A_DAY-(now.day===getLocalDateKey(date)?now.videos:0)
}
export function countVideo(date){
  const day=getLocalDateKey(date)
  try{write('comodines',{...purse(),day,videos:VIDEOS_A_DAY-videosLeft(date)+1})}catch{}
}
export function helpsLeft(date){
  const now=purse()
  return Math.max(0,HELPS_A_DAY-(now.helpDay===getLocalDateKey(date)?now.helps||0:0))
}
export function countHelp(date){
  try{write('comodines',{...purse(),helpDay:getLocalDateKey(date),helps:HELPS_A_DAY-helpsLeft(date)+1})}catch{}
}
