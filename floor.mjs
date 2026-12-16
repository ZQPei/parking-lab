import {at} from './physics.mjs'

// The garage paint, the fallback view and the radar share the same stall coordinates.
export function lotPaint(c,s){
  c.fillStyle=s.basement?'#626f79':'#525962'
  c.fillRect(-19,0,38,36)
  for(let i=0;i<85000;i++){
    c.fillStyle=i%2?'#ffffff0d':'#10172314'
    c.fillRect(-19+Math.random()*38,Math.random()*36,.03,.03)
  }
  if(s.walker){
    c.fillStyle='#ebece0'
    for(let z=5.8;z<13.2;z+=.8)c.fillRect(s.walker.x-1.06,z,2.12,.4)
    c.fillRect(s.walker.x-2.24,5.86,.18,7.28)
  }
  for(const bay of s.bays){
    c.save()
    c.translate(bay.x,bay.y)
    const color=s.basement&&bay.target?'#ffcd36':'#f3f3e7'
    c.lineWidth=.085;c.strokeStyle=color
    c.strokeRect(-bay.w/2,-bay.l/2,bay.w,bay.l)
    if(bay.a<0)c.rotate(Math.PI)
    c.fillStyle=color;c.textAlign='center'
    c.font='bold .56px Arial'
    c.fillText(bay.label,0,bay.l/2-.22)
    for(const i of [-1,1]){
      c.fillStyle='#181d24';c.fillRect(i*.69-.4,-2.5,.8,.19)
      c.fillStyle='#ffca42';c.fillRect(i*.69-.19,-2.5,.38,.19)
    }
    c.restore()
  }
  for(const y of [9.5,26.5]){
    c.fillStyle='#ffe58b'
    for(const x of [-13.6,0,13.6]){
      c.save();c.translate(x,y);if(y>18)c.rotate(Math.PI)
      c.fillStyle='#ecefe8';c.fillRect(-1.3,-.165,1.6,.33)
      c.beginPath();c.moveTo(.29,-.66);c.lineTo(1.35,0);c.lineTo(.29,.66);c.fill()
      c.restore()
    }
  }
  for(const x of [-15,15]){
    c.save();c.translate(x,18);c.rotate(x<0?Math.PI/2:-Math.PI/2)
    c.fillStyle='#d9e4ec';c.textAlign='center';c.font='bold 1.25px Arial'
    c.fillText(s.basement?'B1   15–28':'A   15–28',0,.4)
    c.restore()
  }
}
export function radar(canvas,s,p){
  const c=canvas.getContext('2d'),car=at(p,s.vehicle.center)
  const wide=s.basement&&car.x<-18
  const scale=wide?4.4:6.4
  c.resetTransform();c.clearRect(0,0,canvas.width,canvas.height)
  c.translate(canvas.width/2,canvas.height/2);c.scale(scale,scale)
  c.translate(wide?19:car.x<-15?7:0,wide?-12:-18)
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  rect(-19,0,38,36,'#454f5b')
  rect(s.bounds.left,5.5,-19-s.bounds.left,8,'#586370')
  if(s.basement)rect(-57,-13,11,49,'#586370')
  rect(-11,17.5,22,1,'#181c23')
  for(const b of s.bays){
    const show=b.empty&&(s.basement?b.target:Math.hypot(b.x-car.x,b.y-car.y)<12)
    rect(b.x-1.13,b.y-2.3,2.26,4.6,show?'#60edc3':'#242932')
  }
  for(const o of s.cars)if(o.vip)rect(o.x-1.06,o.y-2.24,2.12,4.48,'#c482ff')
  if(s.walker){
    c.beginPath();c.arc(s.walker.x,s.walker.y,.85,0,Math.PI*2)
    c.fillStyle='#ff7739';c.fill();c.strokeStyle='#fff';c.lineWidth=.24;c.stroke()
  }
  c.translate(car.x,car.y);c.rotate(car.a)
  c.beginPath();c.moveTo(2.25,0);c.lineTo(-1.7,1.65);c.lineTo(-1,0);c.lineTo(-1.7,-1.65);c.closePath()
  c.lineWidth=.46;c.strokeStyle='#201b12';c.stroke();c.fillStyle='#ffda47';c.fill()
}
