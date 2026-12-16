export const TYPES=['倒车入库','侧方停车','斜列停车']
export const LEVELS=[
  {id:0,name:'宽库热身',width:3.48,clear:true,maxHits:3,par:24,brief:'两边留空，熟悉倒车和回正时机。'},
  {id:2,name:'斜角初试',width:3.15,maxHits:3,par:25,brief:'在两辆车之间，顺着斜线倒入车位。'},
  {id:1,name:'路边泊车',length:7.1,maxHits:3,par:30,brief:'分两次转向，把车头和车尾都收进线内。'},
  {id:0,name:'换辆宽车',carWidth:2.08,width:2.84,lead:1.35,maxHits:2,par:27,brief:'换成宽车，先直退一段再转向。'},
  {id:2,name:'邻车越线',width:2.78,skew:1,lead:1.8,maxHits:2,par:32,vip:[-1],brief:'邻车斜着停，进库时注意右后角。'},
  {id:1,name:'短位夹缝',width:2.65,length:6.28,skew:.56,lead:1.1,maxHits:2,par:34,brief:'前后车距缩短，留出车头摆入的空间。'},
  {id:0,name:'后方来车',width:2.74,traffic:3.85,lead:1.25,maxHits:2,par:34,brief:'红车将从后方通过。先让行，再倒入车位。'},
  {id:2,name:'窄库错身',width:2.56,carWidth:2.06,skew:.91,lead:2.15,maxHits:1,par:36,vip:[1],brief:'宽车遇上窄斜位，两侧邻车都没停正。'},
  {id:0,name:'终极考场',width:2.44,carWidth:2.10,skew:.68,lead:1.9,traffic:4.62,maxHits:1,par:40,vip:[-1],brief:'先让红车通过，再把宽车倒入歪停的两车之间。'},
  {id:0,name:'进场找车位',open:'search',width:3.05,maxHits:3,par:60,vip:[6,9,23],crossing:true,brief:'露天停车场',destination:'任选空位'},
  {id:0,name:'公路入地库',open:'ramp',width:2.95,maxHits:2,par:75,vip:[10],crossing:true,brief:'沿坡道下行',target:11,destination:'B1-11'},
  {id:0,name:'绕行寻位',open:'deep',width:2.72,carWidth:1.98,maxHits:2,par:100,vip:[12,22],crossing:true,brief:'穿过双排车库',target:23,destination:'B1-23'}
]
// Hitting the time target earns full credit. There is no time-out.
export function grade(cfg,s,info,hits,ms){
  const lateral=info.lateral/((info.bay.w-s.carWidth)/2)
  const longitudinal=info.long/((info.bay.l-s.vehicle.length)/2)
  const error=.45*lateral+.25*longitudinal+.30*info.angle/6
  const precision=Math.max(0,Math.round(40*(1-error)))
  const safety=Math.max(0,40-15*hits)
  const speed=Math.round(20*Math.max(0,Math.min(1,2-ms/(cfg.par*1000))))
  const score=safety+precision+speed
  const stars=score>=90?3:score>=65?2:1
  return {stars,score,safety,precision,speed,hits}
}
export function clock(ms,precise=true){
  const n=Math.floor(ms/10)
  const pad=v=>String(v).padStart(2,'0')
  return pad(Math.floor(n/6000))+':'+pad(Math.floor(n/100)%60)+(precise?'.'+pad(n%100):'')
}
const prefix='parking-lab.times.v1.'
export class Records{
  constructor(){
    this.cache=new Map()
    this.temporary=false
  }
  read(key,fallback){
    if(!this.temporary){
      try{
        const str=globalThis.localStorage.getItem(prefix+key)
        if(str!==null)this.cache.set(key,JSON.parse(str))
      }catch{this.temporary=true}
    }
    return this.cache.get(key)??fallback
  }
  write(key,value){
    this.cache.set(key,value)
    try{globalThis.localStorage.setItem(prefix+key,JSON.stringify(value))}
    catch{this.temporary=true}
  }
  // Keep the original stock leaderboards at their existing localStorage keys.
  key(level,vehicle){
    return vehicle&&vehicle.id!=='stock'?vehicle.id+'.'+level:level
  }
  list(level,vehicle){
    const rows=this.read(this.key(level,vehicle),[])
    return Array.isArray(rows)?rows.filter(x=>x&&Number.isFinite(x.ms)&&x.ms>0&&typeof x.name==='string'&&Number.isFinite(x.time)).sort((a,b)=>a.ms-b.ms).slice(0,10):[]
  }
  // Best completion is independent of the ten fastest runs.
  bestGrade(level,vehicle){
    return this.read('grade.'+this.key(level,vehicle),null)
  }
  add(level,ms,name,vehicle,grade){
    const entries=this.list(level,vehicle)
    const record={name:name.trim().slice(0,12)||'本地车手',ms:Math.max(10,Math.round(ms/10)*10),time:Date.now()}
    if(grade){
      record.grade=grade
      const best=this.bestGrade(level,vehicle)
      if(!best||grade.score>best.score)this.write('grade.'+this.key(level,vehicle),grade)
    }
    const oldBest=entries[0]?.ms
    const rank=1+entries.filter(e=>e.ms<=record.ms).length
    entries.splice(rank-1,0,record)
    this.write(this.key(level,vehicle),entries.slice(0,10))
    return {record,rank,oldBest,best:entries[0].ms}
  }
}
