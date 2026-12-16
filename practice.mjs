import {move,check,contact,bodyAt,overlaps,nearContact,wrap,clamp} from './physics.mjs'
export const lessonOptions={lead:2.25,marker:true,approach:10.5}
export function fresh(s){
  if(s.traffic)Object.assign(s.traffic,{x:-10.5,stopped:false})
  if(s.walker)Object.assign(s.walker,{y:s.walker.from,walking:false})
  return {p:s.entry??s.start,approach:!!s.entry,travel:0,v:0,t:0,gear:s.entry||s.open?1:-1,hits:0,hit:0,damage:[],contacts:new Set(),started:false,elapsed:0,closest:0,error:0,yaw:0,step:0,lock:0,still:0,done:false,brake:false}
}
function project(s,g){
  if(s.open)return
  if(g.approach){
    g.error=Math.abs(g.p.y-s.start.y)
    g.yaw=wrap(g.p.a-s.start.a)
    return
  }
  let best=Infinity,nearest
  for(const p of s.route){
    const d=(p.x-g.p.x)**2+(p.y-g.p.y)**2
    if(d<best){best=d;nearest=p}
  }
  g.closest=nearest.d
  g.error=Math.sqrt(best)
  g.yaw=wrap(g.p.a-nearest.a)
}
export function aligned(g,step){
  return step&&Math.abs(g.t-step.t)<(step.t===0?.095:.045)
}
// Contacts below 2 km/h and cones stop the car without panel damage.
// A passing vehicle's velocity contributes even if the player is stationary.
function impact(s,g,contact){
  const {object,name:hit,fatal,soft}=contact
  const traffic=!!object&&object===s.traffic
  const speed=traffic&&!object.stopped&&object.x<10.5?object.speed:0
  const relative=Math.hypot(g.v*Math.cos(g.p.a)-speed,g.v*Math.sin(g.p.a))
  const reverse=g.gear<0
  g.v=0;g.lock=g.gear;g.still=0
  if(traffic)object.stopped=true
  if(s.maxHits===undefined){
    g.hits++
    return {hit}
  }
  if(fatal)return {hit,failed:true}
  if(soft||relative*3.6<2)return {hit,damaged:false}
  if(g.contacts.has(object))return {hit,repeated:true}
  g.contacts.add(object)
  g.hits++
  const mark=damageLocation(s,g.p,object,reverse)
  const other=hit==='邻车'||traffic
  g.damage.push({...mark,other:other?object:null})
  return {hit,damaged:true,panel:mark.panel,other,failed:g.hits>s.maxHits}
}
// Project the obstacle onto the car's local frame to locate the scrape.
function damageLocation(s,p,o,reverse){
  const car=bodyAt(p,s),f=reverse?-1:1
  const nose={x:f*car.l/2,y:0,panel:reverse?'车尾':'车头'}
  if(!o)return nose
  const c=Math.cos(p.a),d=Math.sin(p.a)
  const x=(o.x-car.x)*c+(o.y-car.y)*d
  const y=(o.y-car.y)*c-(o.x-car.x)*d
  const a=o.a-p.a
  const gapX=Math.abs(x)-(car.l+Math.abs(Math.cos(a))*o.l+Math.abs(Math.sin(a))*o.w)/2
  const gapY=Math.abs(y)-(car.w+Math.abs(Math.sin(a))*o.l+Math.abs(Math.cos(a))*o.w)/2
  if(gapX>gapY)return {x:Math.sign(x)*car.l/2,y:clamp(y,-.64,.64),panel:x>0?'车头':'车尾'}
  return {x:clamp(x,-car.l*.35,car.l*.35),y:Math.sign(y)*car.w/2,panel:y>0?'右侧':'左侧'}
}
function moveHazards(s,g,dt){
  const walker=s.walker
  if(walker&&g.p.x>=-30&&walker.y<walker.to){
    const y=Math.min(walker.to,walker.y+dt*walker.speed)
    // A pedestrian waits at the edge of a stopped vehicle, never walks into it.
    walker.walking=!overlaps(bodyAt(g.p,s,.06),{...walker,y})
    if(walker.walking)walker.y=y
    if(walker.y===walker.to)walker.walking=false
  }
  const red=s.traffic
  if(red&&red.x<10.5){
    const x=Math.min(10.5,red.x+dt*red.speed)
    if(overlaps(bodyAt(g.p,s),{...red,x})){
      if(!red.stopped)return impact(s,g,{name:'来车',object:red})
    }else{
      red.x=x;red.stopped=false
    }
  }
}
// Events are consumed by the controller. Only guided lessons can stop at waypoints.
export function advance(s,g,dt,drive,assisted,slow){
  if(g.done)return
  if(!g.started&&!drive)return
  if(!g.started)g.started=true
  g.elapsed+=dt
  for(const o of g.contacts)if(!nearContact(g.p,s,o))g.contacts.delete(o)
  const incident=moveHazards(s,g,dt)
  if(incident)return incident
  if(g.v*drive<0)g.v=0
  if(!g.v&&drive){g.gear=drive;g.still=0}
  const cap=slow?.68:drive>0?(s.open?(g.p.x<-21?4.9:3.2):2.15):1.65
  if(g.approach&&((!assisted&&drive<0)||g.p.x>s.start.x)){g.approach=false;project(s,g)}
  g.v=drive?clamp(g.v+drive*dt*2.6,-cap,cap):Math.sign(g.v)*Math.max(0,Math.abs(g.v)-dt*6.5)
  if(g.v){
    let d=g.v*dt
    const step=s.steps[g.step]
    let halt=false
    if(assisted&&g.approach&&d>0&&s.start.x>=g.p.x&&g.p.x+d>=s.start.x){
      d=s.start.x-g.p.x
      halt=true
    }else if(assisted&&!g.approach&&d<0&&aligned(g,step)&&g.error<.25&&Math.abs(g.yaw)<.13){
      const {stop}=step
      const left=(g.p.x-stop.x)*Math.cos(stop.a)+(g.p.y-stop.y)*Math.sin(stop.a)
      if(left>=-.001&&left<=-d+.00001&&step.to-g.closest<.15){
        d=-Math.max(0,left);halt=true
      }
    }
    const next=move(g.p,d,g.t,s.vehicle),hit=contact(next,s)
    if(hit)return impact(s,g,hit)
    g.p=next;g.travel+=d;project(s,g)
    if(halt&&g.approach){
      g.approach=false;g.v=0;g.lock=1
      return {approached:true}
    }
    if(halt){
      g.step++;g.v=0;g.lock=-1
      return {checkpoint:g.step}
    }
    // Without automatic stops, use the closest route position for the lesson text.
    if(!assisted&&!s.open&&!g.approach)g.step=s.steps.filter(step=>g.closest>=step.to-.025).length
  }
  if(g.started&&!g.v){
    if(!assisted&&g.approach&&g.p.x>=s.start.x-.25){g.approach=false;project(s,g)}
    const info=check(g.p,s)
    if(info.ok&&(!assisted||Math.abs(g.t)<.01)){
      g.still+=dt
      if(g.still>=.56)return {finish:info}
    }else g.still=0
  }
}
// Pause at zero when steering through centre. Holding the same key continues the turn.
export function keyTurn(t,dir,dt,hold){
  if(!dir)return {t,hold:0}
  if(hold>0)return {t:0,hold:Math.max(0,hold-dt)}
  const next=t+dir*dt*1.58
  if(t*dir<0&&next*dir>=-.045)return {t:0,hold:.36}
  return {t:clamp(next,-1,1),hold:0}
}
export function lesson(s,g,assist){
  const side=s.id===1,slope=s.id===2
  if(g.done)return [7,'停车完成','车身已在线内。可以关闭分步停车，再练一次。']
  const stop=assist?'到点会自动停下。':'到点按空格刹车。'
  if(!g.approach&&g.step===0&&g.p.x>s.start.x+.2&&Math.abs(g.yaw)<.035)
    return [2,'超过了蓝桶，慢慢退回','保持前轮回正，直线倒车。蓝桶回到右镜中央后，继续退到橙桶抵达同一位置。','down']
  if(g.hit>0||g.error>.38||Math.abs(g.yaw)>.17)return [g.approach?1:2,'调整一下位置','点击「撤回」回到上次起步处，再观察右镜里的锥桶和车身。','undo']
  if(g.approach){
    if(g.t!==0)return [1,'先把方向盘回正','按 C 或点击方向盘，保持车身与车道平行，再向前开。','center']
    if(s.start.x-g.p.x<1.55)return [1,'看右镜，准备停车','蓝桶移到右镜中央附近，与右后轮并排时停车。'+stop,assist?'up':'brake']
    return [1,'先前进，找起倒点','按住 W 或 ↑，沿车道直行。经过 08 号位，看右镜，等蓝桶移到镜面中央附近再停。','up']
  }
  if(g.step===0){
    if(g.t!==0)return [2,'先回正，再直线倒车','点击方向盘或按 C 回正。现在转向，车尾会过早靠近右侧邻车。','center']
    if(s.lead-g.closest<.65)return [2,'橙桶靠近镜面中央','橙桶移到刚才蓝桶的位置，右后轮与它并排时，停下准备向右打满。'+stop,assist?'down':'brake']
    return [2,'看右镜，直线倒车','记住蓝桶在右镜里的位置。松开前进键，按住 S 或 ↓ 直退，等橙桶移到同一位置。','down']
  }
  if(g.step===1){
    if(g.t!==1)return [3,'现在向右打满','右镜里橙桶已与右后轮并排。松开倒车键，按住 D 或 → 向右打满。','right']
    if(s.steps[1].to-g.closest<.8)return [4,side?'准备停车，向左反打':'准备停车，回正前轮',side?
      '后车已到画面左上角，车位编号移到中央附近。'+stop:
      '右镜中白线正沿车身向远处延伸。用左镜核对另一侧，车身平行时停车。'+stop,assist?'down':'brake']
    if(side)return [4,'看倒车影像，车尾入位','按 S 慢退。等后车移到画面左上角，地面编号靠近中央，车身约斜入 '+s.turnDegrees+'° 时停车。','down']
    return [4,'看右镜，准备回正','按 S 慢退。看右侧车身与'+(slope?'斜库线':'白色库线')+'，等白线从斜穿车尾转为顺着车身延伸。','down']
  }
  if(g.step===2){
    if(g.t!==s.steps[2].t)return side?
      [5,'车尾入位，向左反打','松开倒车键，留意车头与前车的间距。按住 A 或 ←，回到中点后继续按住，向左打满。','left']:
      [5,'车身平行，立即回正','对照两侧后视镜，确认车身与'+(slope?'斜库线':'库线')+'平行。松开倒车键，按 C 或点方向盘回正。','center']
    if(s.total-g.closest<.8)return [6,'准备停稳',side?
      '右镜里路沿已顺着车身延伸，看倒车影像确认后车距离。'+stop:
      '影像中黄黑挡车器接近下沿，确认车头已过库口。'+stop,assist?'down':'brake']
    return side?[6,'看右镜，等车身摆正','按 S 继续倒车，右镜中车身与路沿平行时停车，注意倒车影像里的后车距离。','down']:
      [6,'看倒车影像，直线入库','按 S 直退。影像里两侧库线应对称。后方挡车器接近画面下沿、车头过库口时停车。','down']
  }
  if(!check(g.p,s).ok)return [7,'微调停车位置','观察车身与库线，前进或倒车调整，确保车身完全入位。']
  if(g.t!==0)return [7,'停稳，回正前轮','右镜中车身已与路沿平行。松开倒车键，按 C 或点击方向盘回正。','center']
  return [7,'保持停车','车身已经在库内，松开倒车键，保持静止。','brake']
}
