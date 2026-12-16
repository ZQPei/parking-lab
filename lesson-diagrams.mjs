import {cssColor} from './vehicles.mjs'
import {at} from './physics.mjs'
import {TYPES} from './challenges.mjs'

// Use the actual poses from the driving model for all four illustrations.
function diagram(s,index){
  const canvas=document.createElement('canvas')
  canvas.width=630;canvas.height=468
  const c=canvas.getContext('2d')
  const pose=index<0?s.start:s.steps[index].stop,side=s.id===1
  const scale=Math.min(side?33:39,292/(s.start.x+s.vehicle.front- (side?.3:1)))
  c.fillStyle='#3b4148';c.fillRect(0,0,canvas.width,canvas.height)
  c.translate(315,234);c.scale(scale,scale);c.translate(side?-.3:-1,side?-10:-9.82)
  function place(p,draw){
    c.save()
    c.translate(p.x,p.y);c.rotate(p.a)
    draw()
    c.restore()
  }
  function car(p,active){
    place(p,()=>{
      if(active)c.scale(s.vehicle.length/4.44,s.carWidth/1.86)
      c.fillStyle='#1d2126'
      c.beginPath();c.roundRect(-2.22,-.845,4.53,1.94,.35);c.fill()
      c.fillStyle=active?cssColor(s.vehicle):'#919eaf'
      c.beginPath();c.roundRect(-2.22,-.93,4.44,1.86,.35);c.fill()
      c.fillStyle='#28323f'
      c.beginPath();c.roundRect(-1.61,-.8,2.87,1.6,.28);c.fill()
      c.fillStyle=active?cssColor(s.vehicle):'#bac5cf'
      c.beginPath();c.roundRect(-.89,-.63,1.56,1.26,.12);c.fill()
      for(const sign of [-1,1]){
        c.fillStyle='#f04e3d';c.fillRect(-2.23,.57*sign-.165,.12,.33)
        c.fillStyle='#faffff';c.fillRect(2.11,.57*sign-.165,.12,.33)
      }
      if(active){
        c.fillStyle='#302a1e';c.beginPath();c.moveTo(1.92,0);c.lineTo(1.48,-.29);c.lineTo(1.48,.29);c.fill()
        if(index<=0){
          c.strokeStyle='#fff';c.lineWidth=.078
          c.beginPath();c.arc(-s.vehicle.center*4.44/s.vehicle.length,.816,.223,0,Math.PI*2);c.stroke()
        }
      }
    })
  }
  for(const bay of s.bays)place(bay,()=>{
    c.strokeStyle=bay.i?'#e0e4e6':'#82ecbd';c.lineWidth=bay.i?.058:.118
    if(!bay.i){c.fillStyle='#69e5aa26';c.fillRect(-bay.l/2,-bay.w/2,bay.l,bay.w)}
    c.strokeRect(-bay.l/2,-bay.w/2,bay.l,bay.w)
    if(!bay.i&&!index){
      c.rotate(side?0:Math.PI/2);c.fillStyle='#82ecbd';c.textAlign='center'
      c.font='bold .76px Arial';c.fillText('08',0,.27)
    }
  })
  s.cars.forEach(p=>car(p,false))
  const marker=s.cones.find(q=>q.marker)
  place(marker,()=>{
    c.fillStyle='#ff7b28';c.fillRect(-.27,-.27,.54,.54)
    c.lineWidth=.07;c.strokeStyle='#fff';c.beginPath();c.arc(0,0,.16,0,Math.PI*2);c.stroke()
  })
  place(s.cones.find(q=>q.blue),()=>{
    c.fillStyle='#128bff';c.fillRect(-.27,-.27,.54,.54)
    c.lineWidth=.07;c.strokeStyle='#fff';c.beginPath();c.arc(0,0,.16,0,Math.PI*2);c.stroke()
  })
  car(at(pose,s.vehicle.center),true)
  return canvas
}
export function illustrate(s){
  const side=s.id===1,slant=s.id===2
  const cards=[
    ['先前进，找起倒点','按 W 沿车道向前开过 08 号位。看右镜，蓝桶移到镜面中央附近、与右后轮并排时停车。记住它在镜里的位置。'],
    ['直退到转向点',side?'看右镜，橙桶移到刚才蓝桶的位置时，车尾已略过前车尾部。此时向右打满。':
      '看右镜，直退到橙桶出现在刚才蓝桶的位置，再向右打满。过早转向容易靠近右侧邻车。'],
    [side?'车尾入位，向左反打':'库线平行，回正前轮',side?
      '车身斜入约 '+s.turnDegrees+'° 时，留意车头与前车的间距。向左打满继续倒车，车头就会向路沿靠拢。':
      (slant?'车身转过约 60°，与斜向库线平行就回正，不要等车身垂直于车道。':'车身转过约 90°，两侧与库线平行时回正。看左右镜，确认两边都有余量。')],
    [side?'摆正停车，前轮回正':'直线倒入，留出余量',side?
      '车身与路沿平行就刹车，回正前轮。前后距离不均时，再直线微调。':
      '回正后保持直退。观察两侧库线和倒车影像，车头过库口、车尾接近挡车器时停车。']
  ]
  document.getElementById('diagramTitle').textContent=TYPES[s.id]+' · 转向图解'
  document.getElementById('illustrations').replaceChildren(...cards.map(([title,text],i)=>{
    const item=document.createElement('article')
    const copy=document.createElement('div')
    const heading=document.createElement('h2'),body=document.createElement('p')
    heading.textContent=(i+1)+'  '+title;body.textContent=text
    copy.append(heading,body)
    item.append(diagram(s,i-1),copy)
    return item
  }))
}
