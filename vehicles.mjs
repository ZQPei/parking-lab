// Dimensions in millimetres. Rear overhang, tyres and seat height are game
// approximations unless the reference lists them. Width excludes mirrors.
function profile(id,name,kind,color,length,width,height,wheelbase,rear,tyre){
  const center=(length/2-rear)/1000
  const category=['mx5','p911','m4'].includes(id)?'sport':['g63','rav4','l9','alphard'].includes(id)?'utility':'car'
  return Object.freeze({id,name,kind,category,color,length:length/1000,width:width/1000,height:height/1000,
    wheelbase:wheelbase/1000,center,rear:rear/1000,front:(length-rear)/1000,
    tyre:tyre/1000,radius:3.7*wheelbase/2650,seatLift:(height-1410)*.00068})
}
export const stock=profile('stock','标准练习车','紧凑轿车',0xffbe08,4440,1860,1410,2650,910,343)
export const vehicles=[
  stock,
  profile('jazz','本田 Jazz','小型两厢',0x20c3ee,4089,1694,1526,2517,690,300),
  profile('golf','大众高尔夫','紧凑两厢',0x94c833,4282,1789,1483,2620,790,317),
  profile('bmw3','宝马 3 系','运动轿车',0x387bea,4765,1850,1455,2860,1040,339),
  profile('rav4','丰田 RAV4','城市 SUV',0xf36c25,4600,1855,1685,2690,1000,366),
  profile('model3','特斯拉 Model 3','溜背轿车',0xf1f7ff,4720,1850,1440,2875,977,335),
  profile('alphard','丰田埃尔法','高顶 MPV',0x7865c2,5010,1850,1950,3000,1020,359),
  profile('g63','奔驰 AMG G 63','越野 SUV',0xccb697,4873,1984,1976,2890,1120,404),
  profile('l9','理想 L9','大型 SUV',0x28a992,5218,1998,1800,3105,1150,394),
  profile('mx5','马自达 MX-5','敞篷跑车',0xe53a42,3915,1735,1230,2310,742,304),
  profile('p911','保时捷 911','双门跑车',0xffba32,4542,1852,1302,2450,1050,347),
  profile('m4','宝马 M4','运动双门',0x83d7c5,4801,1887,1398,2857,1080,349)
]
export const vehicleById=id=>vehicles.find(v=>v.id===id)??stock
export const cssColor=v=>'#'+v.color.toString(16).padStart(6,'0')
export const mm=n=>Math.round(n*1000)
