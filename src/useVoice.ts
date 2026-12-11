import { useEffect, useRef, useState } from 'react'
import type { Listing, VoiceResult } from './types'
import { supabase } from './supabase'
const cache=new Map<string,VoiceResult>()
export function useVoice(item:Listing|null,enabled:boolean){
 const [loading,setLoading]=useState(false)
 const [playing,setPlaying]=useState(false)
 const [error,setError]=useState('')
 const audio=useRef<HTMLAudioElement|null>(null)
 const current=useRef(0)
 const busy=useRef(false)
 function stop(){audio.current?.pause();setPlaying(false)}
 useEffect(()=>{++current.current;busy.current=false;stop();setError('');setLoading(false);return()=>{audio.current?.pause()}},[item?.id,item?.name,item?.description,item?.personality])
 useEffect(()=>{if(!enabled)stop()},[enabled])
 async function play(){
 if(!item||busy.current)return
 const request=current.current
 busy.current=true;setLoading(true);setError('')
 const key=JSON.stringify([item.id,item.description,item.personality,item.name])
 try{
 let data=cache.get(key)
 if(!data){
 if(supabase){
 const response=await supabase.functions.invoke('dt-item-voice',{body:{listing_id:item.id},headers:{Authorization:'Bearer '+import.meta.env.VITE_SUPABASE_FUNCTION_ANON_KEY}})
 if(response.error)throw new Error('The voice studio could not connect. Please try again.')
 data=response.data as VoiceResult
 }else{
 const response=await fetch('/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item})})
 data=await response.json();if(!response.ok)throw new Error(data?.message||'The voice studio is taking a breather.')
 }
 if(data?.audio){if(cache.size>=40)cache.delete(cache.keys().next().value!);cache.set(key,data)}
 }
 if(request!==current.current)return
 if(!data?.audio)throw new Error(data?.message||'This little voice is not available yet.')
 stop()
 const player=new Audio(`data:audio/mpeg;base64,${data.audio}`);audio.current=player
 player.onended=()=>setPlaying(false)
 player.onerror=()=>{setPlaying(false);setError('Audio could not play. Please try again.')}
 try{await player.play();if(request===current.current)setPlaying(true)}catch{setPlaying(false);setError('Your browser paused the introduction. Tap play again to hear it.')}
 }catch(e){if(request===current.current)setError(e instanceof Error?e.message:'Could not play this introduction.')}
 finally{if(request===current.current){setLoading(false);busy.current=false}}
 }
 return {loading,playing,error,play:()=>void play(),stop}
}
