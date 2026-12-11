import { createClient } from 'npm:@supabase/supabase-js@2'
import { generateVoice } from './voice.ts'
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,x-client-info,apikey,content-type','Access-Control-Allow-Methods':'POST,OPTIONS'}
const reply=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}})
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors})
 if(req.method!=='POST')return reply({message:'Use POST.'},405)
 const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}})
 try{
 const {listing_id}=await req.json()
 if(typeof listing_id!=='string'||!/^[0-9a-f-]{36}$/i.test(listing_id))return reply({message:'Choose a valid listing.'},400)
 const {data:item,error}=await admin.from('dt_listings').select('*').eq('id',listing_id).single()
 if(error||!item)return reply({message:'That love story is no longer here.'},404)
 const fingerprint=JSON.stringify([item.name,item.description,item.personality,item.category,item.condition])
 const {data:cached}=await admin.from('dt_voice_cache').select('line,audio,fingerprint').eq('listing_id',listing_id).maybeSingle()
 if(cached?.fingerprint===fingerprint)return reply({line:cached.line,audio:cached.audio,source:'elevenlabs'})
 const ip=req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown'
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+'|'+new Date().toISOString().slice(0,10)))
 const client=Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,'0')).join('')
 const {data:allowed,error:limitError}=await admin.rpc('dt_allow_voice_request',{target_client:client})
 if(limitError||!allowed)return reply({message:'The voice studio needs a little breath. Try again in a minute.'},429)
 const {data:key,error:keyError}=await admin.rpc('dt_voice_credentials')
 if(keyError||!key)return reply({message:'The voice studio is not connected yet.'},503)
 const env:Record<string,string>={ELEVENLABS_API_KEY:key}
 const openai=Deno.env.get('OPENAI_API_KEY');if(openai)env.OPENAI_API_KEY=openai
 const result=await generateVoice(item,env)
 if(result.audio){
 if(cached){await admin.from('dt_voice_cache').update({fingerprint,line:result.line,audio:result.audio,created_at:new Date().toISOString()}).eq('listing_id',listing_id)}
 else{const {error:cacheError}=await admin.from('dt_voice_cache').insert({listing_id,fingerprint,line:result.line,audio:result.audio});if(cacheError&&cacheError.code!=='23505')console.error('Voice cache write failed')}
 }
 return reply(result)
 }catch{return reply({message:'The voice studio is taking a breather. Please try again.'},502)}
})
