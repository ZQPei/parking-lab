// Coordinates are in metres. The road runs north, the ramp runs east.
export const entryY=9.5, roadX=-50, rampStart=-41, rampEnd=-21
export function heightAt(s,x){
  if(!s.basement)return 0
  return -3.6*Math.max(0,Math.min(1,(x-rampStart)/(rampEnd-rampStart)))
}
export function district(options){
  const basement=options.open!=='search', tight=options.open==='deep'
  const start=basement?{x:roadX,y:25,a:-Math.PI/2}:{x:-29,y:entryY,a:0}
  const bounds={left:basement?-57:-32,right:19,top:basement?-13:0,bottom:36}
  const blocks=[],cars=[],bays=[],spaces=[]
  const block=(x1,y1,x2,y2,name='路沿')=>blocks.push({x:(x1+x2)/2,y:(y1+y2)/2,a:0,l:x2-x1,w:y2-y1,name})
  if(basement){
    block(-46,-13,-19,5.5,'入口护墙')
    block(-46,13.5,-19,36,'入口护墙')
    block(-19,-13,19,0,'车库外墙')
  }else{
    block(-32,0,-19,5.5)
    block(-32,13.5,-19,36)
  }
  // Two rows share a continuous spine. Keep both end aisles open.
  block(-10.9,17.76,10.9,18.24,'隔离带')
  for(const x of [-10.9,10.9])block(x-.38,17.62,x+.38,18.38,basement?'立柱':'花坛')
  const vacant=basement?(tight?[4,13,18,23]:[4,11,16,26]):[5,10,19,24,27]
  const colors=['gray','silver','ice','blue','red','ice','silver','blue','gray']
  for(const [row,y] of [3,15,21,33].entries()){
    for(let j=0;j<7;j++){
      const n=row*7+j+1, empty=vacant.includes(n)
      const bay={x:(j-3)*options.width,y,a:row%2?-Math.PI/2:Math.PI/2,
        w:options.width,l:5.5,n,empty,label:(basement?'B1-':'A')+String(n).padStart(2,'0')}
      bay.target=empty&&(!options.target||options.target===n)
      bays.push(bay)
      if(empty)spaces.push(bay)
      else cars.push({...bay,vip:!!options.vip?.includes(n),a:bay.a+(n%3===0?Math.PI:0),w:1.86,l:4.44,color:colors[(n*7+row)%colors.length]})
    }
  }
  const walker=options.crossing?{x:-15.5,y:5.7,from:5.7,to:13.3,a:Math.PI/2,l:.46,w:.54,speed:1.27}:null
  return {id:0,start,walker,goal:spaces.find(b=>b.target),open:options.open,
    basement,bounds,blocks,bays,spaces,cars,cones:[],steps:[],route:[]}
}
export function directions(s,p,info){
  const goal=s.goal.label
  if(info.wrong)return '这里是 '+info.bay.label+'，请驶出车位，寻找 '+goal+'。'
  if(info.ok)return '已进入 '+info.bay.label+'，刹车后保持静止。'
  if(s.basement&&p.x<-46)return '沿公路前进，到蓝色 P 牌处右转下坡。转弯前可按 Shift 慢行。'
  if(p.x<-19)return s.basement?'沿坡道直行至 B1，目标车位 '+goal+'。':'从入口驶入，沿车道观察两侧，寻找空车位。'
  if(!s.basement)return '任选一个空位，前进或倒车入位。车身在线内摆正后停稳。'
  const far=s.goal.y>18
  if(far!==(p.y>18))return '目标在另一排。沿隔离带任一端绕行，寻找 '+goal+'。'
  return '观察地面编号，停进 '+goal+'。可前进或倒车入位，按 Shift 慢行。'
}
