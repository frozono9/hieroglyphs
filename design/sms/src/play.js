import { getLocalDateKey } from '../../../src/lib/gameEngine'
import { dailyStreak } from '../../../src/lib/storage'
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
  return {lang:'es',theme:'light',contrast:saved.contrast===true,alarm:saved.alarm===true}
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
export function recordEdition(date,lang,game,failed){
  if(game.status==='playing')return
  const key=getLocalDateKey(date)+':'+lang
  const log=read('daily')
  if(Object.hasOwn(log,key))return
  log[key]=game.status==='won'?game.guesses.length:0
  try{write('daily',log)}catch{failed()}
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
