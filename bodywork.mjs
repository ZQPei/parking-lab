import * as T from './vendor/three.module.min.js'
import {group,box,rod,mesh,geom,shadow,plate,canvasTexture} from './model.mjs'
import {stock,vehicleById} from './vehicles.mjs'
import {mix,sat,smooth,sides,steps,finish,trim,black,glass,piano,chrome,white,patch,grid,skin,oval,fuse,wheelSet} from './finish.mjs'
import {fascias} from './fascias.mjs'

// Normalized longitudinal stations. The outer two locate the base of
// the glass, the inner two mark the roof. The crown is curved between them.
const profiles={
//             waist, nose,   rear screen   roof    front screen, side pillars
  stock:  [.635,.493,  -.77,-.39,.117,.552, [-.071]],
  jazz:   [.572,.436,  -.925,-.76,.105,.668,[-.595,-.09,.424]],
  golf:   [.612,.484,  -.94,-.754,.151,.568,[-.552,-.073]],
  bmw3:   [.644,.523,  -.728,-.35,.112,.492,[-.089]],
  model3: [.63,.457,   -.82,-.274,.088,.583,[-.075]],
  m4:     [.651,.521,  -.775,-.325,.081,.472,[-.158]],
  p911:   [.638,.416,  -.879,-.254,.037,.448,[-.183]],
  mx5:    [.662,.482,  -.55,-.45,-.022,.315,[]],
  g63:    [.586,.548,  -.97,-.925,.305,.448,[-.548,-.067]],
  rav4:   [.609,.506,  -.942,-.753,.222,.563,[-.603,-.103]],
  alphard:[.555,.482,  -.954,-.86,.353,.754,[-.593,.021,.501]],
  l9:     [.611,.518,  -.937,-.779,.235,.577,[-.566,-.05]]
}
const colors={silver:0xa3aebb,ice:0xe3e7ef,blue:0x24548e,red:0xb82928,gray:0x454b56}
const hump=t=>Math.exp(-t*t)

