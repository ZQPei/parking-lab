import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles,stock,vehicleById} from './vehicles.mjs'
import {at,move,check,collision,scene} from './physics.mjs'
import {LEVELS,Records} from './challenges.mjs'
import {fresh,advance,lessonOptions} from './practice.mjs'

for(const vehicle of vehicles){
  test(vehicle.name+' · 三项教学能从前进到倒车停稳，锥桶位于后轴旁',()=>{
    for(const id of [0,1,2]){
      const s=scene(id,{vehicle,...lessonOptions}),g=fresh(s)
      function untilEvent(dir){
        for(let i=0;i<1200;i++){
          const evt=advance(s,g,.01,dir,true,false)
          if(evt)return evt
        }
        assert.fail('没有抵达教学节点')
      }
      assert.equal(untilEvent(1).approached,true)
      assert.ok(Math.abs(g.p.x-s.cones.find(o=>o.blue).x)<.001)
      for(const [i,step] of s.steps.entries()){
        g.t=step.t
        assert.equal(untilEvent(-1).checkpoint,i+1)
        if(!i)assert.ok(Math.abs(g.p.x-s.cones.find(o=>o.marker).x)<.001)
      }
      g.t=0
      assert.equal(untilEvent(0).finish?.score,100)
    }
  })
  test(vehicle.name+' · 九项定点挑战与窄位练习路线可达',()=>{
    const practice=[0,1,2].flatMap(id=>[0,.5,1].map(r=>({
      id,skew:.55,width:2.45,lead:2.6,lane:5.98+.68*r,offset:3.18+.49*r
    })))
    for(const cfg of [...LEVELS.filter(o=>!o.open),...practice]){
      const s=scene(cfg.id,{...cfg,vehicle})
      if(s.traffic)s.traffic.x=10.5
      if(vehicle!==stock)assert.equal(s.carWidth,vehicle.width)
      assert.ok(s.route.every(p=>!collision(p,s)),cfg.name)
      assert.ok(check(s.route.at(-1),s).ok)
      assert.equal(check(at(s.end,(s.goal.l-vehicle.length)/2+.01),s).inside,false)
      assert.equal(check(at(s.end,0,(s.goal.w-s.carWidth)/2+.01),s).inside,false)
    }
  })
  test(vehicle.name+' · 从公路或入口驶至开放关的每个有效车位',()=>{
    for(const cfg of LEVELS.filter(o=>o.open)){
      const s=scene(cfg.id,{...cfg,vehicle})
      const r=vehicle.radius,q=r*Math.PI/2
      for(const bay of s.spaces.filter(b=>b.target)){
        let p=s.start
        function drive(d,t=0){
          const count=Math.ceil(Math.abs(d)/.04)
          for(let i=0;i<count;i++){
            p=move(p,d/count,t,vehicle)
            assert.equal(collision(p,s),undefined,cfg.name+' '+bay.label)
          }
        }
        if(s.basement){drive(25-9.5-r);drive(q,1)}
        if(bay.y>18){
          drive(14.5-r-p.x);drive(q,1)
          drive(17-2*r);drive(q,1)
          drive(p.x-bay.x+r)
        }else drive(bay.x+r-p.x)
        drive(-q,[15,21].includes(bay.y)?1:-1)
        drive(-(Math.abs(bay.y-(bay.y>18?26.5:9.5))+vehicle.center-r))
        const info=check(p,s)
        assert.ok(info.ok)
        assert.equal(info.bay.label,bay.label)
      }
    }
  })
}
test('车型分榜，旧成绩仍属于标准练习车',()=>{
  const db=new Records()
  db.temporary=true
  db.add(1,15000,'原纪录')
  db.add(1,11000,'双门',vehicleById('p911'))
  db.add(1,24000,'越野',vehicleById('g63'))
  assert.equal(db.list(1,stock).length,1)
  assert.equal(db.list(1,stock)[0].name,'原纪录')
  assert.equal(db.list(1,vehicleById('p911'))[0].name,'双门')
  assert.equal(db.list(1,vehicleById('g63'))[0].name,'越野')
  assert.equal(db.list(1,vehicleById('golf')).length,0)
  assert.equal(vehicleById('invalid'),stock)
})
