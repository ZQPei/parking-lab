import {playerModel,car} from './bodywork.mjs'
import {pedestrian,paintDamage} from './street-users.mjs'
import {heightAt} from './routes.mjs'
import * as T from './vendor/three.module.min.js'
import {at,MAX,clamp,wrap} from './physics.mjs'
import {mesh,canvasTexture} from './model.mjs'
import {environment} from './environment.mjs'
import {cockpit} from './cockpit.mjs'
import {trajectory} from './paint.mjs'

export function renderer(canvas){
  const gl=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  gl.shadowMap.enabled=true
  gl.shadowMap.type=T.PCFSoftShadowMap
  gl.shadowMap.autoUpdate=false
  const world=new T.Scene(),build=environment(world)
  const fleet=new Map(),cab=cockpit(world),passing=car(world,'red')
  const person=pedestrian(world),damage=paintDamage()
  let hero
  const overhead=new T.OrthographicCamera(-10,10,9,-9,.1,105)
  overhead.up.set(0,0,-1)
  const camera=new T.PerspectiveCamera(52,1,.035,110)
  const lines=canvasTexture(1280,640)
  lines.generateMipmaps=false;lines.minFilter=T.LinearFilter;lines.anisotropy=1
  const overlay=mesh(world,new T.PlaneGeometry(32,16),new T.MeshBasicMaterial({map:lines,transparent:true,depthWrite:false}),0,.018,8)
  overlay.castShadow=overlay.receiveShadow=false;overlay.rotation.x=-Math.PI/2
  const inset=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const video=new T.MeshBasicMaterial({depthTest:false,depthWrite:false})
  inset.add(new T.Mesh(new T.PlaneGeometry(2,2),video))
  ortho.position.z=1
  function showFeed(rect){
    const {left,bottom,width,height}=rect
    gl.setViewport(left,bottom,width,height)
    gl.autoClear=false
    gl.render(inset,ortho)
    gl.autoClear=true
    gl.setViewport(0,0,canvas.clientWidth,h)
  }
  let current,ratio,h,previousGuide,previousPose
  function modelFor(vehicle){
    if(!fleet.has(vehicle)){
      const model=playerModel(world,vehicle)
      model.exhibit=model.root.clone()
      model.root.visible=false
      fleet.set(vehicle,model)
    }
    return fleet.get(vehicle)
  }
  function setup(s){
    if(current?.vehicle!==s.vehicle){
      if(hero)hero.root.visible=false
      hero=modelFor(s.vehicle)
    }
    if(current!==s){build.setup(s);current=s;previousPose=previousGuide=null}
    const w=canvas.clientWidth
    h=canvas.clientHeight
    ratio=w/h
    gl.setPixelRatio(Math.min(1.6,devicePixelRatio,1710/w))
    gl.setSize(w,h,false)
    camera.aspect=ratio
    const height=Math.max(17.5,(s.traffic?25.8:19.5)/ratio)
    Object.assign(overhead,{left:-height*ratio/2,right:height*ratio/2,top:height/2,bottom:-height/2})
    overhead.updateProjectionMatrix()
  }
  function paint(s,g){
    const v=s.vehicle,p=at(g.p,v.center),fp=g.view===1,top=g.view===0
    const widthScale=s.carWidth/1.86
    hero.root.scale.z=s.carWidth/v.width
    cab.root.scale.z=widthScale
    passing.root.visible=!!s.traffic
    if(s.traffic){
      passing.root.position.set(s.traffic.x,0,s.traffic.y)
      for(const {disc} of passing.wheels)disc.rotation.z=-(s.traffic.x+10.5)/.343
    }
    const front=at(g.p,v.wheelbase)
    const backY=heightAt(s,g.p.x),frontY=heightAt(s,front.x)
    const groundY=backY+(frontY-backY)*v.center/v.wheelbase,tilt=Math.atan2(frontY-backY,v.wheelbase)
    hero.root.position.set(p.x,groundY,p.y);hero.root.rotation.set(0,-p.a,tilt,'YXZ')
    person(s.walker,s.walker?heightAt(s,s.walker.x):0)
    damage(hero,g.damage,v)
    build.roof.visible=fp&&!!s.open
    build.portal.visible=!!s.basement&&(fp||!top&&p.x<-22)
    hero.root.visible=!fp
    cab.root.visible=false
    hero.tail.color.set(g.brake?0xff9481:0xf51c0b)
    hero.backup.color.set(g.gear===-1?0xfaffff:0x5a6572)
    for(const {joint,disc} of hero.wheels){
      if(joint.position.x>0)joint.rotation.y=-g.t*MAX
      disc.rotation.z=-g.travel/v.tyre
    }
    overlay.visible=!!g.guide&&!g.done
    const guideKey=[g.p.x,g.p.y,g.p.a,g.gear,g.t,g.started].join()
    if(overlay.visible&&guideKey!==previousGuide){
      previousGuide=guideKey
      trajectory(lines.image.getContext('2d'),s,g)
      lines.needsUpdate=true
    }
    const poseKey=[g.p.x,g.p.y,g.p.a,fp,s.traffic?.x,s.walker?.y].join()
    gl.shadowMap.needsUpdate=poseKey!==previousPose
    previousPose=poseKey
    world.fog.density=top?.004:s.basement&&p.x>-24?.008:.016
    if(fp||g.feed)video.map=cab.update(gl,g,hero.root,widthScale,fp,v)
    if(top){
      const x=clamp(p.x,-Math.max(0,overhead.right-2.8),Math.max(0,overhead.right-2.8))
      const pan=s.open?p.x:p.x-x,z=s.open?p.y:8.56
      overhead.position.set(pan,31,z);overhead.lookAt(pan,0,z)
      gl.render(world,overhead)
      if(g.feed)showFeed(g.rect)
      return
    }
    camera.near=.035
    if(fp){
      const eye=at(p,-.164,-.37*widthScale),aim=at({...eye,a:p.a+g.yawView},1)
      camera.fov=g.mirrorSide?(g.mirrorSide<0?32:21):clamp(84/Math.sqrt(ratio),62,92)
      const eyeY=groundY+v.seatLift+1.224-.164*Math.sin(tilt)
      camera.position.set(eye.x,eyeY,eye.y)
      camera.lookAt(aim.x,eyeY-Math.tan(.166+g.pitch-tilt*Math.cos(g.yawView)),aim.y)
    }else if(s.open){
      const focus=at(p,g.gear===1?2.1:-1.45)
      const dist=(10.4+Math.max(0,v.length-4.44))*Math.max(1,1.22/ratio)*g.zoom
      const elevation=clamp((g.gear===1?.63:.94)+g.pitch,.28,1.48)
      const pos=at({...focus,a:p.a+g.yawView},-Math.cos(elevation)*dist)
      camera.near=dist*.39
      camera.fov=57
      camera.position.set(pos.x,groundY+dist*Math.sin(elevation)+.54,pos.y)
      camera.lookAt(focus.x,groundY+.35,focus.y)
    }else{
      const turn=clamp(Math.abs(wrap(p.a-s.goal.a))/(Math.PI/2),0,1)
      const side=s.id===1
      const angle=g.yawView+(side?.82:turn*(s.id===2?1.28:.83))
      const dx=s.goal.x-p.x,dz=s.goal.y-p.y,d=Math.hypot(dx,dz)
      const weight=Math.min(.475+Math.max(0,6-d)*.036,4.18/(d||1))
      const focus={x:p.x+dx*weight,y:p.y+dz*weight}
      const dist=(9.53+Math.max(0,v.length-4.44)+Math.min(d,10)*(side?.555:.33))*Math.max(1,1.283/ratio)*g.zoom
      const elevation=clamp((side?.72:.98-.418*turn)+g.pitch,.23,1.49)
      camera.near=dist*.43
      const pos=at({...focus,a:p.a+angle},-Math.cos(elevation)*dist)
      camera.fov=53
      camera.position.set(pos.x,dist*Math.sin(elevation)+.35,pos.y)
      camera.lookAt(focus.x,.35,focus.y)
    }
    camera.updateProjectionMatrix()
    gl.render(world,camera)
    if(g.feed)showFeed(g.rect)
  }
  return {setup,paint,exhibit:v=>modelFor(v).exhibit}
}
