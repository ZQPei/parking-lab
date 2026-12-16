import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from './vendor/three.module.min.js'
import {vehicles} from './vehicles.mjs'

// Static plate and contact-shadow textures only need a drawing surface at
// import time. Exercise the actual Three.js buffers without a GPU in Node.
const ctx={fillRect(){},fillText(){},beginPath(){},roundRect(){},fill(){}}
globalThis.document={createElement(){return {getContext:()=>ctx}}}
const {playerModel,car}=await import('./bodywork.mjs')
delete globalThis.document

for(const v of vehicles){
  test(v.name+' · 车模尺寸、轮轴、灯组与停车参数一致',()=>{
    const {root,wheels,tail,backup}=playerModel(new T.Scene(),v)
    const bounds=new T.Box3(),lights=new Set()
    root.updateMatrixWorld()
    root.traverse(o=>{
      if(!o.isMesh||o.material.transparent)return
      lights.add(o.material)
      const geom=o.geometry
      for(const name of ['normal','position'])assert.ok(geom.attributes[name].array.every(Number.isFinite))
      geom.computeBoundingBox()
      bounds.union(geom.boundingBox.clone().applyMatrix4(o.matrixWorld))
    })
    assert.ok(lights.has(tail)&&lights.has(backup)&&tail!==backup)
    // Plates, exhaust tips and mirror caps extend slightly beyond the body.
    assert.ok(Math.abs(bounds.max.x-v.length/2)<.05)
    assert.ok(Math.abs(bounds.min.x+v.length/2)<.05)
    assert.ok(bounds.max.z>=v.width/2&&bounds.max.z<v.width/2+.21)
    assert.ok(Math.abs(bounds.min.z+bounds.max.z)<.001)
    assert.ok(Math.abs(bounds.max.y-v.height)<.025)
    assert.ok(Math.abs(bounds.min.y)<.001)
    assert.equal(wheels.length,4)
    assert.equal(new Set(wheels.map(w=>w.disc)).size,4)
    for(const x of [-v.center,v.wheelbase-v.center]){
      const axle=wheels.filter(({joint})=>Math.abs(joint.position.x-x)<.00001)
      assert.equal(axle.length,2)
      assert.equal(axle[0].joint.position.z,-axle[1].joint.position.z)
      for(const {joint,disc} of axle){
        assert.equal(disc.parent,joint)
        assert.equal(joint.position.y,v.tyre)
      }
    }
  })
}
test('相邻车辆复用网格，行驶中的轮子保持独立',()=>{
  const scene=new T.Scene()
  const a=car(scene,'red'),b=car(scene,'blue')
  const geometry=root=>{
    const result=[]
    root.traverse(o=>{if(o.isMesh)result.push(o.geometry.id)})
    return result
  }
  assert.deepEqual(geometry(a.root),geometry(b.root))
  a.wheels[0].disc.rotation.z=.5
  assert.equal(Math.abs(b.wheels[0].disc.rotation.z),0)
})
