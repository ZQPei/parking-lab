import * as T from './vendor/three.module.min.js'
const materials=new Map()
const geometries=new Map()
export const v=(x,y,z)=>new T.Vector3(x,y,z)
export function group(parent,x=0,y=0,z=0){
  const o=new T.Group()
  parent.add(o)
  o.position.set(x,y,z)
  return o
}
export function geom(key,create){
  if(!geometries.has(key))geometries.set(key,create())
  return geometries.get(key)
}
export function material(color,kind='matte'){
  if(color.isMaterial)return color
  const key=color+kind
  if(!materials.has(key)){
    const mat=kind==='lit'?new T.MeshBasicMaterial({color}):new T.MeshPhongMaterial({
      color,shininess:kind==='metal'?46:6,
      specular:kind==='metal'?0x76797e:0x090a0b,
      side:T.DoubleSide
    })
    materials.set(key,mat)
  }
  return materials.get(key)
}
export function mesh(parent,geometry,mat,x=0,y=0,z=0){
  const o=new T.Mesh(geometry,material(mat))
  o.position.set(x,y,z)
  o.castShadow=o.receiveShadow=!o.material.isMeshBasicMaterial
  parent.add(o)
  return o
}
export function box(parent,mat,x,y,z,w,h,d){
  const o=mesh(parent,geom('box',()=>new T.BoxGeometry()),mat,x,y,z)
  o.scale.set(w,h,d)
  return o
}
export function cylinder(parent,mat,x,y,z,r,h,n=20,ratio=1){
  const o=mesh(parent,geom('cyl'+n+'-'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n)),mat,x,y,z)
  o.scale.set(r,h,r)
  return o
}
export function rod(parent,mat,p,q,r,n=10){
  const a=v(...p),b=v(...q),mid=a.clone().lerp(b,.5)
  const o=cylinder(parent,mat,...mid.toArray(),r,a.distanceTo(b),n)
  o.quaternion.setFromUnitVectors(v(0,1,0),b.sub(a).normalize())
  return o
}
export function canvasTexture(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw?.(canvas.getContext('2d'),w,h)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}
// Collapse identical static meshes into instanced draws, preserving local transforms.
export function batch(root){
  root.updateMatrixWorld(true)
  const inv=root.matrixWorld.clone().invert(),sets=new Map()
  root.traverse(o=>{
    if(!o.isMesh)return
    const key=[o.geometry.id,o.material.id,o.castShadow,o.receiveShadow].join()
    if(!sets.has(key))sets.set(key,[])
    sets.get(key).push(o)
  })
  root.clear()
  for(const objects of sets.values()){
    const source=objects[0],inst=new T.InstancedMesh(source.geometry,source.material,objects.length)
    objects.forEach((o,i)=>inst.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)))
    inst.castShadow=source.castShadow
    inst.receiveShadow=source.receiveShadow
    root.add(inst)
  }
}
const plateTexture=canvasTexture(384,96,c=>{
  c.fillStyle='#16212c';c.fillRect(0,0,384,96)
  c.fillStyle='#fcce31';c.fillRect(7,7,36,82)
  c.fillStyle='#fff';c.font='bold 59px Arial';c.fillText('PARK LAB',58,69)
})
export const plate=new T.MeshBasicMaterial({map:plateTexture})
const shadowMap=canvasTexture(256,128,c=>{
  c.shadowColor='#000';c.shadowBlur=12;c.fillStyle='#000'
  c.beginPath();c.roundRect(25,20,206,88,20);c.fill();c.fill()
})
export const shadow=new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.62,depthWrite:false})
