import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { LocateFixed, MapPin } from 'lucide-react'
import type { Listing } from './types'
import { distanceLabel } from './data'
interface Props { listings:Listing[]; center:[number,number]; radius:number; selectedId?:string; onSelect:(item:Listing)=>void; onSearchArea:(center:[number,number])=>void }
export default function DiscoveryMap({listings,center,radius,selectedId,onSelect,onSearchArea}:Props) {
 const container=useRef<HTMLDivElement>(null)
 const map=useRef<L.Map|null>(null)
 const markers=useRef<L.LayerGroup|null>(null)
 const ring=useRef<L.Circle|null>(null)
 const origin=useRef<L.CircleMarker|null>(null)
 const [moved,setMoved]=useState(false)
 const [tileError,setTileError]=useState(false)
 const selectRef=useRef(onSelect); selectRef.current=onSelect
 useEffect(()=>{
 if(!container.current || map.current) return
 const m=L.map(container.current,{zoomControl:false,scrollWheelZoom:true}).setView(center,14)
 map.current=m
 L.control.zoom({position:'bottomleft'}).addTo(m)
 const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:19}).addTo(m)
 tiles.on('tileerror',()=>setTileError(true)); tiles.on('tileload',()=>setTileError(false))
 markers.current=L.layerGroup().addTo(m)
 ring.current=L.circle(center,{radius:radius*1000,color:'#f77986',weight:1.5,dashArray:'7 7',fillColor:'#f77986',fillOpacity:0.08,interactive:false}).addTo(m)
 origin.current=L.circleMarker(center,{radius:7,color:'#fff',weight:3,fillColor:'#d25b73',fillOpacity:1,interactive:false}).addTo(m)
 m.on('dragend',()=>setMoved(true))
 const resize=new ResizeObserver(()=>m.invalidateSize()); resize.observe(container.current)
 return()=>{resize.disconnect();m.remove();map.current=null}
 // The map is initialized once; center and radius updates are handled below.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[])
 useEffect(()=>{
 const m=map.current
 if(!m||!ring.current) return
 ring.current.setLatLng(center).setRadius(radius*1000)
 origin.current?.setLatLng(center)
 m.flyToBounds(ring.current.getBounds(),{padding:[30,30],maxZoom:15,duration:0.65})
 setMoved(false)
 },[center,radius])
 useEffect(()=>{
 if(!markers.current) return
 markers.current.clearLayers()
 listings.forEach(item=>{
 const pin=document.createElement('div'); pin.className=`item-pin ${selectedId===item.id?'selected':''}`
 const img=document.createElement('img');img.src=item.image_url;img.alt='';img.referrerPolicy='no-referrer'
 const badge=document.createElement('span');badge.textContent=item.status==='reserved'?'♡':'♥'
 pin.append(img,badge)
 const marker=L.marker([item.latitude,item.longitude],{icon:L.divIcon({html:pin,className:'listing-marker',iconSize:[64,76],iconAnchor:[32,70]}),title:`Meet ${item.name}`,alt:`Meet ${item.name}`,zIndexOffset:selectedId===item.id?1000:0})
 marker.on('click',()=>selectRef.current(item)); marker.addTo(markers.current!); marker.getElement()?.setAttribute('aria-label',`Meet ${item.name}`)
 marker.bindTooltip(item.name,{direction:'top',offset:[0,-62]})
 })
 },[listings,selectedId])
 return <div className="map-wrap"><div ref={container} className="discovery-map" aria-label="Map of available items"/>
 <div className="map-label"><MapPin size={14}/><span>{listings.length} little love stories nearby</span></div>
 {moved&&<button className="search-area" onClick={()=>{const c=map.current!.getCenter();onSearchArea([c.lat,c.lng]);setMoved(false)}}><LocateFixed size={16}/> Search this area</button>}
 <div className="map-radius">Your {distanceLabel(radius)} comfort zone</div>
 {tileError&&<div className="map-error">Map tiles are unavailable. Try the gallery while your connection recovers.</div>}
 </div>
}
