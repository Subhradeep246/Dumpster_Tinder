export type Personality = 'hopeless romantic' | 'smooth talker' | 'drama queen' | 'gentle soul' | 'chaotic flirt'
export type Category = 'Furniture' | 'Home & decor' | 'Electronics' | 'Plants' | 'Books & more'
export interface Listing { is_demo?: boolean; id: string; owner_id: string; name: string; description: string; category: Category; personality: Personality; image_url: string; latitude: number; longitude: number; neighborhood: string; condition: string; price: number; status: 'available' | 'reserved' | 'rehomed'; created_at: string; pickup_by: string | null }
export interface Reservation { id: string; listing_id: string; user_id: string; expires_at: string; status: 'active' | 'completed' | 'cancelled' }
export interface VoiceResult { line: string; audio?: string; source: 'elevenlabs' | 'text'; message?: string }
export const personalities: Personality[] = ['hopeless romantic','smooth talker','drama queen','gentle soul','chaotic flirt']
export const categories: Category[] = ['Furniture','Home & decor','Electronics','Plants','Books & more']
export const personalityEmoji: Record<Personality,string> = { 'hopeless romantic':'💕','smooth talker':'😎','drama queen':'🎭','gentle soul':'🌷','chaotic flirt':'⚡' }
