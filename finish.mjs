import * as T from './vendor/three.module.min.js'
import {mesh,geom,group,box,cylinder} from './model.mjs'

export const mix=(a,b,t)=>a+(b-a)*t
export const sat=t=>Math.min(1,Math.max(0,t))
export function smooth(t){t=sat(t);return t*t*(3-2*t)}
export const steps=(n,f=i=>i)=>Array.from({length:n+1},(_,i)=>f(i/n))
export const sides=[-1,1]

// A sky gradient, a broken skyline and broad reflected highlights. Work in
// world space so features sweep over curved panels as the vehicle turns.
const finishes=new Map()
export function finish(color,kind='paint'){
  const key=kind+color
  if(finishes.has(key))return finishes.get(key)
  const glass=kind==='glass',metal=kind==='alloy'
  const mat=new T.MeshPhongMaterial({
    color,side:T.DoubleSide,shininess:glass?145:106,
    specular:glass?0x272a30:metal?0x636873:0x393939
  })
  mat.customProgramCacheKey=()=>kind
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 V=normalize(vViewPosition);
      vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
      float y=R.y;
      float edge=pow(1.0-clamp(dot(normal,V),0.,1.),3.4);
      float azimuth=atan(R.z,R.x);
      float horizon=.065+.045*sin(azimuth*9.)+.029*sin(azimuth*17.);
      vec3 sky=mix(vec3(.72,.9,1.11),vec3(.14,.32,.67),smoothstep(.08,1.,y));
      vec3 env=mix(vec3(.088,.095,.108),vec3(.013,.021,.035),smoothstep(-.58,0.,y));
      env=mix(env,sky,smoothstep(horizon-.035,horizon+.045,y));
      float band=.58+.13*sin(azimuth*3.+1.);
      env+=vec3(.76,.86,1.)*(1.-smoothstep(.012,.037,abs(y-band)))*smoothstep(-.2,.3,cos(3.*azimuth));
      env+=vec3(.49,.56,.64)*(1.-smoothstep(.01,.065,abs(y+.405)));
      ${glass?`
        float reflection=.082+.106*smoothstep(.0,.66,y)+.32*edge;
        outgoingLight=outgoingLight*.27+env*vec3(.49,.714,.91)*reflection;
        outgoingLight+=vec3(.013,.024,.037)*smoothstep(.15,.93,abs(R.x));
      `:metal?`
        outgoingLight=outgoingLight*.49+env*(.39+.3*edge);
      `:`
        float flake=.47+.48*smoothstep(-.32,.14,y)+.081*smoothstep(.46,.94,y);
        outgoingLight=outgoingLight*flake*(1.-edge*.36)+env*(.058+.45*edge);
      `}
      #include <opaque_fragment>
    `)
  }
  finishes.set(key,mat)
  return mat
}
export const black=0x0c1016,trim=0x20242b
export const glass=finish(0x142435,'glass'),piano=finish(0x080a0e,'glass')
export const chrome=finish(0xaab0bb,'alloy'),graphite=finish(0x454951,'alloy')
export const white=new T.MeshBasicMaterial({color:0xe6f6ff,side:T.DoubleSide})

// Each patch is sampled on a rectangular grid. Do not retain global cache
// keys for per-vehicle control points. The final buffers live on the model.
export function patch(root,mat,rows){
  const pos=[],idx=[],w=rows[0].length
  for(let i=0;i<rows.length;i++)for(let j=0;j<w;j++){
    pos.push(...rows[i][j])
    const a=i*w+j
    if(i&&j)idx.push(a-w-1,a-w,a, a-w-1,a,a-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(idx);g.computeVertexNormals()
  return mesh(root,g,mat)
}
export function grid(root,mat,n,m,fn){
  return patch(root,mat,steps(n,u=>steps(m,t=>fn(u,t))))
}
// Wheel cut-outs change the distribution of samples. Take derivatives on
// the uncut surface to preserve smooth reflections across the arch.
export function skin(root,mat,xs,ys,sample,limit=()=>1){
  const normals=[],du=new T.Vector3(),dv=new T.Vector3(),tmp=new T.Vector3()
  const rows=xs.map(x=>{
    const k=limit(x)
    return ys.map(y=>{
      const t=y*k,e=.0005
      du.fromArray(sample(x+e,t)).sub(tmp.fromArray(sample(x-e,t)))
      dv.fromArray(sample(x,t+e)).sub(tmp.fromArray(sample(x,t-e)))
      du.cross(dv).normalize().negate()
      normals.push(du.x,du.y,du.z)
      return sample(x,t)
    })
  })
  patch(root,mat,rows).geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
}
export function oval(root,mat,x,y,z,w,h,d,detail=16){
  const o=mesh(root,geom('ellipsoid'+detail,()=>new T.SphereGeometry(1,detail,detail/2)),mat,x,y,z)
  o.scale.set(w,h,d)
  return o
}
// Bake transforms once, grouping indexed surfaces by material. Keep each
// steering pivot, rolling wheel and switchable light independent.
export function fuse(root){
  root.updateWorldMatrix(true,true)
  const inv=root.matrixWorld.clone().invert(),sets=new Map()
  const p=new T.Vector3(),n=new T.Vector3()
  root.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry,{position,normal,uv}=g.attributes
    const mat=o.material
    if(!sets.has(mat))sets.set(mat,{pos:[],norm:[],idx:[],tex:[]})
    const {pos,norm,idx,tex}=sets.get(mat),base=pos.length/3
    const xform=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)
    const dir=new T.Matrix3().getNormalMatrix(xform)
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(xform)
      n.fromBufferAttribute(normal,i).applyNormalMatrix(dir)
      pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z)
      if(mat.map)tex.push(uv.getX(i),uv.getY(i))
    }
    if(g.index)for(const index of g.index.array)idx.push(index+base)
    else for(let i=0;i<position.count;i++)idx.push(i+base)
  })
  root.clear()
  for(const [mat,{pos,norm,idx,tex}] of sets){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
    if(tex.length)g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
    g.setIndex(idx)
    mesh(root,g,mat)
  }
}

// Revolved tyre shoulder, recessed brake rotor and machined split spokes.
// The same geometry is shared by the four wheels, mirrored about the axles.
export function wheelSet(root,v,axles,low){
  const wheels=[],sport=v.category==='sport',suv=v.category==='utility'
  const r=v.tyre,half=sport?.128:suv?.126:.112
  const rim=r*(sport?.76:suv?.68:v.id==='jazz'?.65:.724)
  const template=new T.Group(),segments=low?16:40
  function lathe(mat,profile){
    patch(template,mat,steps(segments,u=>profile.map(([rad,d])=>
      [rad*Math.cos(u*2*Math.PI),rad*Math.sin(u*2*Math.PI),d])))
  }
  const face=half-.009
  lathe(0x121416,low?[[.1,-half],[r,-half],[r,half*.78],[rim,half]]:
    [[rim,-half],[r*.91,-half],[r*.98,-half*.86],[r,-half*.68],[r,half*.68],
     [r*.99,half*.82],[r*.945,half*.95],[r*.87,half],[rim+.009,half],[rim,face]])
  if(!low){
    for(const k of [-.44,0,.44])lathe(0x07080a,[[r+.0007,half*k-.005],[r+.0007,half*k+.005]])
    lathe(trim,[[r*.88,half],[r*.866,half+.002],[r*.85,half]])
    lathe(0x3d4046,[[0,.02],[rim*.815,.02],[rim*.815,.034],[0,.034]])
    lathe(black,[[rim,-half],[rim-.009,face],[rim-.018,face-.015],[rim-.019,.014]])
    lathe(trim,[[0,-half],[rim,-half]])
  }else lathe(black,[[0,.03],[rim,.03]])
  lathe(chrome,[[rim+.003,face-.002],[rim,face+.005],[rim-.012,face+.007],[rim-.015,face-.006]])
  const count=low?7:v.id==='g63'?8:v.id==='bmw3'?5:v.id==='model3'?9:v.id==='p911'?10:v.id==='l9'?10:v.id==='golf'?5:6
  const split=!low&&!['jazz','model3','l9'].includes(v.id)
  for(let i=0;i<count;i++){
    const s=group(template)
    s.rotation.z=2*Math.PI*i/count
    for(const f of split?sides:[1]){
      const size=split?.012:low?.017:.029
      const path=[[.2,0,1.22,-.024],[.56,f*.069,1,-.006],[.99,f*(split?.192:.12),.69,0]]
      const profile=low?[[-1,0],[1,0]]:[[-1,-.024],[-1,-.003],[-.69,.001],[.92,0],[1,-.019]]
      patch(s,low||(!split&&i%2===0)||split&&f===1?chrome:graphite,path.map(([k,a,b,d])=>
        profile.map(([y,t])=>[k*rim,a*rim+size*b*y,face+t+d])))
    }
  }
  function hub(mat,y,z,r,h,count){
    cylinder(template,mat,0,y,z,r,h,count).rotation.x=Math.PI/2
  }
  hub(trim,0,face-.017,.064,.037,low?12:24)
  if(!low){
    hub(chrome,0,face+.002,.031,.006,20)
    hub(black,0,face+.007,.024,.006,20)
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4
      const bolt=cylinder(template,chrome,.046*Math.cos(a),.046*Math.sin(a),face+.002,.007,.008,6)
      bolt.rotation.x=Math.PI/2
    }
  }
  fuse(template)
  for(const x of axles)for(const f of sides){
    const joint=group(root,x,r,f*(v.width/2-half-.016))
    const disc=group(joint),rimMesh=template.clone()
    if(f<0)rimMesh.rotation.y=Math.PI
    disc.add(rimMesh)
    if(!low)box(joint,sport?0xb5160c:0x353940,-rim*.632,.008,f*.057,.065,.157,.036)
    wheels.push({joint,disc})
  }
  return wheels
}
