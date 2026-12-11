import type { Listing } from './types.ts'
export function pickupLine(item: Pick<Listing,'name'|'description'|'personality'|'category'|'condition'>): string {
 const name=item.name.trim().slice(0,60)
 const detail=item.description.split(/[.!?]/)[0].trim().slice(0,140)
 const hooks: Record<string,string> = {
 Furniture:'You bring the butterflies. I will bring somewhere to sit.',
 'Home & decor':'Your place is cute. I think we could make it a little more us.',
 Electronics:'I felt a connection before you even plugged me in.',
 Plants:'I am putting down roots. Preferably at your place.',
 'Books & more':'I have a few stories, but I would love to be part of yours.'
 }
 const intro:Record<string,string>={
 'hopeless romantic':`I am ${name}. ${detail}. A little history, a whole lot of heart.`,
 'smooth talker':`Hey, I am ${name}. ${detail}. Looking this good for free should probably be illegal.`,
 'drama queen':`Darling, it is ${name}. ${detail}. I deserve a new home and a standing ovation.`,
 'gentle soul':`Hello, I am ${name}. ${detail}. No pressure. Just a little second-chance magic.`,
 'chaotic flirt':`I am ${name}. ${detail}. Zero dollars, questionable flirting, excellent potential.`
 }
 return `${intro[item.personality] || intro['gentle soul']} ${hooks[item.category] || hooks.Furniture}`
}
export const voiceSettings={
 'hopeless romantic':{stability:0.55,similarity_boost:0.75,style:0.45,speed:0.92},
 'smooth talker':{stability:0.6,similarity_boost:0.75,style:0.35,speed:0.96},
 'drama queen':{stability:0.35,similarity_boost:0.75,style:0.8,speed:1.02},
 'gentle soul':{stability:0.7,similarity_boost:0.75,style:0.2,speed:0.9},
 'chaotic flirt':{stability:0.35,similarity_boost:0.75,style:0.65,speed:1.08}
}
