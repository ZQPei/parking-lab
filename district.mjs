import {parkedCar} from './bodywork.mjs'
import * as T from './vendor/three.module.min.js'
import {box,cylinder,group,batch,mesh,geom,material,canvasTexture,rod} from './model.mjs'
import {heightAt,entryY,rampStart,rampEnd} from './routes.mjs'
import {lotPaint} from './floor.mjs'

const white=0xe2e7e9,yellow=0xffbb11,slate=0x333f50,teal=0x197c87
const signs=new Map()
function sign(root,x,y,z,w,h,a,copy,bg='#1063a3'){
  const key=copy+bg
  if(!signs.has(key)){
    const map=canvasTexture(768,192,(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h)
      c.strokeStyle='#e5ffff';c.lineWidth=5;c.strokeRect(9,9,w-18,h-18)
      c.font='bold 112px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle'
      c.fillStyle='white';c.fillText(copy,w/2,h/2+5,w-65)
    })
    signs.set(key,new T.MeshBasicMaterial({map}))
  }
  const board=group(root,x,y,z);board.rotation.y=a
  box(board,slate,0,0,-.05,w+.04,h+.04,.08)
  const face=mesh(board,geom('district-sign',()=>new T.PlaneGeometry(1,1)),signs.get(key))
  face.scale.set(w,h,1)
}
function tree(root,x,z,i){
  cylinder(root,0x695449,x,1.12,z,.16,2.26,8)
  for(let j=0;j<3;j++){
    const leaf=mesh(root,geom('canopy',()=>new T.DodecahedronGeometry(1,0)),
      [0x508254,0x608f47,0x789d48][(i+j)%3],x+Math.sin(j*2)*.73,2.25+j*.55,z+Math.cos(j*2)*.56)
    leaf.scale.set(1.48,1.41,1.47);leaf.rotation.y=i+j
  }
}
function street(root,s){
  const underground=s.basement
  const x0=underground?-46:-32
  box(root,0x749553,underground?-67.5:-20,-.32,9,underground?43:145,.48,125)
  // Cover the above-ground turf only outside the sunken floor.
  if(underground){
    for(const z of [-18.5,37.5])box(root,0x749553,-32.5,-.32,z,27,.48,48)
    box(root,0x505863,-51.5,-.09,11.5,11,.18,49)
    for(const side of [-1,1]){
      const x=side===1?-46:-57
      for(const [z,d] of side===1?[[-3.75,18.5],[24.75,22.5]]:[[11.5,49]]){
        box(root,0xc7cacf,x+side*1.7,.052,z,3.4,.21,d)
        box(root,white,x-side*.26,.006,z,.11,.012,d)
      }
      box(root,yellow,-51.5+.11*side,.006,11.5,.09,.012,49)
      for(let i=0;i<8;i++){
        const z=-10+i*6
        if(side<0||Math.abs(z-entryY)>11)tree(root,x+2*side,z,i)
      }
    }
    for(let i=0;i<12;i++)box(root,white,-56.38+i*.89,.007,3.18,.47,.014,2.7)
    for(const z of [16.9,24.5,32,-5]){
      box(root,white,-50,.009,z,.28,.012,1.85)
      for(const f of [-1,1])box(root,white,-50+f*.31,.009,z-1.18,.27,.012,1).rotation.y=f*.73
    }
    sign(root,-44.66,2.75,14.94,3.1,.95,-.5,'P   B1  →')
    cylinder(root,slate,-44.66,1.15,14.94,.07,2.3)
    for(const x of [-58,-45])for(const z of [-9,21,33]){
      cylinder(root,slate,x,3.1,z,.081,6.2)
      box(root,slate,x+(x===-58?1:-1),6.16,z,2,.094,.14)
      box(root,white,x+(x===-58?2:-2),6.06,z,.83,.15,.41)
    }
    for(let i=0;i<7;i++){
      const x=-78+i*12,h=11+(i*13%8)
      box(root,i%2?0xb4beca:0xd1cbbf,x,h/2,-21,11,h,12)
      for(let j=2;j<h;j+=2.4)box(root,0x526e83,x,j,-14.98,9.8,1.22,.08)
    }
  }else{
    for(let i=0;i<9;i++)for(const z of [-2.1,38.1])tree(root,-21+i*5.5,z,i)
    for(let i=0;i<7;i++)tree(root,21,1+i*5.6,i)
  }
  const joints=underground?[x0,rampStart,rampEnd,-19]:[x0,-19]
  for(let i=1;i<joints.length;i++){
    const l=joints[i-1],r=joints[i],mid=(l+r)/2
    const ramp=group(root,mid,heightAt(s,mid),entryY)
    ramp.rotation.z=Math.atan2(heightAt(s,r)-heightAt(s,l),r-l)
    const len=(r-l)/Math.cos(ramp.rotation.z)
    box(ramp,0x4a5460,0,-.096,0,len+.02,.19,8)
    for(const f of [-1,1]){
      box(ramp,white,0,.004,f*3.49,len,.008,.12)
      box(ramp,0xb2b9bb,0,underground?1.21:.09,f*4.18,len,underground?2.68:.24,.36)
      box(ramp,yellow,0,underground?.55:.2,f*4,len,.12,.04)
      if(underground)for(let j=-len/2+.5;j<len/2;j+=1.5){
        box(ramp,material(0xefffff,'lit'),j,1.06,f*3.99,.38,.11,.05)
      }
    }
    if(len>8)for(let j=-len/2+.5;j<len/2;j+=.6)box(ramp,0x68717c,j,.007,0,.064,.01,6.7)
  }
  const gateX=x0+(underground?4:7.5)
  for(const f of [-1,1]){
    box(root,slate,gateX,1.68,entryY+f*4.24,.48,3.4,.48)
    for(let j=0;j<4;j++)box(root,yellow,gateX,.32+j*.39,entryY+f*4.24,.52,.18,.52)
  }
  for(const f of [-1,1])sign(root,gateX-.33,2.98,entryY+f*4.25,2.55,.74,-Math.PI/2,underground?'B1  ↘':'P  入口')
  return gateX
}
export function createDistrict(world){
  const root=group(world),roof=group(world),portal=group(world)
  const floor=canvasTexture(2048,2048)
  const mat=new T.MeshLambertMaterial({map:floor})
  function setup(s){
    for(const part of [root,roof,portal]){
      part.visible=!!s.open
      for(const inst of part.children)inst.dispose()
      part.clear()
    }
    if(!s.open)return
    const gateX=street(root,s)
    const y=heightAt(s,0),base=group(root,0,y,0)
    const c=floor.image.getContext('2d')
    c.setTransform(2048/38,0,0,2048/36,1024,0);lotPaint(c,s);floor.needsUpdate=true
    const deck=mesh(base,geom('garage',()=>new T.PlaneGeometry(38,36)),mat,0,0,18)
    deck.rotation.x=-Math.PI/2;deck.castShadow=false
    for(const o of s.cars){
      const obj=parkedCar(base,o)
      obj.position.set(o.x,0,o.y);obj.rotation.y=-o.a
    }
    const wall=(x,z,w,d)=>{
      box(base,0xc5cbd0,x,s.basement?1.77:.08,z,w,s.basement?3.6:.18,d)
      if(s.basement){
        box(base,teal,x,1,z,w+.03,.72,d+.03)
        box(base,slate,x,.16,z,w+.034,.31,d+.034)
        box(base,yellow,x,1.5,z,w+.03,.09,d+.03)
      }
    }
    wall(0,-.18,38,.36);wall(0,36.18,38,.36);wall(19.18,18,.36,36)
    wall(-19.18,2.75,.36,5.5);wall(-19.18,24.75,.36,22.5)
    box(base,slate,0,.12,18,21.8,.24,.48)
    for(let x=-10.3;x<10.5;x+=.8)box(base,yellow,x,.126,18,.44,.252,.49)
    for(const f of [-1,1]){
      const x=f*10.9
      box(base,white,x,1.74,18,.76,3.48,.76)
      box(base,teal,x,1.78,18,.78,1.62,.78)
      for(let i=0;i<6;i++)box(base,i%2?yellow:slate,x,.095+i*.18,18,.79,.18,.79)
      for(const k of [-1,1])sign(base,x,2.5,18+k*.4,2.4,.66,k<0?Math.PI:0,k<0?'15 – 28':'01 – 14','#156e71')
    }
    if(s.basement){
      // A cutaway in chase view keeps the car visible as it passes below the entrance.
      box(portal,0x939d9e,-18.75,.34,18,.5,1,36)
      sign(portal,-19.03,.32,entryY,7,.83,-Math.PI/2,'B1     地下停车场     ↓','#156571')
      for(const f of [-1,1]){
        const z=entryY+4.28*f
        box(base,slate,-19.18,1.72,z,.52,3.44,.52)
        for(let j=0;j<6;j++)box(base,yellow,-19.18,.21+j*.42,z,.54,.19,.54)
      }
      box(roof,0x78828c,0,y+3.64,18,38,.16,36)
      for(let x=-17;x<=17;x+=4.25){
        box(roof,0xb2b9bc,x,y+3.38,18,.32,.36,36)
        for(const z of [4,9.5,15,21,26.5,32]){
          box(roof,slate,x,y+3.12,z,.43,.16,2.15)
          box(roof,material(0xe6fcff,'lit'),x,y+3.02,z,.39,.09,1.98)
        }
      }
      for(const z of [6,13,23,30])rod(roof,0xab403a,[-19,y+3.01,z],[19,y+3.01,z],.086)
      for(const z of [9.5,26.5]){
        sign(base,18.97,2.02,z,5.35,1.1,-Math.PI/2,z<18?'B1    15–28  →':'B1    01–14  ←','#126b73')
        if(z>18)sign(base,-18.97,2.02,26.5,5.35,1.1,Math.PI/2,'B1   01–14  →','#126b73')
        for(const x of [-7,7])sign(base,x,2.1,z<18?.04:35.96,4.8,1,z<18?0:Math.PI,'B1   PARKING','#176472')
      }
    }
    sign(roof,gateX,3.45,entryY,8.85,1.04,-Math.PI/2,s.basement?'P     地下车库     B1   ↓':'P     停车场入口     ↓')
    batch(root);batch(roof);batch(portal)
  }
  return {setup,roof,portal}
}
