import * as T from './vendor/three.module.min.js'
import {group,mesh,box,material,rod,cylinder,canvasTexture} from './model.mjs'
export function cockpit(world){
  const root=group(world)
  const ebony=0x171c23,gray=0x343b44,alloy=0x929ca4,gold=0xffc926
  box(root,ebony,.815,.672,0,.741,.37,1.86)
  box(root,gray,.828,.859,0,.81,.064,1.87)
  box(root,ebony,.867,.893,0,.75,.012,1.851)
  box(root,alloy,.432,.8,0,.024,.016,1.842)
  box(root,gold,.414,.771,0,.025,.007,1.84)
  const hood=box(root,new T.MeshPhongMaterial(),1.628,.811,0,1.135,.068,1.793)
  hood.rotation.z=-.13
  for(const f of [-1,1]){
    rod(root,ebony,[1.07,.853,f*.848],[.2,1.515,f*.71],.062)
    rod(root,gray,[1.053,.852,f*.844],[.186,1.507,f*.71],.049)
    box(root,ebony,0,.665,f*.89,2.26,.417,.143)
    box(root,gray,0,.873,f*.878,2.26,.038,.154)
    box(root,alloy,0,.783,f*.809,2.22,.02,.02)
    box(root,ebony,-.42,1.11,f*.821,.145,.69,.134)
    rod(root,ebony,[-1.55,.83,f*.788],[-.774,1.511,f*.734],.056)
  }
  const lining=box(root,ebony,-.29,1.509,0,1.13,.079,1.674)
  box(root,gray,-1.54,.682,0,.49,.35,1.83)
  box(root,ebony,-.79,.39,0,1.56,.69,1.78)
  box(root,ebony,.02,.339,0,2.34,.188,1.827)
  box(root,gray,-.252,.484,.394,.666,.204,.558)
  for(let i=0;i<11;i++)box(root,0x0b1014,.435,.84-i*.009,.58,.034,.005,.38)
  function screen(width,height,x,y,z,mat){
    const r=group(root,x,y,z)
    box(r,0x0b0e14,.01,0,0,.023,height+.026,width+.026)
    mesh(r,new T.PlaneGeometry(width,height),mat,-.003,0,0).rotation.y=-Math.PI/2
    return r
  }
  const cluster=canvasTexture(512,202)
  const clusterCtx=cluster.image.getContext('2d')
  const panel=screen(.357,.133,.472,.96,-.37,new T.MeshBasicMaterial({map:cluster}))
  panel.rotation.z=-.13
  function gauges(g){
    const c=clusterCtx
    c.fillStyle='#09121c';c.fillRect(0,0,512,202)
    for(const x of [97,415]){
      for(let i=0;i<38;i++){
        c.save();c.translate(x,108);c.rotate((i-18.5)*.123)
        c.fillStyle=i<31?'#dae5ec':'#ffa829'
        c.fillRect(-1.5,-85,3,i%5===0?14:7);c.restore()
      }
      c.save();c.translate(x,108);c.rotate(-2.2+Math.abs(g.v)*(x===97?.52:1.15))
      c.fillStyle='#ffbd17';c.fillRect(-3,-74,6,82);c.restore()
    }
    c.textAlign='center';c.font='bold 41px Arial';c.fillStyle='#ffca27';c.fillText(g.gear===1?'D':'R',256,72)
    c.fillStyle='white';c.font='bold 62px Arial';c.fillText((Math.abs(g.v)*3.6).toFixed(1),256,134)
    c.font='24px Arial';c.fillText('km/h',256,166)
    cluster.needsUpdate=true
  }
  const steering=group(root,.29,.90,-.37)
  steering.rotation.z=-.31
  const rim=group(steering)
  mesh(rim,new T.TorusGeometry(.176,.018,12,64),ebony).rotation.y=Math.PI/2
  mesh(rim,new T.TorusGeometry(.157,.002,6,64),alloy).rotation.y=Math.PI/2
  box(rim,gold,0,.176,0,.037,.037,.014)
  for(const a of [0,Math.PI/2,Math.PI]){
    const spoke=group(rim);spoke.rotation.x=a
    box(spoke,gray,0,0,.104,.033,.045,.123)
    box(spoke,alloy,-.016,-.018,.102,.007,.007,.11)
    if(a!==Math.PI/2)for(let i=0;i<3;i++)box(spoke,ebony,-.018,.003,.081+.017*i,.006,.016,.013)
  }
  cylinder(rim,ebony,0,0,0,.072,.052,36).rotation.z=Math.PI/2
  const logo=canvasTexture(128,128,c=>{
    c.fillStyle='#191d21';c.fillRect(0,0,128,128)
    c.fillStyle='#ffd02d';c.font='italic 1000 92px Arial';c.fillText('P',31,95)
  })
  mesh(rim,new T.PlaneGeometry(.069,.069),new T.MeshBasicMaterial({map:logo}),-.027,0,0).rotation.y=-Math.PI/2
  const backCam=new T.PerspectiveCamera(85,1.76,.09,105)
  const feed=new T.WebGLRenderTarget(576,328)
  feed.texture.repeat.x=-1;feed.texture.offset.x=1
  const screenMat=new T.MeshBasicMaterial({map:feed.texture})
  const display=screen(.39,.22,.553,.989,.068,screenMat)
  display.rotation.y=-.39;display.rotation.z=-.12
  const mirrorCam=new T.PerspectiveCamera(32,3.52,.09,105)
  const mirror=new T.WebGLRenderTarget(512,146)
  mirror.texture.repeat.x=-1;mirror.texture.offset.x=1
  const mirrorMat=new T.MeshBasicMaterial({map:mirror.texture})
  screen(.319,.087,.49,1.363,-.199,mirrorMat).rotation.y=-.18
  rod(root,ebony,[.521,1.411,-.19],[.168,1.51,-.19],.012)
  const wings=[-1,1].map(f=>{
    const target=new T.WebGLRenderTarget(512,302)
    target.texture.repeat.x=-1;target.texture.offset.x=1
    const camera=new T.PerspectiveCamera(46,1.69,.34,85)
    const mat=new T.MeshBasicMaterial({map:target.texture})
    const mount=screen(.246,.145,.513,1.013,1.049*f,mat)
    mount.rotation.y=-f*.64
    rod(root,ebony,[.566,.89,.87*f],[.538,.924,1.041*f],.021)
    box(mount,gold,.012,.082,0,.04,.013,.267)
    return {f,target,camera}
  })
  root.traverse(o=>{o.castShadow=o.receiveShadow=false})
  function update(renderer,g,shell,widthScale,driver,v){
    root.visible=false
    lining.visible=v.id!=='mx5'
    root.position.copy(shell.position);root.rotation.copy(shell.rotation)
    root.position.y+=v.seatLift
    hood.material.color.set(v.color).multiplyScalar(.72)
    hood.scale.x=v.length/2-1.09
    hood.position.x=1.06+hood.scale.x/2
    rim.rotation.x=g.t*Math.PI
    if(driver)gauges(g)
    function renderView(camera,target,x,y,z,pitch,side=0){
      const pos=new T.Vector3(x,y,z).applyQuaternion(shell.quaternion).add(shell.position)
      const dir=new T.Vector3(-1,-pitch,side).applyQuaternion(shell.quaternion)
      camera.position.copy(pos)
      camera.lookAt(pos.add(dir))
      renderer.setRenderTarget(target)
      renderer.render(world,camera)
    }
    if((driver&&Math.abs(g.yawView)<1.8)||g.feed==='rear')renderView(backCam,feed,-v.length/2+.025,.95+v.seatLift*.6,0,.62)
    if(driver&&Math.abs(g.yawView)<1.8){
      renderView(mirrorCam,mirror,-v.length/2+.47,1.32+v.seatLift,0,.139)
    }
    // Aim at the marker alongside the rear axle for each body width and mirror height.
    const sideZ=1.072*widthScale,reach=.48+v.center
    shell.visible=true
    for(const {camera,target,f} of wings){
      if((driver&&Math.abs(g.yawView-(f<0?-.78:1.13))<1.07)||g.feed===(f<0?'left':'right'))
        renderView(camera,target,.48,1.018+v.seatLift,f*sideZ,(.51+v.seatLift)/reach,f*(1.8-sideZ)/reach)
    }
    shell.visible=!driver
    renderer.setRenderTarget(null)
    root.visible=driver
    if(g.feed)return g.feed==='rear'?feed.texture:wings[g.feed==='left'?0:1].target.texture
  }
  return {root,update}
}
