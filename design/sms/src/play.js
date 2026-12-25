import { getLocalDateKey } from '../../../src/lib/gameEngine'
import { dailyStreak } from '../../../src/lib/storage'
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
  const wins=new Set()
  for(const [k,n] of Object.entries(log)){
    if(n>=1&&n<=6){distribution[n-1]++;wins.add(k.split(':')[0])}
  }
  const dailyWins=[...wins].sort()
  const streak=dailyStreak({dailyWins},getLocalDateKey(date))
  let best=0,run=0,prev=''
  for(const key of dailyWins){
    const before=new Date(key+'T12:00:00')
    before.setDate(before.getDate()-1)
    run=prev===getLocalDateKey(before)?run+1:1
    best=Math.max(run,best)
    prev=key
  }
  const week=Array.from({length:7},(_,i)=>{
    const day=new Date(date)
    day.setDate(date.getDate()-6+i)
    const word=label(day,lang,{weekday:'short'}).replace(/\.$/,'')
    return [word,word,wins.has(getLocalDateKey(day))?1:i===6?2:0]
  })
  return {distribution,week,streak,best,total:Object.keys(log).length,lastWin:dailyWins.at(-1)}
}

/* ---------- Wildcards ---------- */
// One solves a whole puzzle. They come from the daily puzzle, pile up and never expire.
const FIRST_WILDCARDS=10, VIDEOS_A_DAY=3
function purse(){
  const saved=read('comodines')
  return {left:Number.isInteger(saved.left)&&saved.left>=0?saved.left:FIRST_WILDCARDS,day:saved.day||'',videos:saved.videos||0}
}
export const wildcards=()=>purse().left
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
