import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { generateVoice } from './server/voice.ts'
import { categories, personalities } from './src/types.ts'
import type { Listing, VoiceResult } from './src/types'
function voiceApi(env:Record<string,string>):Plugin {
 const cache=new Map<string,Promise<VoiceResult>>()
 const requests=new Map<string,{count:number;until:number}>()
 return {name:'dumpster-voice-api',configureServer(server){server.middlewares.use(async(req,res,next)=>{
 if(req.url==='/api/status'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({voiceConfigured:Boolean(env.ELEVENLABS_API_KEY)}));return}
 if(req.url!=='/api/voice')return next()
 res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST'){res.statusCode=405;res.end(JSON.stringify({message:'Use POST.'}));return}
 // Only same-origin browser requests may use the local studio.
 if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`){res.statusCode=403;res.end(JSON.stringify({message:'Origin not allowed.'}));return}
 try{
 let body='';for await(const chunk of req){body+=chunk.toString();if(body.length>10000){res.statusCode=413;res.end(JSON.stringify({message:'That introduction is too long.'}));return}}
 const {item}=JSON.parse(body) as {item:Listing}
 if(!item||typeof item.name!=='string'||item.name.length>60||typeof item.description!=='string'||item.description.length>1000||!personalities.includes(item.personality)||!categories.includes(item.category)){res.statusCode=400;res.end(JSON.stringify({message:'Choose a valid listing.'}));return}
 const key=JSON.stringify([item.name,item.description,item.personality,item.category,item.condition])
 if(!cache.has(key)){
 const ip=req.socket.remoteAddress||'local';const now=Date.now();let limit=requests.get(ip);if(!limit||limit.until<now){limit={count:0,until:now+60000};requests.set(ip,limit)}
 if(++limit.count>15){res.statusCode=429;res.end(JSON.stringify({message:'A little breath between pickup lines. Try again in a minute.'}));return}
 if(cache.size>=100)cache.delete(cache.keys().next().value!)
 cache.set(key,generateVoice(item,env))
 }
 const result=await cache.get(key)!
 if(!result.audio)cache.delete(key)
 res.end(JSON.stringify(result))
 }catch{res.statusCode=502;res.end(JSON.stringify({message:'The voice studio is taking a breather. Please try again.'}))}
 })}}
}
export default defineConfig(({mode})=>{const env=loadEnv(mode,process.cwd(),'');return {plugins:[react(),voiceApi(env)]}})
