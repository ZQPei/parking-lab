import * as T from './vendor/three.module.min.js'
import {group,box,cylinder,rod,surface,material,batch,mesh,geom,plate,shadow,wheel,car} from './model.mjs'

// Local x goes from the tail (-1) to the nose (1). Each station defines
// longitudinal position, roof height and width. The end panels are glass.
const styles={
  golf:{belt:.61,hood:.50,roof:[[-.97,.63,.94],[-.82,.96,.81],[-.46,1,.84],[.11,.99,.83],[.23,.94,.81],[.566,.61,.91]],pillars:[-.563,-.079]},
  bmw3:{belt:.63,hood:.541,roof:[[-.68,.65,.911],[-.408,.95,.823],[-.231,.998,.827],[.034,1,.82],[.19,.935,.823],[.51,.63,.918]],pillars:[-.134]},
  g63:{belt:.586,hood:.546,roof:[[-.985,.596,.951],[-.966,.986,.916],[-.61,1,.923],[.221,1,.92],[.326,.98,.921],[.45,.593,.945]],pillars:[-.55,-.065]},
  mx5:{belt:.67,hood:.507,roof:[[-.62,.67,.88],[-.497,.95,.73],[-.292,1,.811],[-.091,1,.813],[.015,.993,.806],[.315,.672,.905]],pillars:[-.11]},
  p911:{belt:.658,hood:.474,roof:[[-.81,.668,.902],[-.454,.895,.744],[-.169,1,.78],[.022,.998,.777],[.179,.938,.76],[.471,.658,.894]],pillars:[-.17]},
  m4:{belt:.649,hood:.556,roof:[[-.735,.658,.909],[-.402,.936,.794],[-.234,.986,.805],[.031,1,.813],[.152,.939,.805],[.484,.65,.902]],pillars:[-.18]},
  jazz:{belt:.58,hood:.48,roof:[[-.95,.60,.92],[-.82,.95,.83],[-.47,1,.84],[.04,.989,.83],[.22,.92,.81],[.66,.57,.92]],pillars:[-.61,-.12,.43]},
  rav4:{belt:.61,hood:.56,roof:[[-.96,.64,.93],[-.79,.95,.82],[-.53,1,.85],[.17,.99,.85],[.29,.94,.83],[.59,.61,.93]],pillars:[-.62,-.11]},
  model3:{belt:.61,hood:.49,roof:[[-.83,.64,.89],[-.49,.88,.80],[-.19,.985,.78],[.035,1,.77],[.23,.94,.78],[.57,.61,.92]],pillars:[-.06]},
  alphard:{belt:.55,hood:.49,roof:[[-.98,.57,.94],[-.94,.968,.91],[-.74,1,.91],[.31,.994,.90],[.43,.95,.89],[.749,.56,.94]],pillars:[-.59,.025,.54]},
  l9:{belt:.615,hood:.55,roof:[[-.959,.63,.92],[-.845,.96,.86],[-.635,1,.87],[.19,.992,.87],[.29,.95,.84],[.594,.61,.94]],pillars:[-.57,-.045]}
}
const trim=0x171d25,trim2=0x303943,chrome=0xb8c7d3
export function playerModel(parent,v){
  const spec=styles[v.id]
  if(!spec)return car(parent)
  const root=group(parent),body=group(root),wheels=[]
  const offroad=v.id==='g63',convertible=v.id==='mx5',coupe=v.id==='m4',classic=v.id==='p911'
  const hatch=v.id==='golf',bmw=v.id==='bmw3'||coupe,twoDoor=convertible||classic||coupe
  const trunk=twoDoor||bmw
  const spare=offroad?.127:0
  body.position.x=spare
  const half=v.length/2-spare,w=v.width/2,h=v.height,belt=h*spec.belt
  const rear=-v.center-spare,front=v.wheelbase-v.center-spare
  const paint=material(v.color,'metal'),glass=material(0x122435,'glass')
  const lamp=material(0xeaf9ff,'lit'),tail=new T.MeshBasicMaterial({color:0xf3281a})
  const backup=new T.MeshBasicMaterial({color:0x596471})
  const sedan=v.id==='model3',van=v.id==='alphard',large=v.id==='l9',sport=v.id==='rav4',small=v.id==='jazz'
  const suv=large||sport||offroad
  const arch=v.tyre+.044
  const floor=mesh(body,geom('ao',()=>new T.PlaneGeometry(5.36,2.61)),shadow,0,.01,0)
  floor.rotation.x=-Math.PI/2;floor.scale.set(v.length/4.44,v.width/1.86,1)
  const endWidth=offroad?.973:classic?.736:sedan||convertible?.80:van?.915:.87
  const xs=[-half,-half+.06,-half+.19,-half+.37,0,half-.43,half-.19,half-.06,half]
  for(const axle of [rear,front]){
    xs.push(axle-arch-.002,axle+arch+.002)
    for(let i=0;i<=18;i++)xs.push(axle+arch*Math.cos(Math.PI*i/18))
  }
  xs.sort((a,b)=>a-b)
  const sections=xs.map(x=>{
    const edge=Math.max(0,1-(half-Math.abs(x))/(classic||convertible?.66:.37))
    const side=w*(1-(1-endWidth)*edge**2)
    const dx=Math.min(Math.abs(x-front),Math.abs(x-rear))
    const u=Math.max(0,(x/half-spec.roof.at(-1)[0])/(1-spec.roof.at(-1)[0]))
    const y=belt+(spec.hood*h-belt)*(u*.57+u**3*.43)-.036*edge
    const bottom=dx<=arch+.00001?v.tyre+Math.sqrt(Math.max(0,arch**2-dx**2)):(suv?.215:.155)+.09*edge
    return {x,side,y,bottom}
  })
  const cross=[-1,-.76,0,.76,1]
  surface(body,paint,sections.map(({x,side,y})=>cross.map(f=>[x,y+.024-.024*f*f,(side-.049)*f])))
  box(body,trim,0,.355,0,v.length-.22,.3,v.width-.41)
  const roof=spec.roof.map(([u,r,z])=>cross.map(f=>[u*half,r*h-.028*f*f,z*w*f]))
  if(convertible){
    box(body,trim,-.48,belt+.024,0,1.67,.082,1.48)
    for(const f of [-1,1]){
      box(body,0x5e2721,-.673,belt+.146,f*.38,.182,.274,.48).rotation.z=.19
      box(body,trim,-.716,belt+.306,f*.38,.146,.159,.246)
      rod(body,trim,[-.727,belt+.345,f*.505],[-.727,belt+.345,f*.255],.054)
    }
    box(body,trim,.41,belt+.08,0,.256,.112,1.404)
    box(body,trim,.044,h-.02,0,.058,.054,1.42)
    const steering=mesh(body,geom('open-wheel',()=>new T.TorusGeometry(.143,.016,7,24)),trim,.193,belt+.131,-.365)
    steering.rotation.y=Math.PI*.44
  }else{
    surface(body,glass,roof.slice(0,2))
    surface(body,sedan?glass:coupe?trim:paint,roof.slice(1,5))
  }
  surface(body,glass,roof.slice(4))
  if(!sedan&&!offroad&&!twoDoor){
    for(const pos of van?[-.91,.49]:large?[-.99,.25]:[0]){
      if(small)continue
      const span=van?.69:large?1.02:1.09
      const sunroof=box(body,glass,pos,h-.003,0,span,.022,w*1.34)
      sunroof.rotation.z=-.01
      if(!large&&!van)sunroof.position.x=-.21
    }
  }else if(sedan)rod(body,trim,[.035*half,h,-w*.77],[.035*half,h,w*.77],.019)
  for(const sign of [-1,1]){
    const z=sign*w
    const side=sections.map(({x,side,y,bottom})=>[
      [x,y,sign*(side-.049)],[x,y-.057,sign*(side-.009)],[x,Math.max(bottom,y-.135),sign*side],
      [x,Math.max(bottom,y-.235),sign*(side-.014)],[x,bottom,sign*(side-.024)]])
    surface(body,paint,side)
    for(const x of [rear,front]){
      wheels.push(wheel(root,x+spare,sign*(w-.132),sign,v.tyre))
      const strip=sections.filter(o=>Math.abs(x-o.x)<arch+.00001)
      surface(body,trim,strip.map(o=>[[o.x,o.bottom,sign*(o.side-.023)],[o.x,o.bottom-.01,sign*(w-.184)]]))
      if(suv)for(let i=1;i<strip.length;i++){
        const a=strip[i-1],b=strip[i]
        rod(body,trim2,[a.x,a.bottom,z-.012*sign],[b.x,b.bottom,z-.012*sign],sport?.037:.026,8)
      }
    }
    const sill=(rear+front)/2
    box(body,suv?trim2:paint,sill,suv?.23:.17,sign*(w-.045),v.wheelbase-2*arch,.105,.056)
    box(body,van?chrome:trim,sill,suv?.265:.17,sign*(w-.014),v.wheelbase-2*arch,.022,.02)
    // The belt, sloping windscreen and rear quarter window meet at the same vertices.
    const panels=roof.map(row=>{
      const top=row[sign===1?4:0]
      return [[top[0],belt-.012,sign*(w-.046)],top]
    })
    if(!convertible)surface(body,glass,panels)
    else rod(body,trim,panels[4][1],panels[5][1],.042)
    for(let i=1;i<panels.length;i++){
      if(!convertible)rod(body,sedan||offroad?trim:paint,panels[i-1][1],panels[i][1],.036)
      rod(body,van||large?chrome:trim,panels[i-1][0],panels[i][0],.017)
    }
    if(!convertible)for(const u of spec.pillars){
      const x=u*half
      const i=panels.findIndex(a=>a[1][0]>x)
      const a=panels[i-1][1],b=panels[i][1],k=(x-a[0])/(b[0]-a[0])
      const point=a.map((n,j)=>n+(b[j]-n)*k)
      rod(body,trim,[x-.03,belt,z-.034*sign],point,van?.063:.043)
    }
    const door=spec.pillars.find(x=>Math.abs(x)<.2)*half
    for(const x of twoDoor?[rear+.44,front-.45]:[rear+.39,door,front-.45]){
      box(body,trim,x,(belt+.32)/2,z-.012*sign,.009,belt-.35,.014)
    }
    for(const x of twoDoor?[rear+.57]:[van?door-.165:rear+.53,door+.165]){
      box(body,trim,x,belt-.114,z,.179,.034,.014)
      box(body,sedan?trim:chrome,x,belt-.111,z+.008*sign,.151,.019,.011)
    }
    if(van)box(body,chrome,rear+.05,belt-.168,z-.001*sign,1.37,.019,.012)
    if(sport){
      rod(body,trim,[-1.56,h-.002,.72*sign],[.45,h-.003,.72*sign],.032)
      box(body,trim,-.26,h-.013,.72*sign,.13,.04,.049)
    }
    const mirrorX=van?.94:convertible?.411:small?.68:.72
    rod(body,trim,[mirrorX,belt,z-.06*sign],[mirrorX-.074,belt+.057,z+.064*sign],.034)
    box(body,paint,mirrorX-.086,belt+.078,z+.076*sign,.138,.102,.173)
    box(body,chrome,mirrorX-.161,belt+.075,z+.076*sign,.014,.074,.151)
    const nose=half+.006,back=-nose,tailY=belt-.16
    // Distinct headlamp and tail lamp signatures for each body style.
    if(classic||offroad){
      const radius=offroad?.143:.133
      const light=group(body,classic?half-.159:half+.008,classic?belt-.128:belt-.21,z*(classic?.675:.729))
      light.rotation.z=classic?.86:0
      cylinder(light,trim,0,0,0,radius+.022,.062,32).rotation.z=Math.PI/2
      cylinder(light,lamp,.034,0,0,radius,.024,32).rotation.z=Math.PI/2
      cylinder(light,offroad?trim2:0xa0b4cd,.048,0,0,radius-.029,.011,32).rotation.z=Math.PI/2
    }else{
      const light=group(body,nose,belt-(convertible?.214:.186),z*(convertible?.574:.61))
      light.rotation.x=sign*(convertible?.21:bmw?.09:0)
      box(light,trim,0,0,0,.032,.114,convertible?.275:.354)
      box(light,lamp,.022,.019,0,.02,large||bmw?.027:.047,convertible?.25:.347)
      if(bmw)for(const dz of [-.09,.051])box(light,lamp,.024,-.009,dz,.02,.052,.028)
    }
    if(sport||small)box(body,lamp,nose+.019,belt-.211,z*.58,.024,.051,.214)
    if(large)box(body,lamp,nose,.57,z*.672,.027,.067,.217)
    box(body,0x741622,back,tailY,z*.58,.039,.143,w*.44)
    box(body,tail,back-.022,tailY+.035,z*.58,.016,.045,w*.44)
    box(body,backup,back-.022,tailY-.024,z*.49,.016,.031,.15)
    if(small||sport){
      box(body,tail,back-.02,tailY+.024,z*.773,.027,.157,.048)
      if(small)rod(body,tail,[-.954*half,belt-.014,z*.912],[-.823*half,h*.921,z*.836],.037)
    }
    box(body,0x9c1816,back,.328,z*.656,.026,.039,.221)
    if(convertible)cylinder(body,tail,back-.038,tailY,z*.607,.088,.021,28).rotation.z=Math.PI/2
    if(trunk)for(let n=0;n<(coupe?2:1);n++){
      const pipeZ=sign*(.59-.138*n)
      cylinder(body,chrome,back+.012,.224,pipeZ,.068,.104,24).rotation.z=Math.PI/2
      cylinder(body,trim,back-.04,.224,pipeZ,.053,.012,24).rotation.z=Math.PI/2
    }
    if(offroad){
      box(body,trim,0,.764,z,.026+v.wheelbase,.064,.023)
      box(body,trim,0,.227,z,.98*v.wheelbase,.07,.09)
      box(body,trim,-.739,h-.02,.872*sign,2.977,.042,.052)
    }
    if(coupe){
      box(body,trim,-half+.235,belt+.084,z*.571,.081,.19,.044)
      box(body,trim,half-.831,belt+.014,z*.383,.365,.02,.121).rotation.z=-.1
    }
    const q=sign>0?sections.at(-1):sections[0]
    box(body,paint,sign*(half-.051),(q.y+.199)/2,0,.102,q.y-.198,2*w*endWidth-.058)
    box(body,trim,sign*(half-.072),.208,0,.15,.101,w*1.57)
    const tag=mesh(body,geom('tag',()=>new T.PlaneGeometry(.50,.125)),plate,sign*(half+.055),sign>0?.42:tailY-.19,0)
    tag.rotation.y=sign*Math.PI/2
  }
  if(large||van){
    box(body,tail,-half-.027,belt-.122,0,.029,.041,w*1.41)
    box(body,van?chrome:lamp,half+.035,belt-.175,0,.018,.03,w*1.53)
  }
  if(coupe)box(body,trim,-half+.215,belt+.198,0,.209,.047,1.68)
  if(classic||hatch){
    box(body,tail,-half-.023,belt-.123,0,.019,.029,1.23)
    if(classic)for(let i=-7;i<=7;i++)box(body,trim,-half+.242,belt+.017,i*.054,.259,.019,.029).rotation.z=.069
  }
  if(offroad){
    cylinder(body,trim,-half-.117,belt-.071,0,.423,.26,48).rotation.z=Math.PI/2
    cylinder(body,paint,-half-.251,belt-.071,0,.391,.011,48).rotation.z=Math.PI/2
    cylinder(body,trim2,-half-.262,belt-.071,0,.316,.015,48).rotation.z=Math.PI/2
    box(body,trim,half+.021,.842,0,.057,.396,1.045)
    for(let i=-5;i<=5;i++)box(body,chrome,half+.057,.842,i*.092,.025,.38,.023)
  }else if(bmw){
    for(const f of [-1,1]){
      box(body,trim,half+.017,coupe?.552:.628,.181*f,.035,coupe?.471:.194,.337)
      for(let i=-2;i<=2;i++)box(body,trim2,half+.041,coupe?.552:.628,.181*f+i*.06,.018,coupe?.445:.188,.021)
      box(body,trim,half+.014,.338,f*.581,.038,.161,.217)
    }
  }else if(classic||convertible){
    box(body,trim,half+.015,.297,0,.047,.162,.959)
  }else if(!sedan){
    box(body,trim,half+.007,van?.549:.428,0,.044,van?.56:.286,van?1.25:1.06)
    if(van)for(let i=-10;i<=10;i++)box(body,chrome,half+.033,.539,i*.055,.015,.497,.014)
    else for(let i=0;i<3;i++)box(body,trim2,half+.034,.34+.081*i,0,.016,.016,1)
    const lipX=spec.roof[1][0]*half-.056
    box(body,paint,lipX,h*.949,0,.24,.052,v.width*.85)
    box(body,tail,lipX-.121,h*.936,0,.033,.019,.47)
  }else{
    box(body,trim,half+.013,.282,0,.043,.078,1.21)
    box(body,trim,-half-.01,belt-.015,0,.051,.029,1.41)
  }
  batch(body)
  return {root,wheels,tail,backup}
}
