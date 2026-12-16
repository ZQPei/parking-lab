import {vehicles,stock,vehicleById,cssColor,mm} from './vehicles.mjs'
import {radar} from './floor.mjs'
import {directions} from './routes.mjs'
import {scene,clamp,MAX,DEG,check,wrap} from './physics.mjs'
import {renderer as flatRenderer} from './paint.mjs'
import {renderer} from './render3d.mjs'
import {LEVELS,TYPES,Records,clock,grade} from './challenges.mjs'
import {fresh,advance,lesson,lessonOptions,aligned,keyTurn} from './practice.mjs'
import {illustrate} from './lesson-diagrams.mjs'
import {icon} from './icons.mjs'
import {showroom} from './showroom.mjs'
const $=id=>document.getElementById(id), tabs=[...document.querySelectorAll('nav button')]
$('hubBack').hidden=!/\/parking-lab\/(?:index\.html)?$/.test(location.pathname)
const canvas=$('lot'),hasGL=!!canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'})
const board=(hasGL?renderer:flatRenderer)(canvas), held=new Map(), keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',Space:'brake'}
const pressed=id=>[...held.values()].includes(id)
const scenarios=[...document.querySelectorAll('#scenarios button')],records=new Records()
let vehicle=vehicleById(records.read('vehicle','stock')),candidate=vehicle
let mode='teach',level=0,practiceType=0,ranking=0,slow=false,startedAt=null,lastEntry=null
let driver=String(records.read('driver','本地车手')).slice(0,12)
let freeOptions={carWidth:1.86,width:3.04,parking:'normal'},freePose={lead:1.55}
let s,g,assist=true,guide=false,dirty=true,sound=false,audio,toastTime,drag,saved,demo,history=[],ready=false
const set=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=value}
const cameras=[...document.querySelectorAll('[data-view]')]
let mirrorSide=0,view=hasGL?2:0, yawView=0,pitch=0,zoom=1,orbit=null
let holdCenter=0,returning=false,feed=null,feedStage=-1
const feedButtons=[...document.querySelectorAll('[data-feed]')]
function selectFeed(value){
  if(!hasGL)return
  feed=value
  $('monitor').hidden=!feed
  $('openFeed').hidden=!!feed
  for(const b of feedButtons)b.setAttribute('aria-pressed',b.dataset.feed===feed)
  dirty=true
}
for(const b of feedButtons)b.onclick=()=>selectFeed(b.dataset.feed)
$('hideFeed').onclick=()=>selectFeed(null)
$('openFeed').onclick=()=>selectFeed(g.gear===1?'right':'rear')
$('feedImage').onclick=()=>{$('monitor').classList.toggle('large');dirty=true}
function selectCamera(id){
  if(!hasGL)return
  view=id;mirrorSide=yawView=pitch=0;zoom=1;orbit=null;dirty=true
  cameras.forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.view)===id))
  $('glance').hidden=view!==1
  $('homeCam').disabled=view===0
  canvas.style.cursor=view?'grab':'default'
}
function glance(side){
  if(view!==1){
    const name=side===1?'right':'left'
    selectFeed(feed===name?null:name)
    return
  }
  mirrorSide=mirrorSide===side?0:side
  yawView=mirrorSide<0?-.787:mirrorSide>0?1.126:0
  pitch=mirrorSide<0?.052:mirrorSide>0?-.043:0;dirty=true
}
$('leftMirror').onclick=()=>glance(-1)
$('rightMirror').onclick=()=>glance(1)
function lookBack(){
  if(view!==1)return
  mirrorSide=0;yawView=Math.cos(yawView)>0?Math.PI:0;pitch=0;dirty=true
}
cameras.forEach((b,i)=>b.onclick=()=>selectCamera(i))
$('homeCam').onclick=()=>selectCamera(view)
$('look').onclick=lookBack
canvas.onpointerdown=e=>{
  if(!view||orbit)return
  canvas.setPointerCapture(e.pointerId)
  orbit={id:e.pointerId,x:e.clientX,y:e.clientY}
  canvas.style.cursor='grabbing'
}
canvas.onpointermove=e=>{
  if(orbit?.id!==e.pointerId)return
  mirrorSide=0
  const k=3.5/canvas.clientWidth
  yawView=wrap(yawView-(e.clientX-orbit.x)*k)
  pitch=clamp(pitch+(e.clientY-orbit.y)*k*(view===1?-.62:.62),view===1?-.38:-.42,view===1?.51:.68)
  orbit.x=e.clientX;orbit.y=e.clientY;dirty=true
}
canvas.onlostpointercapture=()=>{orbit=null;canvas.style.cursor=view?'grab':'default'}
canvas.addEventListener('wheel',e=>{
  if(view!==2||e.ctrlKey)return
  e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.0013),.53,1.6);dirty=true
},{passive:false})
canvas.ondblclick=()=>selectCamera(view)
selectCamera(view)
if(!hasGL)document.querySelector('.cameras').hidden=true
function beep(freq=510,len=.08){
  if(!sound||!audio)return
  const tone=audio.createOscillator(),volume=audio.createGain()
  tone.type='sine';tone.frequency.value=freq
  volume.gain.setValueAtTime(.06,audio.currentTime)
  volume.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+len)
  tone.connect(volume);volume.connect(audio.destination);tone.start();tone.stop(audio.currentTime+len)
}
function say(msg,ms=2000){
  set('toast',msg);clearTimeout(toastTime)
  if(msg)toastTime=setTimeout(()=>set('toast',''),ms)
}
function stop(){
  holdCenter=0;returning=false;held.clear();drag=null;g.v=0;g.brake=false;g.lock=0;dirty=true
}
const racing=()=>mode==='challenge'
const teaching=()=>mode==='teach'
const guided=()=>teaching()&&(assist||!!demo)
function makeOptions(){
  if(teaching())return lessonOptions
  if(racing())return LEVELS[level]
  return {...freeOptions,...freePose,clear:freeOptions.parking==='clear',skew:freeOptions.parking==='skew'?.55:0}
}
function reset(rebuild=false){
  if(g)stop()
  demo=saved=null;history=[];say('');startedAt=null
  const id=racing()?LEVELS[level].id:practiceType
  if(rebuild||!s){
    s=scene(id,{...makeOptions(),vehicle})
    board.setup(s)
  }
  g=fresh(s)
  feedStage=-1
  $('monitor').classList.remove('large')
  selectFeed(teaching()?'right':null)
  $('mapPanel').hidden=!s.open
  if(s.open)set('destination',s.basement?'目标  '+s.goal.label:'附近空位')
  tabs.forEach(t=>t.setAttribute('aria-pressed',t.id===mode))
  scenarios.forEach((t,i)=>t.setAttribute('aria-pressed',i===id))
  $('scenarios').hidden=racing()
  $('teaching').hidden=$('assist').hidden=!teaching()
  $('levelBar').hidden=$('boardBtn').hidden=!racing()
  $('freeTools').hidden=mode!=='free'
  $('undo').hidden=$('guide').hidden=$('split').hidden=racing()
  $('slow').hidden=teaching()
  set('carLabel',vehicle.name)
  $('changeCar').style.setProperty('--paint',cssColor(vehicle))
  $('changeCar').title=vehicle.name+' · 选择车型（G）'
  document.body.dataset.mode=mode
  updateSwitches()
  set('hitLabel',racing()?'受损':'碰撞')
  $('hitMeter').title=racing()?'允许受损 '+s.maxHits+' 次，超过上限才失败':'碰撞次数'
  if(racing())showBest()
  dirty=true
}
function changeMode(value){
  mode=value;guide=slow=false;assist=teaching()
  selectCamera(view)
  reset(true)
}
function updateSwitches(){
  for(const [id,on] of Object.entries({assist,guide,slow}))$(id).setAttribute('aria-pressed',on)
}
function undo(){
  if(racing()||demo||!history.length)return
  stop()
  const {hits,elapsed}=g
  g={...history.pop(),v:0,lock:0,brake:false,hits,hit:0,elapsed,still:0,done:false}
  say('已撤回上一次移动',1000)
}
function startDemo(){
  if(!teaching())return
  stop();saved=g;g=fresh(s);demo={wait:.7,end:false}
  feedStage=-1;selectFeed('right')
  say('演示中 · 先前进，看右镜找蓝桶',1900)
}
function endDemo(msg){
  stop();g=saved;saved=null;demo=null;say(msg)
}
function steer(t){
  g.t=clamp(t,-1,1)
  if(Math.abs(g.t)<.0001)g.t=0
  dirty=true
}
function center(){
  if(demo||g.done)return
  steer(0)
  holdCenter=pressed('left')||pressed('right')?Infinity:0
  returning=false
}
function input(code,id){
  if(demo||g.done||held.has(code))return
  held.set(code,id)
  if(id==='brake'){g.v=0;g.brake=true;g.lock=g.gear}
  dirty=true
}
function release(code){
  const steering=['left','right'].includes(held.get(code))
  held.delete(code)
  if(steering&&!pressed('left')&&!pressed('right')){
    if(returning&&Math.abs(g.t)<.11)steer(0)
    holdCenter=0;returning=false
  }
  if(!pressed('brake'))g.brake=false
  if(!pressed(g.lock===1?'up':'down'))g.lock=0
  dirty=true
}
const dialogs=[...document.querySelectorAll('dialog')]
const blocked=()=>dialogs.some(el=>el.open)
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||blocked())return
  const id=keys[e.code]
  if(id){
    e.preventDefault()
    if(!e.repeat)input(e.code,id)
    return
  }
  if(e.repeat)return
  if(/^Digit[123]$/.test(e.code))selectCamera(Number(e.code.at(-1))-1)
  if(e.code==='KeyV')selectCamera(view)
  if(e.code==='KeyG')openGarage()
  if(e.code==='KeyB')lookBack()
  if(e.code==='KeyM')selectFeed(feed==='rear'?null:'rear')
  if(e.code==='KeyQ')glance(-1)
  if(e.code==='KeyE')glance(1)
  if(e.code==='KeyR')reset()
  if(e.code==='KeyC')center()
  if(e.code==='KeyZ')undo()
  if(e.key==='Shift'&&!teaching())toggleSlow()
  if(e.code==='Escape'&&demo)endDemo('已结束演示')
})
window.addEventListener('keyup',e=>release(e.code))
window.addEventListener('blur',stop)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
for(const id of new Set(Object.values(keys))){
  const btn=$(id)
  btn.onpointerdown=e=>{
    e.preventDefault();btn.setPointerCapture(e.pointerId);input(e.pointerId,id)
  }
  btn.onlostpointercapture=e=>release(e.pointerId)
  btn.oncontextmenu=e=>e.preventDefault()
}
function pointerAngle(e){
  const b=$('wheel').getBoundingClientRect()
  return Math.atan2(e.clientY-b.y-b.height/2,e.clientX-b.x-b.width/2)
}
$('wheel').onpointerdown=e=>{
  if(demo||g.done||drag)return
  e.preventDefault();$('wheel').setPointerCapture(e.pointerId)
  drag={a:pointerAngle(e),id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
}
$('wheel').onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  if(!drag.moved&&Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<4)return
  const a=pointerAngle(e)
  steer(g.t+wrap(a-drag.a)/Math.PI)
  drag.a=a;drag.moved=true
}
$('wheel').onpointerup=e=>{
  if(drag?.id===e.pointerId&&(!drag.moved||Math.abs(g.t)<.105))center()
}
$('wheel').onlostpointercapture=()=>drag=null
$('center').onclick=center
$('explain').onclick=()=>{stop();illustrate(s);$('diagrams').showModal()}
$('demo').onclick=()=>demo?endDemo('已返回练习'):startDemo()
$('reset').onclick=()=>reset()
$('undo').onclick=undo
$('teach').onclick=()=>{if(!teaching())changeMode('teach')}
$('free').onclick=()=>{if(mode!=='free')changeMode('free')}
$('challenge').onclick=$('pick').onclick=openLevels
$('boardBtn').onclick=$('best').onclick=$('seeRank').onclick=()=>openRanking(level)
scenarios.forEach((el,id)=>el.onclick=()=>{
  if(practiceType===id)return
  practiceType=id;freePose={lead:1.55};guide=false;reset(true)
})
$('help').onclick=()=>{stop();$('manual').showModal()}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$('again').onclick=()=>{$('result').close();reset()}
$('next').onclick=()=>{
  $('result').close()
  if(racing()){
    if(g.failed||level===LEVELS.length-1)openLevels()
    else enter(level+1)
  }else scenarios[(practiceType+1)%3].click()
}
$('guide').onclick=()=>{
  if(racing())return
  guide=!guide;updateSwitches();dirty=true
}
$('assist').onclick=()=>{
  if(!teaching()||demo)return
  assist=!assist
  if(assist&&g.approach&&g.p.x>s.start.x)g.approach=false
  updateSwitches()
  say(assist?'已开启分步停车':'请观察车位，自行控制停车时机')
  dirty=true
}
function toggleSlow(){
  slow=!slow;updateSwitches();dirty=true
  say(slow?'慢行 · 限速 2.4 km/h':'恢复正常车速',950)
}
$('slow').onclick=toggleSlow
$('shuffle').onclick=()=>{
  freePose={lead:.42+Math.random()*2.16,lane:5.98+Math.random()*.68,offset:3.18+Math.random()*.49}
  reset(true);say('已更换起点 · 重来可重复练习这个位置')
}
$('custom').onclick=()=>{
  stop()
  $('sizeControl').hidden=vehicle!==stock
  set('configNote',vehicle===stock?'自行选择车宽和车位大小，反复练习同一种停法。':vehicle.name+' · 车宽 '+mm(vehicle.width)+' mm，点击场地上方的「换车」切换车型。')
  $('carSize').value=freeOptions.carWidth;$('spaceSize').value=freeOptions.width
  $('parking').value=freeOptions.parking
  $('config').showModal()
}
$('applyFree').onclick=()=>{
  $('config').close()
  freeOptions={carWidth:Number($('carSize').value),width:Number($('spaceSize').value),parking:$('parking').value}
  reset(true)
}
$('sound').onclick=()=>{
  sound=!sound
  if(sound){audio??=new AudioContext();audio.resume();beep()}
  icon($('sound'),sound?'sound':'mute')
  $('sound').setAttribute('aria-pressed',sound)
}
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
document.addEventListener('fullscreenchange',()=>icon($('full'),document.fullscreenElement?'shrink':'expand'))