function coach(v,low){
  const id=v.id,square=id==='g63',open=id==='mx5',classic=id==='p911'
  const suv=v.category==='utility',sport=v.category==='sport',van=id==='alphard'
  const upright=square||van,hatch=suv||id==='jazz'||id==='golf',ev=id==='model3'
  const spare=square?.136:0
  const L=v.length/2-spare,W=v.width/2,H=v.height
  const [waist,nose,a,b,c,d,posts]=profiles[id]
  const rear=-v.center-spare,front=rear+v.wheelbase,r=v.tyre
  const A=a*L,B=b*L,C=c*L,D=d*L
  const belt=H*waist,base=suv?.204:sport?.119:.143
  const shell=new T.Group(),paint=finish(v.color)
  const arch=r+(suv?.065:.04)
  const xs=new Set(steps(low?16:38,t=>mix(-L,L,t)))
  const arcs=[]
  for(const axle of [rear,front]){
    const arc=steps(low?10:24,u=>axle-arch*Math.cos(u*Math.PI))
    arcs.push(arc)
    for(const x of arc)xs.add(x)
    for(const f of sides)xs.add(axle+f*(arch+.018))
  }
  for(const f of sides)for(const d of [.038,.114,.243,.412])xs.add(f*(L-d))
  const stations=[...xs].sort((a,b)=>a-b)
  const width=square?.963:van?.958:classic?.867:.933
  const round=square?.099:van?.226:classic||open||ev?.392:.333

  // The bonnet, door skins and both fascias share the very same perimeter.
  // t runs from shoulder to sill. f is signed across the nose or the tail.
  function deck(x,z){
    const u=sat((x-D)/(L-D)),q=sat((A-x)/(L+A))
    const bias=-.022*x/L
    const rearDrop=hatch?.044:classic?.122:.056
    const h=belt+bias+(nose*H-belt+.022)*(.48*u+.52*u**3)-q*q*rearDrop
    const haunch=hump((x-rear)/.65),wing=hump((x-front)/.61)
    const flare=(sport?.069:.035)*haunch+(classic?.127:open?.099:.039)*wing
      +(classic?.09:open?.053:.02)*u
    const ridge=classic?mix(.883,.792,u):.88
    return h-.035*z*z+flare*hump((Math.abs(z)-ridge)/(classic?.282:.218))
      +.011*u*hump((Math.abs(z)-.57+.15*u)/.073)
  }
  function point(x,f,t,offset=0){
    const end=Math.sign(x),dist=Math.max(0,L-Math.abs(x))
    const zone=sat(1-dist/(round*1.52+.136))
    const k=Math.abs(f),corner=round*(.21*k*k+.79*k**9)
    const profile=.061*Math.exp(-t*10)+.035*hump((t-.418)/.16)+.072*t**8
    const px=x-end*zone**1.25*(corner+profile)
    const axle=Math.min(Math.abs(x-front),Math.abs(x-rear))
    const shoulder=.042*Math.exp(-t*12)+.022*hump((t-.48)/.237)+.041*t**5
    const flare=.031*hump(axle/.57)
    const taper=.012*zone**2
    const side=W-taper-(.026-flare)-shoulder+.004*hump((t-.168)/.06)
    const floor=base+.032*zone
    return [px+end*offset,mix(deck(x,k),floor,t),side*f]
  }
  function top(x,f,lift=0){
    const p=point(x,f,0)
    p[1]+=lift
    return p
  }
  function flank(x,f,t,lift=0){
    const p=point(x,f,t)
    p[2]+=f*lift
    return p
  }
  const bands=low?[0,.12,.31,.69,1]:[0,.037,.084,.15,.185,.227,.38,.53,.7,.82,.936,1]
  const across=(low?[-1,-.9,-.71,-.46,0,.46,.71,.9,1]:
    steps(24,t=>Math.sin((t-.5)*Math.PI)))
  skin(shell,paint,stations,across,top)
  for(const dir of sides){
    patch(shell,paint,across.map(f=>bands.map(t=>point(dir*L,f,t))))
    const cut=x=>{
      const dx=Math.min(Math.abs(x-rear),Math.abs(x-front))
      if(dx>arch+.00001)return 1
      const height=r+Math.sqrt(Math.max(0,arch*arch-dx*dx))
      const high=point(x,1,0)[1]
      return sat((high-height)/(high-point(x,1,1)[1]))
    }
    skin(shell,paint,stations,bands,(x,t)=>flank(x,dir,t),cut)
    for(const [i,arc] of arcs.entries()){
      const axle=i?front:rear
      // Rolled lip and a dark inner liner, including the two vertical returns.
      const lip=[axle-arch-.018,...arc,axle+arch+.018]
      patch(shell,black,lip.map(x=>{
        const [u,y,z]=flank(x,dir,cut(x))
        return [[u,y,z],[u,y-.008,dir*(W-.27)]]
      }))
      patch(shell,suv&&!van?trim:paint,lip.map((x,j)=>{
        const [u,y,z]=flank(x,dir,cut(x))
        const theta=(j-1)*Math.PI/(arc.length-1)
        const w=suv&&!van?.055:.024
        return [[0,0],[.24,.012],[1,.004]].map(([k,d])=>
          [u-w*k*Math.cos(theta),y+w*k*Math.max(0,Math.sin(theta)),z+dir*d])
      }))
    }
    const from=rear+arch+.015,to=front-arch-.015
    patch(shell,suv?trim:paint,steps(10,t=>{
      const x=mix(from,to,t)
      return [[.849,.004],[.923,.026],[.983,.035],[1,-.019]].map(([q,l])=>flank(x,dir,q,l))
    }))
    grid(shell,van||square?chrome:black,8,1,(u,t)=>flank(mix(from,to,u),dir,.978+.022*t,.037))
  }
  box(shell,black,0,base+.197,0,2*L-.846,.313,2*W-.54)
  for(const dir of sides)grid(shell,black,low?8:24,1,(u,t)=>{
    const [x,y,z]=point(dir*L,2*u-1,1)
    return [x-t*.372*dir,y,z*(1-t*.26)]
  })

  // A bowed windscreen and a continuous curved roof. Glass is inset from
  // painted A/C pillars and given its own perimeter seal.
  const crown=square?.029:.056
  function roofLine(x){
    const lift=H-crown
    const rearH=deck(A,width)-.014,frontH=deck(D,width)-.013
    const end=lift-(square?.016:hatch?.042:classic?.089:.052)
    if(x<B){
      const t=sat((x-A)/(B-A))
      return mix(rearH,end,t+(hatch?.08:classic?.03:.056)*t*(1-t))
    }
    if(x>C){
      const t=sat((D-x)/(D-C))
      return mix(frontH,end,t+.071*t*(1-t))
    }
    const u=(x-B)/(C-B)
    return mix(lift,end,(2*u-1)**2)
  }
  function rail(x){
    const y=roofLine(x),q=sat((y-deck(x,width))/(H-belt-crown))
    const foot=top(x,width)
    return [foot[0],y,foot[2]-(square?.032:van?.068:sport?.166:.143)*q+.012*q*(1-q)]
  }
  function roof(x,z,lift=0){
    const [u,y,w]=rail(x),f=1-z*z
    const bow=square?.008:.087
    const curve=bow*(sat((x-C)/(D-C))-sat((B-x)/(B-A)))
    return [u+curve*f,y+crown*(.66*f+.34*(1-z**6))+lift,z*w]
  }
  function roofPanel(mat,l,r,span=1,lift=0,n=5){
    grid(shell,mat,low?2:n,low?6:16,(u,t)=>roof(mix(l,r,u),(2*t-1)*span,lift))
  }
  function windowPane(l,r){
    roofPanel(open?black:paint,l,r)
    roofPanel(black,mix(l,r,.026),mix(l,r,.976),.963,.006)
    roofPanel(glass,mix(l,r,.059),mix(l,r,.932),.939,.012)
  }
  windowPane(C,D)
  if(!open){
    windowPane(A,B)
    roofPanel(id==='m4'?piano:paint,B,C,1,0,low?3:14)
    if(ev){
      roofPanel(glass,B,C,.956,.006,16)
      roofPanel(black,-.24,-.178,.958,.012)
    }else if(!classic&&!square&&id!=='jazz'&&id!=='m4'){
      const panels=van||id==='l9'?[[.12,.45],[.59,.917]]:[[.28,.89]]
      for(const [l,r] of panels){
        roofPanel(black,mix(B,C,l),mix(B,C,r),.796,.007,9)
        roofPanel(glass,mix(B,C,l+.012),mix(B,C,r-.012),.769,.011,9)
      }
    }
  }else{
    const leather=0x702f26
    box(shell,black,-.245,belt+.001,0,1.633,.039,1.44)
    for(const f of sides){
      const seat=group(shell,-.593,belt+.095,f*.368)
      seat.rotation.z=.19
      oval(seat,leather,0,0,0,.093,.224,.24)
      oval(seat,black,0,.196,0,.088,.111,.147)
      oval(seat,leather,.031,.196,0,.076,.097,.129)
      for(const s of sides)oval(seat,leather,.038,.009,s*.192,.079,.167,.061,12)
      oval(shell,trim,-.85,belt+.055,f*.369,.117,.174,.182)
    }
    oval(shell,trim,.411,belt+.043,0,.191,.082,.722)
    const steering=mesh(shell,geom('open-wheel',()=>new T.TorusGeometry(.139,.015,7,24)),black,.184,belt+.113,-.365)
    steering.rotation.y=Math.PI*.44
    rod(shell,trim,[.177,belt+.116,-.492],[.177,belt+.116,-.238],.02)
    oval(shell,black,.18,belt+.111,-.365,.039,.059,.059)
  }
  for(const f of sides){
    function sidePane(x,t,d=0){
      const foot=top(x,width,-.009),cap=rail(x)
      const z=mix(foot[2],cap[2],t)+.067*t*(1-t)+d
      return [mix(foot[0],cap[0],t),mix(foot[1],cap[1],t),f*z]
    }
    if(!open){
      const railXs=[...steps(low?3:9,t=>mix(A,B,t)).slice(0,-1),
        ...steps(low?4:14,t=>mix(B,C,t)).slice(0,-1),...steps(low?3:10,t=>mix(C,D,t))]
      patch(shell,paint,railXs.map(x=>steps(low?2:5,t=>sidePane(x,t))))
      const l=A+(square?.12:van?.206:hatch?.285:classic?.532:.451)
      const r=D-(square?.099:.142)
      const frames=steps(low?18:46,t=>mix(l,r,(1-Math.cos(t*Math.PI))/2))
      function opening(x,u,edge,offset){
        const span=Math.max(.005,rail(x)[1]-top(x,width)[1]+.009)
        const lower=(.023+edge+(square?.038:.087)*hump((x-l)/.29)+.016*hump((r-x)/.11))/span
        const upper=1-(.048+edge+.055*hump((x-l)/.26))/span
        const pinch=smooth(Math.min(r-x,x-l)/(square?.045:.166))
        const mid=sat((lower+upper)*.5)
        const t=mid+(u-.5)*Math.max(.002,upper-lower)*Math.sqrt(pinch)
        return sidePane(x,sat(t),offset)
      }
      const surround=van||id==='bmw3'||id==='l9'||id==='golf'?chrome:black
      patch(shell,surround,frames.map(x=>steps(low?2:4,t=>opening(x,t,0,.006))))
      patch(shell,glass,frames.slice(1,-1).map(x=>steps(low?2:4,t=>opening(x,t,.018,.013))))
      for(const post of posts){
        const delta=post>0?-.066:post<-.45?.086:-.066
        const w=post<-.4?.035:.051
        grid(shell,black,2,5,(u,t)=>opening(L*post+delta*(t-.5)+(u-.5)*2*w,t,.008,.021))
      }
    }
    if(!low){
      const first=rear+arch+.111,last=front-arch-.105
      const split=(posts.find(p=>Math.abs(p)<.2)??0)*L
      const joints=sport?[first,last]:[first,split,last]
      for(const [i,x] of joints.entries()){
        const start=i===0&&!sport?rear+.055:i===joints.length-1?last+.054:x
        grid(shell,trim,22,1,(u,t)=>{
          const door=mix(start,x,smooth((u-.13)/.695))+.037*Math.sin(u*Math.PI)
          return flank(door+.008*(t-.5),f,u*.898,.004)
        })
      }
      for(const x of sport?[first+.125]:[van?split-.174:rear+.327,split+.176]){
        const [px,y,z]=flank(x,f,.237,.009)
        oval(shell,ev?black:trim,px,y,z,.102,.024,.012,12)
        oval(shell,ev?trim:van||square?chrome:paint,px,y+.008,z+f*.007,.097,.017,.018,12)
      }
      // Twin bonnet shut lines converge toward the nose.
      grid(shell,trim,22,1,(u,t)=>top(mix(D+.028,L-.087,u),f*(.695-.194*u+.006*t),.004))
      if(id==='m4'){
        grid(shell,piano,8,4,(u,t)=>top(mix(D+.133,front+.26,u),f*(.303+.137*t-.034*u),.009))
        for(const q of [.346,.39])grid(shell,trim,6,1,(u,t)=>top(mix(D+.14,front+.254,u),f*(q+.012*t-.034*u),.014))
      }
      if(square||id==='rav4'||id==='l9'){
        grid(shell,square?black:chrome,20,3,(u,t)=>roof(mix(B+.04,C-.064,u),f*(.885+.054*t),.013+.021*Math.sin(Math.PI*t)))
      }
      if(square||van)grid(shell,square?trim:chrome,28,1,(u,t)=>
        flank(mix(-L+.29,square?L-.37:.02,u),f,(square?.25:.19)+.031*t,.012))
    }
    const x=D-(square?.208:van?.58:.354),y=deck(x,width)+.093
    rod(shell,black,[x+.034,y-.094,f*(W-.126)],[x-.052,y-.02,f*(W+.075)],.028,8)
    oval(shell,black,x-.076,y,f*(W+.068),.081,.057,.122,low?8:16)
    oval(shell,paint,x-.062,y+.017,f*(W+.069),.072,.049,.12,low?8:16)
    if(!low){
      oval(shell,chrome,x-.143,y+.005,f*(W+.072),.017,.044,.093,12)
      oval(shell,white,x-.011,y-.001,f*(W+.103),.008,.006,.073,10)
    }
  }
  const tail=new T.MeshBasicMaterial({color:low?0xb81818:0xf52113,side:T.DoubleSide})
  const backup=new T.MeshBasicMaterial({color:low?0x626977:0x596471,side:T.DoubleSide})
  fascias({shell,id,low,L,W,A,B,belt,point,top,roof,tail,backup,paint,hatch,suv})
  fuse(shell)
  shell.position.x=spare
  return {shell,tail,backup,paint}
}
let parkedBody,parkedWheels
export function playerModel(parent,v){
  const root=group(parent)
  const {shell,tail,backup}=coach(v,false)
  root.add(shell)
  const floor=mesh(root,geom('ao',()=>new T.PlaneGeometry(5.36,2.61)),shadow,0,.01,0)
  floor.rotation.x=-Math.PI/2;floor.scale.set(v.length/4.44,v.width/1.86,1)
  const wheels=wheelSet(root,v,[-v.center,v.wheelbase-v.center],false)
  return {root,shell,wheels,tail,backup}
}

