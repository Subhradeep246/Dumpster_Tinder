import { useEffect, useState } from 'react'
import { Send, LoaderCircle, MessageCircle } from 'lucide-react'
import { supabase } from './supabase'
interface Message {id:string;sender_id:string;body:string;created_at:string}
export default function PickupChat({reservationId,userId,isDemo}:{reservationId:string;userId:string;isDemo:boolean}){
 const [messages,setMessages]=useState<Message[]>([]);const [text,setText]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('')
 useEffect(()=>{
 if(!supabase||isDemo)return
 let live=true
 async function refresh(){const {data,error}=await supabase!.from('dt_messages').select('*').eq('reservation_id',reservationId).order('created_at');if(error){if(live)setError(error.message);return}if(live)setMessages(data as Message[])}
 void refresh()
 const channel=supabase.channel(`pickup-${reservationId}`).on('postgres_changes',{event:'INSERT',schema:'public',table:'dt_messages',filter:`reservation_id=eq.${reservationId}`},()=>void refresh()).subscribe()
 return()=>{live=false;void supabase!.removeChannel(channel)}
 },[reservationId,isDemo])
 if(isDemo)return <div className="demo-listing-note">This is a sample listing. Try a reservation to see the flow; there’s no real owner or pickup to arrange.</div>
 return <section className="pickup-chat"><h3><MessageCircle size={15}/> The meet-cute details</h3><p>Only you and the other person in this pickup can read these messages.</p><div className="chat-messages">{messages.length?messages.map(m=><div key={m.id} className={m.sender_id===userId?'chat-message yours':'chat-message'}><p>{m.body}</p><time>{new Date(m.created_at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</time></div>):<span>Say hello and arrange a time and place.</span>}</div><form onSubmit={async e=>{e.preventDefault();if(!supabase||!text.trim())return;setBusy(true);setError('');const body=text.trim();const {data,error}=await supabase.from('dt_messages').insert({reservation_id:reservationId,sender_id:userId,body}).select().single();if(error)setError(error.message);else{setText('');setMessages(old=>old.some(m=>m.id===data.id)?old:[...old,data as Message])}setBusy(false)}}><input aria-label="Pickup message" placeholder="A little hello goes a long way…" maxLength={1000} value={text} onChange={e=>setText(e.target.value)}/><button aria-label="Send pickup message" disabled={busy||!text.trim()}>{busy?<LoaderCircle className="spin" size={16}/>:<Send size={16}/>}</button></form>{error&&<small className="form-error">{error}</small>}</section>
}
