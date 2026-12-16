import * as T from './vendor/three.module.min.js'
import {group,mesh,box,cylinder,canvasTexture} from './model.mjs'
import {oval} from './finish.mjs'

// The feet follow the same crossing coordinate used by the collision system.
export function pedestrian(world){
  const root=group(world),torso=group(root,0,.89,0),limbs=[]
  const coat=0xff5418,navy=0x172337,skin=0xba7351,shoe=0xe7ecf3
  oval(torso,coat,0,.273,0,.227,.344,.149)
  cylinder(torso,coat,0,.203,0,.179,.37,16,1.16).scale.z=.132
  for(const y of [.146,.326])oval(torso,0xffeb95,0,y,0,.227,.034,.153)
  box(torso,navy,0,.288,-.155,.298,.345,.133)
  box(torso,0x375477,0,.237,-.234,.25,.149,.044)
  cylinder(torso,skin,0,.611,.017,.071,.145)
  oval(torso,skin,0,.752,.027,.119,.155,.123)
  oval(torso,navy,0,.847,.013,.131,.097,.137)
  oval(torso,navy,0,.804,.139,.129,.017,.103)
  for(const f of [-1,1]){
    const hip=group(torso,f*.106,.019,0),knee=group(hip,0,-.393,0)
    cylinder(hip,navy,0,-.207,0,.091,.419,10,.96)
    cylinder(knee,navy,0,-.204,0,.069,.407,10,1.19)
    oval(knee,shoe,0,-.439,.052,.083,.055,.155,12)
    const arm=group(torso,f*.232,.477,0)
    cylinder(arm,coat,0,-.14,0,.062,.326,12,1.18)
    cylinder(arm,coat,0,-.396,.056,.056,.253,12,1.12).rotation.x=-.43
    oval(arm,skin,0,-.516,.118,.052,.087,.061,10)
    limbs.push({f,hip,knee,arm})
  }
  return (person,ground)=>{
    root.visible=!!person
    if(!person)return
    root.position.set(person.x,ground,person.y)
    const phase=(person.y-person.from)*Math.PI/.72
    torso.position.y=.89+(person.walking?.027*Math.abs(Math.sin(phase)):0)
    for(const {f,hip,knee,arm} of limbs){
      const wave=person.walking?f*Math.sin(phase):0
      hip.rotation.x=-wave*.447
      knee.rotation.x=person.walking?Math.max(0,f*Math.cos(phase))*.69:.038
      arm.rotation.x=wave*.39
    }
  }
}

// Project a small paint scrape once per damaging impact. Markers belong to
// the driving model only, so the showroom and a restarted run stay clean.
export function paintDamage(){
  const map=canvasTexture(256,96,c=>{
    for(let i=0;i<18;i++){
      const x=17+(i*47)%95,y=17+(i*71)%61
      c.beginPath();c.moveTo(x,y);c.lineTo(148+i*5,y-9);c.lineTo(x+25,y+4)
      c.fillStyle=i%3?'#251b15cc':'#e1dfd9cb';c.fill()
    }
  })
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide})
  const plane=new T.PlaneGeometry(.39,.136),ray=new T.Raycaster()
  let previous,marks=[]
  return (model,damage,v)=>{
    if(previous!==damage){
      for(const mark of marks)mark.removeFromParent()
      previous=damage;marks=[]
    }
    if(marks.length>=damage.length)return
    const {shell}=model
    shell.updateWorldMatrix(true,true)
    for(const event of damage.slice(marks.length)){
      const end=event.panel==='车头'||event.panel==='车尾'
      const normal=end?new T.Vector3(Math.sign(event.x),0,0):new T.Vector3(0,0,Math.sign(event.y))
      const origin=new T.Vector3(event.x,end?v.height*.385:v.tyre*2.11,event.y)
      origin.addScaledVector(normal,.6).applyMatrix4(model.root.matrixWorld)
      ray.set(origin,normal.transformDirection(model.root.matrixWorld).negate())
      const hit=ray.intersectObject(shell,true)[0]
      const mark=mesh(model.root,plane,mat)
      marks.push(mark)
      if(!hit){mark.visible=false;continue}
      mark.position.copy(model.root.worldToLocal(hit.point))
      const n=hit.face.normal.clone()
      if(n.dot(mark.position)<0)n.negate()
      mark.position.addScaledVector(n,.011)
      mark.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n)
    }
  }
}
