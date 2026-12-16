import test from 'node:test'
import assert from 'node:assert/strict'
import {grade,LEVELS,Records} from './challenges.mjs'
import {scene,at,collision,check} from './physics.mjs'
import {fresh,advance} from './practice.mjs'
import {vehicles} from './vehicles.mjs'

function setup(n){
  const cfg=LEVELS[n-1],s=scene(cfg.id,cfg)
  return {cfg,s,g:fresh(s)}
}
function untilEvent(s,g,drive,limit=1000){
  for(let i=0;i<limit;i++){
    const event=advance(s,g,.01,drive,false,false)
    if(event)return event
  }
  assert.fail('未产生预期事件')
}

test('第 1 关允许受损三次，持续接触不重复扣，第四次失败，重来清零',()=>{
  const {s,g}=setup(1)
  for(let i=1;i<=4;i++){
    const event=untilEvent(s,g,1)
    assert.equal(event.hit,'场地边界')
    assert.equal(event.failed,i>3)
    assert.equal(event.panel,'车头')
    assert.equal(g.v,0)
    assert.equal(g.hits,i)
    assert.equal(g.damage.length,i)
    if(event.failed)break
    g.v=1
    assert.ok(untilEvent(s,g,1).repeated)
    assert.equal(g.hits,i)
    for(let j=0;j<80;j++)assert.equal(advance(s,g,.01,-1,false,false),undefined)
  }
  const next=fresh(s)
  assert.equal(next.hits,0)
  assert.equal(next.damage.length,0)
  assert.equal(next.contacts.size,0)
})

test('锥桶和轻触不扣次数，邻车双方受损只算一次，能继续停稳',()=>{
  const {s,g}=setup(1)
  const cone={x:g.p.x+s.vehicle.front+.8,y:g.p.y,a:0,w:.38,l:.38}
  s.cones.push(cone)
  const coneHit=untilEvent(s,g,1)
  assert.equal(coneHit.hit,'锥桶')
  assert.equal(coneHit.damaged,false)
  s.cones.pop()
  const target={x:g.p.x+s.vehicle.front+2.22+.013,y:g.p.y,a:0,w:1.86,l:4.44}
  s.cars.push(target)
  const light=untilEvent(s,g,1)
  assert.equal(light.hit,'邻车')
  assert.equal(light.damaged,false)
  assert.equal(g.hits,0)
  for(let j=0;j<55;j++)advance(s,g,.01,-1,false,false)
  const hit=untilEvent(s,g,1)
  assert.equal(hit.hit,'邻车')
  assert.ok(hit.damaged&&hit.other&&!hit.failed)
  assert.equal(g.damage[0].other,target)
  assert.equal(g.hits,1)
  g.p=s.end
  assert.ok(untilEvent(s,g,0).finish.ok)
})

test('红车撞上停着的玩家只扣一次，玩家移开后红车继续通过',()=>{
  const {s,g}=setup(7)
  g.p=at({x:0,y:s.traffic.y,a:Math.PI/2},-s.vehicle.center)
  g.started=true
  assert.equal(untilEvent(s,g,0).hit,'来车')
  assert.equal(s.traffic.stopped,true)
  for(let i=0;i<160;i++)assert.equal(advance(s,g,.01,0,false,false),undefined)
  assert.equal(g.hits,1)
  g.p=s.start
  for(let i=0;i<480;i++)assert.equal(advance(s,g,.01,0,false,false),undefined)
  assert.equal(s.traffic.x,10.5)
  assert.equal(g.hits,1)
})

test('开放路线行人优先，直冲失败，刹停后行人不会走进车内，重来复位',()=>{
  const {s,g}=setup(10)
  const hit=untilEvent(s,g,1)
  assert.deepEqual(hit,{hit:'行人',failed:true})
  const stopped=fresh(s)
  assert.equal(s.walker.y,s.walker.from)
  stopped.started=true
  stopped.p=at({x:s.walker.x,y:9.5,a:0},-s.vehicle.center)
  for(let i=0;i<650;i++)assert.equal(advance(s,stopped,.01,0,false,false),undefined)
  assert.ok(s.walker.y<9.5&&s.walker.y>s.walker.from)
  assert.equal(collision(stopped.p,s),undefined)
  assert.equal(stopped.hits,0)
})

test('即使低速轻碰 VIP 豪车也立即失败，所有指定位置均有对应车辆',()=>{
  for(let i=0;i<LEVELS.length;i++){
    const {cfg,s,g}=setup(i+1)
    const vip=s.cars.filter(o=>o.vip)
    assert.equal(vip.length,cfg.vip?.length??0)
    for(const o of vip){
      g.p=at(o,-s.vehicle.center)
      assert.equal(collision(g.p,s),'豪车')
      assert.deepEqual(advance(s,g,.01,1,false,true),{hit:'豪车',failed:true})
    }
  }
  const {s,g}=setup(5),v=s.cars.find(o=>o.vip)
  g.p={...at(v,2.22+s.vehicle.front+.01),a:v.a+Math.PI}
  assert.equal(collision(g.p,s),undefined)
  assert.equal(untilEvent(s,g,1).failed,true)
})

test('每种车型每关都能得三星，受损、偏斜和超时独立扣分，通关保底一星',()=>{
  for(const cfg of LEVELS)for(const vehicle of vehicles){
    const s=scene(cfg.id,{...cfg,vehicle})
    const info=check(at(s.goal,-vehicle.center),s)
    assert.equal(info.ok,true)
    const perfect=grade(cfg,s,info,0,cfg.par*1000)
    assert.deepEqual(perfect,{stars:3,score:100,safety:40,precision:40,speed:20,hits:0})
    const bump=grade(cfg,s,info,1,1000)
    assert.equal(bump.stars,2)
    assert.equal(bump.score,85)
    const slow=grade(cfg,s,info,1,2*cfg.par*1000)
    assert.equal(slow.score,65)
    assert.equal(slow.stars,2)
    const angled=grade(cfg,s,{...info,angle:3},1,2*cfg.par*1000)
    assert.ok(angled.precision<40)
    assert.equal(angled.stars,1)
    assert.equal(grade(cfg,s,info,0,1.5*cfg.par*1000).stars,3)
    for(const axis of ['lateral','long']){
      assert.ok(grade(cfg,s,{...info,[axis]:.1},0,1000).precision<40)
    }
  }
})

test('时间榜兼容旧记录，被挤出前十的星级仍按车型和关卡单独保存',()=>{
  const data=new Map()
  globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
  try{
    const db=new Records(),stock=vehicles[0]
    db.add(0,14000,'旧成绩')
    db.add(0,45000,'满星',stock,{stars:3,score:99,hits:0})
    for(let i=0;i<9;i++)db.add(0,16000+i*100,'更快',stock,{stars:2,score:81,hits:1})
    const next=new Records()
    assert.equal(next.list(0,stock)[0].name,'旧成绩')
    assert.equal(next.list(0,stock)[1].grade.stars,2)
    assert.equal(next.list(0,stock).length,10)
    assert.equal(next.bestGrade(0,stock).stars,3)
    assert.equal(next.bestGrade(0,vehicles[1]),null)
    assert.equal(next.bestGrade(1,stock),null)
  }finally{delete globalThis.localStorage}
})
