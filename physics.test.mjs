import test from 'node:test'
import assert from 'node:assert/strict'
import {at,check,collision,move,scene,C,DEG} from './physics.mjs'

for(const [id,title] of ['倒车入库','侧方停车','斜列停车'].entries()){
  test(title+'全程无碰撞且满分',()=>{
    const s=scene(id)
    s.limit=(id===0?14.7:16.1)/2-.06
    assert.equal(check(s.start,s).ok,false)
    for(const p of s.route)assert.equal(collision(p,s),undefined)
    const info=check(s.route.at(-1),s)
    assert.ok(info.ok)
    assert.equal(info.score,100)
    assert.equal(collision(at(s.cars.find(p=>Math.abs(p.x)<7),-C),s),'邻车')
    assert.equal(check(at(s.end,0,.85),s).ok,false)
    assert.equal(check(at({...s.goal,a:s.goal.a+7/DEG},-C),s).ok,false)
    assert.equal(check(at({...s.goal,a:s.goal.a+Math.PI},-C),s).ok,false)
  })
}
test('相同转角前进和倒车可逆',()=>{
  const p={x:3,y:4,a:.7}
  for(const t of [-1,-.25,0,.5,1]){
    const q=move(move(p,3,t),-3,t)
    assert.ok(Math.hypot(q.x-p.x,q.y-p.y,q.a-p.a)<1e-9)
  }
})