const cards=new Map()
let studio
$('inspectCar').hidden=!hasGL
function inspectCar(enabled){
  if(enabled){
    studio??=showroom($('turntable'),board.exhibit)
    if(!studio){
      $('inspectCar').hidden=true
      return
    }
  }
  $('studio').hidden=!enabled
  $('fleet').hidden=$('categories').hidden=enabled
  $('inspectCar').setAttribute('aria-pressed',enabled)
  set('inspectCar',enabled?'车型列表':'3D 看车')
  icon($('inspectCar'),enabled?'grid':'focus')
  if(enabled){
    studio.reset()
    studio.show(candidate)
    $('turntable').focus({preventScroll:true})
  }else cards.get(candidate).scrollIntoView({block:'nearest'})
}
$('inspectCar').onclick=()=>inspectCar($('studio').hidden)
$('garage').addEventListener('cancel',e=>{
  if(!$('studio').hidden){e.preventDefault();inspectCar(false)}
})
for(const [id,delta] of [['previousCar',-1],['nextCar',1]]){
  $(id).onclick=()=>{
    const visible=vehicles.filter(v=>!cards.get(v).hidden)
    preview(visible[(visible.indexOf(candidate)+visible.length+delta)%visible.length])
  }
}
function preview(v){
  candidate=v
  if(!$('studio').hidden)studio.show(v)
  for(const [model,card] of cards)card.setAttribute('aria-pressed',v===model)
  set('selectionName',v.name+' · '+v.kind)
  const size=[v.length,v.width,v.height].map(mm).join(' × ')
  set('dimensions','长宽高 '+size+' mm')
  set('axle','轴距 '+mm(v.wheelbase)+' mm')
  set('driveCar',v===vehicle?'继续驾驶':'使用这辆车')
}
function filterCars(category){
  for(const b of document.querySelectorAll('#categories button'))b.setAttribute('aria-pressed',b.dataset.filter===category)
  for(const [model,card] of cards)card.hidden=category!=='all'&&model.category!==category
  $('fleet').scrollTop=0
  if(category!=='all'&&candidate.category!==category)preview(vehicles.find(v=>v.category===category))
}
function openGarage(){
  stop()
  if(!cards.size){
    for(const v of vehicles){
      const card=document.createElement('button')
      card.type='button';card.dataset.vehicle=v.id
      const image=new Image()
      image.src='previews/'+v.id+'.png'
      image.alt=''
      const name=document.createElement('strong'),kind=document.createElement('small')
      name.textContent=v.name
      kind.textContent=v.kind+' · '+(Math.round(mm(v.length)/10)/100).toFixed(2)+' m'
      card.append(image,name,kind)
      card.onclick=()=>preview(v)
      cards.set(v,card)
      $('fleet').append(card)
    }
  }
  for(const [model,card] of cards)card.classList.toggle('current',model===vehicle)
  $('studio').hidden=true
  filterCars('all');preview(vehicle)
  $('garage').showModal()
  inspectCar(false)
}
for(const btn of document.querySelectorAll('#categories button'))btn.onclick=()=>filterCars(btn.dataset.filter)
$('changeCar').onclick=$('chooseFromLevels').onclick=openGarage
$('driveCar').onclick=()=>{
  $('garage').close()
  if(candidate===vehicle)return
  vehicle=candidate
  if(vehicle===stock)freeOptions.carWidth=stock.width
  records.write('vehicle',vehicle.id)
  lastEntry=null
  reset(true)
  if($('levels').open)openLevels()
  else say('已换成 '+vehicle.name+' · 已重新开始',1350)
}
// The stock vehicle keeps the original width modifiers. Presets retain their published widths.
function challenge(i){
  const cfg=LEVELS[i]
  if(vehicle===stock||!cfg.carWidth)return cfg
  const variation={
    3:{name:'直退找点',brief:'先直退一段，再转向进入较窄的车位。'},
    7:{brief:'两侧邻车都没停正，留意车身两侧间隙。'},
    8:{brief:'先让红车通过，再倒入歪停的两车之间。'}
  }
  return {...cfg,...variation[i]}
}
const number=i=>String(i+1).padStart(2,'0')
function showStars(element,n){
  element.className='stars'
  element.style.setProperty('--filled',n*100/3+'%')
  element.setAttribute('aria-label',n+' 颗星')
  element.textContent='★★★'
}
function showBest(){
  const first=records.list(level,vehicle)[0]
  set('best',first?clock(first.ms):'暂无纪录');icon($('best'),'trophy')
}
function openLevels(){
  stop()
  if(!$('levels').open)$('nickname').value=driver
  set('levelVehicle',vehicle.name)
  const grid=$('levelGrid')
  grid.replaceChildren();$('routeGrid').replaceChildren()
  let count=0,totalStars=0
  LEVELS.forEach((_,i)=>{
    const o=challenge(i)
    const best=records.list(i,vehicle)[0]
    if(best)count++
    const highest=records.bestGrade(i,vehicle)
    totalStars+=highest?.stars??0
    const item=document.createElement('article')
    item.className='level'+(racing()&&level===i?' current':'')
    const choose=document.createElement('button')
    const info=document.createElement('div')
    const tier=o.open?'开放':['入门','进阶','高阶'][Math.floor(i/3)]
    info.innerHTML='<b>'+number(i)+'</b><span>'+tier+'</span>'
    const title=document.createElement('strong')
    title.textContent=o.name
    const subtitle=document.createElement('small')
    subtitle.textContent=o.open?o.brief:TYPES[o.id]
    const dimensions=document.createElement('span')
    dimensions.textContent=o.open?o.destination:(o.id===1?'长 '+o.length.toFixed(2):'宽 '+o.width.toFixed(2))+' m'
    subtitle.append(dimensions)
    const stars=document.createElement('i')
    showStars(stars,highest?.stars??0)
    if(highest)stars.title='最佳 '+highest.score+' 分'
    info.insertBefore(stars,info.lastChild)
    const limits=document.createElement('div')
    limits.className='limits'
    limits.textContent='可受损 '+o.maxHits+' 次 · '+o.par+' 秒'
    choose.append(info,title,subtitle,limits)
    if(o.vip){
      const tag=document.createElement('i')
      tag.className='hazardTag'
      tag.textContent=o.crossing?'行人 · VIP':'VIP'
      title.append(tag)
    }
    choose.onclick=()=>enter(i)
    const rank=document.createElement('button')
    rank.className='record'
    rank.textContent=best?clock(best.ms):'排行榜'
    rank.title='第 '+number(i)+' 关排行榜'
    icon(rank,'trophy')
    rank.onclick=()=>openRanking(i)
    item.append(choose,rank)
    const section=o.open?$('routeGrid'):grid
    section.append(item)
  })
  set('cleared','已过 '+count+'/'+LEVELS.length+'　★ '+totalStars+'/'+LEVELS.length*3)
  if(!$('levels').open)$('levels').showModal()
  $('levels').scrollTop=0
}
function enter(i){
  if($('levels').open){
    driver=$('nickname').value.trim().slice(0,12)||'本地车手'
    records.write('driver',driver)
  }
  for(const dlg of dialogs)if(dlg.open)dlg.close()
  level=i;lastEntry=null
  changeMode('challenge')
}
function openRanking(i){
  stop();ranking=i
  const rows=records.list(i,vehicle)
  set('rankTitle',number(i)+' · '+challenge(i).name)
  $('prevRank').disabled=i===0;$('nextRank').disabled=i===LEVELS.length-1
  const list=$('rankList')
  list.replaceChildren()
  rows.forEach((row,index)=>{
    const line=document.createElement('div')
    if(lastEntry?.time===row.time&&level===i)line.className='latest'
    const date=new Date(row.time)
    const when=date.toLocaleDateString('zh-CN',{month:'2-digit',day:'2-digit'})+' '+date.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
    for(const value of [number(index),row.name,when,clock(row.ms)]){
      const cell=document.createElement('span')
      cell.textContent=value
      if(line.childElementCount===1&&row.grade){
        const stars=document.createElement('i')
        showStars(stars,row.grade.stars)
        stars.title=row.grade.score+' 分 · 受损 '+row.grade.hits+' 次'
        cell.prepend(stars)
      }
      line.append(cell)
    }
    list.append(line)
  })
  if(!rows.length)list.innerHTML='<p>还没有成绩。完成挑战，拿下本关首个纪录。</p>'
  set('scope',records.temporary?'浏览器存储不可用，成绩只保留到本页关闭。':vehicle.name+' · 本机最快 10 次成绩')
  set('playRank',racing()&&i===level?'重新挑战':'挑战本关')
  if(!$('ranking').open)$('ranking').showModal()
}
$('prevRank').onclick=()=>openRanking(ranking-1)
$('nextRank').onclick=()=>openRanking(ranking+1)
$('playRank').onclick=()=>enter(ranking)

