import { useEffect, useState } from 'react'
import { supabase, ensureUser } from './supabase'
import { seedListings } from './data'
import type { Listing, Reservation } from './types'
const LISTINGS='dumpster-tinder-demo-listings-v1'
const RESERVATIONS='dumpster-tinder-demo-reservations-v1'
function read<T>(key:string,fallback:T):T { try {return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback} }
export function useListings() {
 const [listings,setListings]=useState<Listing[]>(()=>supabase?[]:read(LISTINGS,seedListings))
 const [reservations,setReservations]=useState<Reservation[]>(()=>supabase?[]:read(RESERVATIONS,[]))
 const [loading,setLoading]=useState(Boolean(supabase))
 const [error,setError]=useState('')
 const [userId,setUserId]=useState(supabase?'':'demo-you')
 async function refresh(){
 if(!supabase)return
 const {data:{session}}=await supabase.auth.getSession()
 const [items,holds]=await Promise.all([supabase.from('dt_listings').select('*').order('created_at',{ascending:false}),session?supabase.from('dt_reservations').select('*').eq('status','active'):Promise.resolve({data:[],error:null})])
 if(items.error)throw items.error
 if(holds.error)throw holds.error
 setListings(items.data as Listing[]);setReservations(holds.data as Reservation[])
 }
 useEffect(()=>{
 if(!supabase){
 const sync=()=>{setListings(read(LISTINGS,seedListings));setReservations(read(RESERVATIONS,[]))}
 window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync)
 }
 let live=true
 supabase.auth.getSession().then(({data:{session}})=>{if(live)setUserId(session?.user.id||'');return refresh()}).catch(e=>{if(live)setError(e.message)}).finally(()=>{if(live)setLoading(false)})
 const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{if(live){setUserId(session?.user.id||'');queueMicrotask(()=>void refresh().catch(e=>setError(e.message)))}})
 const channel=supabase.channel('listing-updates').on('postgres_changes',{event:'*',schema:'public',table:'dt_listings'},()=>{void refresh().catch(e=>setError(e.message))}).subscribe()
 return()=>{live=false;subscription.unsubscribe();void supabase!.removeChannel(channel)}
 },[])
 function persist(items:Listing[],holds:Reservation[]){localStorage.setItem(LISTINGS,JSON.stringify(items));localStorage.setItem(RESERVATIONS,JSON.stringify(holds));setListings(items);setReservations(holds)}
 async function reserve(item:Listing){
 if(supabase){const {error}=await supabase.rpc('dt_reserve_listing',{target_listing_id:item.id});if(error)throw error;await refresh();return}
 const latest=read<Listing[]>(LISTINGS,seedListings)
 if(latest.find(l=>l.id===item.id)?.status!=='available')throw new Error('Someone already swept this one off its feet. Try another crush!')
 const holds=read<Reservation[]>(RESERVATIONS,[])
 persist(latest.map(l=>l.id===item.id?{...l,status:'reserved'}:l),[...holds,{id:crypto.randomUUID(),listing_id:item.id,user_id:'demo-you',expires_at:new Date(Date.now()+30*60000).toISOString(),status:'active'}])
 }
 async function release(item:Listing){
 if(supabase){const {error}=await supabase.rpc('dt_cancel_reservation',{target_listing_id:item.id});if(error)throw error;await refresh();return}
 persist(listings.map(l=>l.id===item.id?{...l,status:'available'}:l),reservations.filter(r=>r.listing_id!==item.id))
 }
 async function create(draft:Omit<Listing,'id'|'owner_id'|'created_at'|'status'>,file:File){
 if(supabase){
 const id=await ensureUser();const path=`${id}/${crypto.randomUUID()}.${file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg'}`
 const {error:uploadError}=await supabase.storage.from('dt-listing-photos').upload(path,file,{contentType:file.type})
 if(uploadError)throw uploadError
 const {data}=supabase.storage.from('dt-listing-photos').getPublicUrl(path)
 const {error}=await supabase.from('dt_listings').insert({...draft,image_url:data.publicUrl,owner_id:id})
 if(error){await supabase.storage.from('dt-listing-photos').remove([path]);throw error}
 await refresh();return
 }
 const image=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file)})
 persist([{...draft,image_url:image,id:crypto.randomUUID(),owner_id:'demo-you',created_at:new Date().toISOString(),status:'available'},...listings],reservations)
 }
 // Expired local holds return to discovery. Production uses server-enforced expiration.
 useEffect(()=>{if(supabase)return;const timer=setInterval(()=>{
 const holds=read<Reservation[]>(RESERVATIONS,[])
 const expired=holds.filter(r=>new Date(r.expires_at).getTime()<Date.now())
 if(!expired.length)return
 const ids=new Set(expired.map(r=>r.listing_id))
 persist(read<Listing[]>(LISTINGS,seedListings).map(l=>ids.has(l.id)?{...l,status:'available'}:l),holds.filter(r=>!ids.has(r.listing_id)))
 },10000);return()=>clearInterval(timer)},[])
 async function complete(item:Listing){if(supabase){const {error}=await supabase.rpc('dt_complete_pickup',{target_listing_id:item.id});if(error)throw error;await refresh();return}persist(listings.map(l=>l.id===item.id?{...l,status:'rehomed'}:l),reservations.filter(r=>r.listing_id!==item.id))}
 return {listings,reservations,loading,error,userId,reserve,release,create,refresh,complete}
}
