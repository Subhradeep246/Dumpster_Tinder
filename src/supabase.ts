import { createClient } from '@supabase/supabase-js'
const url=import.meta.env.VITE_SUPABASE_URL
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const supabase=url && key ? createClient(url,key) : null
export async function ensureUser() {
 if(!supabase) return 'demo-you'
 const {data:{session}}=await supabase.auth.getSession()
 if(session) return session.user.id
 throw new Error('Please sign in to make a move.')
}
