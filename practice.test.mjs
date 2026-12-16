import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,fresh,lesson,lessonOptions,keyTurn} from './practice.mjs'
import {scene,collision,at,C,R,check} from './physics.mjs'
import {LEVELS,TYPES,clock,Records} from './challenges.mjs'

for(const [id,type] of TYPES.entries()){
  test(type+'先前进停在蓝桶、直退到橙桶，回正才结束',()=>{
    const s=scene(id,lessonOptions),g=fresh(s)
    const marker=s.cones.find(p=>p.marker)
    const stages=new Set([lesson(s,g,true)[0]])
    assert.equal(g.gear,1)
    assert.ok(s.start.x-g.p.x>10)
    let first
    for(let i=0;i<650&&!first;i++)first=advance(s,g,.011,1,true,false)
    assert.equal(first?.approached,true)
    assert.equal(g.v,0)
    assert.ok(Math.abs(g.p.x-s.cones.find(o=>o.blue).x)<.001)
    for(const step of s.steps){
      stages.add(lesson(s,g,true)[0])
      g.t=step.t
      stages.add(lesson(s,g,true)[0])
      let event
      for(let i=0;i<1600&&!event;i++)event=advance(s,g,.011,-1,true,false)
      assert.equal(event?.checkpoint,s.steps.indexOf(step)+1)
      assert.equal(g.v,0)
      assert.ok(Math.hypot(g.p.x-step.stop.x,g.p.y-step.stop.y)<.001)
      if(event.checkpoint===1)assert.ok(Math.abs(marker.x-g.p.x)<.001)
    }
    stages.add(lesson(s,g,true)[0])
    assert.deepEqual([...stages],[1,2,3,4,5,6,7])
    if(id===1)for(let i=0;i<100;i++)assert.equal(advance(s,g,.01,0,true,false),undefined)
    g.t=0
    let result
    for(let i=0;i<100&&!result;i++)result=advance(s,g,.01,0,true,false)
    assert.equal(result?.finish?.score,100)
  })
  test(type+'关闭分步停车时不会自动刹停',()=>{
    const s=scene(id,lessonOptions),g=fresh(s)
    for(let i=0;i<535;i++)assert.equal(advance(s,g,.01,1,false,false),undefined)
    assert.ok(g.p.x>s.start.x&&g.v>0)
    for(let i=0;i<220;i++)assert.equal(advance(s,g,.01,-1,false,false),undefined)
    assert.ok(g.p.x<s.steps[0].stop.x&&g.v<0)
  })
  test(type+'自由练习极限宽度与偏移',()=>{
    for(const r of [0,.25,.5,.75,1]){
      const s=scene(id,{width:2.45,carWidth:2.08,skew:.55,lead:2.6,lane:5.98+r*.68,offset:3.18+r*.49})
      assert.ok(s.route.every(p=>!collision(p,s)))
    }
  })
}
for(const cfg of LEVELS.filter(o=>!o.open)){
  test(cfg.name+'手动刹车和转向可零碰撞通关',()=>{
    const s=scene(cfg.id,cfg),g=fresh(s)
    for(const step of s.steps){
      g.t=step.t
      for(let i=0;i<2000&&-g.travel<step.to-.001;i++){
        assert.equal(advance(s,g,.004,-1,false,false),undefined)
      }
      g.v=0
      if(s.traffic&&step===s.steps[0]){
        for(let i=0;i<480;i++)assert.equal(advance(s,g,.01,0,false,false),undefined)
      }
    }
    let event
    for(let i=0;i<80&&!event;i++)event=advance(s,g,.01,0,false,false)
    assert.equal(event?.finish?.ok,true)
    assert.equal(g.hits,0)
  })
  if(cfg.traffic)test(cfg.name+'不让行会发生碰撞，停车时也检测来车',()=>{
    const s=scene(cfg.id,cfg),g=fresh(s)
    let event
    for(let i=0;i<600&&!event;i++){
      if(-g.travel>=s.lead)g.t=1
      event=advance(s,g,.01,-1,false,false)
    }
    assert.equal(event?.hit,'来车')
    const parked=fresh(s)
    parked.p=at({x:0,y:s.traffic.y,a:0},-C)
    parked.started=true
    let hit
    for(let i=0;i<600&&!hit;i++)hit=advance(s,parked,.01,0,false,false)
    assert.equal(hit?.hit,'来车')
  })
}
test('按关卡保存最快十次用时，刷新后可读，时间相同则先完成者在前',()=>{
  const data=new Map()
  globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
  const db=new Records()
  for(let i=1;i<=12;i++)db.add(2,20000-i*100,'车手'+i)
  const entry=db.add(2,18800,'平分')
  assert.equal(entry.rank,2)
  db.add(1,12500,'另一关')
  const rows=new Records().list(2)
  assert.equal(rows.length,10)
  assert.equal(rows[0].name,'车手12')
  assert.equal(rows[1].name,'平分')
  assert.equal(rows.at(-1).ms,19600)
  assert.equal(db.list(1).length,1)
  assert.equal(clock(121230),'02:01.23')
  delete globalThis.localStorage
})

