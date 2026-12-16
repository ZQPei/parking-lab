import {lotPaint} from './floor.mjs'
import {at,move,clamp,collision} from './physics.mjs'
let ctx,seed
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const pi=Math.PI
function box(x,y,w,h,color,r=0){
  ctx.fillStyle=color
  if(!r)ctx.fillRect(x,y,w,h)
  else{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
}
function dot(x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,pi*2);ctx.fillStyle=color;ctx.fill()
}
function line(points,color,width,dash=[]){
  ctx.beginPath()
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])
}
function path(d,color,edge,w=1){
  const p=new Path2D(d)
  if(color){ctx.fillStyle=color;ctx.fill(p)}
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=w;ctx.stroke(p)}
}
function grad(x,y,u,v,...colors){
  const g=ctx.createLinearGradient(x,y,u,v)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}
function glow(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'transparent')
  dot(x,y,r,g)
}
function local(x,y,a,action){
  ctx.save();ctx.translate(x,y);ctx.rotate(a);action();ctx.restore()
}
const paints={
  vip:['#3e1664','#7125b4','#a154e8','#c286ff','#efddff'],
  gold:['#865000','#ee9901','#ffcb16','#ffe269','#fff5ad'],
  silver:['#424d59','#8e9aa7','#cbd1d5','#e4e8e7','#ffffff'],
  blue:['#132a40','#22496d','#336592','#5385ad','#95bdd8'],
  ice:['#61635f','#babbbc','#e5e7e4','#f2f3ef','#ffffff'],
  red:['#591f21','#982d30','#be423a','#ea6d5a','#ffa07e'],
  gray:['#171c21','#30383e','#424c52','#63727d','#84929a']
}
function drawCar(q,t=0,braking=false,reverse=false){
  const hero=!q.color,v=q.vehicle,len=(v?.length??4.44)/4.44
  const [dark,low,mid,high,light]=v&&v.id!=='stock'?[.52,.84,1,1.22,1.54].map(m=>{
    const rgb=[16,8,0].map(n=>Math.min(255,Math.round(((v.color>>n)&255)*m)))
    return 'rgb('+rgb.join(',')+')'
  }):paints[q.vip?'vip':q.color||'gold']
  const glass=grad(-40,-85,10,85,'#080e14','#263744','#101924','#304452','#0b111a')
  const paint=grad(0,-92,0,92,low,light,high,mid,mid,mid,high,low,dark)
  const shell='M-215 -66Q-209 -88 -179 -90Q-157 -95 -116 -91L136 -91Q183 -92 208 -75Q225 -61 222 0Q225 61 208 75Q183 92 136 91L-116 91Q-157 95 -179 90Q-209 88 -215 66Q-229 0 -215 -66Z'
  local(q.x+.085,q.y+.16,q.a,()=>{
    ctx.scale(.01*len,.01*(q.scale||1));ctx.shadowColor='#02060ae0';ctx.shadowBlur=hero?12:9
    path(shell,'#11151bb0')
  })
  local(q.x,q.y,q.a,()=>{
    ctx.scale(.01*len,.01*(q.scale||1))
    for(const f of [-1,1]){
      local(v?(v.wheelbase-v.center)*100/len:134,83*f,t*Math.PI*.198,()=>{box(-33,-11,66,22,'#111316',6);box(-28,-8,56,16,'#242526',5)})
      box(v?-v.center*100/len-33:-165,82*f-11,65,22,'#0e1013',5)
    }
    path(shell,paint,'#14171ad9',3)
    path('M-214 -61Q-224 0 -214 61M214 -52Q222 0 214 52',null,dark,3)
    path('M-148 -73Q-190 0 -148 73L-94 68Q-114 0 -94 -68Z',glass,'#0d151c',5)
    for(let i=-3;i<=3;i++)path('M'+(-132+i*5)+' -63q-26 63 0 126',null,'#ffffff20',1)
    path('M63 -73Q89 -80 130 -66Q156 0 130 66Q89 80 63 73Q80 0 63 -73',glass,'#121b23',5)
    path('M78 -69L102 -71L133 36L128 63L116 65Z M108 -70L115 -69L140 5L137 21Z','#b4cad419')
    path('M131 -63Q151 0 131 63',null,'#96a7ae80',1.8)
    path('M-86 -63Q-118 0 -86 63L66 64Q87 0 66 -64Z',grad(0,-63,0,64,high,light,high,mid,mid,high,low),'#101321b0',2)
    if(hero||q.color==='blue'||q.color==='ice'){
      box(-18,-51,72,102,'#0a1015',10);box(-15,-48,65,96,glass,8)
      path('M-12 -46H5L34 46H16Z','#b8d4ec14')
    }
    for(let i of [-1,1]){
      ctx.save();ctx.scale(1,i)
      path('M-150 74Q-141 62 -95 61L64 61L117 77Q-35 91 -150 74Z','#10171e',dark,1.5)
      path('M-126 73L-95 65H-29V79Z M-17 65H57L97 77L-17 79Z','#344753')
      path('M-98 65H-34V78L-115 73Z M-12 65H26L47 78H-12Z','#16222e')
      path('M-158 75Q-55 91 123 78',null,light,1.8)
      path('M-164 86L-123 84L-111 91M-24 82V91M98 80L102 91M142 67L188 54Q213 53 217 26',null,dark,1.5)
      path('M142 63L187 50L206 48L156 65Z',light)
      path('M-201 66L-167 67L-189 77Z',low)
      for(const x of [-94,-6]){box(x,84,17,4,dark,2);box(x+1,84,14,2,light,1)}
      path('M85 78L83 100Q80 112 68 109L69 92L77 79Z','#11151a')
      path('M85 87L84 104Q77 114 73 108L76 91Z',high,low,1)
      path('M183 81L200 59L214 47L211 66Q200 81 183 81Z','#17212a')
      path('M190 78L208 56L208 66Q203 74 190 78','#e1f6ff','#abc6cb',1)
      path('M197 78L210 64L211 58',null,'#fff',3)
      path('M-218 29L-207 44L-200 81Q-219 78 -218 29Z','#6d1714','#331919',1.5)
      path('M-215 37L-211 66L-205 74',null,braking?'#fff3cf':'#ff5242',5)
      if(reverse)box(-217,31,6,14,'#fafbff',2)
      if(braking)glow(-214,57,48,'#ff3515b0')
      path('M-178 87Q-149 92 -112 88M111 89Q156 92 178 86',null,high,3)
      ctx.restore()
    }
    path('M-199 -59Q-208 0 -199 59',null,dark,1.6)
    path('M-196 -53Q-203 0 -196 53',null,light,3)
    path('M215 -40Q225 0 215 40L211 28Q216 0 211 -28Z','#181e23')
    box(-223,-17,5,34,'#d7dad9',2)
    box(-78,-3,16,6,low,3)
    dot(205,0,5,dark);dot(205,0,3,light)
    if(v?.category==='utility'||v?.id==='golf'||v?.id==='jazz'){
      box(-181,-68,268,136,paint,13)
      for(const f of [-1,1])box(-163,61*f-2,231,4,dark,2)
      if(v.id==='l9'||v.id==='alphard')for(const x of [-141,-24])box(x,-52,91,104,glass,6)
      if(v.id==='g63')box(-222,-39,24,78,'#242c34',7)
    }
    if(v?.id==='model3'||v?.id==='m4')box(-100,-63,170,126,glass,19)
    if(v?.id==='m4')box(-207,-81,19,162,'#182333',4)
    if(v?.id==='p911')for(let i=-5;i<=5;i++)box(-193,i*8,26,4,'#26303b',2)
    if(q.vip){
      box(-58,-21,109,42,'#ffda57',5)
      ctx.font='bold 34px Arial';ctx.fillStyle='#241432';ctx.textAlign='center';ctx.fillText('V I P',-4,12)
    }
    if(v?.id==='mx5'){
      box(-124,-70,176,140,'#171c23',13)
      for(const f of [-1,1]){
        box(-89,f*35-24,47,48,'#9b423b',8)
        box(-86,f*35-14,16,28,'#363d45',5)
      }
    }
  })
}
function tree(x,y,r){
  glow(x+.4,y+.63,r*1.63,'#0d160ef0')
  for(let i=0;i<50;i++){
    const a=rnd()*pi*2,d=Math.sqrt(rnd())*r
    dot(x+.38+Math.cos(a)*d,y+.59+Math.sin(a)*d,r*.24,'#0c151532')
  }
  dot(x,y,r*.91,'#1b3425')
  let clusters=Array.from({length:r<1?21:62},()=>[rnd()*2*pi,Math.sqrt(rnd())*r]).sort((a,b)=>b[1]-a[1])
  for(let [a,d] of clusters){
    let px=x+Math.cos(a)*d,py=y+Math.sin(a)*d,b=r*(.13+rnd()*.16)
    const l=34-12*d/r-6*Math.sin(a)+rnd()*6
    dot(px+.04,py+.07,b,'#13271e66')
    dot(px,py,b,'hsl(108,35%,'+(l-9)+'%)')
    for(let j=0;j<(r<1?17:47);j++){
      const a2=rnd()*pi*2,s=Math.sqrt(rnd())*b
      dot(px+Math.cos(a2)*s,py+Math.sin(a2)*s,b*(.08+rnd()*.23),'hsl('+(83+rnd()*33)+','+(25+23*rnd())+'%,'+(l+10*rnd()-s/b*9-7*Math.sin(a2))+'%)')
    }
  }
}
function environment(s,width,top,bottom,flat=true){
  seed=193
  box(-width,top,width*2,bottom-top,'#494d50')
  for(let i=0;i<850;i++)glow(rnd()*width*2-width,rnd()*16,.2+rnd()*1.7,rnd()<.6?'#20293416':'#d0bd9b0c')
  for(let x=-14;x<16;x+=5.8){
    line([[x,0],[x,17]],'#16191e26',.025)
    line([[x+.04,0],[x+.04,17]],'#ffffff0b',.015)
  }
  for(let i=0;i<18;i++){
    let x=rnd()*28-14,y=rnd()*14+1,points=[[x,y]]
    for(let j=0;j<22;j++)points.push([x+=rnd()*.26-.075,y+=rnd()*.32-.12])
    line(points,'#141c213b',.012)
  }
  for(let i=0;i<26;i++){
    ctx.beginPath();ctx.arc((i%3)*6-6+rnd(),10+rnd(),4+rnd()*2,pi+.22,pi*1.93)
    ctx.strokeStyle='#171c2208';ctx.lineWidth=.17;ctx.stroke()
  }
  for(const [y,f] of [[1.68,-1],[14.97,1]]){
    ctx.save();ctx.translate(0,y);ctx.scale(1,f)
    box(-width,-.28,width*2,.35,grad(0,-.28,0,0,'#191a1c00','#181b1ed9'))
    box(-width,0,width*2,8,'#55595a')
    for(let j=0;j<9;j++)for(let x=-width-(j%2)*.3;x<width;x+=.62){
      const value=32+Math.floor(rnd()*9)
      box(x,.23+j*.31,.6,.295,'hsl(35,4%,'+value+'%)',.018)
    }
    for(let x=-width;x<width;x+=1.15){
      box(x,0,1.13,.23,'#8b8c87',.02)
      box(x,.04,1.13,.16,grad(0,.04,0,.2,'#d3d1c4','#abaea6'),.02)
    }
    for(const x of [-7.9,7.9]){
      box(x-.5,-.45,1,.41,'#25292a',.045)
      for(let j=0;j<13;j++)box(x-.45+j*.072,-.42,.035,.36,'#595e5f')
      box(x-.47,-.26,.94,.03,'#686a69')
    }
    box(-width,1.19,width*2,6,'#203827')
    box(-width,1,width*2,.18,'#a5a59c')
    ctx.restore()
  }
  const white='#f3f1dfcf',yellow='#efbe50ce'
  for(let i=-18;i<=18;i+=2.75)box(i,4.38,1.44,.082,'#f7f4e068')
  for(let x of [-6.2,10.5]){
    local(x,6.36,0,()=>path('M-1.14 -.135H.19V-.48L1.18 0L.19 .48V.135H-1.14Z','#f1efddad'))
  }
  for(let i=-25;i<25;i++){
    const x=i*.61
    line([[x,1.92],[x+.49,2.53]],yellow,.115)
  }
  box(-width,2.52,width*2,.06,yellow);box(-width,1.89,width*2,.06,yellow)
  if(s.id===1)box(-width,s.goal.y-s.goal.w/2-.67,width*2,.095,white)
  for(let bay of s.bays){
    local(bay.x,bay.y,bay.a,()=>{
      const l=bay.l/2,w=bay.w/2
      if(!bay.i){
        ctx.save()
        if(s.id!==1)ctx.rotate(Math.PI/2)
        if(!flat)ctx.rotate(Math.PI)
        ctx.textAlign='center';ctx.fillStyle='#f0efe5d8'
        ctx.font='bold .85px Arial';ctx.fillText('08',0,.30)
        box(-.5,.40,1,.044,'#f0efe5aa')
        ctx.restore()
      }
      if(s.id===1){
        box(-l,-w,bay.l,.075,white);box(-l,-w,.095,bay.w,white)
        box(-l,w,bay.l,.075,white)
      }else{
        const extra=s.id===2?bay.w/Math.sqrt(3):0
        box(-l-.04-extra,-w,bay.l+.08+extra,.09,white)
        box(l-.045,-w,.09,.35,white)
        if(!extra)box(l-.045,w-.35,.09,.35,white)
        if(s.id===0)box(-l,-w,.09,bay.w,white)
        else box(-l,w-.3,.09,.3,white)
        if(bay.i){
          ctx.save();ctx.translate(l-.335,0);ctx.rotate(flat?pi/2:-pi/2)
          ctx.font='bold .405px Arial';ctx.textAlign='center';ctx.fillStyle='#f2f0e19e';ctx.fillText(String(8+bay.i).padStart(2,'0'),0,.14);ctx.restore()
        }
        for(let j of [-1,1]){
          const y=j*.72-.4
          box(-l+.26,y+.05,.28,.84,'#11161ab0',.04)
          box(-l+.35,y,.21,.8,'#1c2022',.035)
          box(-l+.48,y+.025,.05,.75,'#454648',.02)
          for(let k of [.11,.53])box(-l+.38,y+k,.16,.17,'#f2bb45',.02)
        }
      }
    })
  }
  if(!flat)return
  for(const o of s.cones){
    local(o.x,o.y,0,()=>{
      if(o.blue){
        box(-.2,-.2,.43,.43,'#1e2123',.05)
        dot(0,0,.18,'#118eff');dot(0,0,.132,'white');dot(0,0,.09,'#118eff')
        return
      }
      glow(.1,.13,.4,'#000000a0');box(-.2,-.2,.43,.43,'#1e2123',.05);box(-.18,-.18,.37,.37,'#f47833',.04)
      dot(0,0,.179,'#ab461d');dot(-.015,-.015,.15,'#ff8633');dot(-.025,-.025,.117,'#fff7e4');dot(-.045,-.045,.078,'#ff7525');dot(-.05,-.05,.035,'#723722')
    })
  }
  for(const q of s.cars)drawCar(q)
  for(let x=-16;x<=16;x+=.46){
    tree(x,-.14-rnd()*.36,.5+rnd()*.21)
    tree(x,16.55+rnd()*.33,.61+rnd()*.24)
  }
  for(let x of [-12,-9,-4.5,3.5,8.5,12]){
    tree(x,.32+rnd()*.33,1.35+rnd()*.72)
    tree(x+.5,16.8,1.3+rnd()*.57)
  }
}
function grain(c){
  const w=c.width,h=c.height,img=ctx.getImageData(0,0,w,h),data=img.data
  for(let i=0;i<data.length;i+=4){
    const v=(rnd()+rnd()+rnd()-1.5)*10+(rnd()<.022?(rnd()-.55)*68:0)
    data[i]+=v;data[i+1]+=v;data[i+2]+=v
  }
  ctx.putImageData(img,0,0)
}
function target(s){
  const {x,y,a,l,w}=s.goal
  local(x,y,a,()=>{
    const m='#68ffbf'
    box(-l/2,-w/2,l,w,'#1df79636')
    ctx.shadowColor='#00ff95';ctx.shadowBlur=9
    ctx.strokeStyle=m;ctx.lineWidth=.072;ctx.setLineDash([.25,.14])
    ctx.strokeRect(-l/2+.08,-w/2+.08,l-.16,w-.16);ctx.setLineDash([])
    for(let i of [-1,1])for(let j of [-1,1]){
      const u=i*(l/2-.08),v=j*(w/2-.08)
      line([[u-i*.45,v],[u,v],[u,v-j*.45]],m,.115)
    }
    ctx.shadowBlur=0;ctx.rotate(s.id===1?0:pi/2)
    box(-.55,-.52,1.1,1.04,'#236150',.11)
    ctx.beginPath();ctx.roundRect(-.54,-.54,1.08,1.08,.21);ctx.lineWidth=.063;ctx.strokeStyle=m;ctx.stroke()
    ctx.font='bold .92px Arial';ctx.fillStyle=m;ctx.textAlign='center';ctx.fillText('P',0,.34)
  })
}
function guides(s,g){
  const route=g.approach?[]:s.route.filter(p=>p.d>=g.closest-.02&&p.d<s.total-(s.id===1?2.15:2.12))
  if(route.length>2){
    line(route.map(p=>[p.x,p.y]),'#85ffd0',.064,[.23,.16])
    for(let index of [Math.floor(route.length*.4),route.length-1]){
      const q=route[index]
      local(q.x,q.y,q.a,()=>path('M.13 -.18L-.2 0L.13 .18L.055 0Z','#95ffce'))
    }
  }
  if(!g.started&&!g.t)return
  const pts=[]
  for(let i=0;i<=76;i++){
    const p=move(g.p,i*.06*g.gear,g.t,s.vehicle)
    pts.push(p)
    if(collision(p,s))break
  }
  for(let f of [-1,1]){
    const points=pts.map(q=>{let v=at(q,g.gear>0?s.vehicle.front:-s.vehicle.rear,f*s.carWidth/2);return [v.x,v.y]})
    line(points,'#ffdf73',.052)
    const v=points.at(-1);dot(v[0],v[1],.046,'#ffe68b')
  }
}
export function renderer(canvas){
  const back=document.createElement('canvas')
  let unit,cx,cy
  function setup(s){
    const dpr=Math.min(window.devicePixelRatio||1,2)
    const w=canvas.width=back.width=Math.round(canvas.clientWidth*dpr)
    const h=canvas.height=back.height=Math.round(canvas.clientHeight*dpr)

    if(s.open){
      unit=Math.min(h/19,w/22)
      back.width=2352;back.height=1530
      ctx=back.getContext('2d')
      ctx.setTransform(30,0,0,30,1740,420)
      box(-58,-14,79,52,s.basement?'#1a2029':'#628454')
      box(s.bounds.left,5.5,-19-s.bounds.left,8,'#515b68')
      if(s.basement){
        box(-57,-13,11,49,'#515b68')
        box(-51.5,-13,.15,49,'#ffce49')
        box(-46,5.5,27,.14,'#ffce49');box(-46,13.36,27,.14,'#ffce49')
      }
      lotPaint(ctx,s)
      for(const b of s.blocks.filter(b=>b.x>-19&&b.y>0))box(b.x-b.l/2,b.y-b.w/2,b.l,b.w,'#eeac34')
      for(const car of s.cars)drawCar(car)
      return
    }
    const minWidth=s.traffic?26.2:Math.max(19.6,2*(s.start.x+s.vehicle.front+.28))
    const margin=Math.max(0,(canvas.clientHeight<500?46:64)*dpr-h*.10)
    unit=Math.min((h-margin)/16.65,w/minWidth)
    cx=w*.5;cy=(h-margin)*.5-8.32*unit
    s.limit=Math.min(12.88,w/unit/2-.06)
    ctx=back.getContext('2d',{willReadFrequently:true})
    ctx.setTransform(unit,0,0,unit,cx,cy)
    environment(s,w/unit/2+1,-cy/unit-1,(h-cy)/unit+1)
    ctx.resetTransform()
    grain(back)
    const vignette=ctx.createRadialGradient(w*.5,h*.5,h*.23,w*.5,h*.5,Math.hypot(w,h)*.51)
    vignette.addColorStop(0,'#09101300');vignette.addColorStop(.72,'#080e1511');vignette.addColorStop(1,'#050a0f61')
    box(0,0,w,h,vignette)
  }
  function paint(s,g){
    ctx=canvas.getContext('2d')
    ctx.resetTransform()
    if(s.open){
      const p=at(g.p,s.vehicle.center)
      cx=canvas.width/2-p.x*unit;cy=canvas.height/2-p.y*unit
      box(0,0,canvas.width,canvas.height,'#1a2029')
      ctx.drawImage(back,cx-unit*58,cy-unit*14,back.width*unit/30,back.height*unit/30)
    }else ctx.drawImage(back,0,0)
    ctx.setTransform(unit,0,0,unit,cx,cy)
    if(g.guide&&!g.done){target(s);guides(s,g)}
    if(s.traffic)drawCar(s.traffic)
    if(s.walker)local(s.walker.x,s.walker.y,0,()=>{
      glow(.06,.12,.62,'#000a')
      box(-.372,-.159,.744,.348,'#ff7326',.13)
      box(-.26,-.069,.52,.084,'#fff4b6')
      dot(0,.012,.176,'#202c3c')
      box(-.146,.089,.292,.093,'#37465e',.05)
    })
    drawCar({...at(g.p,s.vehicle.center),vehicle:s.vehicle,scale:s.carWidth/1.86},g.t,g.brake,g.gear===-1)
    if(g.damage?.length){
      const p=at(g.p,s.vehicle.center)
      local(p.x,p.y,p.a,()=>{for(const mark of g.damage){
        const {x,y}=mark
        local(x*.92,y*.93,Math.abs(y)>.8?0:pi/2,()=>{
          for(const dy of [-.041,.012,.054])line([[-.165,dy],[.165,dy-.041]],'#473328',.035)
        })
      }})
    }
    if(g.hit>0){
      ctx.resetTransform()
      ctx.strokeStyle='rgba(255,85,51,'+g.hit+')';ctx.lineWidth=12;ctx.strokeRect(0,0,canvas.width,canvas.height)
    }
  }
  return {setup,paint}
}

export function asphalt(c,s){
  ctx=c
  ctx.setTransform(c.canvas.width/32,0,0,c.canvas.height/16,c.canvas.width/2,0)
  environment(s,16,0,16,false)
  ctx.resetTransform()
  grain(c.canvas)
}
export function trajectory(c,s,g){
  ctx=c
  ctx.setTransform(c.canvas.width/32,0,0,c.canvas.height/16,c.canvas.width/2,0)
  ctx.clearRect(-16,0,32,16)
  target(s)
  guides(s,g)
}