// Parked cars keep the collision size of the practice car and reuse one
// lighter set of geometry, including wheels, across every parking space.
export function car(parent,color){
  parkedBody??=coach(stock,true)
  const {shell,paint}=parkedBody
  const root=group(parent)
  const body=shell.clone()
  for(const part of body.children)if(part.material===paint)part.material=finish(colors[color])
  root.add(body)
  parkedWheels??=wheelSet(new T.Group(),stock,[-stock.center,stock.wheelbase-stock.center],true)
  const wheels=parkedWheels.map(w=>{
    const joint=w.joint.clone()
    root.add(joint)
    return {joint,disc:joint.children[0]}
  })
  const floor=mesh(root,geom('ao',()=>new T.PlaneGeometry(5.36,2.61)),shadow,0,.01,0)
  floor.rotation.x=-Math.PI/2
  return {root,wheels}
}


// Purple coupés with gold VIP plates are protected obstacles. Scale the
// visual body to the exact same footprint as the adjacent parking spaces use.
let luxury
export function parkedCar(parent,o){
  if(!o.vip)return car(parent,o.color).root
  if(!luxury){
    const v={...vehicleById('p911'),color:0x9d43e6}
    const root=new T.Group()
    const {shell}=coach(v,true)
    root.add(shell)
    const badge=new T.MeshBasicMaterial({map:canvasTexture(256,80,c=>{
      c.fillStyle='#ffda57';c.fillRect(0,0,256,80)
      c.fillStyle='#241432';c.font='bold 72px Arial';c.textAlign='center'
      c.fillText('V I P',128,66)
    })})
    for(const part of shell.children)if(part.material===plate)part.material=badge
    mesh(shell,geom('vip',()=>new T.PlaneGeometry(.815,.256)),badge,-.213,v.height+.012,0).rotation.x=-Math.PI/2
    wheelSet(root,v,[-v.center,v.wheelbase-v.center],true)
    const floor=mesh(root,geom('ao',()=>new T.PlaneGeometry(5.36,2.61)),shadow,0,.01,0)
    floor.rotation.x=-Math.PI/2
    root.scale.set(stock.length/v.length,1,stock.width/v.width)
    luxury=root
  }
  const clone=luxury.clone()
  parent.add(clone)
  return clone
}
