import { describe, it, expect } from 'vitest'
import { distanceKm, NYC } from '../src/data'
import { pickupLine } from '../src/personality'
import { personalities } from '../src/types'
describe('nearby discovery',()=>{
 it('measures the same location as zero distance',()=>expect(distanceKm(NYC,NYC)).toBe(0))
 it('keeps a Chelsea listing inside half a kilometer',()=>expect(distanceKm(NYC,[40.7449,-73.9934])).toBeLessThan(.5))
 it('excludes a SoHo listing from a one-kilometer search',()=>expect(distanceKm(NYC,[40.715,-73.998])).toBeGreaterThan(1))
 it('measures distance symmetrically',()=>expect(distanceKm(NYC,[40.715,-73.998])).toBeCloseTo(distanceKm([40.715,-73.998],NYC),9))
})
describe('description-grounded introductions',()=>{
 it('uses the item name and an actual description detail for every personality',()=>{for(const personality of personalities){const line=pickupLine({name:'Fernanda',description:'A fern in a blue pot. Needs a shady spot.',category:'Plants',condition:'Gently loved',personality});expect(line).toContain('Fernanda');expect(line).toContain('A fern in a blue pot');expect(line).toContain('roots')}})
 it('gives different personalities different opening lines',()=>{const lines=personalities.map(personality=>pickupLine({name:'Pearl',description:'A cream reading chair.',category:'Furniture',condition:'Gently loved',personality}));expect(new Set(lines).size).toBe(5)})
})