test('回转到中央会停留，持续按才反打，松手后可立即小幅转向',()=>{
  for(const side of [1,-1]){
    let t=side,hold=0
    const press=(dir,n)=>{
      for(let i=0;i<n;i++)({t,hold}=keyTurn(t,dir,.01,hold))
    }
    press(-side,65)
    assert.equal(t,0)
    press(-side,25)
    assert.equal(t,0)
    press(-side,80)
    assert.equal(t,-side)
    press(side,66)
    assert.equal(t,0)
    press(0,1)
    press(side,2)
    assert.ok(t*side>0&&Math.abs(t)<.05)
  }
})

for(const cfg of LEVELS.filter(o=>o.open)){
  const s=scene(cfg.id,cfg)
  test(cfg.name+'车库边界、障碍和停车方向',()=>{
    assert.equal(collision(s.start,s),undefined)
    assert.equal(collision({x:-23,y:5,a:0},s),s.basement?'入口护墙':'路沿')
    assert.equal(collision({x:9,y:18,a:0},s),'隔离带')
    assert.equal(collision(at(s.cars[0],-C),s),'邻车')
    for(const b of s.spaces){
      const p=at({...b,a:b.a+Math.PI},-C)
      assert.equal(check(p,s).ok,b.target)
      assert.equal(check(p,s).wrong,!b.target)
      assert.equal(check(at({...b,a:b.a+.18},-C),s).ok,false)
    }
  })
  for(const b of s.spaces.filter(b=>b.target)){
    test(cfg.name+' 从入口礼让行人再驶至 '+b.label+' 无碰撞通关',()=>{
      const g=fresh(s),quarterTurn=R*Math.PI/2
      function travel(d,t=0){
        const sign=Math.sign(d),dest=g.travel+d
        g.t=t
        for(let i=0;i<6000&&(dest-g.travel)*sign>.0001;i++){
          // Resolve the final fraction of a metre without jumping the vehicle.
          const dt=Math.min(.01,Math.abs(dest-g.travel)/(Math.abs(g.v)+.026))
          assert.equal(advance(s,g,dt,sign,false,false),undefined)
        }
        assert.ok(Math.abs(dest-g.travel)<.0002)
        g.v=0
      }
      if(s.basement){
        travel(25-9.5-R);travel(quarterTurn,1)
        assert.ok(g.p.x<-46&&Math.abs(g.p.y-9.5)<.001)
      }
      if(s.walker){
        travel(-23-g.p.x)
        for(let i=0;i<620;i++)assert.equal(advance(s,g,.01,0,false,false),undefined)
        assert.equal(s.walker.y,s.walker.to)
      }
      if(b.y>18){
        travel(14.5-R-g.p.x);travel(quarterTurn,1)
        travel(26.5-9.5-2*R);travel(quarterTurn,1)
        travel(g.p.x-b.x+R)
      }else travel(b.x+R-g.p.x)
      travel(-quarterTurn,[15,21].includes(b.y)?1:-1)
      travel(-(Math.abs(b.y-(b.y>18?26.5:9.5))+C-R))
      let result
      for(let i=0;i<60&&!result;i++)result=advance(s,g,.01,0,false,false)
      assert.equal(result?.finish?.bay.label,b.label)
      assert.equal(result?.finish?.ok,true)
    })
  }
}

for(const id of [0,1,2]){
  test(TYPES[id]+'自主刹车完成进场、找点、转向与停车',()=>{
    const s=scene(id,lessonOptions),g=fresh(s)
    for(let j=0;j<1300&&g.p.x<s.start.x+.3;j++)assert.equal(advance(s,g,.005,1,false,false),undefined)
    g.v=0
    advance(s,g,.005,0,false,false)
    assert.equal(g.approach,false)
    assert.match(lesson(s,g,false)[1],/蓝桶/)
    for(const [i,step] of s.steps.entries()){
      g.t=step.t
      for(let j=0;j<1800&&g.travel>lessonOptions.approach-step.to;j++){
        assert.equal(advance(s,g,.005,-1,false,false),undefined)
      }
      g.v=0
      assert.equal(g.step,i+1)
    }
    g.t=0
    let result
    for(let j=0;j<80&&!result;j++)result=advance(s,g,.01,0,false,false)
    assert.equal(result?.finish?.ok,true)
  })
}
