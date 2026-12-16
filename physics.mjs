import {stock} from './vehicles.mjs'
import {district} from './routes.mjs'
export const {wheelbase:L,front:F,rear:B,center:C,radius:R}=stock, W=stock.width/2, MAX=Math.atan(L/R), DEG=180/Math.PI;
export const clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function at(p,x,y=0){
  const c=Math.cos(p.a),s=Math.sin(p.a)
  return {x:p.x+c*x-s*y,y:p.y+s*x+c*y,a:p.a}
}
export function move(p,d,t,vehicle=stock){
  const k=Math.tan(t*MAX)/vehicle.wheelbase
  if(Math.abs(k)<1e-7)return at(p,d)
  const a=p.a+d*k
  return {x:p.x+(Math.sin(a)-Math.sin(p.a))/k,y:p.y+(Math.cos(p.a)-Math.cos(a))/k,a}
}
export function corners(p,l,w){return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>at(p,i*l/2,j*w/2))}
export function overlaps(a,b){
  for (const p of [a,b]){
    const dx=b.x-a.x,dy=b.y-a.y, c=Math.cos(p.a),s=Math.sin(p.a)
    const q=p===a?b:a,u=Math.abs(Math.cos(q.a-p.a)),v=Math.abs(Math.sin(q.a-p.a))
    if(2*Math.abs(c*dx+s*dy)>p.l+q.l*u+q.w*v || 2*Math.abs(c*dy-s*dx)>p.w+q.l*v+q.w*u)return false
  }
  return true
}
export function scene(id,options={}){
  const vehicle=options.vehicle??stock
  const {radius:R,center:C}=vehicle
  const carWidth=vehicle===stock?(options.carWidth??vehicle.width):vehicle.width
  const maxHits=options.maxHits
  if(options.open)return {...district(options),vehicle,carWidth,maxHits}
  const side=id===1, slope=id===2
  const goal=side?{x:-1.65,y:12.92,a:0,l:7.2,w:3.15}:
    {x:-1.52,y:slope?11.75:12.05,a:slope?-Math.PI/3:-Math.PI/2,l:5.66,w:3.04}
  goal.w=options.width??goal.w
  goal.l=options.length??goal.l
  const end=at(goal,-C)
  const theta=side?Math.acos(1-(options.offset??3.25)/(2*R)):-goal.a
  const lane=options.traffic?5.75:options.lane??6.36
  const segs=side?[[1,theta*R],[-1,theta*R]]:[[1,theta*R],[0,(end.y-lane-R*(1-Math.cos(theta)))/Math.sin(theta)]]
  const lead=options.lead??0
  if(lead)segs.unshift([0,lead])
  let start=end
  for(const [t,d] of segs.slice().reverse())start=move(start,d,t,vehicle)
  const route=[{...start,d:0}],steps=[]
  let p=start,total=0
  for(const [t,len] of segs){
    const n=Math.ceil(len/.045)
    for(let i=1;i<=n;i++)route.push({...move(p,-len*i/n,t,vehicle),d:total+len*i/n})
    steps.push({t,from:total,to:total+len,stop:route.at(-1)})
    total+=len
    p=route.at(-1)
  }
  const cars=[],bays=[],cones=[]
  for(let i=-7;i<=7;i++){
    const bay={...goal,x:goal.x+i*(side?goal.l:goal.w/Math.abs(Math.sin(goal.a))),i}
    bays.push(bay)
    if(i && !(options.clear&&Math.abs(i)===1) && (side||![-2,2,-5,5].includes(i))){
      const color=i===-1?'silver':i===1?'blue':i===3?'ice':i===-3?'red':i%2?'gray':'red'
      const skew=Math.abs(i)===1?(options.skew??0):0
      // A shorter painted bay also changes the spacing between the neighbouring cars.
      // Leave room for the extra front swing of long vehicles in parallel parking.
      const minX=4.60+.6*Math.max(0,vehicle.length-4.5)
      const along=side?(i===1?Math.max(-.62,minX-bay.x):-Math.sign(i)*(.62+skew*.32)):i===1?.08:-.12
      const lateral=i%2*.055-(side?.36:i>0?.39:-.32)*skew
      const parked=at(bay,along,lateral)
      if(Math.abs(parked.x)>(side?10.55:slope?11:11.9))continue
      cars.push({...parked,vip:!!options.vip?.includes(i),a:parked.a+(i===1&&!side?Math.PI:0)-skew*(i>0?6:-4)/DEG,l:4.44,w:1.86,color})
    }
  }
  for(const x of [-8.35,-6.85,6.85,8.35])cones.push({x,y:2.97,a:0,l:.41,w:.41})
  if(options.marker)cones.push({x:start.x-lead,y:start.y+1.8,a:0,l:.44,w:.44,marker:true})
  const entry=options.approach?at(start,-options.approach):null
  if(entry)cones.push({x:start.x,y:start.y+1.8,a:0,l:.44,w:.44,blue:true})
  const traffic=options.traffic?{x:-10.5,y:8.16,a:0,l:4.44,w:1.86,color:'red',speed:options.traffic}:null
  return {id,vehicle,maxHits,turnDegrees:Math.round(theta*DEG),entry,start,end,goal,steps,total,route,cars,bays,cones,lead,carWidth,traffic,limit:12.88}
}
export function bodyAt(p,s,pad=0){
  return {...at(p,s.vehicle.center),l:s.vehicle.length+pad*2,w:s.carWidth+pad*2}
}
function boundary(body,s){
  const {left,right,top,bottom}=s.bounds??{left:-s.limit,right:s.limit,top:1.77,bottom:14.91}
  return corners(body,body.l,body.w).some(v=>v.x<left||v.x>right||v.y<top||v.y>bottom)
}
// Retain the actual object so a continuous scrape counts as one incident.
export function contact(p,s){
  const body=bodyAt(p,s)
  if(s.walker&&overlaps(body,s.walker))return {name:'行人',object:s.walker,fatal:true}
  let neighbor
  for(const o of s.cars)if(overlaps(body,o)){
    if(o.vip)return {name:'豪车',object:o,fatal:true}
    neighbor=o
  }
  if(s.traffic&&overlaps(body,s.traffic))return {name:'来车',object:s.traffic}
  if(boundary(body,s))return {name:s.open?s.basement?'围墙':'路沿':'场地边界',object:null}
  const wall=s.blocks?.find(o=>overlaps(body,o))
  if(wall)return {name:wall.name,object:wall}
  if(neighbor)return {name:'邻车',object:neighbor}
  const cone=s.cones.find(o=>overlaps(body,o))
  if(cone)return {name:'锥桶',object:cone,soft:true}
}
export function collision(p,s){return contact(p,s)?.name}
export function nearContact(p,s,object){
  const body=bodyAt(p,s,.10)
  return object?overlaps(body,object):boundary(body,s)
}
export function check(p,s){
  const q=at(p,s.vehicle.center)
  const distance=b=>(q.x-b.x)**2+(q.y-b.y)**2
  const g=s.open?s.spaces.reduce((a,b)=>distance(a)<distance(b)?a:b):s.goal
  const a=wrap(p.a-g.a), c=Math.abs(Math.cos(a)),b=Math.abs(Math.sin(a))
  const dx=q.x-g.x,dy=q.y-g.y
  const lateral=Math.abs(dx*Math.sin(g.a)-dy*Math.cos(g.a)),long=Math.abs(dx*Math.cos(g.a)+dy*Math.sin(g.a))
  const inside=lateral+s.carWidth*c/2+s.vehicle.length*b/2<=g.w/2&&long+s.vehicle.length*c/2+s.carWidth*b/2<=g.l/2
  const angle=(s.open?Math.min(Math.abs(a),Math.PI-Math.abs(a)):Math.abs(a))*DEG
  const wrong=!!s.open&&inside&&!g.target
  return {inside,lateral,long,angle,bay:g,wrong,ok:inside&&!wrong&&angle<=6,score:Math.max(0,Math.round(100-30*lateral-12*long-3*angle))}
}
