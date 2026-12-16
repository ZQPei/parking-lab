import {parkedCar} from './bodywork.mjs'
import * as T from './vendor/three.module.min.js'
import {v,box,rod,mesh,cylinder,group,geom,material,canvasTexture,batch} from './model.mjs'
import {asphalt} from './paint.mjs'
import {createDistrict} from './district.mjs'
export function environment(world){
  world.background=new T.Color(0xb4d9ee)
  world.fog=new T.FogExp2(0xc4d9e5,.017)
  const sky=mesh(world,new T.SphereGeometry(118,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 dir;
      void main(){
        vec3 v=normalize(dir);
        float y=clamp(v.y*2.,0.,1.);
        vec3 c=mix(vec3(.87,.93,.97),vec3(.13,.47,.89),pow(y,.58));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.castShadow=sky.receiveShadow=false
  const sun=new T.DirectionalLight(0xfff3dc,2.04)
  sun.position.set(-11,20,16)
  sun.target.position.set(0,0,8)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-19,right:19,bottom:-16,top:16,near:1,far:52})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.0003;sun.shadow.normalBias=.022
  world.add(sun,sun.target,new T.HemisphereLight(0xe9f5ff,0xc2b9aa,1.68))
  const park=group(world)
  let seed=1
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const granite=0xcac9bc,black=0x32383d,amber=0xffb514
  box(park,0x71934b,0,-.153,8,140,.23,140)
  for(const sign of [-1,1]){
    const z=sign>0?15.06:1.6
    box(park,0xaaa99f,0,.042,z+sign*.8,37,.114,1.62)
    for(let j=-17;j<18;j++)box(park,granite,j,.071,z,.985,.145,.23)
    for(let j=-16;j<17;j+=2){
      box(park,0x898b83,j,.099,z+sign*.875,.013,.006,1.38)
      box(park,0x455159,j,.611,z+sign*2.2,.066,1.22,.066)
    }
    for(const y of [.4,.84,1.19])box(park,0x5b676d,0,y,z+sign*2.2,35,.055,.06)
    for(const j of [-11,7,12]){
      const pos=z+sign*1.7
      cylinder(park,black,j,2.6,pos,.072,5,10,.72)
      cylinder(park,0x727b82,j,.31,pos,.13,.52,10)
      rod(park,black,[j,4.71,pos],[j,5.2,pos-sign*.79],.045)
      box(park,black,j,5.19,pos-sign*1.03,.34,.121,.94)
      box(park,material(0xfff6d4,'lit'),j,5.122,pos-sign*1.05,.28,.03,.76)
    }
    for(let j=-16;j<16;j+=1.25)box(park,j%2===0?0x587e3e:0x557640,j,.38,z+sign*2.92,1.26,.82+rand()*.2,1.16)
    for(let x=-15;x<=15;x+=4.1)tree(park,x,z+sign*(3.44+rand()*1.3))
    for(let i=-6;i<=6;i++){
      const off=sign*13.04
      box(park,granite,off,.085,8.34+i,.27,.17,.99)
      if(i%2===0){
        cylinder(park,black,off,.48,8.34+i,.112,.91,12)
        for(const y of [.42,.71])cylinder(park,amber,off,y,8.34+i,.117,.15,12)
      }
    }
    for(const y of [2.7,7.8,13.8])tree(park,sign*16,y)
    box(park,0xa4a6a3,sign*15,-.035,8.3,4,.11,13.5)
  }
  function tree(parent,x,z){
    const h=3.42+rand()*1.76
    cylinder(parent,0x694836,x,h*.44,z,.179,h*.88,9,.53)
    for(let i=0;i<8;i++){
      const a=i*2.4,r=i<6?1.06:0
      const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r
      const py=h+rand()*.7+(i>=6?1.14:0)
      if(i<4)rod(parent,0x665141,[x,1.8,z],[px,py,pz],.068,6)
      const leaf=mesh(parent,geom('leaf',()=>new T.DodecahedronGeometry(1,0)),[0x567e36,0x759944,0x497338,0x64853e,0x82a54e][Math.floor(rand()*5)],px,py,pz)
      leaf.scale.set(1.08+rand()*.53,1.22+rand()*.64,1.26)
      leaf.rotation.set(rand(),rand(),rand())
    }
  }
  const signTexture=canvasTexture(1024,256,c=>{
    c.fillStyle='#1c2730';c.fillRect(0,0,1024,256)
    c.fillStyle='#ffcf32';c.fillRect(24,24,208,208)
    c.fillStyle='#1a242e';c.font='italic 900 190px Arial';c.fillText('P',58,199)
    c.font='italic 900 94px Arial';c.fillStyle='white';c.fillText('PARKING LAB',285,131)
    c.font='bold 32px Arial';c.fillStyle='#ffda48';c.fillText('D R I V I N G     A C A D E M Y',292,193)
  })
  const signMat=new T.MeshBasicMaterial({map:signTexture})
  for(const [x,z,angle] of [[14.63,8.15,-Math.PI/2],[-14.64,8,Math.PI/2],[3.35,16.5,Math.PI],[1,.13,0]]){
    const root=group(park,x,0,z);root.rotation.y=angle
    for(const u of [-1.66,1.66])box(root,black,u,1,0,.11,2.61,.11)
    box(root,black,0,2.2,0,4.8,1.2,.16)
    mesh(root,geom('sign',()=>new T.PlaneGeometry(4.79,1.195)),signMat,0,2.2,.09)
  }
  // Repeated window courses give the skyline depth in the driver view.
  const skyline=group(world)
  for(let j=0;j<30;j++){
    const a=j*.21,d=35+rand()*20,h=9+rand()*26,w=7+rand()*9
    const b=group(skyline,Math.cos(a)*d,0,8+Math.sin(a)*d)
    b.rotation.y=-a
    box(b,[0x9cabaf,0xb7b6aa,0xcbd1cd][j%3],0,h/2,0,10,h,w)
    box(b,0x8e9a9e,0,h+.53,0,6,1.1,w*.67)
    for(let k=2;k<h-1;k+=2.72)box(b,j%2?0x55758d:0x7292ab,0,k,0,10.04,1.66,w+.05)
    for(let i=-4;i<=4;i+=2)box(b,0xb8c2c2,i,h/2,0,.18,h,w+.096)
    for(let i=-w*.43;i<w*.5;i+=2.24)box(b,0xb3bec1,0,h/2,i,10.09,h,.16)
  }
  skyline.traverse(o=>{o.castShadow=false;o.receiveShadow=false})
  batch(skyline);batch(park)
  const roadMap=canvasTexture(3072,1536)
  const ground=mesh(world,new T.PlaneGeometry(32,16),new T.MeshLambertMaterial({map:roadMap}),0,0,8)
  ground.rotation.x=-Math.PI/2;ground.castShadow=false
  const numberMap=canvasTexture(512,220,c=>{
    c.fillStyle='#105697';c.fillRect(0,0,512,220)
    c.strokeStyle='white';c.lineWidth=8;c.strokeRect(12,12,488,196)
    c.font='bold 170px Arial';c.textAlign='center';c.fillStyle='white';c.fillText('P 08',256,170)
  })
  const numberMat=new T.MeshBasicMaterial({map:numberMap})
  const fixed=group(world)
  const district=createDistrict(world)
  function setup(s){
    for(const o of [ground,park,skyline,fixed])o.visible=!s.open
    district.setup(s)
    const span=s.open?46:19
    Object.assign(sun.shadow.camera,{left:-span,right:span,bottom:-span,top:span,far:s.open?130:52})
    sun.shadow.camera.updateProjectionMatrix()
    if(s.open){
      const x=s.basement?-19:-6
      sun.position.set(x-17,53,29);sun.target.position.set(x,0,14)
      return
    }
    sun.position.set(-11,20,16);sun.target.position.set(0,0,8)
    s.limit=12.88
    for(const inst of fixed.children)inst.dispose()
    fixed.clear()
    asphalt(roadMap.image.getContext('2d',{willReadFrequently:true}),s)
    roadMap.needsUpdate=true
    const sx=s.goal.x-(s.id===2?1.85:0)
    box(fixed,0x657580,sx,1.04,15.55,.07,2,.07)
    box(fixed,0x7a8489,sx,1.91,15.55,1.29,.56,.06)
    mesh(fixed,geom('number',()=>new T.PlaneGeometry(1.27,.54)),numberMat,sx,1.91,15.51).rotation.y=Math.PI
    for(const o of s.cars){
      if(Math.abs(o.x)>14)continue
      const obj=parkedCar(fixed,o)
      obj.position.set(o.x,0,o.y);obj.rotation.y=-o.a
    }
    if(s.id!==1)for(const o of s.bays){
      if(Math.abs(o.x)>13)continue
      const obj=group(fixed,o.x,0,o.y);obj.rotation.y=-o.a
      for(let dir of [-1,1]){
        box(obj,0x23282d,-2.39,.055,.72*dir,.21,.11,.8)
        for(let dx of [-.2,.2])box(obj,amber,-2.39,.063,.72*dir+dx,.218,.113,.158)
      }
    }
    for(const p of s.cones){
      box(fixed,0x262728,p.x,.04,p.y,.44,.08,.44)
      cylinder(fixed,p.blue?0x128aff:0xff5b12,p.x,.371,p.y,.188,.607,20,.16)
      cylinder(fixed,0xfffaff,p.x,.371,p.y,.13,.137,20,.74)
    }
    batch(fixed)
  }
  return {setup,roof:district.roof,portal:district.portal}
}
