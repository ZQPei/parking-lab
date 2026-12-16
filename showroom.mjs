import * as T from './vendor/three.module.min.js'

// Create the second context on demand only. The showroom shares geometry
// with the driving scene, but has its own transforms, lighting and camera.
export function showroom(canvas,model){
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!context)return null
  const gl=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(24,1,.05,50)
  const sun=new T.DirectionalLight(0xfff5ed,2.28),rim=new T.DirectionalLight(0xceedff,1.85)
  sun.position.set(8,12,6);rim.position.set(-6,6,-8)
  scene.add(sun,rim,new T.HemisphereLight(0xf4f9ff,0x98a4b5,1.55))
  let car,v,drag,frame,yaw=.764,pitch=.235
  // Fit projected vertices instead of a bounding sphere. This keeps the
  // tyres in view on shallow landscape screens and centres an angled car.
  const bounds=new T.Box3(),matrix=new T.Matrix4(),p=new T.Vector3()
  function frameCar(){
    camera.zoom=1
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    bounds.makeEmpty()
    car.updateMatrixWorld()
    car.traverse(o=>{
      if(!o.isMesh||o.material.transparent)return
      matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(o.matrixWorld)
      const points=o.geometry.attributes.position
      for(let i=0;i<points.count;i++)bounds.expandByPoint(p.fromBufferAttribute(points,i).applyMatrix4(matrix))
    })
    const {max,min}=bounds
    camera.zoom=Math.min(1.72/(max.x-min.x),1.52/(max.y-min.y),camera.aspect*1.49)
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8]=(max.x+min.x)*.5*camera.zoom
    camera.projectionMatrix.elements[9]=(max.y+min.y)*.5*camera.zoom
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  function draw(){
    frame=0
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h||!v)return
    const dpr=Math.min(devicePixelRatio,2,1800/w)
    const width=Math.round(w*dpr),height=Math.round(h*dpr)
    if(canvas.width!==width||canvas.height!==height)gl.setSize(width,height,false)
    camera.aspect=w/h
    const distance=v.length*1.76
    const along=distance*Math.cos(pitch),y=v.height*.47
    camera.position.set(along*Math.sin(yaw),y+distance*Math.sin(pitch),along*Math.cos(yaw))
    camera.lookAt(0,y,0)
    frameCar()
    gl.render(scene,camera)
  }
  function redraw(){if(!frame)frame=requestAnimationFrame(draw)}
  new ResizeObserver(redraw).observe(canvas)
  function reset(){yaw=.764;pitch=.235;redraw()}
  canvas.onpointerdown=e=>{
    if(drag)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return
    yaw-=(e.clientX-drag.x)*5/canvas.clientWidth
    pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.y)*1.65/canvas.clientHeight,.045,1.45)
    drag.x=e.clientX;drag.y=e.clientY;redraw()
  }
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.ondblclick=reset
  canvas.onkeydown=e=>{
    if(e.key==='ArrowLeft')yaw+=.19
    else if(e.key==='ArrowRight')yaw-=.19
    else if(e.key==='ArrowUp')pitch=Math.min(pitch+.1,1.45)
    else if(e.key==='ArrowDown')pitch=Math.max(pitch-.1,.045)
    else return
    e.preventDefault();redraw()
  }
  function show(vehicle){
    if(car)scene.remove(car)
    v=vehicle
    car=model(v)
    scene.add(car)
    redraw()
  }
  return {show,reset}
}
