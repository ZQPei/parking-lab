import * as T from './vendor/three.module.min.js'
import {geom,mesh,material,plate,cylinder,box} from './model.mjs'
import {mix,sides,black,trim,chrome,glass,piano,white,graphite,grid,oval} from './finish.mjs'

// Project graphics and lamp bezels onto the same curved surface as the bumper.
// Horizontal limits are fractions of half-width, heights run shoulder to lip.
export function fascias({shell,id,low,L,W,A,B,belt,point,top,roof,tail,backup,paint,hatch,suv}){
  const classic=id==='p911',roadster=id==='mx5',m=id==='m4',bmw=m||id==='bmw3'
  const ev=id==='model3',van=id==='alphard',square=id==='g63',large=id==='l9'
  const lightLens=material(0x7c0c14,'metal')
  const nose=(z,t,d)=>point(L,z,t,d)
  const rear=(z,t,d)=>point(-L,z,t,d)
  function band(face,mat,l,r,y,h,slant=0,d=.01,round=.15){
    grid(shell,mat,low?6:14,low?2:4,(u,v)=>{
      const edge=Math.pow(Math.abs(2*u-1),8)
      const t=y+slant*u+(v-.5)*h*(1-round*edge)
      return face(mix(l,r,u),t,d+.003*Math.sin(Math.PI*v))
    })
  }
  const bumper=(face,mat,l,r,y,h,widen,d=.012)=>{
    grid(shell,mat,low?7:18,low?3:10,(u,t)=>{
      const corner=.072*Math.pow(2*t-1,4)
      return face(mix(l,r,corner+u*(1-2*corner))+widen*(t-.5)*(2*u-1),y+h*t,d)
    })
  }
  // The lower valance follows the entire bumper up to the wheel returns.
  grid(shell,trim,low?14:32,5,(u,t)=>{
    const z=u*2-1
    return rear(z,mix((suv?.707:.761)+.077*z*z,1,t),.019)
  })
  bumper(nose,black,-.976,.976,.929,.067,.032)
  bumper(nose,black,classic?-.506:ev?-.784:-.61,classic?.506:ev?.784:.61,
    ev?.724:roadster?.454:.595,ev?.175:roadster?.428:.307,roadster?-.1:.055)
  if(!low)for(let j=0;j<3;j++)band(nose,trim,-.52,.52,(ev?.752:.646)+j*(ev?.056:.095),.018,0,.021)
  if(!classic&&!ev&&!bmw&&!square&&!large&&!roadster){
    const broad=id==='rav4'||van
    const z=broad?.706:.528,y=van?.107:broad?.216:.137
    bumper(nose,chrome,-z,z,y,broad?.689:.208,broad?.101:.021)
    bumper(nose,black,-z+.021,z-.021,y+.024,broad?.653:.17,broad?.105:.021,.022)
    if(van)for(let i=-10;i<=10;i++){
      const x=i*.059
      grid(shell,chrome,1,10,(u,t)=>nose((x+.019*u)*(1+.067*t),.139+.649*t,.026))
    }
    else for(let i=0;i<(broad?5:2);i++)band(nose,trim,-z+.046,z-.046,y+.08+i*(broad?.119:.091),.018,0,.029)
  }
  if(square){
    bumper(nose,chrome,-.627,.627,.023,.435,0)
    bumper(nose,black,-.598,.598,.042,.395,0,.018)
    for(let j=-6;j<=6;j++)grid(shell,chrome,2,8,(u,t)=>nose(j*.084+.022*u,.052+.376*t,.026))
    const x=-L-.134,y=belt-.091
    for(const [radius,depth,offset,mat] of [[.428,.269,0,black],[.403,.256,-.016,paint],[.35,.024,-.14,chrome],[.337,.027,-.14,piano]]){
      cylinder(shell,mat,x+offset,y,0,radius,depth,48).rotation.z=Math.PI/2
    }
    for(const f of sides)box(shell,trim,.006,.246,f*(W-.01),2.069,.077,.098)
  }
  if(bmw){
    for(const f of sides){
      for(const [mat,inset,h] of [[m?graphite:chrome,0,.018],[black,.027,.03]]){
        const l=.014+inset,r=(m?.386:.45)-inset
        grid(shell,mat,12,10,(u,t)=>{
          const corner=.079*Math.pow(2*t-1,4)
          const z=mix(l+corner,r-corner,u)+(m?-.044:-.074)*(t-.5)*u
          return nose(f*z,mix(.064+inset,(m?.891:.337)-inset,t),h)
        })
      }
      for(let j=0;j<6;j++)grid(shell,trim,2,10,(u,t)=>nose(f*(.059+j*(m?.049:.056)+u*.013),.115+(m?.725:.184)*t,.037))
    }
  }
  if(classic||large||van||id==='stock'){
    const y=large?.112:classic?.149:.181
    band(rear,piano,-.826,.826,y,.111)
    band(rear,tail,-.814,.814,y,large?.051:.03,0,.021)
    if(large)band(nose,white,-.89,.89,.134,.042,0,.014)
  }
  if(classic){
    for(let i=-7;i<=7;i++)grid(shell,black,6,1,(u,t)=>top(-L+.085+u*.227,(i+.577*t)*.058,.009))
    grid(shell,tail,7,1,(u,t)=>top(-L+.277+t*.023,-.212+u*.424,.014))
  }
  if(hatch&&!square){
    if(!van&&!large)grid(shell,black,14,1,(u,t)=>
      roof(mix(A,B,.108+.044*u+.028*t),mix(-.191,.619,u),.022))
    const edge=B+.007
    grid(shell,paint,18,6,(u,t)=>{
      const [x,y,z]=roof(edge,(2*u-1)*1.054)
      return [x-.171*t,y+.008+.022*Math.sin(t*3.6),z]
    })
    grid(shell,black,20,1,(u,t)=>{
      const [x,y,z]=roof(edge,(2*u-1)*1.054)
      return [x-.171,y-.034*t,z]
    })
    grid(shell,tail,8,1,(u,t)=>{
      const [x,y,z]=roof(edge,(2*u-1)*.323)
      return [x-.174,y-.025*t,z]
    })
  }
  for(const f of sides){
    if(classic||square){
      // Concentric rings lie flush with each front wing.
      function lens(mat,outer,inner,lift){
        grid(shell,mat,36,3,(u,t)=>{
          const a=u*2*Math.PI,r=mix(inner,outer,t),z=Math.cos(a)*r
          const y=Math.sin(a)*r
          return classic?top(L-.324+.191*y+.083*z,f*(.756+.154*z-.026*y),lift):
            nose(f*(.792+.159*z),.207+.157*y,lift)
        })
      }
      lens(piano,1,0,.009);lens(white,.904,.796,.016)
      lens(graphite,.79,.57,.02);lens(glass,.58,0,.024)
      lens(chrome,.38,.27,.028);lens(white,.237,0,.029)
    }else{
      const l=bmw?(m?.411:.464):roadster?.472:van?.684:ev?.466:large?.537:.442
      const h=large?.117:roadster||ev?.166:.196
      const y=large?.444:ev?.106:van?.169:.178
      const slope=large?-.016:ev?-.033:-.081
      const lens=(mat,u1,u2,dy,size,depth)=>{
        grid(shell,mat,low?5:13,3,(u,t)=>{
          const k=mix(u1,u2,u)
          const s=.94-.53*(2*k-1)**6
          return nose(f*mix(l,.992,k),y+slope*k+dy+h*(t-.5)*size*s,depth+.003*Math.sin(t*Math.PI))
        })
      }
      lens(piano,0,1,0,1,.01)
      lens(graphite,.055,.934,0,.69,.015)
      lens(white,.022,.961,-.047,.162,.021)
      for(const k of [.248,.58]){
        lens(black,k-.105,k+.107,.009,.482,.022)
        lens(white,k-.063,k+.064,.012,.248,.029)
        if(bmw)lens(white,k-.133,k-.079,.013,.635,.027)
      }
    }
    if(!ev&&!roadster){
      const l=classic?.548:.644
      bumper(nose,piano,f*l,f*.937,.535,.343,-.048,.016)
      for(let j=0;j<3;j++)band(nose,trim,f*(l+.026),f*.897,.608+j*.091,.021,0,.025)
    }
    const y=square?.633:classic?.193:large?.157:.211
    const l=square?.561:large?.53:.354
    const slope=square||large?0:classic?-.025:ev?.017:-.075
    band(rear,piano,f*(l-.024),f*.989,y,.208,slope,.017)
    band(rear,lightLens,l*f,f*.976,y,.164,slope,.024)
    band(rear,tail,f*l,f*.966,y-.045,.041,slope,.032)
    if(ev||bmw||id==='rav4'){
      const inner=ev?.653:bmw?.772:.718
      band(rear,tail,inner*f,.926*f,y+.051,.035,slope*.8,.034)
      band(rear,tail,.874*f,.926*f,y+slope*.88,.101,.0,.035)
    }else if(id==='golf'){
      for(let i=0;i<4;i++)band(rear,tail,f*(.611+i*.083),f*(.662+i*.083),.238-i*.013,.061,-.026,.034)
    }else if(!classic&&!large)band(rear,tail,f*(l+.191),f*.947,y+.029,.032,slope*.69,.032)
    band(rear,backup,f*(l+.019),f*(l+.197),y+.031,.049,slope*.25,.034)
    if(roadster){
      for(const [r,mat,lift] of [[.154,piano,.037],[.129,tail,.042],[.08,lightLens,.05]])
        grid(shell,mat,24,4,(u,t)=>rear(f*(.639+r*t*Math.cos(u*2*Math.PI)),.199+r*t*Math.sin(u*2*Math.PI),lift))
    }
    if(van){
      band(rear,chrome,.024*f,.957*f,.059,.066,-.026,.027)
      band(rear,tail,.821*f,.931*f,.215,.246,.018,.038)
    }
    if(id==='jazz')grid(shell,tail,10,1,(u,t)=>roof(mix(A,B-.032,u),f*(.918+.059*t),.021))
    band(rear,lightLens,.623*f,.899*f,.705,.039,-.052,.012)
    if(!suv&&!ev&&id!=='jazz')for(let j=0;j<(m?2:1);j++){
      const z=(.717-.156*j)*f
      const [x,y,p]=rear(z,.873,.012)
      for(const [mat,r,d] of [[chrome,.064,0],[black,.052,-.008]]){
        cylinder(shell,mat,x+d,y,p,r,.075,low?10:24).rotation.z=Math.PI/2
      }
    }
  }
  for(const f of sides){
    const face=f>0?nose:rear
    const y=f>0?(m?.54:ev?.506:.493):square?.868:.506
    const [x,h]=face(0,y,.032)
    box(shell,black,x,h,0,.028,.134,.489)
    mesh(shell,geom('tag',()=>new T.PlaneGeometry(.467,.115)),plate,x+f*.015,h,0).rotation.y=f*Math.PI/2
    if(f<0&&(square||classic)||f>0&&(bmw||ev||roadster||classic))continue
    const [a,b]=face(0,f>0?.201:.299,.029)
    oval(shell,chrome,a,b,0,.018,.035,.049,12)
    oval(shell,black,a+f*.01,b,0,.016,.028,.038,12)
  }
}
