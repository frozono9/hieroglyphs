// The apps look on the web for newer puzzles (src/data/content.ts). They keep them for the next
// start, and without a connection they play with the ones they have.
import {FORMAT,isNewer,keepContent,updatesContent} from '../../../src/data/content'
import {PUBLIC_WEB_URL} from '../../../src/lib/site'

const HOUR=36e5,from=PUBLIC_WEB_URL+'retos/'+FORMAT+'/'
const read=async name=>{
 const answer=await fetch(from+name,{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer'})
 if(!answer.ok)throw Error(answer.status)
 return answer.json()
}
let last=0,waiting=false
/** Whether there are new puzzles kept, which come in when the game starts again. */
export const newContent=()=>waiting
export async function lookForContent(){
 if(!updatesContent()||waiting||Date.now()-last<HOUR)return
 last=Date.now()
 try{
   if(isNewer((await read('version.json')).revision))waiting=keepContent(await read('retos.json'))
 }catch{last=0}
}