function showGrade(info,cfg,marks){
  showStars($('earnedStars'),marks.stars)
  set('score',marks.score)
  set('unit',' / 100 分')
  set('safetyNote','受损 '+g.hits+' 次 · 上限 '+s.maxHits+' 次')
  set('safetyPoints',marks.safety+' / 40')
  set('aimNote','偏角 '+info.angle.toFixed(1)+'°')
  set('aimPoints',marks.precision+' / 40')
  set('timeNote',clock(g.time)+' · 目标 '+cfg.par+' 秒')
  set('timePoints',marks.speed+' / 20')
  set('metrics',(s.open?info.bay.label+' · ':'')+'横向偏差 '+Math.round(info.lateral*100)+' cm · 纵向偏差 '+Math.round(info.long*100)+' cm')
}
function finish(info,hit){
  g.done=true;g.failed=!!hit;stop()
  if(demo){demo.end=true;demo.wait=1.75;say('演示完成 · 车辆已停稳');return}
  if(!hit){beep(784,.25);setTimeout(()=>beep(1046,.35),135)}
  $('result').classList.toggle('racing',racing())
  $('result').classList.toggle('failed',!!hit)
  icon(document.querySelector('.medal'),hit?'alert':'trophy')
  $('seeRank').hidden=!racing()
  $('earnedStars').hidden=$('breakdown').hidden=!racing()||!!hit
  document.querySelector('.medal').hidden=racing()&&!hit
  set('again',racing()?'重新挑战':'再练一次')
  set('next',racing()?(hit||level===LEVELS.length-1?'选择关卡':'下一关'):'下一项')
  set('outcome',hit?'挑战失败':racing()?'第 '+number(level)+' 关通过':'入库成功')
  if(!racing())set('metrics','横向偏差 '+Math.round(info.lateral*100)+' cm　角度 '+info.angle.toFixed(1)+'°　碰撞 '+g.hits+' 次')
  if(racing()){
    g.time=Math.max(10,Math.round((performance.now()-startedAt)/10)*10)
    if(hit){
      set('score',clock(g.time));set('unit','')
      const special=hit==='行人'||hit==='豪车'
      set('metrics',special?'碰到'+(hit==='豪车'?'紫色 VIP 豪车':'行人')+'，直接挑战失败。':'碰到'+hit+'，受损 '+g.hits+' 次，超过本关 '+s.maxHits+' 次上限。')
      const tips={行人:'在斑马线前刹停，等行人通过再起步。',豪车:'留意紫色车身和金色 VIP 车牌，提前调整。',来车:'先停在原车道，等红车完全通过再倒车。'}
      set('reason',(tips[hit]??'试试慢行，给车身留出调整空间。')+'本次未计入排名。')
    }else{
      const cfg=challenge(level)
      const marks=grade(cfg,s,info,g.hits,g.time)
      showGrade(info,cfg,marks)
      const row=records.add(level,g.time,driver,vehicle,marks)
      lastEntry=row.record
      const position=row.rank<=10?'本关第 '+row.rank+' 名':'未进入本关前 10'
      const best=row.rank===1?(row.oldBest?'刷新纪录':'首个纪录'):'最佳 '+clock(row.best)
      set('reason',position+' · '+best+(records.temporary?' · 仅本页保存':''))
      showBest()
    }
  }else{
    set('score',Math.max(0,info.score-g.hits*5));set('unit',' 分')
    set('reason',teaching()?['右后轮对准锥桶时打满，车身平行时回正。','车尾入位后反打，车身与路沿平行时回正。','以斜线为准，车身与斜线平行就回正。'][s.id]:'居中程度、角度和碰撞次数会影响评分')
  }
  $('result').showModal()
}
function auto(dt){
  if(demo.wait>0){
    demo.wait-=dt
    if(demo.wait<=0&&demo.end)endDemo('已恢复你的练习进度')
    return 0
  }
  if(g.approach)return 1
  const step=s.steps[g.step],wanted=step?.t??0
  if(g.t!==wanted){
    steer(g.t+clamp(wanted-g.t,-dt*1.32,dt*1.32))
    if(Math.abs(wanted-g.t)<.001){steer(wanted);demo.wait=.74}
    return 0
  }
  return step?-1:0
}
function tick(dt){
  if(blocked()||document.hidden)return
  if(g.hit>0){g.hit=Math.max(0,g.hit-dt*2.6);dirty=true}
  let drive=0
  if(demo){drive=auto(dt);if(!demo)return}
  if(g.done)return
  if(!demo){
    const dir=Number(pressed('right'))-Number(pressed('left'))
    if(dir){
      returning=g.t*dir<0
      const next=keyTurn(g.t,dir,dt,holdCenter)
      const expectCenter=guided()&&!(s.steps[g.step]?.t)
      holdCenter=next.hold&&expectCenter?Infinity:next.hold
      steer(next.t)
    }
    drive=Number(pressed('up'))-Number(pressed('down'))
    if(pressed('brake')||drive===g.lock)drive=0
    if(guided()){
      const step=s.steps[g.step]
      const wrongGear=g.approach?drive<0:drive>0
      if(step&&drive&&!dir&&!drag&&aligned(g,step))steer(step.t)
      if((!step&&check(g.p,s).ok)||(step&&(g.t!==step.t||wrongGear))){
        if(drive&&step){
          say(wrongGear?(g.approach?'请先前进，找到起倒点':'本步请倒车'):step.t===0?'请先回正方向盘':step.t===1?'请先向右打满':'请先向左打满',1200)
          g.lock=drive
        }
        drive=0;g.v=0
      }
    }
    if(drive&&(!g.v||drive*g.v<0)&&!racing()){
      history.push({...g});if(history.length>60)history.shift()
    }
  }
  if(!g.started&&!drive)return
  if(!g.started&&racing())startedAt=performance.now()
  const moving=g.v||drive||s.traffic&&s.traffic.x<10.5&&!s.traffic.stopped||
    s.walker&&g.p.x>=-30&&s.walker.y<s.walker.to
  const event=advance(s,g,dt,drive,guided(),!teaching()&&slow)
  if(moving||event)dirty=true
  if(event?.hit){
    g.hit=1
    beep(142,event.damaged===false?.09:.32)
    if(event.failed)finish(null,event.hit)
    else if(racing()){
      const left=s.maxHits-g.hits
      if(event.repeated)say('仍在接触 · 换向驶离',1350)
      else if(!event.damaged)say('轻碰'+event.hit+' · 未受损',1500)
      else say(event.panel+(event.other?'和'+event.hit:'')+'受损 · '+(left?'还可受损 '+left+' 次':'再受损将失败'),2400)
    }else if(demo)endDemo('已返回练习')
    else say('碰到'+event.hit+'，可以撤回再试')
  }else if(event?.approached){
    beep()
    if(demo)demo.wait=1.8
    else say('蓝桶到位 · 松开前进键，准备直退',1650)
  }else if(event?.checkpoint){
    beep()
    if(demo)demo.wait=1.24
    else if(g.step<3)say(g.step===1?'到达转向点 · 松开倒车键':s.id===1?'车尾入位 · 向左反打':'车身平行 · 回正方向盘',1550)
  }else if(event?.finish)finish(event.finish)
}
function instruction(){
  if(teaching())return lesson(s,g,guided())
  if(racing()){
    const cfg=challenge(level)
    if(s.open)return [0,number(level)+'  '+cfg.name+' · '+cfg.destination,directions(s,g.p,check(g.p,s))]
    const size='车宽 '+s.carWidth.toFixed(2)+' m · '+(s.id===1?'位长 '+s.goal.l.toFixed(2):'位宽 '+s.goal.w.toFixed(2))+' m'
    return [0,number(level)+'  '+cfg.name+' · '+TYPES[s.id],size+(cfg.vip?' · 避开紫色 VIP 豪车':'')+'\n'+cfg.brief]
  }
  return [0,'自由练习 · 08 号车位','车长 '+s.vehicle.length.toFixed(2)+' m · 车宽 '+s.carWidth.toFixed(2)+' m · 位宽 '+s.goal.w.toFixed(2)+' m']
}
function draw(){
  const [n,head,body,hint]=instruction()
  if(teaching()&&feedStage!==n){
    feedStage=n
    if(feed)selectFeed((n===4&&s.id===1)||(n===6&&s.id!==1)?'rear':'right')
  }
  let rect
  if(feed){
    const field=canvas.getBoundingClientRect(),image=$('feedImage').getBoundingClientRect()
    rect={left:image.left-field.left,bottom:field.bottom-image.bottom,width:image.width,height:image.height}
  }
  if(s.open)radar($('radar'),s,g.p)
  board.paint(s,{...g,guide,view,yawView,pitch,zoom,mirrorSide,feed,rect})
  $('field').classList.toggle('impact',g.hit>0)
  $('field').classList.toggle('driver-view',view===1)
  $('leftMirror').classList.toggle('on',mirrorSide===-1)
  $('rightMirror').classList.toggle('on',mirrorSide===1)
  $('look').lastChild.textContent=Math.cos(yawView)>0?'向后看':'向前看'
  set('hits',racing()?g.hits+'/'+s.maxHits:g.hits)
  $('hitMeter').classList.toggle('last',racing()&&g.hits>=s.maxHits)
  set('speed',Math.abs(g.v*3.6).toFixed(1))
  set('gear',g.gear===1?'D':'R');set('gearName',g.gear===1?'前进挡':'倒挡')
  const angle=Math.round(g.t*MAX*DEG)
  $('degrees').classList.toggle('zero',!g.t)
  set('degrees',!g.t?'已回正 0°':'前轮 '+(angle<0?'左 ':angle>0?'右 ':'')+Math.abs(angle)+'°')
  $('wheel').querySelector('img').style.transform='rotate('+g.t*180+'deg)'
  const info=check(g.p,s)
  const person=s.walker&&g.p.x>=-30&&g.p.x<s.walker.x+2&&s.walker.y<s.walker.to
  const car=s.traffic&&g.started&&s.traffic.x<s.start.x+3.7
  $('traffic').hidden=g.done||!(person||car)
  if(person||car)set('hazard',person?'前方行人 · 停车让行':s.traffic.stopped?'来车已停 · 请移开车辆':'后方来车 · 注意让行')
  $('alignment').hidden=!(g.started&&guide&&!g.done)
  const straight=info.angle<=6&&info.lateral<1.2
  $('alignment').classList.toggle('aligned',straight)
  set('alignment','与车位夹角 '+info.angle.toFixed(1)+'°'+(straight?'　横向偏差 '+Math.round(info.lateral*100)+' cm':''))
  $('up').parentElement.classList.toggle('forward',!!g.approach||!!s.open&&g.gear===1)
  const fallback=teaching()&&!hasGL?[
    '', '向前直行，右后轮与蓝桶并排时停车。', '直线倒车，到右后轮与橙桶并排时停车。', '',
    s.id===1?'车身斜入约 '+s.turnDegrees+'° 时停下，准备向左反打。':'车身与库线平行时停下，准备回正。',
    s.id===1?'按住 A 向左打满，车头摆入车位。':'按 C 或点击方向盘回正。',
    s.id===1?'继续倒车，车身与路沿平行时停车。':'直线倒车，车身完全在线内时停下。',''
  ][n]:''
  set('stage',n+' / 7');set('instruction',head);set('detail',fallback||body)
  document.querySelectorAll('.progress i').forEach((el,i)=>el.classList.toggle('on',i<n))
  for(let id of ['left','right','up','down','brake','center','undo']){
    $(id).classList.toggle('active',demo?(id==='down'&&g.v<0||id==='up'&&g.v>0):pressed(id))
    $(id).classList.toggle('hint',!demo&&id===hint&&!g.done)
  }
  $('undo').disabled=!!demo||!history.length
  $('assist').disabled=!!demo
  const label=demo?'停止演示':'看演示'
  if($('demo').textContent!==label){set('demo',label);icon($('demo'),demo?'stop':'play')}
  dirty=false
}
let last=0
const timer=$('timer').querySelector('b')
function frame(time){
  let dt=Math.min(.14,(time-last)*.001)
  last=time
  while(dt>0){const sub=Math.min(.012,dt);tick(sub);dt-=sub}
  const ms=racing()?(g.done?g.time:startedAt===null?0:performance.now()-startedAt):g.elapsed*1000
  const label=clock(ms,racing())
  if(timer.textContent!==label)timer.textContent=label
  if(dirty)draw()
  requestAnimationFrame(frame)
}
let resizeTimer
new ResizeObserver(()=>{
  if(!ready){ready=true;return}
  clearTimeout(resizeTimer)
  resizeTimer=setTimeout(()=>{board.setup(s);dirty=true},100)
}).observe($('field'))
const params=new URLSearchParams(location.search)
const garage=params.get('garage'),requestedLevel=Number(params.get('challenge'))
if(!garage&&Number.isInteger(requestedLevel)&&requestedLevel>0&&requestedLevel<=LEVELS.length)enter(requestedLevel-1)
else reset(true)
if(!hasGL)say('浏览器未启用 WebGL 2，已切换至二维俯视',8000)
requestAnimationFrame(frame)
if(garage==='1'||vehicles.some(v=>v.id===garage)){
  openGarage()
  if(garage!=='1'){
    preview(vehicleById(garage))
    if(hasGL)inspectCar(true)
  }
}
