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
      color,shininess:kind==='metal'?46:kind==='glass'?95:6,
      specular:kind==='metal'?0x76797e:kind==='glass'?0x15202b:0x090a0b,
      side:T.DoubleSide
    })
    if(kind==='glass'){
      mat.envMap=reflections
      mat.combine=T.MixOperation
      mat.reflectivity=.31
    }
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
export function surface(parent,mat,rows){
  const pos=[],idx=[],m=rows[0].length
  rows.forEach((row,i)=>row.forEach((p,j)=>{
    pos.push(...p)
    const k=i*m+j
    if(i&&j)idx.push(k-m-1,k-m,k, k-m-1,k,k-1)
  }))
  const geometry=geom('mesh'+pos,()=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex(idx);g.computeVertexNormals()
    return g
  })
  return mesh(parent,geometry,mat)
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
const reflections=new T.CubeTexture(Array.from({length:6},(_,i)=>canvasTexture(128,128,c=>{
  const gradient=c.createLinearGradient(0,0,0,128)
  for(const [n,color] of [[0,'#6588aa'],[.31,'#c6e4ff'],[.45,'#688298'],[.54,'#254056'],[.59,'#162333'],[1,'#222532']])gradient.addColorStop(n,color)
  c.fillStyle=i===2?'#354e6f':i===3?'#14161a':gradient
  c.fillRect(0,0,128,128)
  if(i!==2&&i!==3)for(let j=0;j<8;j++){
    c.fillStyle=j%2?'#0f223690':'#294558af';c.fillRect(j*16,36+(j*13%25),16,33)
  }
}).image))
reflections.colorSpace=T.SRGBColorSpace
reflections.needsUpdate=true
const colors={gold:0xffbe08,silver:0xabb6c0,blue:0x275489,red:0xb63727,ice:0xe4e7ed,gray:0x414853}
const rubber=0x12151a,metal=material(0xabb3b9,'metal'),trim=0x20262b
export function wheel(parent,x,z,sign,radius=.343){
  const joint=group(parent,x,radius,z),disc=group(joint)
  disc.scale.set(radius/.343,radius/.343,1)
  function discPart(r,w,d,col){
    const o=cylinder(disc,col,0,0,d*sign,r,w,32);o.rotation.x=Math.PI/2
  }
  discPart(.343,.224,0,rubber);discPart(.328,.23,0,0x1c2025)
  discPart(.268,.235,0,metal);discPart(.249,.239,0,0x11151a)
  discPart(.195,.241,0,0x474f54)
  for(let i=0;i<10;i++){
    const spoke=group(disc)
    spoke.rotation.z=i*Math.PI*.2
    box(spoke,metal,.146,0,sign*.124,.198,.031,.012).rotation.z=.12
  }
  discPart(.066,.265,0,0x2a3036);discPart(.032,.268,0,metal)
  return {joint,disc}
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
export function car(parent,color='gold'){
  const root=group(parent),body=group(root),gold=color==='gold'
  const paint=material(colors[color],'metal'),glass=material(0x162b3e,'glass')
  const wheels=[]
  const tail=gold?new T.MeshBasicMaterial({color:0xff3530}):material(0xc32221,'lit')
  const backup=gold?new T.MeshBasicMaterial({color:0xf5ffff}):metal
  const floor=mesh(body,geom('ao',()=>new T.PlaneGeometry(5.36,2.61)),shadow,0,.012,0)
  floor.rotation.x=-Math.PI/2
  // Beltline, shoulder and sill sections, cut around all four tyres.
  const rings=[
    [-2.22,.78,.80,.25],[-2.18,.855,.87,.2],[-2.02,.898,.91,.17],[-1.76,.924,.936,.16],
    [-.72,.921,.89,.15],[.62,.919,.862,.15],[1.53,.923,.847,.15],[1.88,.899,.803,.16],
    [2.12,.842,.74,.16],[2.205,.755,.67,.18],[2.22,.69,.52,.19]
  ]
  const xs=rings.map(r=>r[0])
  for(const x of [-1.31,1.34])for(let j=0;j<=14;j++)xs.push(x+Math.cos(Math.PI*j/14)*.384)
  xs.sort((a,b)=>a-b)
  const profile=xs.map(x=>{
    let k=rings.findIndex(row=>row[0]>=x)
    k=Math.max(1,k)
    const a=rings[k-1],b=rings[k],t=(x-a[0])/(b[0]-a[0])
    const [,w,y,h]=a.map((u,i)=>u+(b[i]-u)*t)
    const dx=Math.min(Math.abs(x+1.31),Math.abs(x-1.34))
    const base=dx<=.3841?.342+Math.sqrt(Math.max(0,.384**2-dx**2)):h
    return {x,w,y,base}
  })
  surface(body,paint,profile.map(({x,w,y})=>[-1,-.84,0,.84,1].map(f=>[x,y-.046*f*f,(w-.057)*f])))
  box(body,rubber,0,.345,0,4.32,.32,1.51)
  for(const sign of [-1,1]){
    const strip=profile.map(({x,w,y,base})=>[
      [x,y-.046,sign*(w-.057)],[x,y-.092,sign*w],[x,Math.max(base+.01,y-.18),sign*w],
      [x,(base+y-.14)/2,sign*(w-.01)],[x,base,sign*(w-.025)]
    ])
    surface(body,paint,strip)
    for(const x of [-1.31,1.34]){
      wheels.push(wheel(root,x,sign*.797,sign))
      const arch=profile.filter(q=>Math.abs(q.x-x)<.385)
      surface(body,rubber,arch.map(({x,w,base})=>[[x,base,sign*(w-.024)],[x,base-.012,sign*(w-.01)],[x,base-.015,sign*.69]]))
    }
    box(body,trim,0,.163,sign*.89,1.9,.078,.052)
    box(body,paint,0,.208,sign*.90,1.86,.045,.028)
    for(const x of [-.81,.08]){
      box(body,trim,x,.506,sign*.914,.009,.55,.01)
      box(body,trim,x+.172,.747,sign*.922,.17,.026,.014)
      box(body,metal,x+.172,.757,sign*.926,.13,.012,.014)
    }
    // Tinted side glazing with sloped pillars.
    const windowRows=[[-1.57,.879,-1.52,.90],[-1.06,.873,-.87,1.276],[-.77,.867,-.69,1.35],[-.11,.851,-.15,1.36],[.025,.85,-.05,1.36],[.73,.822,.285,1.315],[1.12,.82,.39,1.245]]
    const windows=windowRows.map(([x,y,u,h])=>[[x,y,sign*.853],[u,h,sign*(.86-(h-.83)*.32)]])
    surface(body,glass,windows)
    for(const i of [0,1])for(let j=1;j<windows.length;j++)rod(body,i?paint:trim,windows[j-1][i],windows[j][i],i?.032:.02)
    for(const j of [1,3,6])rod(body,j===3?trim:paint,...windows[j],j===3?.045:.034)
    rod(body,trim,[.78,.899,sign*.84],[.72,.959,sign*1.024],.032)
    box(body,rubber,.69,.969,sign*1.01,.15,.099,.182)
    box(body,paint,.711,1.001,sign*1.011,.141,.079,.18)
    box(body,metal,.607,.975,sign*1.01,.01,.077,.157)
    const lamp=material(0xe5f7ff,'lit')
    box(body,trim,2.142,.599,sign*.615,.128,.137,.367).rotation.y=-sign*.31
    box(body,lamp,2.211,.628,sign*.604,.046,.058,.353).rotation.y=-sign*.31
    box(body,trim,2.151,.335,sign*.655,.124,.14,.242)
    box(body,0x781819,-2.20,.72,sign*.59,.065,.144,.436)
    box(body,tail,-2.237,.749,sign*.579,.018,.046,.439)
    box(body,tail,-2.237,.688,sign*.68,.018,.044,.213)
    box(body,backup,-2.239,.688,sign*.46,.018,.036,.17)
    box(body,0xa51d17,-2.228,.368,sign*.671,.018,.031,.199)
    rod(body,metal,[-2.235,.238,sign*.627],[-2.14,.238,sign*.627],.068,16)
    rod(body,rubber,[-2.24,.238,sign*.627],[-2.2,.238,sign*.627],.054,16)
  }
  const roofRows=[[-1.63,.905,.842],[-.94,1.341,.714],[-.72,1.407,.693],[.04,1.415,.687],[.324,1.371,.705],[1.18,.858,.851]]
  const roof=roofRows.map(([x,y,w])=>[-1,-.72,0,.72,1].map(f=>[x,y-.041*f*f,w*f]))
  surface(body,glass,roof.slice(0,2));surface(body,paint,roof.slice(1,5));surface(body,glass,roof.slice(4))
  if(gold||color==='blue')box(body,glass,-.267,1.402,0,.73,.027,1.13)
  for(const j of [0,5])for(let i=0;i<4;i++)rod(body,trim,roof[j][i],roof[j][i+1],.014)
  for(let sign of [-1,1]){
    const q=sign<0?profile[0]:profile.at(-1)
    box(body,paint,q.x-sign*.05,(q.y+.22)/2,0,.1,q.y-.22,sign>0?1.471:1.56)
    const tag=mesh(body,geom('tag',()=>new T.PlaneGeometry(.50,.125)),plate,sign*2.235,.468,0)
    tag.rotation.y=sign*Math.PI/2
  }
  box(body,rubber,2.207,.389,0,.05,.316,1.019)
  for(let j=0;j<4;j++)box(body,trim,2.239,.26+j*.045,0,.02,.014,.94)
  box(body,trim,2.105,.18,0,.22,.065,1.639)
  box(body,trim,-2.129,.221,0,.205,.143,1.607)
  box(body,trim,-2.224,.724,0,.025,.072,.76)
  box(body,tail,-2.241,.744,0,.01,.019,.82)
  box(body,metal,-2.232,.605,0,.025,.036,.14)
  box(body,gold?trim:paint,-2.119,.889,0,.121,.046,1.671)
  if(gold)batch(body)
  return {root,tail,backup,wheels}
}
