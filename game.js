import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const loading=document.querySelector('#loading'), menu=document.querySelector('#menu'), toastEl=document.querySelector('#toast');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x9dbbd0); scene.fog=new THREE.Fog(0x9dbbd0,35,180);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,350);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.outputColorSpace=THREE.SRGBColorSpace; document.querySelector('#game').prepend(renderer.domElement);
const weatherLabel=document.createElement('div');weatherLabel.id='weatherLabel';weatherLabel.textContent='☀ Ясно';document.querySelector('#topbar').appendChild(weatherLabel);
scene.add(new THREE.HemisphereLight(0xc9e5ff,0x59604b,2.0));
const sun=new THREE.DirectionalLight(0xffe2b4,2.1); sun.position.set(-35,60,25); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);
const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(900,900),mat(0x65745d));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const roadMat=mat(0x30363b), sidewalkMat=mat(0x92928a), lineMat=mat(0xe4d9b8), buildingMats=[0xb9b2a5,0xc7c0b3,0x9caaa9,0xd1c7b6,0x8e999b].map(c=>mat(c));
function box(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
function road(x,z,w,d){box(w,.12,d,roadMat,x,.06,z); if(w>d){for(let i=-Math.floor(w/8);i<=Math.floor(w/8);i++)box(2,.015,.12,lineMat,x+i*8,.13,z)}else{for(let i=-Math.floor(d/8);i<=Math.floor(d/8);i++)box(.12,.015,2,lineMat,x,.13,z+i*8)}}
road(0,0,180,13);road(0,0,13,180);road(0,-42,180,10);road(-42,0,10,180);road(42,0,10,180);
// Декоративные фонари: тёплое свечение усиливается вечером, без тяжёлых динамических теней.
const streetLampHeads=[];
// Stage 9: precipitation particles and weather state.
let weatherKind='Ясно',weatherCycleDay=-1,weatherTraction=1,lastWeatherSfx=0;
const weatherCount=520,weatherPositions=new Float32Array(weatherCount*3),weatherVelocities=[];
for(let i=0;i<weatherCount;i++){weatherPositions[i*3]=(Math.random()-.5)*190;weatherPositions[i*3+1]=Math.random()*42+2;weatherPositions[i*3+2]=(Math.random()-.5)*190;weatherVelocities.push(.7+Math.random()*1.7)}
const weatherGeometry=new THREE.BufferGeometry();weatherGeometry.setAttribute('position',new THREE.BufferAttribute(weatherPositions,3));
const rainMaterial=new THREE.PointsMaterial({color:0xb8d8ec,size:.12,transparent:true,opacity:.72,depthWrite:false});
const snowMaterial=new THREE.PointsMaterial({color:0xffffff,size:.24,transparent:true,opacity:.9,depthWrite:false});
const precipitation=new THREE.Points(weatherGeometry,rainMaterial);precipitation.visible=false;scene.add(precipitation);
function setWeather(day){if(weatherCycleDay===day)return;weatherCycleDay=day;const types=['Ясно','Облачно','Дождь','Снег'];weatherKind=types[(Math.max(1,day)-1)%types.length];weatherTraction=weatherKind==='Дождь'?.72:weatherKind==='Снег'?.58:1;precipitation.visible=weatherKind==='Дождь'||weatherKind==='Снег';precipitation.material=weatherKind==='Снег'?snowMaterial:rainMaterial;scene.fog.near=weatherKind==='Облачно'?25:35;scene.fog.far=weatherKind==='Облачно'?125:180;const label=document.querySelector('#weatherLabel');if(label)label.textContent='☁ '+weatherKind;toast('Погода изменилась: '+weatherKind);}
function updateWeather(dt,now){if(!precipitation.visible)return;const a=weatherGeometry.attributes.position;for(let i=0;i<weatherCount;i++){const k=i*3;weatherPositions[k+1]-=(weatherKind==='Снег'?weatherVelocities[i]*.7:weatherVelocities[i]*10)*dt;weatherPositions[k]+=(weatherKind==='Снег'?Math.sin(now*.0007+i)*.35:.7)*dt;if(weatherPositions[k+1]<.2){weatherPositions[k+1]=35+Math.random()*12;weatherPositions[k]=(Math.random()-.5)*190;weatherPositions[k+2]=(Math.random()-.5)*190;}}a.needsUpdate=true;if(weatherKind==='Дождь'&&now-lastWeatherSfx>9000){sfx('rain');lastWeatherSfx=now;}}

for(const [lx,lz] of [[-36,-8],[-18,-8],[18,-8],[36,-8],[-36,8],[-18,8],[18,8],[36,8],[-8,-36],[8,-36],[-8,36],[8,36]]){
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,4.2,6),mat(0x343a3e));pole.position.set(lx,2.1,lz);scene.add(pole);
 const arm=new THREE.Mesh(new THREE.BoxGeometry(.8,.08,.08),mat(0x343a3e));arm.position.set(lx+.32,4.05,lz);scene.add(arm);
 const bulbMat=new THREE.MeshStandardMaterial({color:0xffd58b,emissive:0xffb64c,emissiveIntensity:0});
 const bulb=new THREE.Mesh(new THREE.SphereGeometry(.19,8,6),bulbMat);bulb.position.set(lx+.65,3.98,lz);scene.add(bulb);streetLampHeads.push(bulbMat);
}
const blocks=[];
for(let gx=-4;gx<=4;gx++)for(let gz=-4;gz<=4;gz++){
 if(Math.abs(gx)<=1||Math.abs(gz)<=1)continue;
 const x=gx*20+(Math.random()-.5)*2,z=gz*20+(Math.random()-.5)*2,w=10+Math.random()*5,d=10+Math.random()*5,h=9+Math.random()*24;
 const b=box(w,h,d,buildingMats[Math.floor(Math.random()*buildingMats.length)],x,h/2,z);blocks.push(b);
 // roofline and windows
 for(let yy=3;yy<h-1;yy+=3.2)for(let xx=-w/2+1.3;xx<w/2-1;xx+=2.2){
  const win=new THREE.Mesh(new THREE.BoxGeometry(.85,1.15,.08),mat(0x526d7c,.35));win.position.set(x+xx,yy,z+d/2+.06);scene.add(win);
 }
}
function tree(x,z){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,2,7),mat(0x59432d));trunk.position.set(x,1,z);scene.add(trunk);const crown=new THREE.Mesh(new THREE.SphereGeometry(1.5,8,7),mat(0x3e6946));crown.position.set(x,3,z);crown.castShadow=true;scene.add(crown)}
for(let i=0;i<34;i++){const x=(Math.random()-.5)*150,z=(Math.random()-.5)*150;if(Math.abs(x%20)>7&&Math.abs(z%20)>7)tree(x,z)}
// Московские ориентиры: набережная, парки, метро и узнаваемый силуэт города
// Река Москва — широкая полоса воды с набережными
const riverMat=mat(0x397d9c,.32), embankMat=mat(0xaaa99f);
const river=new THREE.Mesh(new THREE.PlaneGeometry(900,24),riverMat);river.rotation.x=-Math.PI/2;river.position.set(0,.035,78);scene.add(river);
box(900,.45,1.4,embankMat,0,.22,65.2);box(900,.45,1.4,embankMat,0,.22,90.8);
// Каменная пешеходная площадь и брусчатка
const cobbleMat=mat(0x777a78);box(26,.13,20,cobbleMat,0,.08,0);
for(let x=-12;x<=12;x+=2.4)for(let z=-9;z<=9;z+=2.4){const tile=new THREE.Mesh(new THREE.BoxGeometry(2.2,.08,2.2),mat((Math.floor(x+z)%2===0)?0x858783:0x707571));tile.position.set(x,.17,z);scene.add(tile)}
// Парк Горького — аллеи, газоны, фонтан и деревья
const parkMat=mat(0x47734c);box(34,.12,26,parkMat,-65,.08,-12);
for(let i=0;i<18;i++){const tx=-79+(i%6)*5.2,tz=-22+Math.floor(i/6)*8;tree(tx,tz)}
const fountain=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.2,.35,20),mat(0x9ca8a7));fountain.position.set(-65,.25,-12);scene.add(fountain);
const fountainWater=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,.12,20),mat(0x4c9bb4,.25));fountainWater.position.set(-65,.47,-12);scene.add(fountainWater);
// Парк Зарядье — холмы и прогулочные дорожки рядом с рекой
const zaryadye=box(30,.15,18,mat(0x527b50),62,.1,54);
for(let i=0;i<10;i++){const tx=50+(i%5)*5,tz=48+Math.floor(i/5)*7;tree(tx,tz)}
// Кремлёвская стена и башни — стилизованный игровой силуэт
const kremlinMat=mat(0x9c493d), roofRed=mat(0x873a32);
box(30,5,1.1,kremlinMat,59,2.5,-59);box(1.1,5,22,kremlinMat,44,2.5,-48);box(1.1,5,22,kremlinMat,74,2.5,-48);
for(const tx of [44,59,74]){const tower=box(3.2,8,3.2,kremlinMat,tx,4,-59);const roof=new THREE.Mesh(new THREE.ConeGeometry(2.5,3.4,4),roofRed);roof.position.set(tx,9.7,-59);scene.add(roof)}
// Собор Василия Блаженного — разноцветные купола
const cathedralX=83,cathedralZ=-55;box(10,6,9,mat(0xd6c4a4),cathedralX,3,cathedralZ);
for(let i=0;i<5;i++){const dx=(i%3-1)*3,dz=(Math.floor(i/3)-.5)*3;const dome=new THREE.Mesh(new THREE.SphereGeometry(1.25,10,8),mat([0x3e9a73,0xd4a23e,0x4267a5,0xb64c3c,0x7d4b91][i]));dome.scale.y=1.35;dome.position.set(cathedralX+dx,6.6,cathedralZ+dz);scene.add(dome);const tip=new THREE.Mesh(new THREE.ConeGeometry(.38,1.6,8),roofRed);tip.position.set(cathedralX+dx,8.5,cathedralZ+dz);scene.add(tip)}
// Москва-Сити — современные стеклянные башни
for(let i=0;i<5;i++){const h=24+i*7,w=5+(i%2)*2;const tower=box(w,h,w,mat([0x547b91,0x6c91a3,0x405e78][i%3]),-75+i*7,h/2,-67);const crown=box(w+.5,.7,w+.5,mat(0xa6c0c8),-75+i*7,h+.35,-67)}
// Сталинская высотка — центральная башня со ступенчатым силуэтом
box(12,24,10,mat(0xb7a58d),-70,12,65);box(8,10,7,mat(0xa9967e),-70,29,65);box(4,8,4,mat(0x9d8b76),-70,38,65);
const spire=new THREE.Mesh(new THREE.ConeGeometry(.7,9,8),mat(0x9c8b73));spire.position.set(-70,46.5,65);scene.add(spire);
// Вход в метро с красной буквой М и лестничным павильоном
const metroX=12,metroZ=25;box(9,.7,6,mat(0x777d80),metroX,.35,metroZ);box(7,1.8,4,mat(0x343b43),metroX,1.35,metroZ);box(7.4,.18,4.4,mat(0x9b302e),metroX,2.32,metroZ);
const metroSign=box(1.5,1.5,.22,mat(0xb52f35),metroX,3.25,metroZ-2.1);
// Стилизованная буква М на вывеске
const mLeft=box(.18,.75,.12,mat(0xffffff),metroX-.35,3.25,metroZ-2.24);mLeft.rotation.z=-.2;const mRight=box(.18,.75,.12,mat(0xffffff),metroX+.35,3.25,metroZ-2.24);mRight.rotation.z=.2;

// Этап 10: связная уличная сеть и поперечные улицы районов.
const secondaryRoads=[];
for(let q=-3;q<=3;q++){
 const v=q*55;
 if(Math.abs(v)>35){avenue(v,0,5,700,'street');avenue(0,v,700,5,'street');}
}
for(let q=-2;q<=2;q++){const v=q*110+27.5;avenue(v,0,3.5,680,'street');avenue(0,v,680,3.5,'street');}
// Русские городские ориентиры на карте
box(1.2,18,1.2,mat(0x8c9698),-12,9,-12); // distant mast
// Большая городская территория: радиальные магистрали, квартальная сетка и районы.
const cityRoads=[];
function avenue(x,z,w,d,kind='street'){
 const width=kind==='highway'?15:kind==='main'?11:7;
 const mesh=box(w,.14,d,roadMat,x,.075,z);cityRoads.push(mesh);
 if(w>d){for(let q=-Math.floor(w/28);q<=Math.floor(w/28);q++)box(3,.018,.14,lineMat,x+q*28,.16,z)}
 else{for(let q=-Math.floor(d/28);q<=Math.floor(d/28);q++)box(.14,.018,3,lineMat,x,.16,z+q*28)}
}
for(let k=-3;k<=3;k++){const v=k*110;if(Math.abs(v)>100){avenue(v,0,8,760,'main');avenue(0,v,760,8,'main')}}
avenue(0,-360,760,15,'highway');avenue(0,360,760,15,'highway');avenue(-360,0,15,760,'highway');avenue(360,0,15,760,'highway');
for(const bx of [-275,-165,0,165,275]){box(13,.55,44,mat(0x777d80),bx,.35,78);for(const side of [-1,1])box(.25,1.1,44,mat(0x555d63),bx+side*6.2,.95,78)}
const outerBlocks=[];
for(let gx=-3;gx<=3;gx++)for(let gz=-3;gz<=3;gz++){
 if(Math.abs(gx)<=1&&Math.abs(gz)<=1)continue;
 const cx=gx*110,cz=gz*110;
 for(let j=0;j<4;j++){
  const ox=(j%2?1:-1)*(24+(j%3)*8),oz=(j<2?-1:1)*(25+(j%2)*9);
  const x=cx+ox,z=cz+oz,w=13+(j%2)*5,d=13+(j%3)*3,h=12+((gx*13+gz*7+j*11+80)%5)*4;
  const facade=buildingMats[Math.abs(gx*3+gz*5+j)%buildingMats.length],b=box(w,h,d,facade,x,h/2,z);outerBlocks.push(b);
  const windowMat=mat(0x587184,.25);
  for(let floor=3;floor<h-1;floor+=3.4)for(let wx=-1;wx<=1;wx++)for(const face of [-1,1]){
   const win=new THREE.Mesh(new THREE.BoxGeometry(1.05,1.2,.07),windowMat);win.position.set(x+wx*3,floor,z+face*(d/2+.05));scene.add(win);
  }
 }
}
const districtLabels=[
 ['Хорошёво-Мнёвники',-330,-330],
 ['Щукино',-220,-330],
 ['Сокол',-110,-330],
 ['Аэропорт',0,-330],
 ['Коптево',110,-330],
 ['Головинский',220,-330],
 ['Строгино',-330,-220],
 ['Покровское-Стрешнево',-220,-220],
 ['Пресненский',-110,-220],
 ['Тверской',0,-220],
 ['Мещанский',110,-220],
 ['Красносельский',220,-220],
 ['Кунцево',-330,-110],
 ['Филёвский парк',-220,-110],
 ['Дорогомилово',-110,-110],
 ['Арбат',0,-110],
 ['Басманный',110,-110],
 ['Сокольники',220,-110],
 ['Очаково-Матвеевское',-330,0],
 ['Раменки',-220,0],
 ['Хамовники',-110,0],
 ['Якиманка',0,0],
 ['Замоскворечье',110,0],
 ['Таганский',220,0],
 ['Тропарёво-Никулино',-330,110],
 ['Проспект Вернадского',-220,110],
 ['Гагаринский',-110,110],
 ['Даниловский',0,110],
 ['Лефортово',110,110],
 ['Преображенское',220,110],
 ['Южное Бутово',-330,220],
 ['Черёмушки',-220,220],
 ['Академический',-110,220],
 ['Нагатино-Садовники',0,220],
 ['Нагатинский Затон',110,220],
 ['Измайлово',220,220]
];



// Этап 61: въездные и пешеходные обозначения границ крупных районов.
const districtGateGroups=[];
for(const [x,z,rot] of [[-275,-330,0],[-165,-220,Math.PI/2],[-55,-110,0],[55,0,Math.PI/2],[165,110,0],[275,220,Math.PI/2]]){
 const gate=new THREE.Group();gate.position.set(x,0,z);gate.rotation.y=rot;scene.add(gate);
 const pillarMat=mat(0x887b68),beamMat=mat(0x7d302d);
 for(const side of [-1,1]){const pillar=new THREE.Mesh(new THREE.BoxGeometry(.8,3.6,.8),pillarMat);pillar.position.set(side*4,1.8,0);gate.add(pillar)}
 const beam=new THREE.Mesh(new THREE.BoxGeometry(8.8,.55,.8),beamMat);beam.position.y=3.55;gate.add(beam);
 districtGateGroups.push(gate);
}
// Этап 13: городская дорожная инфраструктура — переходы, островки безопасности и светофоры.
const crossingMeshes=[],trafficSignals=[];
const crosswalkMat=mat(0xe4dfce),signalDark=mat(0x252a2d),signalRed=mat(0xb72f35),signalGreen=mat(0x42a66b);
for(let q=-3;q<=3;q++){
 const v=q*110;
 for(const axis of ['x','z']){
  const cx=axis==='x'?v:0,cz=axis==='x'?0:v;
  // зебра у крупного перекрёстка, на двух подходах
  for(const side of [-1,1])for(let stripe=0;stripe<7;stripe++){
   const off=(stripe-3)*1.5;
   const mesh=axis==='x'
    ?box(.85,.035,.55,crosswalkMat,cx+off,.18,cz+side*9)
    :box(.55,.035,.85,crosswalkMat,cx+side*9,.18,cz+off);
   crossingMeshes.push(mesh);
  }
  const pole=box(.22,4,.22,signalDark,cx+(axis==='x'?9:-9),2,cz+(axis==='x'?9:-9));
  const red= new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),signalRed);
  const green=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),signalGreen);
  red.position.set(pole.position.x,3.35,pole.position.z);green.position.set(pole.position.x,2.7,pole.position.z);
  scene.add(red,green);trafficSignals.push({red,green,phase:Math.random()*12});
 }
}
function updateTrafficSignals(now){
 const phase=(now/1000)%12;
 trafficSignals.forEach((s,i)=>{const greenOn=((phase+s.phase)%12)>6;s.green.material.emissiveIntensity=greenOn?1.2:.05;s.red.material.emissiveIntensity=greenOn?.05:1.2});
}
// Этап 11: реальные названия магистралей и городских улиц (игровые ориентиры).
const streetDirectory=[
 ['Тверская улица',0,-110,0],['Новый Арбат',-55,-110,0],['Садовое кольцо',0,0,0],
 ['Зубовский бульвар',-110,0,Math.PI/2],['Комсомольский проспект',-110,110,Math.PI/2],
 ['Кутузовский проспект',-220,0,Math.PI/2],['Большая Никитская улица',0,-165,0],
 ['Пятницкая улица',55,110,0],['Большая Ордынка',0,165,0],['Покровка',110,-165,0],
 ['Мясницкая улица',110,-110,Math.PI/2],['Русаковская улица',220,-55,Math.PI/2],
 ['Ленинградский проспект',0,-275,Math.PI/2],['Волоколамское шоссе',-220,-275,Math.PI/2],
 ['Проспект Мира',110,-275,Math.PI/2],['Варшавское шоссе',0,275,Math.PI/2],
 ['Ленинский проспект',-110,220,Math.PI/2],['Каширское шоссе',110,275,Math.PI/2],
 ['Шоссе Энтузиастов',220,165,Math.PI/2],['Рублёвское шоссе',-330,-55,Math.PI/2]
];

// Этап 56: дополнительные улицы, переулки и набережные в справочнике карты.
streetDirectory.push(
 ['Тверской бульвар',0,-145,0],['Страстной бульвар',0,-90,0],
 ['Никитский бульвар',-25,-145,0],['Гоголевский бульвар',-25,-90,0],
 ['Остоженка',-55,-35,Math.PI/2],['Пречистенка',-55,-65,Math.PI/2],
 ['Крымская набережная',-80,-5,Math.PI/2],['Берсеневская набережная',25,-5,Math.PI/2],
 ['Космодамианская набережная',85,35,Math.PI/2],['Сретенка',110,-145,0],
 ['Чистопрудный бульвар',110,-80,0],['Бакунинская улица',165,-145,Math.PI/2],
 ['Краснопрудная улица',220,-165,Math.PI/2],['Большая Черкизовская улица',275,-110,Math.PI/2],
 ['Улица 1905 года',-165,-165,0],['Звенигородское шоссе',-220,-165,Math.PI/2],
 ['Минская улица',-275,55,Math.PI/2],['Мосфильмовская улица',-165,110,Math.PI/2],
 ['Профсоюзная улица',-110,275,Math.PI/2],['Нахимовский проспект',0,330,Math.PI/2]
);
const streetSignMat=mat(0x263b48);
for(const [name,x,z,rot] of streetDirectory){
 const post=box(.16,2.2,.16,mat(0x555b5d),x,1.1,z);
 const sign=box(10,.85,.18,streetSignMat,x,2.35,z);sign.rotation.y=rot;
 const c=document.createElement('canvas');c.width=640;c.height=100;const cx=c.getContext('2d');
 cx.fillStyle='#f6e8c9';cx.font='bold 34px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(name,320,50);
 const tex=new THREE.CanvasTexture(c),face=new THREE.Mesh(new THREE.PlaneGeometry(9.7,.72),new THREE.MeshBasicMaterial({map:tex,transparent:true}));
 face.position.set(x,2.35,z-.13);face.rotation.y=rot;scene.add(face);
}
const cityPOIs=[
 {name:'Большой театр',address:'Театральная площадь, 1',x:8,z:-118,type:'culture'},
 {name:'Государственная дума',address:'Охотный Ряд, 1',x:-12,z:-92,type:'office'},
 {name:'Парк Горького',address:'Крымский Вал, 9',x:-65,z:-12,type:'park'},
 {name:'Парк Зарядье',address:'улица Варварка, 6',x:62,z:54,type:'park'},
 {name:'Москва-Сити',address:'Пресненская набережная, 8',x:-75,z:-67,type:'business'},
 {name:'Киевский вокзал',address:'площадь Киевского Вокзала, 1',x:-220,z:0,type:'transport'},
 {name:'Павелецкий вокзал',address:'Павелецкая площадь, 1',x:0,z:165,type:'transport'},
 {name:'Белорусский вокзал',address:'площадь Тверская Застава, 7',x:0,z:-220,type:'transport'},
 {name:'ВДНХ',address:'проспект Мира, 119',x:220,z:-275,type:'culture'},
 {name:'Лужники',address:'улица Лужники, 24',x:-110,z:220,type:'sport'},
 {name:'Новодевичий монастырь',address:'Новодевичий проезд, 1',x:-110,z:165,type:'culture'},
 {name:'Парк Сокольники',address:'улица Сокольнический Вал, 1',x:220,z:-110,type:'park'}
];

cityPOIs.push(
 {name:'Государственный исторический музей',address:'Красная площадь, 1',x:18,z:-70,type:'culture'},
 {name:'ГУМ',address:'Красная площадь, 3',x:34,z:-66,type:'business'},
 {name:'Храм Христа Спасителя',address:'улица Волхонка, 15',x:-48,z:-28,type:'culture'},
 {name:'Третьяковская галерея',address:'Лаврушинский переулок, 10',x:55,z:20,type:'culture'},
 {name:'Московский зоопарк',address:'Большая Грузинская улица, 1',x:-110,z:-165,type:'park'},
 {name:'Парк Победы',address:'улица Братьев Фонченко, 7',x:-275,z:0,type:'park'},
 {name:'Останкинская телебашня',address:'улица Академика Королёва, 15',x:275,z:-275,type:'culture'},
 {name:'Стадион «Спартак»',address:'Волоколамское шоссе, 69',x:-330,z:-275,type:'sport'},
 {name:'Крокус Сити Холл',address:'Международная улица, 20, Красногорск',x:-440,z:-330,type:'culture'},
 {name:'Московский планетарий',address:'Садовая-Кудринская улица, 5, стр. 1',x:-75,z:-165,type:'culture'}
);


// Этап 53: адресный справочник улиц и общественных зданий.
const streetAddressBook={
 'Тверская улица':'Тверская улица, Москва','Новый Арбат':'улица Новый Арбат, Москва',
 'Садовое кольцо':'Садовое кольцо, Москва','Зубовский бульвар':'Зубовский бульвар, Москва',
 'Комсомольский проспект':'Комсомольский проспект, Москва','Кутузовский проспект':'Кутузовский проспект, Москва',
 'Большая Никитская улица':'Большая Никитская улица, Москва','Пятницкая улица':'Пятницкая улица, Москва',
 'Большая Ордынка':'улица Большая Ордынка, Москва','Покровка':'улица Покровка, Москва',
 'Мясницкая улица':'Мясницкая улица, Москва','Русаковская улица':'Русаковская улица, Москва',
 'Ленинградский проспект':'Ленинградский проспект, Москва','Волоколамское шоссе':'Волоколамское шоссе, Москва',
 'Проспект Мира':'проспект Мира, Москва','Варшавское шоссе':'Варшавское шоссе, Москва',
 'Ленинский проспект':'Ленинский проспект, Москва','Каширское шоссе':'Каширское шоссе, Москва',
 'Шоссе Энтузиастов':'шоссе Энтузиастов, Москва','Рублёвское шоссе':'Рублёвское шоссе, Москва'
};
const publicBuildingAddresses={
 'Поликлиника':'Москва, условный адрес игрового объекта','Школа':'Москва, школьный квартал',
 'Библиотека':'Москва, библиотечный квартал','Ресторан':'Москва, ресторанный квартал',
 'Офисный центр':'Москва, деловой квартал','Жилой дом':'Москва, жилой квартал',
 'Торговый центр «Галерея»':'Москва, торговый квартал','Бизнес-центр «Пресня»':'Москва, Пресненский район',
 'МФЦ района Сокол':'Москва, район Сокол','Городская библиотека':'Москва, библиотечный квартал',
 'Фитнес-клуб':'Москва, спортивный квартал','Кинотеатр «Москва»':'Москва, городской кинотеатр',
 'Полицейский участок района':'Москва, районный участок','Медицинский центр':'Москва, медицинский квартал',
 'Кафе на Арбате':'улица Арбат, Москва','Городская администрация':'Москва, административный квартал',
 'Школа искусств':'Москва, образовательный квартал','Коворкинг':'Москва, деловой квартал'
};


// Этап 57: расширение списка городских достопримечательностей.
cityPOIs.push(
 {name:'Большой Кремлёвский дворец',address:'Кремлёвская набережная, Москва',x:0,z:-55,type:'culture'},
 {name:'Александровский сад',address:'Манежная улица, Москва',x:-12,z:-65,type:'park'},
 {name:'Патриаршие пруды',address:'Большой Патриарший переулок, 7',x:-75,z:-135,type:'park'},
 {name:'Екатерининский парк',address:'Большая Екатерининская улица, 27',x:165,z:-220,type:'park'},
 {name:'Парк Фили',address:'Большая Филёвская улица, 22',x:-330,z:-55,type:'park'},
 {name:'Коломенское',address:'проспект Андропова, 39',x:165,z:330,type:'culture'},
 {name:'Царицыно',address:'Дольская улица, 1',x:55,z:385,type:'culture'},
 {name:'Музей космонавтики',address:'проспект Мира, 111',x:275,z:-330,type:'culture'},
 {name:'Стадион «Динамо»',address:'Ленинградский проспект, 36',x:55,z:-275,type:'sport'},
 {name:'Парк Кузьминки',address:'Кузьминский парк, Москва',x:275,z:275,type:'park'}
);
const poiMeshes=[];
for(const p of cityPOIs){
 const base=box(8,.35,7,mat(p.type==='park'?0x47734c:0x8b806e),p.x,.22,p.z);
 const tower=box(3,p.type==='transport'?5:8,3,mat(p.type==='business'?0x547b91:0xc2b59c),p.x,p.type==='transport'?2.7:4.2,p.z);
 const plaque=box(7,.5,.16,mat(0x8a302e),p.x,1.2,p.z+4);
 poiMeshes.push({data:p,base,tower,plaque});
}
const districtSignMat=mat(0x7d302d);
for(const [label,x,z] of districtLabels){
 box(12,3,.45,districtSignMat,x,2.4,z);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#f0dfb5';ctx.font='bold 54px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,64);
 const tex=new THREE.CanvasTexture(canvas),face=new THREE.Mesh(new THREE.PlaneGeometry(11.5,2.7),new THREE.MeshBasicMaterial({map:tex,transparent:true}));
 face.position.set(x,2.4,z-.25);scene.add(face);
}

// Этап 12: дворы, проходы между кварталами, подъезды и разрушаемые малые объекты.
const courtyardGroups=[];
for(let gx=-3;gx<=3;gx++)for(let gz=-3;gz<=3;gz++){
 const cx=gx*110+27.5,cz=gz*110+27.5;
 const yard=new THREE.Group();yard.position.set(cx,0,cz);scene.add(yard);
 const paving=new THREE.Mesh(new THREE.BoxGeometry(28,.09,22),mat(0x777b76));paving.position.y=.12;yard.add(paving);
 for(const sx of [-10,10])for(const sz of [-7,7]){
  const treeTrunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.18,1.6,6),mat(0x59432d));treeTrunk.position.set(sx,.9,sz);yard.add(treeTrunk);
  const crown=new THREE.Mesh(new THREE.SphereGeometry(1.05,7,6),mat(0x47734c));crown.position.set(sx,2,sz);yard.add(crown);
 }
 // входная арка и дорожка во двор
 const arch=new THREE.Mesh(new THREE.BoxGeometry(3,3,.35),mat(0xb3a994));arch.position.set(0,1.5,-11);yard.add(arch);

 // Этап 59: дворовые скамейки, дорожки, фонари и игровые площадки.
 const yardPath=new THREE.Mesh(new THREE.BoxGeometry(2,.08,18),mat(0xb4aa96));yardPath.position.set(0,.18,0);yard.add(yardPath);
 for(const bx of [-5,5]){
  const seat=new THREE.Mesh(new THREE.BoxGeometry(2,.35,.55),mat(0x795b3e));seat.position.set(bx,.55,0);yard.add(seat);
  const lampPole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,3.2,6),mat(0x30363b));lampPole.position.set(bx,.0+1.6,-8);yard.add(lampPole);
  const lampHead=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),new THREE.MeshBasicMaterial({color:0xffd69a}));lampHead.position.set(bx,3.25,-8);yard.add(lampHead);
 }
 const playPad=new THREE.Mesh(new THREE.BoxGeometry(5,.12,4),mat(0x8c765e));playPad.position.set(0,.2,6);yard.add(playPad);
 courtyardGroups.push(yard);
}
const destructibleProps=[];
function makeDestructibleProp(x,z,kind){
 const g=new THREE.Group(),color=kind==='bin'?0x3f6570:kind==='bench'?0x795b3e:0x9a8b70;
 const body=new THREE.Mesh(new THREE.BoxGeometry(kind==='bench'?2.2:1,kind==='bench'?.55:1.2,kind==='bench'?.55:1),mat(color));
 body.position.y=kind==='bench'?.55:.6;body.castShadow=true;g.add(body);g.position.set(x,0,z);scene.add(g);
 destructibleProps.push({group:g,body,kind,hp:kind==='bin'?35:55,broken:false,respawn:0});
}
for(let x=-300;x<=300;x+=60)for(let z=-300;z<=300;z+=120){makeDestructibleProp(x+9,z+8,'bin');makeDestructibleProp(x-9,z-8,'bench')}

// Этап 60: дополнительные разрушаемые объекты дворов.
for(let gx=-3;gx<=3;gx++)for(let gz=-3;gz<=3;gz++){
 const cx=gx*110+27.5,cz=gz*110+27.5;
 makeDestructibleProp(cx+5,cz+5,'bin');
 makeDestructibleProp(cx-5,cz-5,'bench');
}
function hitNearbyProp(){
 const p=destructibleProps.find(o=>!o.broken&&Math.hypot(o.group.position.x-player.position.x,o.group.position.z-player.position.z)<2.8);
 if(!p)return false;p.hp-=28;sfx('punch');
 if(p.hp<=0){p.broken=true;p.group.visible=false;p.respawn=gameDay+2;toast('Объект сломан: '+(p.kind==='bin'?'урна':'скамейка'))}
 else toast('Объект повреждён');return true;
}
function updateDestructibleProps(){
 destructibleProps.forEach(p=>{if(p.broken&&gameDay>=p.respawn){p.broken=false;p.hp=p.kind==='bin'?35:55;p.group.visible=true}});
}
const outerParks=[[-220,0],[-110,220],[220,110],[330,220],[-330,-220]];
for(const [px,pz] of outerParks){
 box(48,.16,42,mat(0x47734c),px,.1,pz);
 for(let t=0;t<18;t++)tree(px-19+(t%6)*7,pz-15+Math.floor(t/6)*14);
 for(let path=-1;path<=1;path++)box(2,.12,38,mat(0xb5aa91),px+path*12,.2,pz);
}
for(const [sx,sz] of [[-110,0],[110,0],[0,-220],[220,220],[-330,0],[330,110]]){
 box(24,.18,18,cobbleMat,sx,.12,sz);box(4,2.8,.4,mat(0x365a67),sx,1.5,sz-8);
}
// player procedural rig
const player=new THREE.Group();scene.add(player);player.position.set(0,0,9);
const skin=mat(0xd0a17e), jacket=mat(0x263e58), pants=mat(0x202832), shoes=mat(0x151719), hair=mat(0x38271e);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.8,4,8),jacket);torso.position.y=1.35;torso.castShadow=true;player.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.29,12,10),skin);head.position.y=2.15;head.castShadow=true;player.add(head);
const hairMesh=new THREE.Mesh(new THREE.SphereGeometry(.3,12,8,0,Math.PI*2,0,Math.PI*.55),hair);hairMesh.position.y=2.27;player.add(hairMesh);

let characterName='Кирилл';
const appearanceColors={hair:{dark:0x38271e,brown:0x68452d,blond:0xb99555},clothes:{blue:0x263e58,black:0x202126,red:0x8a302c,green:0x345d45}};
function applyAppearance(){
 const saved=JSON.parse(localStorage.getItem('moscowlife_appearance')||'null');
 if(saved){characterName=saved.name||'Кирилл';hair.color.setHex(appearanceColors.hair[saved.hair]||appearanceColors.hair.dark);jacket.color.setHex(appearanceColors.clothes[saved.clothes]||appearanceColors.clothes.blue)}
}
const legs=[];for(let s of [-1,1]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.65,3,7),pants);leg.position.set(s*.2,.55,0);player.add(leg);legs.push(leg);const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.58,3,7),skin);arm.position.set(s*.51,1.38,0);arm.rotation.z=s*.12;player.add(arm);const shoe=new THREE.Mesh(new THREE.BoxGeometry(.25,.13,.42),shoes);shoe.position.set(s*.2,.12,-.08);player.add(shoe)}
applyAppearance();
// Автопарк этапа 6: процедурные кузова, стёкла, колёса и светотехника.
const cars=[];
const carSpecs=[
 {name:'Седан',color:0x315b82,maxSpeed:34,accel:17,handling:1.75},
 {name:'Такси',color:0xd2b52e,maxSpeed:30,accel:15,handling:1.65},
 {name:'Хэтчбек',color:0x9c302a,maxSpeed:32,accel:18,handling:1.9},
 {name:'Премиум-седан',color:0x25282c,maxSpeed:40,accel:19,handling:1.5},
 {name:'Универсал',color:0x8b8b32,maxSpeed:29,accel:14,handling:1.45}
];
for(let i=0;i<carSpecs.length;i++){
 const spec=carSpecs[i],c=new THREE.Group(),paint=mat(spec.color),glass=mat(0x78909a,.18),rubber=mat(0x17191b),lamp=mat(0xffe6a3,.25);
 const body=new THREE.Mesh(new THREE.BoxGeometry(2,0.68,3.8),paint);body.position.y=.72;body.castShadow=true;c.add(body);
 const cab=new THREE.Mesh(new THREE.BoxGeometry(1.62,.72,1.9),glass);cab.position.set(0,1.38,-.22);c.add(cab);
 const hood=new THREE.Mesh(new THREE.BoxGeometry(1.85,.18,.85),paint);hood.position.set(0,1.05,1.38);c.add(hood);
 const wheels=[];for(const x of [-1,1])for(const z of [-1.25,1.25]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.39,.39,.22,12),rubber);w.rotation.z=Math.PI/2;w.position.set(x*1.02,.42,z);w.castShadow=true;c.add(w);wheels.push(w)}
 for(const x of [-.62,.62]){const h=new THREE.Mesh(new THREE.BoxGeometry(.38,.16,.08),lamp);h.position.set(x,.82,1.94);c.add(h)}
 c.position.set(-70+i*29,0,-3.1);c.userData={...spec,speed:0,damage:0,fuel:100,condition:100,steering:0,velocity:new THREE.Vector3(),traffic:true,aiLane:0,aiDirection:i%2? -1:1,aiCruise:7+(i%3)*1.5,aiPhase:i*3.1};scene.add(c);cars.push(c)
}
// kiosks and interactables


const kiosk=box(3,2.5,2,mat(0x3e6670),6,1.25,8);
// Подбираемые предметы и интерактивные двери в открытом мире.
const pickups=[];
function makePickup(kind,x,z,color){const mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(.38,0),mat(color,.45));mesh.position.set(x,.65,z);mesh.castShadow=true;scene.add(mesh);pickups.push({kind,mesh,active:true,baseY:.65,phase:Math.random()*6.28})}
makePickup('money',10,10,0xe6bf45);makePickup('water',-58,-10,0x4aa8d8);makePickup('food',54,49,0xd18a48);makePickup('money',-12,31,0xe6bf45);
const worldDoors=[
 {name:'Мини-маркет',x:6,z:6.7,mesh:box(1.5,2.5,.18,mat(0x344c61),6,1.25,6.7),open:false},
 {name:'Кафе',x:-18,z:8,mesh:box(1.5,2.5,.18,mat(0x7b4938),-18,1.25,8),open:false},
 {name:'Станция метро',x:12,z:21.5,mesh:box(2,2.6,.18,mat(0x343b43),12,1.3,21.5),open:false}
];

// Система общественных зданий: отдельные входы и интерьерные помещения.
const publicBuildings=[
 {name:'Поликлиника',x:-220,z:0,type:'clinic',color:0xd9dedb},
 {name:'Школа',x:0,z:-220,type:'school',color:0xc5b49b},
 {name:'Библиотека',x:220,z:110,type:'library',color:0x9b8067},
 {name:'Ресторан',x:110,z:220,type:'restaurant',color:0x8c5141},
 {name:'Офисный центр',x:-110,z:220,type:'office',color:0x668496},
 {name:'Жилой дом',x:330,z:220,type:'residential',color:0xb6a58e}
];

// Этап 16: расширенная сеть общественных зданий по районам Москвы.
publicBuildings.push(
 {name:'Торговый центр «Галерея»',x:-330,z:-330,type:'mall',color:0x9babb0},
 {name:'Бизнес-центр «Пресня»',x:-220,z:-330,type:'office',color:0x647f91},
 {name:'МФЦ района Сокол',x:-110,z:-330,type:'service',color:0xc2b7a3},
 {name:'Городская библиотека',x:110,z:-330,type:'library',color:0x987e68},
 {name:'Фитнес-клуб',x:220,z:-330,type:'fitness',color:0x667b70},
 {name:'Кинотеатр «Москва»',x:330,z:-220,type:'cinema',color:0x806c79},
 {name:'Полицейский участок района',x:-330,z:110,type:'office',color:0x75889a},
 {name:'Медицинский центр',x:-220,z:220,type:'clinic',color:0xe0e2dc},
 {name:'Кафе на Арбате',x:0,z:-330,type:'restaurant',color:0x936b52},
 {name:'Городская администрация',x:110,z:330,type:'service',color:0xb5aa98},
 {name:'Школа искусств',x:220,z:330,type:'school',color:0x9e8a73},
 {name:'Коворкинг',x:330,z:110,type:'office',color:0x6f8795}
);


// Этап 58: новые общественные здания в разных игровых районах.
publicBuildings.push(
 {name:'Почтовое отделение',x:165,z:-55,type:'service',color:0xb8a58d},
 {name:'Автовокзал',x:-275,z:165,type:'service',color:0x738b98},
 {name:'Университетский корпус',x:-165,z:275,type:'school',color:0xb9a88f},
 {name:'Гостиница «Москва»',x:55,z:-165,type:'residential',color:0x9c8e80},
 {name:'Рынок',x:275,z:55,type:'mall',color:0x9b8067},
 {name:'Спортивный комплекс',x:165,z:165,type:'fitness',color:0x6d8579}
);
const buildingMarkers=[];
for(const b of publicBuildings){
 const body=box(18,9,15,mat(b.color),b.x,4.5,b.z);
 const roof=box(18.5,.45,15.5,mat(0x39434a),b.x,9.2,b.z);
 const entrance=box(2.2,3.2,.22,mat(0x293d4b),b.x,1.6,b.z-7.62);
 box(6,.65,.18,mat(0xe4b85c),b.x,7.2,b.z-7.7);
 buildingMarkers.push({data:b,body,roof,entrance});
}
const publicInterior=new THREE.Group();scene.add(publicInterior);publicInterior.visible=false;
function publicBox(w,h,d,color,x,y,z){
 const m=new THREE.MeshStandardMaterial({color,roughness:.82});
 const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);
 o.castShadow=true;o.receiveShadow=true;publicInterior.add(o);return o;
}
function buildPublicInterior(type){
 while(publicInterior.children.length)publicInterior.remove(publicInterior.children[0]);
 publicBox(18,.3,16,0x777b7b,0,-.2,0);
 publicBox(18,4,.3,0xd1d2cd,0,2,-8);publicBox(.3,4,16,0xd1d2cd,-9,2,0);
 publicBox(.3,4,16,0xd1d2cd,9,2,0);publicBox(18,4,.3,0xd1d2cd,0,2,8);
 publicBox(18,.3,16,0x555d64,0,4.1,0);
 const typeFurniture={
  clinic:[[5,1.1,1.2,0xf0f0eb,0,.55,-4],[2,1.6,.15,0x8ab2bd,-5,1,-6],[2,1,.8,0x567d8b,5,.5,1],[1.2,1.5,.12,0x4c8792,-6,1,-2]],
  school:[[5,.25,2,0x8b6848,-4,.8,-3],[5,.25,2,0x8b6848,4,.8,-3],[2,2,.2,0x34546b,0,1,-7],[1.2,1.8,.12,0x3f7654,-6,.9,2]],
  library:[[6,2,.6,0x76513a,-5,1,-5],[6,2,.6,0x76513a,5,1,-5],[3,.25,2,0x8b6848,0,.8,1],[.5,2,.5,0x9a784f,0,1,-5]],
  restaurant:[[5,1,.9,0x6a4835,0,.5,-5],[2,.8,2,0x8b6848,-5,.4,1],[2,.8,2,0x8b6848,5,.4,1],[1.8,1.5,.15,0x6e3d32,0,1.5,-7]],
  office:[[5,1,.9,0x596a76,0,.5,-5],[2,1.8,.2,0x38536b,-5,.9,1],[2,1.8,.2,0x38536b,5,.9,1],[1.2,1.2,.8,0x252f39,-5,.6,-3]],
  residential:[[4,.8,2,0x755b49,-4,.4,-4],[2,1.5,.2,0x8c8173,4,.75,-5],[2,.8,2,0x755b49,4,.4,2]],
  mall:[[4,.9,2,0x536d7c,-5,.45,-3],[4,.9,2,0x536d7c,5,.45,-3],[2.5,1.8,.8,0xb6a27d,0,.9,1],[1.2,2,.2,0x7d302d,0,1,-7]],
  service:[[4,1,.9,0x526777,0,.5,-4],[3,1,.8,0x8a765e,-5,.5,1],[3,1,.8,0x8a765e,5,.5,1],[2,1.5,.12,0x38536b,0,1,-7]],
  fitness:[[3,.4,1,0x343b43,-5,.4,-3],[3,.4,1,0x343b43,0,.4,-3],[3,.4,1,0x343b43,5,.4,-3],[1,.8,1,0x536c7d,-5,.8,2]],
  cinema:[[5,1,1,0x302b32,0,.5,-5],[4,.6,1,0x7d302d,-4,.3,2],[4,.6,1,0x7d302d,4,.3,2],[8,2,.15,0x25232a,0,1.4,-7]]
 }[type]||[];
 for(const [w,h,d,c,x,y,z] of typeFurniture)publicBox(w,h,d,c,x,y,z);
 // уникальные декоративные элементы и указатели внутри здания
 const accent=type==='clinic'?0x4b9aa2:type==='mall'?0xb78d45:type==='cinema'?0x9c4050:0x526d7c;
 publicBox(3,.12,.18,accent,0,2.7,-7.72);
 publicBox(.18,2.2,.18,0x6e665b,-8,1.1,7.2);
 publicBox(.18,2.2,.18,0x6e665b,8,1.1,7.2);
 // Этап 55: дополнительные зоны мебели, двери, окна и освещение.
 const roomDetails={
  residential:[[3,.12,2,0x8a755e,-4,.95,1],[1.2,1.8,.12,0xeee7d9,-4,1.9,-5],[1.5,.08,1.2,0x6d8290,5,.9,-3]],
  office:[[2.2,.12,1.1,0x9a8064,-5,.9,1],[2.2,.12,1.1,0x9a8064,0,.9,1],[2.2,.12,1.1,0x9a8064,5,.9,1]],
  mall:[[3,.15,2,0xb7a27e,-5,1,1],[3,.15,2,0xb7a27e,5,1,1]],
  restaurant:[[1.3,.12,1.3,0x75513b,-5,.9,1],[1.3,.12,1.3,0x75513b,0,.9,1],[1.3,.12,1.3,0x75513b,5,.9,1]],
  clinic:[[2,.12,1.2,0xe6e9e7,-5,.9,1],[2,.12,1.2,0xe6e9e7,5,.9,1]],
  school:[[2.5,.12,1.1,0x8b6848,-5,.9,1],[2.5,.12,1.1,0x8b6848,0,.9,1],[2.5,.12,1.1,0x8b6848,5,.9,1]],
  library:[[1.2,1.8,.5,0x76513a,-7,.9,1],[1.2,1.8,.5,0x76513a,7,.9,1]],
  fitness:[[1.2,1.5,.6,0x343b43,-5,.8,1],[1.2,1.5,.6,0x343b43,0,.8,1],[1.2,1.5,.6,0x343b43,5,.8,1]],
  cinema:[[2,.7,1,0x7d302d,-5,.35,1],[2,.7,1,0x7d302d,0,.35,1],[2,.7,1,0x7d302d,5,.35,1]]
 }[type]||[];
 for(const [w,h,d,c,x,y,z] of roomDetails)publicBox(w,h,d,c,x,y,z);
 publicBox(2,1.25,.08,0x587184,-5,2.35,-7.78);
 publicBox(2,2.2,.12,0x493b31,0,1.1,7.78);
 const ceilingLamp=new THREE.PointLight(type==='residential'||type==='restaurant'?0xffd5a0:0xe1eaff,.65,20);
 ceilingLamp.position.set(0,3.7,0);publicInterior.add(ceilingLamp);
 // Этап 62: дополнительные интерьерные перегородки и бытовые элементы.
 if(type==='residential'||type==='office'){
  publicBox(.12,2.4,5,0xb6aaa0,2,1.2,1);
  publicBox(1.2,.12,1.2,0x80634d,-6,.9,4);
 }else if(type==='clinic'||type==='school'){
  publicBox(.12,2.3,4,0xd1d2cd,2,1.15,1);
  publicBox(1.8,.12,1.2,0x8b6848,-5,.9,4);
 }else{
  publicBox(2.4,.12,1.2,0x8a765e,-5,.9,4);
  publicBox(2.4,.12,1.2,0x8a765e,5,.9,4);
 }
 // Лестничный пролёт как отдельный читаемый элемент интерьера.
 for(let step=0;step<6;step++)publicBox(2,.18,.7,0x8d887f,6,step*.28,-1+step*.7);

}

// Этап 18: этажность общественных зданий и доступные кнопки лифта.
let activeBuildingFloor=1;
function renderBuildingFloors(){
 const panel=document.querySelector('#buildingFloorPanel'),buttons=document.querySelector('#buildingFloorButtons');
 if(!panel||!buttons||!activePublicBuilding)return;
 panel.classList.remove('hidden');
 document.querySelector('#buildingFloorTitle').textContent=activePublicBuilding.name+' · этаж '+activeBuildingFloor;
 buttons.innerHTML=[1,2,3].map(f=>'<button data-floor="'+f+'">'+f+'</button>').join('');
 buttons.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>{
  activeBuildingFloor=Number(b.dataset.floor);
  // Смена этажа без телепорта: персонаж поднимается/спускается по лестнице в интерьерной сцене.
  player.position.set(6,0,Math.min(4.5,activeBuildingFloor*.8));
  document.querySelector('#buildingFloorTitle').textContent=activePublicBuilding.name+' · этаж '+activeBuildingFloor;
  buttons.querySelectorAll('button').forEach(x=>x.classList.toggle('selected',Number(x.dataset.floor)===activeBuildingFloor));
  toast('Ты на '+activeBuildingFloor+' этаже');
 });
 buttons.querySelectorAll('button').forEach(x=>x.classList.toggle('selected',Number(x.dataset.floor)===activeBuildingFloor));
}


// Этап 20: финальная сборка интерьерной системы — освещение, вывески и доступ к действиям.
function finalizePublicInterior(){
 const warm=activePublicBuilding?.type==='restaurant'||activePublicBuilding?.type==='mall';
 const light=new THREE.PointLight(warm?0xffd49a:0xd9e8ff,warm?1.1:.75,28);
 light.position.set(0,3.2,0);publicInterior.add(light);
 for(let i=0;i<4;i++){
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({color:warm?0xffd18a:0xe2e8ed}));
  lamp.position.set(-5+i*3.3,3.75,-1);publicInterior.add(lamp);
 }
}

let activePublicBuilding=null;

// Этап 19: интерактивные зоны общественных зданий — стойка, услуги, отдых и информация.
const buildingActionPanel=document.querySelector('#buildingActionPanel');
function buildingServiceAction(){
 if(!activePublicBuilding)return;
 const t=activePublicBuilding.type;
 const title=document.querySelector('#buildingActionTitle'),desc=document.querySelector('#buildingActionText'),btn=document.querySelector('#buildingActionButton');
 title.textContent=activePublicBuilding.name;
 const actions={
  clinic:['Регистратура','Можно восстановить здоровье за 250 ₽.','Оплатить приём',()=>{if(playerState.money<250){toast('Недостаточно денег');return}playerState.money-=250;playerState.health=Math.min(100,playerState.health+35);updateHUD();toast('Приём оплачен. Здоровье восстановлено.');save()}],
  mall:['Торговая галерея','Можно осмотреть магазины торгового центра.','Осмотреть галерею',()=>toast('Ты осмотрел торговую галерею.')],
  restaurant:['Столик ресторана','Можно восстановить голод за 180 ₽.','Заказать блюдо',()=>{if(playerState.money<180){toast('Недостаточно денег');return}playerState.money-=180;playerState.hunger=Math.min(100,playerState.hunger+30);updateHUD();toast('Блюдо подано.');save()}],
  fitness:['Фитнес-зона','Тренировка повышает самочувствие, но требует оплаты.','Тренироваться · 120 ₽',()=>{if(playerState.money<120){toast('Недостаточно денег');return}playerState.money-=120;playerState.health=Math.min(100,playerState.health+12);playerState.hunger=Math.max(0,playerState.hunger-8);updateHUD();toast('Тренировка завершена.');save()}],
  cinema:['Касса кинотеатра','Сеанс стоит 300 ₽.','Купить билет · 300 ₽',()=>{if(playerState.money<300){toast('Недостаточно денег');return}playerState.money-=300;updateHUD();toast('Билет куплен. Приятного просмотра!');save()}],
  service:['Окно обслуживания','Здесь можно получить справочную информацию.','Получить талон',()=>toast('Талон электронной очереди получен.')],
  office:['Ресепшен','Ты можешь осмотреть офис и рабочие места.','Осмотреть офис',()=>toast('Ты осмотрел офисное пространство.')],
  library:['Читальный зал','Спокойное место для чтения.','Отдохнуть',()=>{playerState.health=Math.min(100,playerState.health+5);updateHUD();toast('Ты немного отдохнул в читальном зале.');save()}],
  school:['Учебный холл','Здесь проходят занятия и мероприятия.','Осмотреть холл',()=>toast('В расписании сегодня есть занятия.') ]
 };
 const a=actions[t]||actions.office;
 title.textContent=a[0];desc.textContent=a[1];btn.textContent=a[2];btn.onclick=a[3];
 buildingActionPanel.classList.remove('hidden');
}

// Дом Кирилла и простая интерьерная сцена
const homeMarker=box(4,5,4,mat(0x8c8173),-8,2.5,9);
box(4.4,.25,4.4,mat(0x353b40),-8,5.1,9);
const homeLabel=box(1.3,.5,.12,mat(0xe4b85c),-8,3.8,6.92);
// Отделение полиции: отдельное здание и интерьер
const stationX=28,stationZ=25;
const stationBody=box(13,6,11,mat(0xb9c2c8),stationX,3,stationZ);
box(13.2,.35,11.2,mat(0x263e58),stationX,6.15,stationZ);
box(4.5,1.05,.18,mat(0x172b48),stationX,4.55,stationZ-5.58);
box(3.9,.55,.08,mat(0xe4b85c),stationX,4.55,stationZ-5.7);
const stationDoor=box(1.8,2.8,.18,mat(0x26313b),stationX,1.4,stationZ-5.62);
const stationInterior=new THREE.Group();scene.add(stationInterior);stationInterior.visible=false;
function sbox(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;stationInterior.add(o);return o}
sbox(14,.25,12,mat(0x777d80),0,-.15,0);sbox(14,3.4,.2,mat(0xd0d5d8),0,1.55,-6);sbox(.2,3.4,12,mat(0xd0d5d8),-7,1.55,0);sbox(.2,3.4,12,mat(0xd0d5d8),7,1.55,0);sbox(14,3.4,.2,mat(0xd0d5d8),0,1.55,6);
sbox(5,.18,1.5,mat(0x344c61),0,1.05,-3.6);sbox(.16,1.2,.16,mat(0x30363b),-1.8,.45,-3.6);sbox(.16,1.2,.16,mat(0x30363b),1.8,.45,-3.6);
sbox(2.2,1.3,.12,mat(0x263e58),-4,1.5,-5.75);sbox(1.8,.75,.1,mat(0xe4b85c),-4,1.55,-5.84);
sbox(2.2,.12,1.1,mat(0x604c3a),3,.8,1);sbox(1.1,.9,.12,mat(0x344c61),3,1.35,.4);
let atStation=false,policeCareer=false,policeShiftDone=false;
// Университетский кампус и учебный корпус
const universityX=-30,universityZ=25;
const universityBody=box(16,8,13,mat(0xc8c0ae),universityX,4,universityZ);
box(16.3,.35,13.3,mat(0x344c61),universityX,8.15,universityZ);
box(5.5,1.05,.18,mat(0x263e58),universityX,6.1,universityZ-6.58);
box(4.7,.45,.08,mat(0xe4b85c),universityX,6.1,universityZ-6.7);
box(2,2.7,.2,mat(0x35485a),universityX,1.35,universityZ-6.62);
const universityInterior=new THREE.Group();scene.add(universityInterior);universityInterior.visible=false;
function ubox(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;universityInterior.add(o);return o}
ubox(16,.25,13,mat(0x777d80),0,-.15,0);ubox(16,3.8,.2,mat(0xe0ded6),0,1.75,-6.5);ubox(.2,3.8,13,mat(0xe0ded6),-8,1.75,0);ubox(.2,3.8,13,mat(0xe0ded6),8,1.75,0);ubox(16,3.8,.2,mat(0xe0ded6),0,1.75,6.5);
ubox(5,.18,1.6,mat(0x614a36),0,1.05,-3.8);ubox(4.4,.7,.14,mat(0x344c61),0,1.48,-4.45);ubox(2.4,.12,1.2,mat(0x72583e),-5,.7,1.5);ubox(2.4,.12,1.2,mat(0x72583e),5,.7,1.5);
let atUniversity=false;
const interior=new THREE.Group();scene.add(interior);interior.visible=false;
function ibox(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;interior.add(o);return o}
ibox(12,.25,10,mat(0x806e5b),0,-.15,0);
ibox(12,3,.2,mat(0xd1c7b6),0,1.35,-5);
ibox(.2,3,10,mat(0xd1c7b6),-6,1.35,0);ibox(.2,3,10,mat(0xd1c7b6),6,1.35,0);
ibox(12,3,.2,mat(0xd1c7b6),0,1.35,5);
ibox(2.4,.6,1.6,mat(0x435b78),-3,.35,-2);ibox(2.4,.35,1.6,mat(0xd7d1c6),-3,.8,-2);
ibox(1.4,1.2,.7,mat(0x684d37),2,.6,-3);ibox(1.7,.12,.9,mat(0x302a25),2,1.25,-3);
ibox(1.2,1.8,.12,mat(0x262b30),4,1,-1);
let atHome=false;

// Горожане: простые процедурные NPC с именами, профессиями и перемещением
const npcNames=['Алексей','Мария','Дмитрий','Анна','Илья','София','Максим','Екатерина','Никита','Полина','Артём','Виктория','Сергей','Ольга','Михаил','Алина','Роман','Дарья','Павел','Елена','Тимур','Ксения','Глеб','Вера','Матвей','Лиза','Ярослав','Диана','Фёдор','Таисия'];
const npcJobs=['студент','бариста','курьер','офисный сотрудник','дизайнер','продавец','уличный музыкант','сотрудник метро','турист','экскурсовод','парк-менеджер','исторический реконструктор','дворник','учитель','врач','таксист','повар','охранник','официант','библиотекарь'];
const npcs=[];
let combatBlocking=false, combatStamina=100, combatCooldown=0, combatCombo=0, combatLastHit=0;
for(let i=0;i<30;i++){
 const n=new THREE.Group(), shirt=mat([0x496b8d,0x8c4f4a,0x55745b,0x88724a,0x66577d][i%5]), nskin=mat(0xc99472);
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.29,.62,3,7),shirt);body.position.y=1.05;n.add(body);
 const face=new THREE.Mesh(new THREE.SphereGeometry(.21,10,8),nskin);face.position.y=1.72;n.add(face);
 const hairN=new THREE.Mesh(new THREE.SphereGeometry(.22,10,7,0,Math.PI*2,0,Math.PI*.6),mat([0x33251e,0x68452d,0x241f1c][i%3]));hairN.position.y=1.79;n.add(hairN);
 const legsN=[];for(const s of [-1,1]){const l=new THREE.Mesh(new THREE.CapsuleGeometry(.1,.45,3,6),pants);l.position.set(s*.13,.43,0);n.add(l);legsN.push(l)}
 n.position.set((Math.random()-.5)*125,0,(Math.random()-.5)*125);scene.add(n);
 const job=npcJobs[i%npcJobs.length];
 if(job==='уличный музыкант'){const guitar=new THREE.Mesh(new THREE.BoxGeometry(.22,.72,.12),mat(0x9a6337));guitar.position.set(.35,.95,.1);guitar.rotation.z=-.35;n.add(guitar);const neck=new THREE.Mesh(new THREE.BoxGeometry(.1,.65,.1),mat(0x5b3928));neck.position.set(.38,1.45,.1);neck.rotation.z=-.35;n.add(neck)}
 if(job==='сотрудник метро'){const vest=new THREE.Mesh(new THREE.BoxGeometry(.48,.62,.34),mat(0xd6a52e));vest.position.y=1.08;n.add(vest);const cap=new THREE.Mesh(new THREE.CylinderGeometry(.23,.23,.09,10),mat(0x253d58));cap.position.y=1.98;n.add(cap)}
 if(job==='турист'){const bag=new THREE.Mesh(new THREE.BoxGeometry(.34,.48,.2),mat(0x9b5934));bag.position.set(0,1.12,.28);n.add(bag)}
 if(job==='исторический реконструктор'){const coat=new THREE.Mesh(new THREE.BoxGeometry(.58,.8,.38),mat(0x594334));coat.position.y=1.02;n.add(coat);const hat=new THREE.Mesh(new THREE.CylinderGeometry(.2,.25,.25,8),mat(0x33271f));hat.position.y=2.02;n.add(hat)}
 npcs.push({group:n,name:npcNames[i],job,age:20+(i*3)%49,gender:i%2===0?'мужчина':'женщина',personality:['дружелюбный','спокойная','энергичный','творческая','любознательный','деловой'][i%6],friend:0,romance:0,partner:false,hp:100,downed:false,hair:hairN,shirt:shirt,phase:Math.random()*6.28,legs:legsN,goal:new THREE.Vector3((Math.random()-.5)*145,0,(Math.random()-.5)*145),workplace:new THREE.Vector3(((i%6)-2.5)*18,0,((Math.floor(i/6)%4)-1.5)*22)});
}

// Дополнительная толпа: 470 облегчённых жителей через InstancedMesh.
// Вместе с 30 детализированными персонажами выше в городе ровно 500 NPC.
const crowdCount=470, crowdPeople=[], crowdDummy=new THREE.Object3D();
// 48 условных общественных точек для небольших компаний жителей.
const socialHubs=Array.from({length:48},(_,i)=>({x:-72+(i%8)*20,z:-62+Math.floor(i/8)*25}));

// Автономный диспетчер решений жителей: критические потребности важнее расписания.
function decideCrowdResident(p,i,slot,now){
 const hub=socialHubs[(p.dailyPlanSeed+i+gameDay)%socialHubs.length];
 let decision='следует распорядку дня',reason='плановый распорядок',tx=p.workX,tz=p.workZ,destination='Работа: '+p.job;
 if(p.energy<18){decision='идёт отдыхать';reason='низкий уровень энергии';tx=p.homeX;tz=p.homeZ;destination='Дом — восстановление сил';}
 else if(p.thirstNeed>82){decision='ищет воду';reason='сильная жажда';tx=p.leisureX;tz=p.leisureZ;destination='Место покупки воды';}
 else if(p.hungerNeed>84){decision='ищет еду';reason='сильный голод';tx=hub.x;tz=hub.z;destination='Кафе или продуктовый магазин';}
 else if(p.socialNeed>88){decision='ищет общения';reason='необходимость общения';tx=hub.x;tz=hub.z;destination='Общественное место';}
 else if(slot===0||slot===6){decision='отдыхает дома';reason='ночное время';tx=p.homeX;tz=p.homeZ;destination='Семейный дом';}
 else if(slot===3){decision='делает перерыв';reason='обеденный перерыв';tx=hub.x;tz=hub.z;destination='Обеденная зона';}
 else if(slot===5){decision='выбирает вечерний досуг';reason='вечернее свободное время';tx=p.leisureX;tz=p.leisureZ;destination='Место отдыха';}
 p.aiDecision=decision;p.aiReason=reason;p.aiUpdatedAt=now;
 p.tx=tx+Math.sin(p.dailyPlanSeed+now/17000)*.45;
 p.tz=tz+Math.cos(p.dailyPlanSeed+now/19000)*.45;
 p.lastDestination=destination;
}


const crowdBody=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.22,.55,2,5),mat(0x687b86),crowdCount);
const crowdHead=new THREE.InstancedMesh(new THREE.SphereGeometry(.16,6,5),mat(0xc99472),crowdCount);
crowdBody.instanceMatrix.setUsage(THREE.DynamicDrawUsage);crowdHead.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(crowdBody,crowdHead);
for(let i=0;i<crowdCount;i++){
 const x=(Math.random()-.5)*170,z=(Math.random()-.5)*170;
 const homeX=(Math.random()-.5)*150,homeZ=(Math.random()-.5)*150,workX=(Math.random()-.5)*145,workZ=(Math.random()-.5)*145,leisureX=(Math.random()-.5)*130,leisureZ=(Math.random()-.5)*130;const person={x,z,tx:(Math.random()-.5)*170,tz:(Math.random()-.5)*170,homeX,homeZ,workX,workZ,leisureX,leisureZ,speed:.25+Math.random()*.35,phase:Math.random()*6.28,name:npcNames[i%npcNames.length]+' '+(i+1),job:npcJobs[i%npcJobs.length],age:18+(i*7)%48,personality:['дружелюбный','спокойный','энергичный','любознательный'][i%4],friend:0,romance:0,partner:false,downed:false,group:new THREE.Group(),hair:{visible:true},shirt:{color:{getHex:()=>0x687b86,setHex:()=>{}}},scheduleSlot:-1,reactionUntil:0,reactionMode:'обычно',friends:[],socialTick:0,socialMood:'спокойствие',socialMoodUntil:0,conflictLevel:0,lastConflictAt:0,familyMembers:[],familyRole:'',familyBond:35,familyTick:0,gender:i%2===0?'мужчина':'женщина',partnerIndex:-1,romanceStage:'свободен',romanceTick:0,dateCount:0,relationshipTrust:0,relationshipRespect:50,relationshipCompatibility:50,relationshipStatus:'незнакомы',relationshipMilestones:[],relationshipConflict:0,lastRelationshipEvent:'Пока нет общих событий',relationshipLastActionAt:0,relationshipGifts:0,relationshipPromises:0,relationshipBrokenPromises:0,talkCount:0,lastTalkText:'',lastTalkAt:0,conversationMood:'нейтральное',traits:['общительный','осторожный','весёлый','серьёзный','любознательный','застенчивый','энергичный','спокойный'][i%8],knownPeople:[],eventMemory:[],reactionStyle:'нейтральная',householdId:Math.floor(i/4),familyStatus:'в семье',familyRoleDetail:(i%4===0?'родитель':i%4===1?'супруг или родственник':i%4===2?'ребёнок или родственник':'родственник'),lifeStage:'взрослая жизнь',dailyNeed:75,energy:80,wallet:12000+((i*137)%45000),lifeActivity:'гуляет по району',lifeEventCount:0,lastLifeEvent:'Начало обычного дня',lifeTick:0,homeName:'Дом семьи №'+(Math.floor(i/4)+1),workName:'Место работы №'+(i+1)};person.residentId='MOS-'+String(i+1).padStart(3,'0');person.hungerNeed=18+(i*13)%28;person.thirstNeed=12+(i*17)%30;person.socialNeed=20+(i*11)%35;person.comfortNeed=10+(i*7)%25;person.aiDecision='следует распорядку дня';person.aiReason='плановый распорядок';person.aiUpdatedAt=0;person.dailyPlanSeed=(i*7919+104729)%100003;person.homeDistrict=['Центральный','Западный','Южный','Восточный','Северный'][i%5];person.salary=28000+((i*1873)%72000);person.group.position.set(x,0,z);crowdPeople.push(person);
 crowdDummy.position.set(x,.85,z);crowdDummy.rotation.y=Math.random()*Math.PI*2;crowdDummy.scale.setScalar(.78+Math.random()*.35);crowdDummy.updateMatrix();crowdBody.setMatrixAt(i,crowdDummy.matrix);
 crowdDummy.position.set(x,1.48,z);crowdDummy.updateMatrix();crowdHead.setMatrixAt(i,crowdDummy.matrix);
}
crowdBody.instanceMatrix.needsUpdate=true;crowdHead.instanceMatrix.needsUpdate=true;
// У каждого жителя есть три постоянных знакомых из его небольшой социальной группы.
for(let i=0;i<crowdPeople.length;i++){const p=crowdPeople[i],base=Math.floor(i/4)*4;for(let j=0;j<4;j++){const friendIndex=base+j;if(friendIndex!==i&&crowdPeople[friendIndex])p.friends.push({index:friendIndex,affinity:12+((i*7+j*11)%18)});}}
// Семейные домохозяйства с явными типами родства и возрастной логикой.
for(let base=0;base<crowdPeople.length;base+=4){
 const size=Math.min(4,crowdPeople.length-base);
 const members=crowdPeople.slice(base,base+size);
 const household=Math.floor(base/4);
 const sharedHomeX=members.reduce((sum,m)=>sum+m.homeX,0)/size;
 const sharedHomeZ=members.reduce((sum,m)=>sum+m.homeZ,0)/size;
 members.forEach((person,j)=>{
  person.householdId=household;
  person.homeName='Дом семьи №'+(household+1);
  person.homeX=sharedHomeX;person.homeZ=sharedHomeZ;
  person.familyMembers=[];
  person.familyStatus='в семье';
  person.familyRoleDetail='член семьи';
  person.errandIndex=0;person.errandTick=0;person.shoppingBag=0;person.lastPurchase='Покупок пока не было';person.workShiftCount=0;person.restCount=0;person.lastDestination='Дом';person.lastPaidDay=0;person.dailyIncome=0;person.dailyExpenses=0;person.financialHistory=[];person.debt=0;person.familyEventCount=0;person.familyEventTick=0;person.familyTradition='';person.familyLastActivity='';person.familyTrust=50;person.familyResentment=0;person.familyTalkCount=0;person.familyLastTalk='';person.familyMood='спокойные отношения';person.playerFamilyMeetings=0;person.playerFamilyWalks=0;person.playerFamilyHelp=0;person.playerFamilyLastAction='Пока не было общих дел с Кириллом';person.playerTrust=0;person.playerResentment=0;person.pendingInvite='';person.inviteCooldown=0;person.playerMeetings=0;person.playerLastInteraction='Пока не знакомы с Кириллом';person.activeMeeting=false;person.meetingType='';person.meetingStartedAt=0;person.completedMeetings=0;person.failedMeetings=0;person.lastMeetingResult='Встреч ещё не было';
  person.householdConflict=0;
  person.lastFamilyEvent='Обычная семейная жизнь';
  person.familyEventTick=0;
 });
 if(size>=4){
  const [father,mother,childA,childB]=members;
  father.age=42+(household*3)%17;father.gender='мужчина';father.familyRole='отец';father.familyRoleDetail='отец';
  mother.age=40+(household*5)%17;mother.gender='женщина';mother.familyRole='мать';mother.familyRoleDetail='мать';
  childA.age=18+(household*7)%13;childA.gender=household%2?'женщина':'мужчина';childA.familyRole='взрослый ребёнок';childA.familyRoleDetail='сын или дочь';
  childB.age=18+(household*11+4)%13;childB.gender=household%2?'мужчина':'женщина';childB.familyRole='взрослый ребёнок';childB.familyRoleDetail='сын или дочь';
  const link=(a,b,relation)=>a.familyMembers.push({index:crowdPeople.indexOf(b),bond:55+((household*7+a.age+b.age)%30),relation});
  link(father,mother,'супруги');link(mother,father,'супруги');
  for(const child of [childA,childB]){
   link(father,child,'отец');link(child,father,'отец');
   link(mother,child,'мать');link(child,mother,'мать');
  }
  link(childA,childB,'брат или сестра');link(childB,childA,'брат или сестра');
 }else if(size===3){
  const [parent,partner,adultChild]=members;
  parent.age=45+(household*3)%15;partner.age=43+(household*5)%15;adultChild.age=18+(household*7)%12;
  parent.gender='мужчина';partner.gender='женщина';adultChild.gender='женщина';
  parent.familyRole='отец';partner.familyRole='мать';adultChild.familyRole='взрослый ребёнок';
  parent.familyRoleDetail='отец';partner.familyRoleDetail='мать';adultChild.familyRoleDetail='дочь';
  const link=(a,b,relation)=>a.familyMembers.push({index:crowdPeople.indexOf(b),bond:60,relation});
  link(parent,partner,'супруги');link(partner,parent,'супруги');
  link(parent,adultChild,'отец');link(adultChild,parent,'отец');
  link(partner,adultChild,'мать');link(adultChild,partner,'мать');
 }else if(size===2){
  const [a,b]=members;
  a.age=25+(household*3)%25;b.age=Math.max(22,a.age-2+(household%5));
  a.gender='мужчина';b.gender='женщина';a.familyRole=b.familyRole='супруги';a.familyRoleDetail=b.familyRoleDetail='супруг или супруга';
  a.familyMembers.push({index:base+1,bond:65,relation:'супруги'});
  b.familyMembers.push({index:base,bond:65,relation:'супруги'});
 }
}
const npcTotal=30+crowdCount;

// Полицейские патрульные NPC. По особому игровому правилу они не реагируют на действия игрока.
const police=[];
const policeUniform=mat(0x172b48), policeSkin=mat(0xc99472), badgeMat=mat(0xe1bd57,.45);
for(let i=0;i<3;i++){
 const g=new THREE.Group();
 const torsoP=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.72,3,8),policeUniform);torsoP.position.y=1.12;g.add(torsoP);
 const headP=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),policeSkin);headP.position.y=1.82;g.add(headP);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.12,10),policeUniform);cap.position.y=2.08;g.add(cap);
 const badge=new THREE.Mesh(new THREE.BoxGeometry(.12,.18,.04),badgeMat);badge.position.set(.2,1.35,.27);g.add(badge);
 const legsP=[];for(const s of [-1,1]){const l=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.48,3,6),pants);l.position.set(s*.14,.45,0);g.add(l);legsP.push(l)}
 g.position.set(-15+i*15,0,-12);scene.add(g);
 police.push({group:g,name:['Сергей','Андрей','Ольга'][i],age:[34,29,31][i],rank:['старший сержант','лейтенант','лейтенант'][i],phase:i,legs:legsP,goal:new THREE.Vector3(-15+i*15,0,-12)});
}
function nearestPolice(){let best=null,dist=5;for(const p of police){const d=p.group.position.distanceTo(player.position);if(d<dist){dist=d;best=p}}return best}
let drivingCar=null;
function nearestNPC(){let best=null,dist=4.2;for(const n of npcs){if(n.downed)continue;const d=n.group.position.distanceTo(player.position);if(d<dist){dist=d;best=n}}return best}
function nearestTalkableNPC(){let best=nearestNPC(),dist=best?best.group.position.distanceTo(player.position):4.2;for(const p of crowdPeople){if(p.downed)continue;const d=Math.hypot(p.x-player.position.x,p.z-player.position.z);if(d<dist){dist=d;p.group.position.set(p.x,0,p.z);best=p}}return best}
function nearestCar(){let best=null,dist=5;for(const c of cars){const d=c.position.distanceTo(player.position);if(d<dist){dist=d;best=c}}return best}
function carSpeedKmh(){return drivingCar?Math.round(Math.abs(drivingCar.userData.speed)*3.6):0}
function refreshCarHUD(){const el=document.querySelector('#carHud');if(!el)return;el.classList.toggle('hidden',!drivingCar);if(drivingCar){const d=drivingCar.userData;el.querySelector('#carName').textContent=d.name;el.querySelector('#carSpeed').textContent=carSpeedKmh();el.querySelector('#carDamage').textContent=Math.round(d.damage)+'%';const fuel=el.querySelector('#carFuel');if(fuel)fuel.textContent=Math.round(d.fuel)+'%';const condition=el.querySelector('#carCondition');if(condition)condition.textContent=Math.round(d.condition)+'%'}}

function showPoliceDialog(officer){
 const old=document.querySelector('#dialog');if(old)old.remove();
 const panel=document.createElement('div');panel.id='dialog';panel.className='panel';
 panel.innerHTML=`<button class="close" id="dialogClose">×</button><h2>Полиция • ${officer.name}</h2><p>${officer.rank} • ${officer.age} лет</p><div id="dialogText">— Добрый день. Вы что-нибудь видели поблизости?</div><button id="policeIncident">Рассказать о происшествии</button><button id="policeQuestion">Спросить о службе</button><button id="policeInterview">Пройти опрос</button><button id="policeFlirt">Поговорить по-дружески</button><button id="dialogBye">Попрощаться</button>`;
 document.querySelector('#game').appendChild(panel);
 const text=panel.querySelector('#dialogText');
 panel.querySelector('#dialogClose').onclick=()=>panel.remove();
 panel.querySelector('#dialogBye').onclick=()=>panel.remove();
 panel.querySelector('#policeIncident').onclick=()=>{text.textContent=incidentCount>0?'— Спасибо. Мы приняли к сведению ваше сообщение.':'— Пока у нас нет зарегистрированных происшествий. Если что-то заметите, сообщите.';};
 panel.querySelector('#policeQuestion').onclick=()=>{text.textContent='— Мы патрулируем район, помогаем жителям и разбираемся в обращениях. Есть ещё вопросы?';};
 panel.querySelector('#policeInterview').onclick=()=>{text.textContent='— Где вы находились недавно? Видели ли вы что-нибудь необычное? Вы можете ответить: «Ничего не видел» или «Видел людей возле перекрёстка». Это игровой опрос.';const b=document.createElement('button');b.textContent='Ничего не видел';b.onclick=()=>text.textContent='— Хорошо, спасибо за ответ. Хорошего дня.';const b2=document.createElement('button');b2.textContent='Видел людей возле перекрёстка';b2.onclick=()=>{incidentCount++;text.textContent='— Благодарю. Мы запишем ваши показания.'};text.append(b,b2)};
 panel.querySelector('#policeFlirt').onclick=()=>{text.textContent='— Спасибо за приятные слова. Давайте сохраним дружелюбное общение во время службы.'};
}
function getNPCSchedule(npc){
 const hour=clockMinutes/60, job=npc.job;
 const isStudent=job==='студент';
 const isTourist=job==='турист';
 const isMusician=job==='уличный музыкант';
 const isNightWorker=['сотрудник метро','охранник','врач','таксист'].includes(job);
 let activity='гуляет по району', destination='общественное место';
 if(isTourist){activity=hour>=9&&hour<20?'осматривает достопримечательности':'отдыхает';destination=hour>=9&&hour<20?'центр города':'место отдыха';}
 else if(isMusician){activity=hour>=11&&hour<21?'играет уличную музыку':'отдыхает после выступления';destination=hour>=11&&hour<21?'пешеходная зона':'дом';}
 else if(isStudent){activity=hour>=8&&hour<15?'учится в университете':hour>=15&&hour<19?'гуляет после занятий':'отдыхает';destination=hour>=8&&hour<15?'университет':hour>=15&&hour<19?'парк':'дом';}
 else if(isNightWorker){activity=hour>=20||hour<7?'на ночной смене':hour>=7&&hour<10?'возвращается после смены':'отдыхает перед сменой';destination=hour>=20||hour<7?'рабочее место':hour>=7&&hour<10?'дом':'место отдыха';}
 else if(hour>=8&&hour<18){activity='на работе';destination='рабочее место';}
 else if(hour>=18&&hour<22){activity='гуляет после работы';destination='парк или кафе';}
 else {activity='отдыхает дома';destination='дом';}
 return {activity,destination};
}
function npcScheduleLine(npc){
 const schedule=getNPCSchedule(npc);
 return 'Сейчас '+schedule.activity+'. Обычно в это время: '+schedule.destination+'.';
}

function npcSocialLine(npc){
 const count=Array.isArray(npc.friends)?npc.friends.length:0;
 const close=Array.isArray(npc.friends)?npc.friends.filter(f=>f.affinity>=40).length:0;
 const mood=npc.socialMood&&(!npc.socialMoodUntil||performance.now()<npc.socialMoodUntil)?' · настроение при встречах: '+npc.socialMood:'';
 return (count?('Знакомые в городе: '+count+' · близкие связи: '+close):'Пока нет близких знакомых в этой системе.')+mood;
}

function npcRoutineLine(npc){
 return 'Последнее место: '+(npc.lastDestination||'Дом')+' · смен: '+(npc.workShiftCount||0)+' · покупок: '+(npc.shoppingBag||0)+' · отдыхов дома: '+(npc.restCount||0)+' · доход за день: '+(npc.dailyIncome||0)+' ₽ · расходы: '+(npc.dailyExpenses||0)+' ₽ · последняя покупка: '+(npc.lastPurchase||'нет')+'.';
}
function npcLifeLine(npc){
 return 'Житель '+(npc.residentId||'')+' · район: '+(npc.homeDistrict||'город')+'. Решение ИИ: '+(npc.aiDecision||'следует распорядку')+' ('+(npc.aiReason||'план')+'). Голод '+Math.round(npc.hungerNeed||0)+'% · жажда '+Math.round(npc.thirstNeed||0)+'% · общение '+Math.round(npc.socialNeed||0)+'% · комфорт '+Math.round(npc.comfortNeed||0)+'%. Личная жизнь: '+(npc.lifeActivity||'занят своими делами')+' · энергия '+Math.round(npc.energy||0)+'% · кошелёк '+(npc.wallet||0)+' ₽. Последнее событие: '+(npc.lastLifeEvent||'обычный день')+'.'
}
function npcFamilyDetailLine(npc){
 return 'Домохозяйство: '+(npc.homeName||'не указано')+' · роль: '+(npc.familyRoleDetail||npc.familyRole||'родственник')+' · семья №'+((npc.householdId??0)+1)+' · семейных событий: '+(npc.familyEventCount||0)+' · последнее: '+(npc.familyTradition||npc.lastFamilyEvent||'обычный вечер')+'.';
}

function npcPersonalityLine(npc){
 const known=Array.isArray(npc.knownPeople)?npc.knownPeople.length:0;
 const memories=Array.isArray(npc.eventMemory)?npc.eventMemory.length:0;
 return 'Характер: '+(npc.traits||'неизвестен')+'. Знакомых помнит: '+known+'. Событий в памяти: '+memories+'.';
}

function npcConversationLine(npc){
 const count=npc.talkCount||0;
 return count?'Разговоров с жителями: '+count+'. Последняя тема: '+(npc.lastTalkText||'обычная беседа')+'.':'Пока не участвовал в разговорах жителей.';
}

function npcRomanceLine(npc){
 if(npc.partnerIndex>=0&&crowdPeople[npc.partnerIndex])return 'Отношения: пара с '+crowdPeople[npc.partnerIndex].name+' · совместных прогулок: '+(npc.dateCount||0)+'.';
 if(npc.partner)return 'Отношения: встречается с кем-то.';
 return 'Отношения: '+(npc.romanceStage||'свободен')+'.';
}

function npcFamilyLine(npc){
 const members=Array.isArray(npc.familyMembers)?npc.familyMembers:[];
 if(!members.length)return 'Семейные связи в этой системе не заданы.';
 const names=members.map(f=>(crowdPeople[f.index]?.name||'родственник')+' ('+(f.relation||'родственник')+')').join(', ');
 return 'Семья: '+(npc.familyRole||'член семьи')+' · близкие: '+names+'. Совместный дом: '+(npc.homeName||'не указан')+'. Доверие в семье: '+Math.round(npc.familyTrust??50)+'/100 · напряжение: '+Math.round(npc.familyResentment||0)+'/100 · настроение: '+(npc.familyMood||'спокойные отношения')+' · встреч с Кириллом: '+(npc.playerFamilyMeetings||0)+' · прогулок: '+(npc.playerFamilyWalks||0)+' · помощь: '+(npc.playerFamilyHelp||0)+' · отношение к Кириллу: '+Math.round(npc.playerTrust||0)+'/100 · обида: '+Math.round(npc.playerResentment||0)+'/100 · встреч: '+(npc.playerMeetings||0)+' · завершено: '+(npc.completedMeetings||0)+' · сорвано: '+(npc.failedMeetings||0)+' · встреча: '+(npc.activeMeeting?'ожидает Кирилла':(npc.lastMeetingResult||'нет'))+'. Последнее действие: '+(npc.playerFamilyLastAction||'нет')+'. Последнее семейное событие: '+(npc.lastFamilyEvent||'обычный день')+'.';
}


function relationshipStage(npc){
 const trust=Math.max(0,Math.min(100,npc.relationshipTrust??npc.playerTrust??0)),respect=Math.max(0,Math.min(100,npc.relationshipRespect??50)),romance=Math.max(0,Math.min(100,npc.romance||0));
 if((npc.relationshipConflict||0)>=70)return 'серьёзный конфликт';
 if(npc.partner)return 'пара';
 if(romance>=65&&trust>=55&&respect>=50)return 'взаимная любовь';
 if(romance>=40&&trust>=35)return 'романтическая симпатия';
 if(trust>=75&&respect>=60)return 'близкие друзья';
 if(trust>=45)return 'друзья';
 if(trust>=15)return 'приятели';
 if(trust>0)return 'знакомые';
 return 'незнакомы';
}
function relationshipSummary(npc){
 return 'Связь: '+relationshipStage(npc)+' · доверие '+Math.round(npc.relationshipTrust??npc.playerTrust??0)+'/100 · уважение '+Math.round(npc.relationshipRespect??50)+'/100 · симпатия '+Math.round(npc.romance||0)+'/100 · конфликты '+Math.round(npc.relationshipConflict||0)+'/100. Последнее событие: '+(npc.lastRelationshipEvent||'нет')+'.';
}
function relationshipEvent(npc,text,trust=0,respect=0,romance=0,conflict=0){
 npc.relationshipTrust=Math.max(0,Math.min(100,(npc.relationshipTrust??npc.playerTrust??0)+trust));
 npc.playerTrust=Math.max(0,Math.min(100,(npc.playerTrust||0)+trust));
 npc.relationshipRespect=Math.max(0,Math.min(100,(npc.relationshipRespect??50)+respect));
 npc.romance=Math.max(0,Math.min(100,(npc.romance||0)+romance));
 npc.relationshipConflict=Math.max(0,Math.min(100,(npc.relationshipConflict||0)+conflict));
 npc.relationshipStatus=relationshipStage(npc);npc.lastRelationshipEvent=text;npc.relationshipLastActionAt=Date.now();
 npc.relationshipMilestones=Array.isArray(npc.relationshipMilestones)?npc.relationshipMilestones:[];
 npc.relationshipMilestones.unshift({text,at:Date.now()});npc.relationshipMilestones=npc.relationshipMilestones.slice(0,12);
 npc.eventMemory=Array.isArray(npc.eventMemory)?npc.eventMemory:[];npc.eventMemory.unshift({text,at:Date.now()});npc.eventMemory=npc.eventMemory.slice(0,8);
}
function relationshipInviteResult(npc,kind){
 const trust=npc.relationshipTrust??npc.playerTrust??0,conflict=npc.relationshipConflict||0;
 if(kind==='свидание'&&npc.age<18)return 'Для романтического свидания персонаж должен быть совершеннолетним.';
 if(trust<18)return 'Вы пока недостаточно знакомы. Сначала укрепите доверие.';
 if(conflict>=65)return 'Между вами слишком сильное напряжение. Сначала нужно помириться.';
 if(npc.activeMeeting)return 'У вас уже назначена встреча.';
 return '';
}
function playerRelationLine(npc){
 const trust=Math.max(0,Math.min(100,npc.playerTrust||0));
 const resentment=Math.max(0,Math.min(100,npc.playerResentment||0));
 let status='Незнакомец';
 if(resentment>=65)status='Сильно обижен';
 else if(resentment>=30)status='Отношения напряжённые';
 else if(trust>=75)status='Близкий друг';
 else if(trust>=45)status='Хороший друг';
 else if(trust>=15)status='Приятель';
 else if(trust>=5)status='Знакомый';
 return 'Отношение к Кириллу: '+status+' · доверие '+trust+'/100 · обида '+resentment+'/100';
}

function analyzePlayerMessage(message,npc){
 const t=message.toLowerCase();
 const groups={
  greeting:['привет','здравств','добрый день','доброе утро','вечер добрый','хай','ку'],
  gratitude:['спасибо','благодар','выручил','выручила'],
  apology:['прости','извини','виноват','виновата','не хотел обидеть'],
  support:['держись','поддерж','помогу','сочувств','понимаю тебя'],
  insult:['дурак','идиот','ненавиж','отстань','заткнись','бесполез','тупой','тупая','урод'],
  threat:['убью','сломаю','пожалеешь','угрож','бойся'],
  invitation:['пойдём','пойдем','встретимся','прогуляемся','кофе','кино'],
  work:['работ','професс','зарплат','начальник','смен'],
  family:['семь','родител','мам','пап','дет','брат','сестр','родствен'],
  football:['футбол','спартак','матч','спорт','стадион'],
  city:['москв','город','район','улиц','метро','автобус'],
  question:['?','почему','зачем','как ','когда','где ','что ']
 };
 const hits={};for(const [key,words] of Object.entries(groups))hits[key]=words.some(w=>t.includes(w));
 const positive=hits.gratitude||hits.apology||hits.support||hits.greeting;
 const negative=hits.insult||hits.threat;
 let tone=negative?'negative':positive?'positive':'neutral';
 let emotion='спокойствие';
 if(hits.threat)emotion='тревога';
 else if(hits.insult)emotion='обида';
 else if(hits.apology)emotion='облегчение';
 else if(hits.support)emotion='благодарность';
 else if(hits.gratitude)emotion='радость';
 else if(hits.invitation)emotion='интерес';
 else if(hits.greeting)emotion='доброжелательность';
 else if(hits.question)emotion='внимание';
 const trait=npc.traits||npc.personality||'обычный';
 if(negative&&/осторож|застен|серьёз|серьез/.test(trait))emotion='настороженность';
 if(positive&&/общитель|дружелюб|весёл|весел|энергич/.test(trait))emotion='радость';
 return {hits,tone,emotion,topic:Object.keys(hits).find(k=>hits[k])||'general'};
}
function updateNPCEmotion(npc,analysis,message){
 const now=Date.now();npc.emotion=analysis.emotion;npc.emotionUntil=now+90000;
 npc.emotionHistory=Array.isArray(npc.emotionHistory)?npc.emotionHistory:[];
 npc.emotionHistory.unshift({emotion:analysis.emotion,tone:analysis.tone,topic:analysis.topic,at:now});
 npc.emotionHistory=npc.emotionHistory.slice(0,8);
 npc.dialogueState=analysis.topic;npc.lastPlayerMessage=message.slice(0,120);
 if(analysis.tone==='positive'){
  npc.friend=Math.min(100,(npc.friend||0)+2);
  if(crowdPeople.includes(npc)){npc.playerTrust=Math.min(100,(npc.playerTrust||0)+3);npc.playerResentment=Math.max(0,(npc.playerResentment||0)-3);}
 }else if(analysis.tone==='negative'){
  npc.friend=Math.max(0,(npc.friend||0)-2);
  if(crowdPeople.includes(npc)){npc.playerTrust=Math.max(0,(npc.playerTrust||0)-4);npc.playerResentment=Math.min(100,(npc.playerResentment||0)+5);}
 }else if(analysis.hits.question){
  npc.friend=Math.min(100,(npc.friend||0)+.5);
 }
 npc.lastInteractionAt=now;
}
function emotionResponseSuffix(npc,analysis){
 const trait=npc.traits||npc.personality||'';
 if(analysis.tone==='negative')return /осторож|застен/.test(trait)?' Я не привык(ла), когда со мной так разговаривают.':' Мне неприятно это слышать.';
 if(analysis.hits.support)return ' Мне важно, что ты меня выслушал(а).';
 if(analysis.hits.gratitude)return ' Рад(а), что смог(ла) помочь.';
 if(analysis.hits.greeting)return ' Приятно тебя видеть.';
 if(analysis.hits.invitation)return ' Давай обсудим, когда и куда пойдём.';
 if(analysis.hits.question)return ' Постараюсь ответить честно.';
 return '';
}
function npcEmotionLine(npc){
 const active=(npc.emotionUntil||0)>Date.now();
 return 'Эмоция: '+(active?(npc.emotion||'спокойствие'):'спокойствие')+' · последнее настроение: '+(npc.emotion||'спокойствие')+'.';
}

function showDialog(npc){
 const old=document.querySelector('#dialog');if(old)old.remove();
 const panel=document.createElement('div');panel.id='dialog';panel.className='panel';
 const isCrowdResident=crowdPeople.includes(npc);
 const familyLink=isCrowdResident?npc.familyMembers.find(link=>crowdPeople[link.index]&&crowdPeople[link.index].householdId===npc.householdId):null;
 const familyRelative=familyLink?crowdPeople[familyLink.index]:null;
 panel.innerHTML=`<button class="close" id="dialogClose">×</button><h2>${npc.name}</h2><p>${npc.age} лет • ${npc.job} • ${npc.personality}</p><p class="npcSchedule">${npcScheduleLine(npc)}</p><p class="npcSocial">${npcSocialLine(npc)}</p><p class="npcFamily">${npcFamilyLine(npc)}</p><p class="npcRomance">${npcRomanceLine(npc)}</p><p class="npcConversation">${npcPersonalityLine(npc)}</p><p class="npcConversation">${npcFamilyDetailLine(npc)}</p><p class="npcConversation">${npcLifeLine(npc)}</p><p class="npcConversation">${npcRoutineLine(npc)}</p><p class="npcConversation">${npcConversationLine(npc)}</p><p class="npcConversation" id="npcEmotionStatus">${npcEmotionLine(npc)}</p><p class="npcConversation" id="playerRelationStatus">${isCrowdResident?playerRelationLine(npc):''}</p><p class="npcConversation" id="relationshipDeepStatus">${isCrowdResident?relationshipSummary(npc):''}</p><div id="dialogText">— Привет! Как дела?</div><textarea id="npcFreeMessage" maxlength="240" placeholder="Напиши жителю что-нибудь..."></textarea><button id="npcSendMessage">Отправить сообщение</button><div class="relation">Знакомство: <b id="friendValue">${npc.friend}</b>/100 · Симпатия: <b id="romanceValue">${npc.romance}</b>/100</div><button id="dialogHello">Поздороваться</button><button id="dialogAsk">Спросить о работе</button><button id="dialogCoffee">Пригласить на кофе (250 ₽)</button>${isCrowdResident?'<button id="dialogApologize">Извиниться и наладить отношения</button><button id="relationshipWalk">Пригласить на прогулку</button><button id="relationshipDate">Пригласить на свидание</button><button id="relationshipGift">Подарить подарок (300 ₽)</button><button id="relationshipTalk">Обсудить отношения</button>':''}<button id="dialogBye">Попрощаться</button>`;
 document.querySelector('#game').appendChild(panel);
 panel.querySelector('#npcSendMessage').onclick=()=>{
  const field=panel.querySelector('#npcFreeMessage');
  const message=(field.value||'').trim();
  if(!message){text.textContent='— Напиши сообщение, и я отвечу.';return;}
  const lower=message.toLowerCase();
  const isCrowd=crowdPeople.includes(npc);
  let reply='— Понятно. Расскажи об этом подробнее.';
  const has=(...words)=>words.some(w=>lower.includes(w));
  const relativeLink=isCrowd?npc.familyMembers.find(link=>crowdPeople[link.index]&&crowdPeople[link.index].householdId===npc.householdId):null;
  const relative=relativeLink?crowdPeople[relativeLink.index]:null;
  const familyTopic=has('семь','родител','мам','пап','дет','брат','сестр','родствен','домой');
  const positiveTopic=has('спасибо','помог','люблю','горж','прости','извин','поддерж');
  const negativeTopic=has('ненавиж','отстан','меша','обвин','злюсь','обид');
  if(familyTopic&&relative){
   const bond=relativeLink.bond??50;
   if(positiveTopic){
    relativeLink.bond=Math.min(100,bond+5);npc.familyTrust=Math.min(100,(npc.familyTrust??50)+4);
    npc.familyResentment=Math.max(0,(npc.familyResentment||0)-5);npc.familyMood='тепло и доверие';
    reply='— Семья для меня важна. Спасибо, что говоришь об этом. С '+relative.name+' мы постараемся ладить.';
   }else if(negativeTopic){
    relativeLink.bond=Math.max(0,bond-6);npc.familyTrust=Math.max(0,(npc.familyTrust??50)-4);
    npc.familyResentment=Math.min(100,(npc.familyResentment||0)+7);npc.familyMood='напряжение и обида';
    reply='— У нас с '+relative.name+' сейчас непростой период. Такие слова только сильнее задевают.';
   }else{
    reply='— В моей семье есть '+relative.name+' ('+(relativeLink.relation||'родственник')+'). Сейчас отношения: '+Math.round(bond)+'/100. '+(bond>=70?'Мы очень близки.':bond>=40?'В целом ладим, хотя бывают разногласия.':'Между нами накопились обиды.');
   }
   npc.familyTalkCount=(npc.familyTalkCount||0)+1;npc.familyLastTalk=message.slice(0,90);
   npc.lastFamilyEvent='Обсудил(а) семью с Кириллом';
   npc.eventMemory=Array.isArray(npc.eventMemory)?npc.eventMemory:[];
   npc.eventMemory.unshift({text:npc.lastFamilyEvent+': '+message.slice(0,70),at:Date.now()});
   if(npc.eventMemory.length>6)npc.eventMemory.length=6;
  }
  if(familyTopic&&relative){}\n  else if(has('привет','здравств','хай','ку'))reply='— Привет! Рад(а), что подошёл(ла). Как проходит твой день?';
  else if(has('как дела','как ты','что нового'))reply=npc.energy<30?'— Немного устал(а), хочу скорее домой.': '— Нормально, спасибо! Сейчас '+(npc.lifeActivity||npc.scheduleState||'занимаюсь своими делами')+'.';
  else if(has('работ','професс','зарплат'))reply='— Я работаю: '+npc.job+'. '+(npc.workName?'Обычно бываю в '+npc.workName+'.':'');
  else if(has('семь','родител','мам','пап','дет','брат','сестр'))reply=npc.familyMembers?.length?'— У меня есть близкие. '+npcFamilyLine(npc):'— Не хочу сейчас говорить о семье.';
  else if(has('футбол','спартак','матч','спорт'))reply='— Люблю поговорить о футболе! Ты за какую команду болеешь?';
  else if(has('москв','город','район','улиц'))reply='— Москва большая. Я часто бываю рядом с '+(npc.homeName||'своим районом')+'.';
  else if(has('устал','отдых','домой','сон'))reply='— Понимаю. Иногда после дел хочется просто отдохнуть.';
  else if(has('спасибо','благодар'))reply='— Не за что! Было приятно поговорить.';
  else if(has('пока','увидимся','до свид'))reply='— До встречи! Хорошего дня.';
  else if(npc.traits==='общительный'||npc.traits==='дружелюбный')reply='— Интересно! Я люблю общаться. А что ты сам об этом думаешь?';
  else if(npc.traits==='осторожный'||npc.traits==='застенчивый')reply='— Может быть. Мне нужно немного подумать.';
  else if(npc.traits==='весёлый'||npc.traits==='энергичный')reply='— Звучит здорово! Надо будет как-нибудь попробовать.';
  else if(npc.traits==='серьёзный')reply='— Понял(а). Давай обсудим это спокойно.';
  const analysis=analyzePlayerMessage(message,npc);
  updateNPCEmotion(npc,analysis,message);
  reply=reply.replace(/[.!?]$/,'')+'.'+emotionResponseSuffix(npc,analysis);
  if(relative&&familyTopic){
   relative.familyMood=npc.familyMood;
   relative.familyTrust=Math.max(0,Math.min(100,(relative.familyTrust??50)+(positiveTopic?2:negativeTopic?-2:0)));
   relative.familyResentment=Math.max(0,Math.min(100,(relative.familyResentment||0)+(negativeTopic?2:positiveTopic?-2:0)));
   relative.familyLastTalk='В семье обсуждали разговор с Кириллом';
  }
  if(isCrowd){
   if(positiveTopic)relationshipEvent(npc,'Тёплый разговор с Кириллом',2,2,has('люблю','нравишься')?2:0,0);
   if(negativeTopic)relationshipEvent(npc,'Неприятный разговор с Кириллом',-5,-7,-3,12);
   if(analysis.hits.apology)relationshipEvent(npc,'Кирилл извинился в разговоре',3,5,0,-10);
   if(positiveTopic)npc.playerLastInteraction='Кирилл поддержал в разговоре';
   if(negativeTopic)npc.playerLastInteraction='Кирилл сказал обидные слова';
  }
  npc.friend=Math.min(100,(npc.friend||0)+(message.length>8?1.5:.5));
  npc.talkCount=(npc.talkCount||0)+1;npc.lastTalkText=message.slice(0,90);
  npc.lastTalkAt=performance.now();npc.conversationMood='в беседе';
  npc.eventMemory=Array.isArray(npc.eventMemory)?npc.eventMemory:[];
  npc.eventMemory.unshift({text:'Разговор с Кириллом: '+message.slice(0,90),at:Date.now()});
  if(npc.eventMemory.length>6)npc.eventMemory.length=6;
  text.textContent='Ты: '+message+'\n'+npc.name+': '+reply.replace(/^— /,'');
  speakNPC(reply.replace(/^— /,''));
  field.value='';refresh();save();
 };

 if(isCrowdResident&&npc.pendingInvite){
  const inviteBox=document.createElement('div');inviteBox.className='familyActions';
  inviteBox.innerHTML='<h3>Приглашение от жителя</h3><p>'+npc.name+' приглашает тебя: '+npc.pendingInvite+'.</p><button id="acceptResidentInvite">Принять приглашение</button><button id="declineResidentInvite">Отказаться</button>';
  panel.appendChild(inviteBox);
 }
 if(familyRelative){
  const actions=document.createElement('div');actions.className='familyActions';
  actions.innerHTML='<h3>Семейные действия</h3><button id="familyMeet">Познакомиться с родственником</button><button id="familyWalk">Пригласить родственника на прогулку</button><button id="familyHelp">Помочь семье (100 ₽)</button><button id="familyApology">Помириться с родственником</button>';
  panel.appendChild(actions);
 }
 const text=panel.querySelector('#dialogText');
 const refresh=()=>{panel.querySelector('#friendValue').textContent=npc.friend;panel.querySelector('#romanceValue').textContent=npc.romance;const emotionEl=panel.querySelector('#npcEmotionStatus');if(emotionEl)emotionEl.textContent=npcEmotionLine(npc);const status=panel.querySelector('#playerRelationStatus');if(status&&isCrowdResident)status.textContent=playerRelationLine(npc);const deep=panel.querySelector('#relationshipDeepStatus');if(deep&&isCrowdResident)deep.textContent=relationshipSummary(npc);};
 if(isCrowdResident&&npc.pendingInvite){
  panel.querySelector('#acceptResidentInvite').onclick=()=>{
   const invite=npc.pendingInvite;npc.pendingInvite='';
   npc.playerTrust=Math.min(100,(npc.playerTrust||0)+8);npc.playerResentment=Math.max(0,(npc.playerResentment||0)-2);
   npc.friend=Math.min(100,(npc.friend||0)+3);npc.activeMeeting=true;npc.meetingType=invite;npc.meetingStartedAt=performance.now();
   npc.playerLastInteraction='Кирилл принял приглашение: '+invite;
   npc.lastLifeEvent='Встретился с Кириллом: '+invite;
   npc.eventMemory=Array.isArray(npc.eventMemory)?npc.eventMemory:[];
   npc.eventMemory.unshift({text:npc.lastLifeEvent,at:Date.now()});if(npc.eventMemory.length>6)npc.eventMemory.length=6;
   text.textContent='— Отлично! Я уже здесь. Подойди ко мне, и начнём встречу.';
   const inviteActivity=invite==='прогулку'?'гуляет с Кириллом':invite==='кофе'?'пьёт кофе с Кириллом':'встречается с Кириллом';
   npc.lifeActivity=inviteActivity;npc.lastDestination='Встреча с Кириллом';
   save();refresh();
  };
  panel.querySelector('#declineResidentInvite').onclick=()=>{
   const invite=npc.pendingInvite;npc.pendingInvite='';
   npc.playerResentment=Math.min(100,(npc.playerResentment||0)+3);npc.failedMeetings=(npc.failedMeetings||0)+1;npc.lastMeetingResult='Кирилл отказался от приглашения';
   npc.playerLastInteraction='Кирилл отказался от приглашения: '+invite;
   text.textContent='— Жаль, но ничего страшного. Может быть, в другой раз.';
   save();
  };
 }
 if(familyRelative&&familyLink){
  const familyStatus=()=>{npc.familyMood=npc.familyMood||'спокойные отношения';npc.familyLastTalk='Кирилл взаимодействовал с '+familyRelative.name;save();};
  panel.querySelector('#familyMeet').onclick=()=>{
   npc.playerFamilyMeetings=(npc.playerFamilyMeetings||0)+1;familyRelative.playerFamilyMeetings=(familyRelative.playerFamilyMeetings||0)+1;
   npc.friend=Math.min(100,(npc.friend||0)+3);familyRelative.friend=Math.min(100,(familyRelative.friend||0)+2);
   npc.familyTrust=Math.min(100,(npc.familyTrust??50)+2);familyLink.bond=Math.min(100,(familyLink.bond??50)+2);
   npc.playerFamilyLastAction='Познакомил Кирилла с '+familyRelative.name;familyRelative.playerFamilyLastAction='Познакомился с Кириллом через родственника';
   text.textContent='— Это '+familyRelative.name+', мой родственник. Рад(а), что вы познакомились.';
   familyStatus();refresh();
  };
  panel.querySelector('#familyWalk').onclick=()=>{
   npc.playerFamilyWalks=(npc.playerFamilyWalks||0)+1;familyRelative.playerFamilyWalks=(familyRelative.playerFamilyWalks||0)+1;
   npc.friend=Math.min(100,(npc.friend||0)+4);familyRelative.friend=Math.min(100,(familyRelative.friend||0)+3);
   familyLink.bond=Math.min(100,(familyLink.bond??50)+3);
   const meetX=(npc.leisureX+familyRelative.leisureX)/2,meetZ=(npc.leisureZ+familyRelative.leisureZ)/2;
   npc.tx=meetX-1;npc.tz=meetZ;familyRelative.tx=meetX+1;familyRelative.tz=meetZ;
   npc.lifeActivity=familyRelative.lifeActivity='гуляет с родственником после приглашения Кирилла';
   npc.lastDestination=familyRelative.lastDestination='Совместная прогулка с семьёй';
   npc.playerFamilyLastAction='Пригласил на прогулку с '+familyRelative.name;familyRelative.playerFamilyLastAction='Сходил на прогулку с родственником';
   text.textContent='— Хорошая идея! Мы прогуляемся вместе.';
   familyStatus();refresh();
  };
  panel.querySelector('#familyHelp').onclick=()=>{
   if(playerState.money<100){text.textContent='— Сейчас у тебя не хватает 100 ₽, чтобы помочь.';return;}
   playerState.money-=100;npc.playerFamilyHelp=(npc.playerFamilyHelp||0)+1;familyRelative.playerFamilyHelp=(familyRelative.playerFamilyHelp||0)+1;
   npc.familyTrust=Math.min(100,(npc.familyTrust??50)+5);npc.familyResentment=Math.max(0,(npc.familyResentment||0)-3);
   familyLink.bond=Math.min(100,(familyLink.bond??50)+4);
   npc.friend=Math.min(100,(npc.friend||0)+3);familyRelative.friend=Math.min(100,(familyRelative.friend||0)+2);
   npc.playerFamilyLastAction='Кирилл помог семье на 100 ₽';familyRelative.playerFamilyLastAction='Семье помог Кирилл';
   text.textContent='— Спасибо за помощь. Мы это ценим.';
   familyStatus();refresh();updateHUD();
  };
  panel.querySelector('#familyApology').onclick=()=>{
   familyLink.bond=Math.min(100,(familyLink.bond??50)+8);npc.familyTrust=Math.min(100,(npc.familyTrust??50)+4);
   npc.familyResentment=Math.max(0,(npc.familyResentment||0)-8);npc.familyMood='примирение и доверие';
   npc.friend=Math.min(100,(npc.friend||0)+2);
   npc.playerFamilyLastAction='Кирилл помог помириться с '+familyRelative.name;
   familyRelative.playerFamilyLastAction='Кирилл помог восстановить отношения в семье';
   text.textContent='— Спасибо. Кажется, нам действительно стоит помириться.';
   familyStatus();refresh();
  };
 }
 panel.querySelector('#dialogClose').onclick=()=>panel.remove();
 panel.querySelector('#dialogBye').onclick=()=>panel.remove();
 panel.querySelector('#dialogHello').onclick=()=>{npc.friend=Math.min(100,npc.friend+5);text.textContent='— Рада/рад знакомству! Теперь мы немного лучше знакомы.';speakNPC('Рада знакомству!');refresh();save()};
 panel.querySelector('#dialogAsk').onclick=()=>{text.textContent='— Я работаю как '+npc.job+'. А ты чем занимаешься?';speakNPC('Я работаю как '+npc.job+'. А ты чем занимаешься?');npc.friend=Math.min(100,npc.friend+2);refresh();save()};
 if(isCrowdResident){
  panel.querySelector('#dialogApologize').onclick=()=>{
   if((npc.playerResentment||0)<=0){text.textContent='— Ты меня не обидел. Всё в порядке.';return;}
   npc.playerResentment=Math.max(0,(npc.playerResentment||0)-18);
   npc.playerTrust=Math.min(100,(npc.playerTrust||0)+7);
   npc.friend=Math.min(100,(npc.friend||0)+3);
   npc.playerLastInteraction='Кирилл извинился и попытался восстановить отношения';
   npc.lastLifeEvent=npc.playerLastInteraction;
   npc.eventMemory=Array.isArray(npc.eventMemory)?npc.eventMemory:[];
   npc.eventMemory.unshift({text:npc.playerLastInteraction,at:Date.now()});
   if(npc.eventMemory.length>6)npc.eventMemory.length=6;
   text.textContent='— Спасибо, что извинился. Мне стало легче. Давай попробуем общаться спокойнее.';
   refresh();save();
  };
 }

 if(isCrowdResident){
  panel.querySelector('#relationshipWalk').onclick=()=>{
   const blocked=relationshipInviteResult(npc,'прогулка');if(blocked){text.textContent='— '+blocked;return}
   npc.activeMeeting=true;npc.meetingType='прогулка';npc.meetingStartedAt=performance.now();npc.lifeActivity='идёт на прогулку с Кириллом';npc.lastDestination='Совместная прогулка';
   relationshipEvent(npc,'Согласился на совместную прогулку',4,3,1,0);
   text.textContent='— Давай! Предлагаю пройтись по парку. Подойди ко мне, и начнём прогулку.';refresh();save();
  };
  panel.querySelector('#relationshipDate').onclick=()=>{
   const blocked=relationshipInviteResult(npc,'свидание');if(blocked){text.textContent='— '+blocked;return}
   if(playerState.money<500){text.textContent='— На свидание нужно 500 ₽. Сейчас у тебя не хватает денег.';return}
   playerState.money-=500;updateHUD();npc.activeMeeting=true;npc.meetingType='свидание';npc.meetingStartedAt=performance.now();npc.lifeActivity='собирается на свидание с Кириллом';npc.lastDestination='Свидание';
   relationshipEvent(npc,'Принял приглашение на свидание',3,5,5,0);
   text.textContent='— С удовольствием. Давай встретимся в кафе, а потом прогуляемся.';refresh();save();
  };
  panel.querySelector('#relationshipGift').onclick=()=>{
   if(playerState.money<300){text.textContent='— У тебя не хватает 300 ₽.';return}
   if((npc.relationshipTrust??npc.playerTrust??0)<8){text.textContent='— Мы почти не знакомы. Мне неловко принимать подарок.';return}
   playerState.money-=300;updateHUD();npc.relationshipGifts=(npc.relationshipGifts||0)+1;
   relationshipEvent(npc,'Получил подарок от Кирилла',5,4,2,0);
   text.textContent='— Спасибо! Мне приятно, что ты обо мне подумал(а).';refresh();save();
  };
  panel.querySelector('#relationshipTalk').onclick=()=>{
   const trust=npc.relationshipTrust??npc.playerTrust??0,romance=npc.romance||0,conflict=npc.relationshipConflict||0;
   text.textContent=conflict>=45?'— Между нами осталось напряжение. Давай спокойно обсудим, что произошло.':romance>=35?'— Мне хорошо с тобой. Для меня важны честность, уважение и взаимность.':trust>=35?'— Я ценю наше общение. Дружба строится на доверии и поступках.':'— Давай узнавать друг друга постепенно.';
   npc.lastRelationshipEvent='Обсудил отношения с Кириллом';npc.relationshipMilestones=(npc.relationshipMilestones||[]).slice(0,11);npc.relationshipMilestones.unshift({text:npc.lastRelationshipEvent,at:Date.now()});refresh();save();
  };
 }
 panel.querySelector('#dialogCoffee').onclick=()=>{
  if(playerState.money<250){text.textContent='— Кажется, у тебя не хватает денег на кофе.';return}
  if(npc.friend<10){text.textContent='— Давай сначала познакомимся поближе.';return}if(crowdPeople.includes(npc)&&npc.age<18){text.textContent='— Я не рассматриваю романтические встречи.';return}
  if(crowdPeople.includes(npc)){
   if(npc.activeMeeting){text.textContent='— Мы уже договорились о встрече. Сначала закончим её.';return}
   playerState.money-=250;updateHUD();
   npc.activeMeeting=true;npc.meetingType='кофе';npc.meetingStartedAt=performance.now();relationshipEvent(npc,'Согласился на встречу за кофе',3,4,3,0);
   npc.lifeActivity='идёт на встречу за кофе с Кириллом';npc.lastDestination='Кафе — встреча с Кириллом';
   npc.playerLastInteraction='Кирилл пригласил на кофе';text.textContent='— С удовольствием! Подойди ко мне, и пойдём пить кофе.';
  }else{
   playerState.money-=250;updateHUD();
   if(Math.random()<.68){npc.friend=Math.min(100,npc.friend+15);npc.romance=Math.min(100,npc.romance+12);text.textContent='— С удовольствием! Вы приятно провели время в кафе.';if(npc.romance>=30&&!npc.partner){npc.partner=true;text.textContent+=' Между вами появилась взаимная симпатия — вы начали встречаться.'}}
   else{text.textContent='— Спасибо за приглашение, но сегодня не получится.';npc.friend=Math.min(100,npc.friend+3)}
  }
  refresh();save();
 };
}

const playerState={money:500,health:100,hunger:80,thirst:80,age:18};
let weaponEquipped=false,incidentCount=0;
const weaponMesh=new THREE.Group();
const gunBody=new THREE.Mesh(new THREE.BoxGeometry(.14,.16,.48),mat(0x30343a,.5));gunBody.position.set(.52,1.28,-.35);weaponMesh.add(gunBody);
const gunGrip=new THREE.Mesh(new THREE.BoxGeometry(.12,.24,.15),mat(0x202327));gunGrip.position.set(.52,1.1,-.23);weaponMesh.add(gunGrip);player.add(weaponMesh);weaponMesh.visible=false;

const inventory={water:0,food:0,apple:0,jacket:0,shoes:0,headphones:0,phone:0,boards:0,paint:0,coffee:0,bun:0,lunch:0,dinner:0};
const housing={current:'Общежитие',owned:false,rentPaid:true,storage:[],ownedHomes:[],rentedHome:null,rentUntilDay:0,activeProperty:'dorm',propertyStats:{}};
// Каталог недвижимости: у каждого объекта собственная точка входа, цена и планировка.
const propertyCatalog=[
 {id:'maryino',name:'Студия в Марьино',district:'Марьино',price:2400000,rent:9500,x:-78,z:42,kind:'studio',size:'32 м²',rooms:1},
 {id:'bibirevo',name:'Квартира в Бибирево',district:'Бибирево',price:4800000,rent:16500,x:82,z:-42,kind:'family',size:'58 м²',rooms:2},
 {id:'khamovniki',name:'Квартира в Хамовниках',district:'Хамовники',price:8500000,rent:28000,x:92,z:76,kind:'premium',size:'86 м²',rooms:3}
];
const propertyMarkers=[];
for(const p of propertyCatalog){const g=new THREE.Group();const c=mat(p.kind==='premium'?0xb8a78d:p.kind==='family'?0xa99c88:0x9b8b7b);const b=new THREE.Mesh(new THREE.BoxGeometry(9,p.kind==='premium'?13:10,8),c);b.position.y=p.kind==='premium'?6.5:5;g.add(b);const roof=new THREE.Mesh(new THREE.BoxGeometry(9.5,.35,8.5),mat(0x394b59));roof.position.y=p.kind==='premium'?13:10;g.add(roof);const door=new THREE.Mesh(new THREE.BoxGeometry(1.5,2.7,.18),mat(0x354858));door.position.set(0,1.35,4.08);g.add(door);g.position.set(p.x,0,p.z);scene.add(g);propertyMarkers.push({data:p,group:g,position:new THREE.Vector3(p.x,0,p.z)});}
const propertyInterior=new THREE.Group();scene.add(propertyInterior);propertyInterior.visible=false;let activeProperty=null;
function propertyBox(w,h,d,color,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;propertyInterior.add(o);return o}
function buildPropertyInterior(p){while(propertyInterior.children.length){const o=propertyInterior.children.pop();o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose()}propertyBox(16,.25,13,0x776b5e,0,-.15,0);propertyBox(16,3.8,.25,0xe0d8ca,0,1.8,-6.5);propertyBox(.25,3.8,13,0xe0d8ca,-8,1.8,0);propertyBox(.25,3.8,13,0xe0d8ca,8,1.8,0);propertyBox(16,3.8,.25,0xe0d8ca,0,1.8,6.5);propertyBox(2.8,.55,1.8,p.kind==='premium'?0x394b62:0x536779,-4,.3,-2);propertyBox(3,.12,2,0xd8d0c3,-4,.65,-2);propertyBox(1.8,1.1,.8,0x76553b,3,.55,-4);propertyBox(2,.12,1,0x302a25,3,1.15,-4);propertyBox(1.3,1.8,.12,0x2d3942,6,.9,-1);if(p.kind!=='studio'){propertyBox(3,.12,1.4,0x76553b,3,.8,2);propertyBox(1.4,.8,1.2,0x8c8173,-5,.4,3)}if(p.kind==='premium'){propertyBox(2.2,1.1,.12,0x3e6474,-2,1.2,-6.25);propertyBox(1.5,1.5,.12,0x9b7745,5,1,-6.25)}}
function enterProperty(p){activeProperty=p;buildPropertyInterior(p);propertyInterior.visible=true;player.position.set(0,0,4.5);toast('Ты вошёл: '+p.name+'. Нажми «ДЕЙСТВИЕ» у выхода, чтобы вернуться.');}

const socialFeed=[{id:1,author:'Мария',text:'Сегодня гуляла по Парку Горького. Какая красивая Москва! 📸',likes:12,liked:false,comments:['Аня: тоже люблю это место!']},{id:2,author:'Алексей',text:'Кто знает хорошую кофейню рядом с центром?',likes:5,liked:false,comments:[]}];
let nextPostId=3;
const shopCatalog={
 'Продуктовый':[{name:'Вода',price:60,key:'water'},{name:'Сэндвич',price:150,key:'food'},{name:'Яблоко',price:90,key:'apple'}],
 'Одежда':[{name:'Куртка',price:1800,key:'jacket'},{name:'Кроссовки',price:2400,key:'shoes'}],
 'Электроника':[{name:'Наушники',price:3200,key:'headphones'},{name:'Смартфон',price:18000,key:'phone'}],
 'Стройматериалы':[{name:'Доски',price:450,key:'boards'},{name:'Краска',price:650,key:'paint'}],
 'Кафе':[{name:'Кофе',price:180,key:'coffee'},{name:'Булочка',price:120,key:'bun'}],
 'Ресторан':[{name:'Бизнес-ланч',price:650,key:'lunch'},{name:'Ужин',price:1100,key:'dinner'}]
};
const storeMarkers=[];
function createStore(name,type,x,z,color){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(8,5,7),mat(color));body.position.y=2.5;g.add(body);const sign=new THREE.Mesh(new THREE.BoxGeometry(5,.8,.18),mat(0xb33c35));sign.position.set(0,4.2,3.58);g.add(sign);const door=new THREE.Mesh(new THREE.BoxGeometry(1.3,2.5,.15),mat(0x263e50));door.position.set(0,1.25,3.62);g.add(door);g.position.set(x,0,z);scene.add(g);storeMarkers.push({name,type,group:g,door,position:new THREE.Vector3(x,0,z)});}
createStore('Универсам «У дома»','Продуктовый',22,28,0x8c7660);createStore('Московский стиль','Одежда',-38,-22,0x726b72);createStore('ТехноМаркет','Электроника',48,-35,0x596d7b);createStore('Стройдвор','Стройматериалы',-55,38,0x7d7058);createStore('Кофейня «Тёплый угол»','Кафе',-12,52,0x8a6547);createStore('Ресторан «Москва»','Ресторан',62,22,0x80584d);
// Общий интерьер магазина: игрок физически входит внутрь, подходит к кассе и выходит через дверь.
const shopInterior=new THREE.Group();scene.add(shopInterior);shopInterior.visible=false;
function shopBox(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;shopInterior.add(o);return o}
shopBox(15,.25,13,mat(0x77736a),0,-.15,0);shopBox(15,4,.25,mat(0xd0c7b7),0,1.9,-6.5);shopBox(.25,4,13,mat(0xd0c7b7),-7.5,1.9,0);shopBox(.25,4,13,mat(0xd0c7b7),7.5,1.9,0);shopBox(15,4,.25,mat(0xd0c7b7),0,1.9,6.5);
for(let x of [-5,0,5]){shopBox(1.5,2.1,.8,mat(0x536779),x,1.05,-3.7);shopBox(1.5,.12,.9,mat(0xb9a27a),x,2.15,-3.7)}
shopBox(4,.95,1.1,mat(0x574331),0,.48,-5.1);shopBox(4,.12,1.1,mat(0xbba77e),0,1,-5.1);
let atShop=false,currentShop=null;
// Станция метро с платформой, поездом и выбором направления.
const metroInterior=new THREE.Group();scene.add(metroInterior);metroInterior.visible=false;
function metroBox(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;metroInterior.add(o);return o}
metroBox(24,.3,18,mat(0x555e65),0,-.18,0);metroBox(24,4,.3,mat(0xc5c6c2),0,2,-9);metroBox(.3,4,18,mat(0xc5c6c2),-12,2,0);metroBox(.3,4,18,mat(0xc5c6c2),12,2,0);metroBox(24,4,.3,mat(0xc5c6c2),0,2,9);
metroBox(22,.3,2.2,mat(0x8e8d86),0,.1,-2.8);metroBox(22,.15,.25,mat(0xe4b85c),0,.32,-1.7);
const metroTrain=new THREE.Group();metroInterior.add(metroTrain);const trainBody=new THREE.Mesh(new THREE.BoxGeometry(12,2.7,3.2),mat(0x8b3435));trainBody.position.set(0,1.45,4.7);metroTrain.add(trainBody);const trainWindow=new THREE.Mesh(new THREE.BoxGeometry(10,.9,.08),mat(0x8bb1c2,.3));trainWindow.position.set(0,1.8,3.05);metroTrain.add(trainWindow);
let atMetro=false;
// Городская автобусная сеть: остановки, два маршрута и автобусы с остановкой для посадки.
const busStops=[];
for(const [name,x,z] of [['Центральная',-52,-7],['Площадь',0,-7],['Набережная',52,-7]]){const g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,2.5,7),mat(0x333b40));pole.position.y=1.25;g.add(pole);const sign=new THREE.Mesh(new THREE.BoxGeometry(1.1,.8,.12),mat(0x2d6680));sign.position.set(0,2.35,0);g.add(sign);const bench=new THREE.Mesh(new THREE.BoxGeometry(1.8,.18,.45),mat(0x72583e));bench.position.set(1.1,.55,0);g.add(bench);g.position.set(x,0,z);scene.add(g);busStops.push({name,position:new THREE.Vector3(x,0,z),group:g})}
const buses=[];
for(let i=0;i<2;i++){
 const g=new THREE.Group(),paint=mat(i?0x3e7180:0xc2a64e),glassMat=mat(0x8db6c6,.25);
 const body=new THREE.Mesh(new THREE.BoxGeometry(3,2.5,6),paint);body.position.y=1.35;g.add(body);
 const front=new THREE.Mesh(new THREE.BoxGeometry(2.72,.86,.08),glassMat);front.position.set(0,1.85,3.04);g.add(front);
 const sideWindows=new THREE.Mesh(new THREE.BoxGeometry(2.9,.82,4.7),glassMat);sideWindows.position.set(0,1.86,0);g.add(sideWindows);
 const door=new THREE.Group();door.position.set(1.52,1.2,-1.7);const doorPanel=new THREE.Mesh(new THREE.BoxGeometry(.07,1.9,1.05),mat(0x273b45));door.add(doorPanel);g.add(door);
 for(const x of [-1.05,1.05])for(const z of [-2,2]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.22,12),mat(0x202326));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.48,z);g.add(wheel)}
 g.position.set(i?52:-52,0,-3);g.rotation.y=i?Math.PI:0;scene.add(g);
 g.userData={route:i?'2':'1',direction:i?-1:1,speed:i?7:6,dwell:1.5,nextStop:i?1:0,door,paint};buses.push(g)
}
let busRide=null;
function refreshBusHUD(){let el=document.querySelector('#busHud');if(!el){el=document.createElement('div');el.id='busHud';el.className='busHud hidden';el.innerHTML='<div><small>АВТОБУС · МАРШРУТ <b id="busRoute">1</b></small><strong id="busDestination">Поездка</strong></div><button id="leaveBus">Выйти</button>';document.querySelector('#game').appendChild(el);el.querySelector('#leaveBus').onclick=()=>leaveBus()}el.classList.toggle('hidden',!busRide);if(busRide){el.querySelector('#busRoute').textContent=busRide.bus.userData.route;el.querySelector('#busDestination').textContent='Остановка: '+(busRide.currentStop||busStops[busRide.bus.userData.nextStop].name)}}
function leaveBus(){if(!busRide)return;const b=busRide.bus;if(b.userData.dwell<=0){toast('Выход разрешён только на остановке');return}player.position.set(b.position.x,0,b.position.z+5);player.visible=true;busRide=null;refreshBusHUD();toast('Ты вышел из автобуса');save()}

const education={program:null,semester:0,degree:null,attendance:0,lastGrade:0,scholarship:false,dormitory:false,studyDay:0,lessonsToday:0,lessonLog:[],subjectGrades:{},semesterQuality:0,missedLessons:0};
let currentCareer='Без работы';
const employment={level:1,xp:0,shiftsToday:0,lastShiftDay:0,contractDays:0,daysWorked:0,totalShifts:0,totalSalary:0,performance:70,discipline:100,bonus:0,history:[],employer:'',hiredDay:0,weeklyPay:0,careerTitle:'Стажёр'};
const jobSchedule={start:9,end:17,shiftHours:8,restHours:16};
function employmentRank(xp){return xp>=1200?'Ведущий специалист':xp>=650?'Старший специалист':xp>=300?'Специалист':xp>=100?'Опытный сотрудник':'Стажёр';}
function recordEmploymentEvent(message,amount=0){employment.history.unshift({day:gameDay,text:message,amount});employment.history=employment.history.slice(0,20);}
function employmentSummary(){return 'Должность: '+employment.careerTitle+' · опыт: '+employment.xp+' · смен: '+employment.totalShifts+' · стаж: '+employment.daysWorked+' дней · эффективность: '+employment.performance+'% · дисциплина: '+employment.discipline+'%';}


const workDutyCatalog={
 'Курьер':['Получить заказ у диспетчера','Проверить адрес и комплектность','Доставить заказ клиенту','Подтвердить вручение и закрыть маршрут'],
 'Бариста':['Подготовить рабочее место','Принять заказ гостя','Приготовить напиток по заказу','Убрать стойку и закрыть кассу'],
 'Продавец':['Открыть торговый зал','Проверить ценники и выкладку','Обслужить покупателей на кассе','Пересчитать остатки товара'],
 'Официант':['Подготовить столики','Принять заказ посетителей','Передать заказ на кухню и подать блюда','Убрать стол и закрыть счёт'],
 'Повар':['Проверить продукты и кухню','Подготовить ингредиенты','Приготовить блюда по заказам','Убрать рабочую поверхность'],
 'Дворник':['Получить инвентарь','Убрать тротуар и площадку','Собрать и вывезти мусор','Проверить чистоту участка'],
 'Таксист':['Пройти осмотр автомобиля','Принять заказ пассажира','Доставить пассажира по маршруту','Завершить поездку и сдать выручку'],
 'Охранник':['Принять пост и проверить оборудование','Провести обход территории','Проверить пропуска и журнал','Сдать пост следующей смене'],
 'Программист':['Разобрать задачу в трекере','Реализовать функциональность','Проверить код и исправить ошибки','Подготовить сборку и отчёт'],
 'Системный администратор':['Проверить состояние серверов','Обработать заявку сотрудника','Устранить техническую неисправность','Обновить журнал и резервную копию'],
 'Врач':['Проверить кабинет и карту пациента','Провести первичный осмотр','Зафиксировать диагноз и назначения','Оформить медицинскую документацию'],
 'Фельдшер':['Проверить укладку и оборудование','Оценить состояние пациента','Оказать первую помощь','Заполнить карту вызова'],
 'Юрист':['Изучить материалы дела','Проверить нормы и документы','Подготовить правовое заключение','Согласовать и оформить документы'],
 'Адвокат':['Изучить позицию доверителя','Подготовить доказательства','Составить процессуальные документы','Провести консультацию и отчёт'],
 'Инженер':['Проверить техническое задание','Рассчитать параметры проекта','Проверить безопасность решения','Подготовить технический отчёт'],
 'Проектировщик':['Изучить исходные данные','Подготовить чертёж','Проверить размеры и спецификацию','Передать проект на согласование'],
 'Экономист':['Собрать финансовые данные','Проверить расходы и доходы','Подготовить расчёт и прогноз','Составить отчёт руководителю'],
 'Бухгалтер':['Проверить первичные документы','Внести операции в учёт','Сверить суммы и платежи','Подготовить отчётность'],
 'Учитель':['Подготовить план урока','Провести занятие','Проверить работы учеников','Заполнить журнал и план следующего урока'],
 'Преподаватель':['Подготовить материалы лекции','Провести лекцию или семинар','Проверить задания студентов','Внести результаты и консультации']
};
function renderActiveWorkShift(el){
 const target=el.querySelector('#activeWorkShift')||el;const sh=employment.activeShift;if(!sh){target.innerHTML='';return}
 const tasks=sh.tasks.map((t,i)=>'<div class="workTask '+(t.done?'done':'')+'"><div><b>Задание '+(i+1)+'</b><p>'+t.name+'</p><small>'+(t.done?'Выполнено · качество '+t.quality+'%':'Продолжительность: 2 игровых часа')+'</small></div><button data-worktask="'+i+'" '+(t.done?'disabled':'')+'>'+(t.done?'ГОТОВО':'ВЫПОЛНИТЬ')+'</button></div>').join('');
 target.innerHTML='<section class="workShiftPanel"><div class="workShiftTop"><div><small>РАБОЧАЯ СМЕНА · '+sh.employer+'</small><h3>'+sh.job+'</h3></div><b>'+sh.tasks.filter(t=>t.done).length+'/4</b></div><p>Рабочий день: 8 часов · Выполнено: '+sh.hoursDone+'/8 часов</p><div class="workProgress"><i style="width:'+(sh.hoursDone/8*100)+'%"></i></div><h3>Обязанности смены</h3>'+tasks+'<p class="workHint">За каждое задание расходуются 2 игровых часа. Результат зависит от эффективности и дисциплины.</p>'+(sh.hoursDone>=8?'<button id="finishWorkShift" class="primaryMenuButton">ЗАВЕРШИТЬ СМЕНУ И ПОЛУЧИТЬ ЗАРПЛАТУ</button>':'<p>Выполни все четыре задания, чтобы закрыть смену.</p>')+'</section>';
 target.querySelectorAll('[data-worktask]').forEach(b=>b.onclick=()=>completeWorkDuty(Number(b.dataset.worktask),el));
 const finish=target.querySelector('#finishWorkShift');if(finish)finish.onclick=()=>finishEmploymentShift(el);
}
function startEmploymentShift(el){
 if(currentCareer==='Без работы'){toast('Сначала подпиши трудовой договор');return}
 if(employment.lastShiftDay===gameDay&&employment.shiftsToday>=1){toast('Сегодня смена уже отработана');return}
 if(playerState.health<25){toast('Состояние здоровья не позволяет выйти на смену');return}
 if(employment.activeShift){toast('Сначала заверши текущую смену');renderActiveWorkShift(el);return}
 const duties=workDutyCatalog[currentCareer]||['Подготовить рабочее место','Выполнить основное задание','Проверить результат работы','Сдать отчёт руководителю'];
 employment.activeShift={job:currentCareer,employer:employment.employer,tasks:duties.map(name=>({name,done:false,quality:0})),hoursDone:0,startedDay:gameDay,startedAt:clockMinutes};
 recordEmploymentEvent('Начата смена: '+currentCareer);renderActiveWorkShift(el);toast('Смена началась. Выполняй обязанности по порядку.');save();
}
function completeWorkDuty(index,el){
 const sh=employment.activeShift;if(!sh||!sh.tasks[index]||sh.tasks[index].done)return;
 const t=sh.tasks[index];const quality=Math.max(45,Math.min(100,Math.round(employment.performance*.55+employment.discipline*.25+Math.min(20,employment.level*4))));
 t.done=true;t.quality=quality;sh.hoursDone+=2;clockMinutes=(clockMinutes+120)%1440;
 playerState.hunger=Math.max(0,playerState.hunger-3);playerState.thirst=Math.max(0,playerState.thirst-4);playerState.health=Math.max(1,playerState.health-.4);
 employment.performance=Math.max(0,Math.min(100,employment.performance+(quality>=80?1:-2)));
 if(quality<60)employment.discipline=Math.max(0,employment.discipline-2);
 toast('Задание выполнено. Качество: '+quality+'%');updateHUD();renderActiveWorkShift(el);save();
}
function finishEmploymentShift(el){
 const sh=employment.activeShift;if(!sh||sh.hoursDone<8||sh.tasks.some(t=>!t.done)){toast('Нужно выполнить все обязанности');return}
 const c=careerData[sh.job],avg=Math.round(sh.tasks.reduce((a,t)=>a+t.quality,0)/4),rankBonus=1+Math.min(.5,employment.level*.05),performanceFactor=.65+avg/250,bonus=employment.bonus||0,pay=Math.round(c.salary*rankBonus*performanceFactor)+bonus;
 playerState.money+=pay;gameProgress.totalEarned+=pay;employment.lastShiftDay=gameDay;employment.shiftsToday=1;employment.totalShifts++;employment.xp+=Math.round(25+avg*.25);employment.daysWorked++;employment.performance=Math.min(100,employment.performance+(avg>=80?2:0));employment.discipline=Math.min(100,employment.discipline+1);employment.level=employment.xp>=1200?5:employment.xp>=650?4:employment.xp>=300?3:employment.xp>=100?2:1;employment.careerTitle=employmentRank(employment.xp);employment.weeklyPay+=pay;recordEmploymentEvent('Смена закрыта: '+sh.job+' · качество '+avg+'%',pay);employment.activeShift=null;
 gameDay++;employment.shiftsToday=0;employment.lastShiftDay=gameDay-1;updateHUD();updateObjectives();const result=el.querySelector('#activeWorkShift')||el;result.innerHTML='<h3>Смена завершена</h3><p>Среднее качество работы: '+avg+'%</p><p>Начислено: <b>+'+pay.toLocaleString('ru-RU')+' ₽</b></p><p>Опыт: +'+Math.round(25+avg*.25)+'</p><p>Следующая смена доступна после отдыха.</p>';toast('Смена завершена: +'+pay.toLocaleString('ru-RU')+' ₽');save();
}

const gameProgress={visitedUniversity:false,firstJob:false,totalEarned:0};
function updateObjectives(){const el=document.querySelector('#objectives');if(!el)return;const goals=[['Посетить университет',gameProgress.visitedUniversity],['Устроиться на первую работу',gameProgress.firstJob],['Заработать 5 000 ₽',gameProgress.totalEarned>=5000]];el.innerHTML='<b>Цели на старте</b>'+goals.map(g=>'<div>'+(g[1]?'✓':'○')+' '+g[0]+'</div>').join('');}
const studyPrograms={
 'Информационные технологии':{degree:'Диплом IT-специалиста',jobs:['Программист','Системный администратор'],fee:12000},
 'Медицина':{degree:'Диплом врача',jobs:['Врач','Фельдшер'],fee:15000},
 'Юриспруденция':{degree:'Диплом юриста',jobs:['Юрист','Адвокат'],fee:13000},
 'Инженерия':{degree:'Диплом инженера',jobs:['Инженер','Проектировщик'],fee:12000},
 'Экономика':{degree:'Диплом экономиста',jobs:['Экономист','Бухгалтер'],fee:11000},
 'Педагогика':{degree:'Диплом педагога',jobs:['Учитель','Преподаватель'],fee:10000}
};
const careerData={
 'Курьер':{salary:3200,degree:null,employer:'Городская доставка',hours:8,skill:'логистика'},'Бариста':{salary:2800,degree:null,employer:'Кофейня',hours:8,skill:'сервис'},'Продавец':{salary:3000,degree:null,employer:'Магазин',hours:8,skill:'торговля'},'Официант':{salary:2900,degree:null,employer:'Ресторан',hours:8,skill:'сервис'},'Повар':{salary:3800,degree:null,employer:'Ресторан',hours:8,skill:'кулинария'},'Дворник':{salary:2600,degree:null,employer:'Городское хозяйство',hours:8,skill:'городские службы'},'Таксист':{salary:3600,degree:null,employer:'Таксопарк',hours:8,skill:'вождение'},'Охранник':{salary:3100,degree:null,employer:'Охранное предприятие',hours:8,skill:'безопасность'},
 'Программист':{salary:8500,degree:'Информационные технологии',employer:'IT-компания',hours:8,skill:'разработка'},'Системный администратор':{salary:6500,degree:'Информационные технологии',employer:'IT-компания',hours:8,skill:'администрирование'},
 'Врач':{salary:9000,degree:'Медицина',employer:'Городская больница',hours:8,skill:'медицина'},'Фельдшер':{salary:6000,degree:'Медицина',employer:'Скорая помощь',hours:8,skill:'медицина'},'Юрист':{salary:8000,degree:'Юриспруденция',employer:'Юридическая фирма',hours:8,skill:'право'},'Адвокат':{salary:11000,degree:'Юриспруденция',employer:'Адвокатское бюро',hours:8,skill:'право'},
 'Инженер':{salary:7500,degree:'Инженерия',employer:'Инженерный центр',hours:8,skill:'инженерия'},'Проектировщик':{salary:7000,degree:'Инженерия',employer:'Проектное бюро',hours:8,skill:'проектирование'},'Экономист':{salary:7000,degree:'Экономика',employer:'Финансовая компания',hours:8,skill:'экономика'},'Бухгалтер':{salary:6000,degree:'Экономика',employer:'Бухгалтерия',hours:8,skill:'учёт'},'Учитель':{salary:5500,degree:'Педагогика',employer:'Школа',hours:8,skill:'преподавание'},'Преподаватель':{salary:7000,degree:'Педагогика',employer:'Университет',hours:8,skill:'преподавание'}
};
let active=false, running=false, moveX=0,moveY=0,camYaw=0,camPitch=.22,clockMinutes=480,gameDay=1,last=performance.now(),walkT=0;

// Звуковая система: оригинальные процедурные эффекты и музыка через Web Audio API.
const audioDefaults={master:0.72,music:0.28,city:0.42,effects:0.62,voice:0.75};
let audioPrefs={...audioDefaults};try{audioPrefs={...audioDefaults,...JSON.parse(localStorage.getItem('moscowlife_audio')||'{}')}}catch(e){}
let audioCtx=null,audioMaster=null,musicBus=null,cityBus=null,effectsBus=null,voiceBus=null,audioReady=false,audioMuted=false;
let ambientNodes=[],musicTimer=null,musicStep=0,lastFootstep=0,lastCarSound=0,cityTimer=null;
function saveAudioPrefs(){try{localStorage.setItem('moscowlife_audio',JSON.stringify(audioPrefs))}catch(e){}}
function initAudio(){
 if(audioReady)return;
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC){toast('Этот браузер не поддерживает звук Web Audio');return}
 audioCtx=new AC();audioMaster=audioCtx.createGain();musicBus=audioCtx.createGain();cityBus=audioCtx.createGain();effectsBus=audioCtx.createGain();voiceBus=audioCtx.createGain();
 musicBus.connect(audioMaster);cityBus.connect(audioMaster);effectsBus.connect(audioMaster);voiceBus.connect(audioMaster);audioMaster.connect(audioCtx.destination);
 audioReady=true;applyAudioPrefs();startCityAmbience();startOriginalMusic();
 if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
}
function applyAudioPrefs(){if(!audioReady)return;audioMaster.gain.setTargetAtTime(audioMuted?0:audioPrefs.master,audioCtx.currentTime,.08);musicBus.gain.setTargetAtTime(audioPrefs.music,audioCtx.currentTime,.08);cityBus.gain.setTargetAtTime(audioPrefs.city,audioCtx.currentTime,.08);effectsBus.gain.setTargetAtTime(audioPrefs.effects,audioCtx.currentTime,.08);voiceBus.gain.setTargetAtTime(audioPrefs.voice,audioCtx.currentTime,.08)}
function tone(freq,duration=.12,type='sine',volume=.15,bus=effectsBus,slide=0){if(!audioReady)return;const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(bus);o.start(t);o.stop(t+duration+.03)}
function noiseBurst(duration=.18,volume=.12,filterFreq=900,bus=effectsBus){if(!audioReady)return;const n=Math.max(1,Math.floor(audioCtx.sampleRate*duration)),buf=audioCtx.createBuffer(1,n,audioCtx.sampleRate),data=buf.getChannelData(0);for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n);const src=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();src.buffer=buf;f.type='lowpass';f.frequency.value=filterFreq;g.gain.setValueAtTime(volume,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+duration);src.connect(f);f.connect(g);g.connect(bus);src.start();src.stop(audioCtx.currentTime+duration)}
function sfx(name){if(!audioReady)return;switch(name){case'step':noiseBurst(.055,.075,650);tone(95,.045,'triangle',.035);break;case'jump':tone(240,.16,'sine',.09,effectsBus,210);break;case'land':noiseBurst(.09,.12,420);break;case'gun':noiseBurst(.22,.32,1800);tone(78,.2,'sawtooth',.16,effectsBus,-42);break;case'punch':noiseBurst(.1,.18,520);tone(115,.08,'triangle',.08,effectsBus,-45);break;case'door':noiseBurst(.12,.08,1100);tone(360,.1,'triangle',.035);break;case'pickup':tone(660,.08,'sine',.09);tone(880,.12,'sine',.07);break;case'click':tone(520,.045,'square',.025);break;case'car':tone(92,.34,'sawtooth',.055,cityBus,65);noiseBurst(.12,.025,260,cityBus);break;case'metro':tone(440,.7,'sine',.06,cityBus,-120);tone(220,.9,'triangle',.025,cityBus,-90);break;case'horn':tone(390,.42,'sawtooth',.12,cityBus,28);tone(520,.38,'sawtooth',.09,cityBus,-25);break;case'cash':tone(880,.08,'sine',.06);tone(1174,.14,'sine',.05);break;case'notification':tone(740,.09,'sine',.045);tone(990,.13,'sine',.04);break;case'rain':noiseBurst(.7,.035,1200,cityBus);break;case'wind':noiseBurst(.9,.025,360,cityBus);break;case'engine':tone(65,.3,'sawtooth',.045,cityBus,Math.random()*40);break}}
function startCityAmbience(){if(!audioReady)return; // тихий ветер и городской шум, без внешних аудиофайлов
 const t=audioCtx.currentTime,buffer=audioCtx.createBuffer(1,audioCtx.sampleRate*2,audioCtx.sampleRate),d=buffer.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*.35;
 const src=audioCtx.createBufferSource();src.buffer=buffer;src.loop=true;const filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=420;const gain=audioCtx.createGain();gain.gain.value=.12;src.connect(filter);filter.connect(gain);gain.connect(cityBus);src.start();ambientNodes.push(src);
 const hum=audioCtx.createOscillator(),hg=audioCtx.createGain();hum.type='sine';hum.frequency.value=52;hg.gain.value=.018;hum.connect(hg);hg.connect(cityBus);hum.start();ambientNodes.push(hum);
 // Редкие птицы и дальние городские сигналы.
 if(cityTimer)clearInterval(cityTimer);cityTimer=setInterval(()=>{if(!audioReady||document.hidden||audioCtx.state!=='running')return;const night=clockMinutes<360||clockMinutes>1200;if(!night&&Math.random()<.42){tone(1500+Math.random()*700,.07,'sine',.018,cityBus,350)}if(Math.random()<.16)tone(260+Math.random()*100,.22,'sine',.012,cityBus,-40);if(Math.random()<.08)noiseBurst(.5,.018,700,cityBus)},5200);
}
function startOriginalMusic(){if(!audioReady)return;const scale=[0,3,7,10],roots=[146.83,130.81,164.81,110];const play=()=>{if(!audioReady)return;const root=roots[Math.floor(musicStep/4)%roots.length],note=scale[musicStep%4];tone(root*Math.pow(2,note/12),1.25,'triangle',.035,musicBus);if(musicStep%4===0)tone(root/2,1.8,'sine',.025,musicBus);musicStep++};play();musicTimer=setInterval(play,1250)}
function speakNPC(text){if(!audioReady||audioMuted||audioPrefs.voice<=0||!('speechSynthesis'in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='ru-RU';u.rate=.94;u.pitch=.96;u.volume=audioPrefs.voice;u.onstart=()=>{};speechSynthesis.speak(u)}catch(e){}}
function showAudioSettings(){initAudio();const old=document.querySelector('#audioPanel');if(old)old.remove();const panel=document.createElement('div');panel.id='audioPanel';panel.className='panel';panel.innerHTML='<button class="close" id="audioClose">×</button><h2>Звук и музыка</h2><p>Пять независимых каналов громкости.</p>'+[['master','Общая громкость'],['music','Авторская музыка'],['city','Атмосфера города'],['effects','Игровые эффекты'],['voice','Голоса NPC']].map(([id,label])=>`<label class="audioRow">${label}<input id="vol_${id}" type="range" min="0" max="1" step="0.01" value="${audioPrefs[id]}"></label>`).join('')+'<button id="audioMute">'+(audioMuted?'Включить звук':'Выключить весь звук')+'</button><button id="audioReset">Сбросить настройки</button><button id="audioTest">Проверить звуки</button><small>Музыка и эффекты синтезируются в браузере. Речь NPC использует русский синтез речи Android/браузера, если он доступен. Внешние аудиозаписи не подключены.</small>';
 document.querySelector('#game').appendChild(panel);panel.querySelector('#audioClose').onclick=()=>panel.remove();for(const id of Object.keys(audioPrefs))panel.querySelector('#vol_'+id).oninput=e=>{audioPrefs[id]=Number(e.target.value);saveAudioPrefs();applyAudioPrefs()};panel.querySelector('#audioMute').onclick=()=>{audioMuted=!audioMuted;applyAudioPrefs();panel.querySelector('#audioMute').textContent=audioMuted?'Включить звук':'Выключить весь звук'};panel.querySelector('#audioReset').onclick=()=>{audioPrefs={...audioDefaults};audioMuted=false;saveAudioPrefs();applyAudioPrefs();for(const id of Object.keys(audioPrefs))panel.querySelector('#vol_'+id).value=audioPrefs[id];panel.querySelector('#audioMute').textContent='Выключить весь звук'};panel.querySelector('#audioTest').onclick=()=>{initAudio();sfx('step');setTimeout(()=>sfx('door'),160);setTimeout(()=>sfx('pickup'),320);setTimeout(()=>speakNPC('Привет! Добро пожаловать в Москву.'),500)}}

document.addEventListener('visibilitychange',()=>{if(!audioReady)return;if(document.hidden){if(audioCtx.state==='running')audioCtx.suspend().catch(()=>{});if('speechSynthesis'in window)speechSynthesis.cancel()}else if(active&&audioCtx.state==='suspended')audioCtx.resume().catch(()=>{})});
window.addEventListener('pagehide',()=>{if(audioCtx&&audioCtx.state==='running')audioCtx.suspend().catch(()=>{})});

function toast(t){toastEl.textContent=t;toastEl.style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>toastEl.style.opacity=0,2100)}
function updateHUD(){
 document.querySelector('#money').textContent=playerState.money;
 document.querySelector('#health').textContent=Math.round(playerState.health);
 const set=(id,v)=>{const el=document.querySelector(id);if(el)el.style.width=Math.max(0,Math.min(100,v))+'%'};
 set('#healthFill',playerState.health);set('#hungerFill',playerState.hunger);set('#thirstFill',playerState.thirst);
 const food=document.querySelector('#foodCount'),water=document.querySelector('#waterCount');if(food)food.textContent=inventory.food||0;if(water)water.textContent=inventory.water||0;
}
function save(){localStorage.setItem('moscowlife_save',JSON.stringify({position:player.position.toArray(),cars:cars.map(c=>({position:c.position.toArray(),rotation:c.rotation.y,speed:c.userData.speed,damage:c.userData.damage,fuel:c.userData.fuel,condition:c.userData.condition})),insidePublicBuilding:activePublicBuilding?activePublicBuilding.name:null,socialFeed,nextPostId,money:playerState.money,health:playerState.health,hunger:playerState.hunger,thirst:playerState.thirst,clockMinutes,gameDay,inventory,housing,incidentCount,weaponEquipped,policeCareer,policeShiftDone,education,currentCareer,employment,gameProgress,pickups:pickups.map(p=>p.active),relationships:npcs.map(n=>({name:n.name,friend:n.friend,romance:n.romance,partner:n.partner,hp:n.hp,downed:n.downed,shaved:!n.hair.visible,shirtColor:n.shirt.color.getHex()})),crowdRelationships:crowdPeople.map(n=>({name:n.name,friend:n.friend,romance:n.romance,partner:n.partner,friends:n.friends.map(f=>({index:f.index,affinity:f.affinity})),socialMood:n.socialMood,conflictLevel:n.conflictLevel,lastConflictAt:n.lastConflictAt,familyMembers:n.familyMembers.map(f=>({index:f.index,bond:f.bond,relation:f.relation})),familyRole:n.familyRole,gender:n.gender,partnerIndex:n.partnerIndex,romanceStage:n.romanceStage,dateCount:n.dateCount,relationshipTrust:n.relationshipTrust,relationshipRespect:n.relationshipRespect,relationshipCompatibility:n.relationshipCompatibility,relationshipStatus:n.relationshipStatus,relationshipMilestones:n.relationshipMilestones,relationshipConflict:n.relationshipConflict,lastRelationshipEvent:n.lastRelationshipEvent,relationshipLastActionAt:n.relationshipLastActionAt,relationshipGifts:n.relationshipGifts,relationshipPromises:n.relationshipPromises,relationshipBrokenPromises:n.relationshipBrokenPromises,talkCount:n.talkCount,lastTalkText:n.lastTalkText,conversationMood:n.conversationMood,traits:n.traits,knownPeople:n.knownPeople,eventMemory:n.eventMemory,reactionStyle:n.reactionStyle,householdId:n.householdId,familyStatus:n.familyStatus,familyRoleDetail:n.familyRoleDetail,lifeStage:n.lifeStage,dailyNeed:n.dailyNeed,energy:n.energy,wallet:n.wallet,lifeActivity:n.lifeActivity,lifeEventCount:n.lifeEventCount,lastLifeEvent:n.lastLifeEvent,homeName:n.homeName,workName:n.workName,householdConflict:n.householdConflict,lastFamilyEvent:n.lastFamilyEvent,errandIndex:n.errandIndex,shoppingBag:n.shoppingBag,lastPurchase:n.lastPurchase,workShiftCount:n.workShiftCount,restCount:n.restCount,lastDestination:n.lastDestination,lastPaidDay:n.lastPaidDay,dailyIncome:n.dailyIncome,dailyExpenses:n.dailyExpenses,financialHistory:n.financialHistory,debt:n.debt,familyEventCount:n.familyEventCount,familyEventTick:n.familyEventTick,familyTradition:n.familyTradition,familyLastActivity:n.familyLastActivity,familyTrust:n.familyTrust,familyResentment:n.familyResentment,familyTalkCount:n.familyTalkCount,familyLastTalk:n.familyLastTalk,familyMood:n.familyMood,playerFamilyMeetings:n.playerFamilyMeetings,playerFamilyWalks:n.playerFamilyWalks,playerFamilyHelp:n.playerFamilyHelp,playerFamilyLastAction:n.playerFamilyLastAction,playerTrust:n.playerTrust,playerResentment:n.playerResentment,pendingInvite:n.pendingInvite,inviteCooldown:n.inviteCooldown,playerMeetings:n.playerMeetings,playerLastInteraction:n.playerLastInteraction,activeMeeting:n.activeMeeting,meetingType:n.meetingType,meetingStartedAt:n.meetingStartedAt,completedMeetings:n.completedMeetings,failedMeetings:n.failedMeetings,lastMeetingResult:n.lastMeetingResult,emotion:n.emotion,emotionUntil:n.emotionUntil,emotionHistory:n.emotionHistory,dialogueState:n.dialogueState,lastPlayerMessage:n.lastPlayerMessage,lastInteractionAt:n.lastInteractionAt,residentId:n.residentId,hungerNeed:n.hungerNeed,thirstNeed:n.thirstNeed,socialNeed:n.socialNeed,comfortNeed:n.comfortNeed,aiDecision:n.aiDecision,aiReason:n.aiReason,homeDistrict:n.homeDistrict,dailyPlanSeed:n.dailyPlanSeed}))}));toast('Игра сохранена на этом устройстве')}
function load(){const s=JSON.parse(localStorage.getItem('moscowlife_save')||'null');if(!s){toast('Сохранение не найдено');return false}player.position.fromArray(s.position||[0,0,9]);(s.cars||[]).forEach((v,i)=>{const c=cars[i];if(c){if(Array.isArray(v.position))c.position.fromArray(v.position);c.rotation.y=v.rotation||0;c.userData.speed=0;c.userData.damage=Math.max(0,Math.min(100,v.damage||0));c.userData.fuel=Math.max(0,Math.min(100,v.fuel??100));c.userData.condition=Math.max(0,Math.min(100,v.condition??100))}});drivingCar=null;busRide=null;player.visible=true;refreshCarHUD();refreshBusHUD();activePublicBuilding=null;publicInterior.visible=false;playerState.money=s.money??500;playerState.health=s.health??100;playerState.hunger=s.hunger??80;playerState.thirst=s.thirst??80;clockMinutes=s.clockMinutes??480;gameDay=s.gameDay??1;Object.assign(inventory,s.inventory||{});Object.assign(housing,s.housing||{});if(Array.isArray(s.socialFeed)){socialFeed.splice(0,socialFeed.length,...s.socialFeed);nextPostId=s.nextPostId||socialFeed.length+1;}incidentCount=s.incidentCount||0;policeCareer=!!s.policeCareer;policeShiftDone=!!s.policeShiftDone;Object.assign(education,s.education||{});education.lessonLog=Array.isArray(education.lessonLog)?education.lessonLog:[];education.subjectGrades=education.subjectGrades||{};education.studyDay=education.studyDay||0;education.lessonsToday=education.lessonsToday||0;education.semesterQuality=education.semesterQuality||0;(s.pickups||[]).forEach((v,i)=>{if(!v&&pickups[i]){pickups[i].active=false;scene.remove(pickups[i].mesh)}});currentCareer=s.currentCareer||'Без работы';Object.assign(employment,s.employment||{});employment.history=Array.isArray(employment.history)?employment.history:[];employment.careerTitle=employment.careerTitle||employmentRank(employment.xp||0);Object.assign(gameProgress,s.gameProgress||{});updateObjectives();weaponEquipped=!!s.weaponEquipped;weaponMesh.visible=weaponEquipped;const wb=document.querySelector('#weapon');if(wb)wb.textContent=weaponEquipped?'🔫 ПИСТОЛЕТ':'🔄 КУЛАКИ';(s.relationships||[]).forEach(r=>{const n=npcs.find(x=>x.name===r.name);if(n){n.friend=r.friend||0;n.romance=r.romance||0;n.partner=!!r.partner;n.hp=r.hp??100;n.downed=!!r.downed;n.hair.visible=!r.shaved;if(r.shirtColor)n.shirt.color.setHex(r.shirtColor);if(n.downed){n.group.rotation.x=1.35;n.group.position.y=.12}}});(s.crowdRelationships||[]).forEach(r=>{const n=crowdPeople.find(x=>x.name===r.name);if(n){n.friend=r.friend||0;n.romance=r.romance||0;n.partner=!!r.partner;if(Array.isArray(r.friends))n.friends=r.friends.filter(f=>crowdPeople[f.index]).map(f=>({index:f.index,affinity:f.affinity||0}));if(r.socialMood)n.socialMood=r.socialMood;n.conflictLevel=r.conflictLevel||0;n.lastConflictAt=r.lastConflictAt||0;if(Array.isArray(r.familyMembers))n.familyMembers=r.familyMembers.filter(f=>crowdPeople[f.index]).map(f=>({index:f.index,bond:f.bond||0,relation:f.relation||'родственник'}));if(r.familyRole)n.familyRole=r.familyRole;n.gender=r.gender||n.gender;n.partnerIndex=Number.isInteger(r.partnerIndex)?r.partnerIndex:-1;n.romanceStage=r.romanceStage||'свободен';n.dateCount=r.dateCount||0;n.relationshipTrust=r.relationshipTrust??r.playerTrust??0;n.relationshipRespect=r.relationshipRespect??50;n.relationshipCompatibility=r.relationshipCompatibility??50;n.relationshipStatus=r.relationshipStatus||'незнакомы';n.relationshipMilestones=Array.isArray(r.relationshipMilestones)?r.relationshipMilestones:[];n.relationshipConflict=r.relationshipConflict||0;n.lastRelationshipEvent=r.lastRelationshipEvent||'Пока нет общих событий';n.relationshipLastActionAt=r.relationshipLastActionAt||0;n.relationshipGifts=r.relationshipGifts||0;n.relationshipPromises=r.relationshipPromises||0;n.relationshipBrokenPromises=r.relationshipBrokenPromises||0;n.talkCount=r.talkCount||0;n.lastTalkText=r.lastTalkText||'';n.conversationMood=r.conversationMood||'нейтральное';n.traits=r.traits||n.traits;n.knownPeople=Array.isArray(r.knownPeople)?r.knownPeople:[];n.eventMemory=Array.isArray(r.eventMemory)?r.eventMemory:[];n.reactionStyle=r.reactionStyle||'нейтральная';n.householdId=r.householdId??n.householdId;n.familyStatus=r.familyStatus||n.familyStatus;n.familyRoleDetail=r.familyRoleDetail||n.familyRoleDetail;n.lifeStage=r.lifeStage||n.lifeStage;n.dailyNeed=r.dailyNeed??n.dailyNeed;n.energy=r.energy??n.energy;n.wallet=r.wallet??n.wallet;n.lifeActivity=r.lifeActivity||n.lifeActivity;n.lifeEventCount=r.lifeEventCount||0;n.lastLifeEvent=r.lastLifeEvent||n.lastLifeEvent;n.homeName=r.homeName||n.homeName;n.workName=r.workName||n.workName;n.householdConflict=r.householdConflict||0;n.lastFamilyEvent=r.lastFamilyEvent||'Обычная семейная жизнь';n.errandIndex=r.errandIndex||0;n.shoppingBag=r.shoppingBag||0;n.lastPurchase=r.lastPurchase||'Покупок пока не было';n.workShiftCount=r.workShiftCount||0;n.restCount=r.restCount||0;n.lastDestination=r.lastDestination||'Дом';n.lastPaidDay=r.lastPaidDay||0;n.dailyIncome=r.dailyIncome||0;n.dailyExpenses=r.dailyExpenses||0;n.financialHistory=Array.isArray(r.financialHistory)?r.financialHistory:[];n.debt=r.debt||0;n.familyEventCount=r.familyEventCount||0;n.familyEventTick=r.familyEventTick||0;n.familyTradition=r.familyTradition||'';n.familyLastActivity=r.familyLastActivity||'';n.familyTrust=r.familyTrust??50;n.familyResentment=r.familyResentment||0;n.familyTalkCount=r.familyTalkCount||0;n.familyLastTalk=r.familyLastTalk||'';n.familyMood=r.familyMood||'спокойные отношения';n.playerFamilyMeetings=r.playerFamilyMeetings||0;n.playerFamilyWalks=r.playerFamilyWalks||0;n.playerFamilyHelp=r.playerFamilyHelp||0;n.playerFamilyLastAction=r.playerFamilyLastAction||'Пока не было общих дел с Кириллом';n.playerTrust=r.playerTrust||0;n.playerResentment=r.playerResentment||0;n.pendingInvite=r.pendingInvite||'';n.inviteCooldown=r.inviteCooldown||0;n.playerMeetings=r.playerMeetings||0;n.playerLastInteraction=r.playerLastInteraction||'Пока не знакомы с Кириллом';n.activeMeeting=!!r.activeMeeting;n.meetingType=r.meetingType||'';n.meetingStartedAt=r.meetingStartedAt||0;n.completedMeetings=r.completedMeetings||0;n.failedMeetings=r.failedMeetings||0;n.lastMeetingResult=r.lastMeetingResult||'Встреч ещё не было';n.emotion=r.emotion||n.emotion||'спокойствие';n.emotionUntil=r.emotionUntil||0;n.emotionHistory=Array.isArray(r.emotionHistory)?r.emotionHistory:[];n.dialogueState=r.dialogueState||'';n.lastPlayerMessage=r.lastPlayerMessage||'';n.lastInteractionAt=r.lastInteractionAt||0;n.residentId=r.residentId||n.residentId;n.hungerNeed=r.hungerNeed??n.hungerNeed;n.thirstNeed=r.thirstNeed??n.thirstNeed;n.socialNeed=r.socialNeed??n.socialNeed;n.comfortNeed=r.comfortNeed??n.comfortNeed;n.aiDecision=r.aiDecision||n.aiDecision;n.aiReason=r.aiReason||n.aiReason;n.homeDistrict=r.homeDistrict||n.homeDistrict;n.dailyPlanSeed=r.dailyPlanSeed??n.dailyPlanSeed}});updateHUD();return true}

function hitNPC(n,damage){
 if(!n||n.downed)return;
 n.hp=Math.max(0,n.hp-damage);incidentCount++;n.fleeUntil=performance.now()+6500;n.combatTargetUntil=performance.now()+9000;n.combatNextAttack=performance.now()+1200+Math.random()*900;
 n.goal.copy(player.position);
 if(n.hp<=0){n.downed=true;n.group.rotation.x=1.35;n.group.position.y=.12;toast(n.name+' повержен.');}
 else toast(n.name+' получил удар. Здоровье: '+n.hp+'%');
}
function meleeAttack(){
 if(combatCooldown>0||combatStamina<12){toast('Нужно восстановить силы');return}
 const n=nearestNPC();if(!n){if(!hitNearbyProp())toast('Рядом нет цели для удара');return}
 const now=performance.now();combatCombo=now-combatLastHit<850?(combatCombo%3)+1:1;combatLastHit=now;combatCooldown=.42;combatStamina=Math.max(0,combatStamina-12);
 const damage=[0,18,24,32][combatCombo];
 player.rotation.y=Math.atan2(n.group.position.x-player.position.x,n.group.position.z-player.position.z);
 sfx('punch');hitNPC(n,damage);toast('Комбо ×'+combatCombo+' · урон '+damage);
}
function setCombatBlock(on){combatBlocking=!!on;const b=document.querySelector('#block');if(b)b.classList.toggle('active',combatBlocking);}
function combatUpdate(dt,now){
 combatCooldown=Math.max(0,combatCooldown-dt);combatStamina=Math.min(100,combatStamina+dt*(combatBlocking?5:13));
 npcs.forEach(n=>{if(n.downed||!n.combatTargetUntil||now>n.combatTargetUntil)return;const dx=player.position.x-n.group.position.x,dz=player.position.z-n.group.position.z,dist=Math.hypot(dx,dz);if(dist>1.55){n.group.position.x+=dx/Math.max(.001,dist)*dt*1.35;n.group.position.z+=dz/Math.max(.001,dist)*dt*1.35;n.group.rotation.y=Math.atan2(dx,dz);return}if(now>=(n.combatNextAttack||0)){n.combatNextAttack=now+1700+Math.random()*900;if(player.position.distanceTo(n.group.position)<1.9){const dodging=player.userData.vy>.9,blocked=combatBlocking&&combatStamina>=8;let damage=dodging?0:blocked?3:7+Math.floor(Math.random()*5);if(blocked)combatStamina=Math.max(0,combatStamina-8);if(damage){playerState.health=Math.max(0,playerState.health-damage);updateHUD();sfx('punch');toast(blocked?'Ты заблокировал удар · получено '+damage+' урона':'Противник ударил тебя · -'+damage+' здоровья')}else toast('Ты уклонился от удара');}}});
}

function shoot(){
 if(!weaponEquipped){toast('Сначала достань оружие');return}
 const origin=camera.position.clone(),dir=new THREE.Vector3();camera.getWorldDirection(dir);
 let target=null,best=24;
 for(const n of npcs){if(n.downed)continue;const to=n.group.position.clone().add(new THREE.Vector3(0,1.1,0)).sub(origin);const dist=to.length();if(dist<best&&dir.dot(to.normalize())>.965){best=dist;target=n}}
 sfx('gun');if(target)hitNPC(target,40);else toast('Выстрел произведён. Никого не задело.');
}
function showPrankMenu(n){
 const old=document.querySelector('#dialog');if(old)old.remove();
 const panel=document.createElement('div');panel.id='dialog';panel.className='panel';
 panel.innerHTML=`<button class="close" id="dialogClose">×</button><h2>${n.name}</h2><p>Персонаж временно выведен из драки</p><div id="prankText">Можно выбрать безобидную игровую шалость.</div><button id="shave">Сделать смешную стрижку</button><button id="silly">Надеть нелепую одежду</button><button id="leave">Отойти</button>`;
 document.querySelector('#game').appendChild(panel);
 panel.querySelector('#dialogClose').onclick=()=>panel.remove();panel.querySelector('#leave').onclick=()=>panel.remove();
 panel.querySelector('#shave').onclick=()=>{n.hair.visible=false;panel.querySelector('#prankText').textContent='Теперь у персонажа короткая стрижка.';};
 panel.querySelector('#silly').onclick=()=>{n.shirt.color.setHex(0xe34ab4);panel.querySelector('#prankText').textContent='Персонаж теперь в яркой нелепой одежде.';};
}

const MOSNET_API_KEY='mosnetApiBase';
function mosnetApiBase(){return (localStorage.getItem(MOSNET_API_KEY)||'').replace(/\/+$/,'')}
async function mosnetRequest(path,options={}){
 const base=mosnetApiBase();if(!base)throw new Error('Сервер МосНета не настроен. Укажи адрес API в настройках.');
 const response=await fetch(base+path,{...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});
 const data=await response.json().catch(()=>({error:'Некорректный ответ сервера'}));
 if(!response.ok)throw new Error(data.error||'Ошибка сервера '+response.status);
 return data;
}
function renderSocialApp(el){
 let token=localStorage.getItem('mosnetToken')||'',username=localStorage.getItem('mosnetUser')||'',onlinePosts=[];
 el.innerHTML='<b>МОСНЕТ • Социальная сеть Москвы</b><p>Публикации игроков синхронизируются через интернет, когда подключён сервер.</p><section class="mosnetConnect"><label>Адрес сервера API</label><input id="mosnetApi" placeholder="https://твой-сервер.example"><button id="mosnetSaveApi">Сохранить сервер</button><div id="mosnetAuth"></div></section><div id="mosnetMain"></div><div id="socialFeedList"></div>';
 const apiInput=el.querySelector('#mosnetApi');apiInput.value=mosnetApiBase();
 const auth=el.querySelector('#mosnetAuth'),main=el.querySelector('#mosnetMain'),list=el.querySelector('#socialFeedList');
 const status=(msg)=>{auth.innerHTML='<p class="mosnetStatus">'+escapeHTML(msg)+'</p>'};
 const authHeader=()=>token?{'Authorization':'Bearer '+token}:{};
 const drawLocal=()=>{list.innerHTML='<h3>Локальная лента города</h3>'+socialFeed.slice().reverse().map(post=>`<article class="socialPost"><b>${escapeHTML(post.author)}</b><p>${escapeHTML(post.text)}</p><button data-like="${post.id}">${post.liked?'♥':'♡'} Нравится · ${post.likes}</button><div class="socialComments">${post.comments.map(c=>'<div>'+escapeHTML(c)+'</div>').join('')}</div><div class="socialCommentRow"><input data-comment="${post.id}" placeholder="Написать комментарий"><button data-sendcomment="${post.id}">↵</button></div></article>`).join('');
 list.querySelectorAll('[data-like]').forEach(b=>b.onclick=()=>{const p=socialFeed.find(x=>x.id===Number(b.dataset.like));if(!p)return;p.liked=!p.liked;p.likes=Math.max(0,p.likes+(p.liked?1:-1));drawLocal();save()});
 list.querySelectorAll('[data-sendcomment]').forEach(b=>b.onclick=()=>{const p=socialFeed.find(x=>x.id===Number(b.dataset.sendcomment)),input=list.querySelector(`[data-comment="${b.dataset.sendcomment}"]`),v=input.value.trim();if(!v)return;p.comments.push(characterName+': '+v);drawLocal();save()});};
 const drawOnline=()=>{main.innerHTML='<h3>Онлайн-лента</h3><div class="mosnetComposer"><textarea id="mosnetPost" maxlength="1000" placeholder="Поделись новостью с другими игроками"></textarea><button id="mosnetPublish">Опубликовать</button></div>'+onlinePosts.map(post=>`<article class="socialPost onlinePost"><b>${escapeHTML(post.author)}</b><small>${escapeHTML(new Date(post.createdAt).toLocaleString('ru-RU'))}</small><p>${escapeHTML(post.text)}</p><button data-onlike="${post.id}">♥ ${post.likes}</button><div>${(post.comments||[]).map(c=>'<p><b>'+escapeHTML(c.author)+'</b>: '+escapeHTML(c.text)+'</p>').join('')}</div><div class="socialCommentRow"><input data-oncomment="${post.id}" maxlength="500" placeholder="Комментарий"><button data-onsend="${post.id}">Отправить</button></div></article>`).join('')};
 const loadOnline=async()=>{if(!token){main.innerHTML='<p>Войди или зарегистрируйся, чтобы пользоваться онлайн-лентой.</p>';return}try{const d=await mosnetRequest('/api/posts',{headers:authHeader()});onlinePosts=d.posts||[];drawOnline();status('Подключено как '+username)}catch(e){status(e.message)}};
 const authForm=()=>{auth.innerHTML='<div class="mosnetAuthForm"><input id="mosnetName" maxlength="24" placeholder="Имя пользователя"><input id="mosnetPassword" type="password" maxlength="100" placeholder="Пароль (от 8 символов)"><button id="mosnetRegister">Регистрация</button><button id="mosnetLogin">Войти</button></div>'};
 el.querySelector('#mosnetSaveApi').onclick=()=>{const v=apiInput.value.trim().replace(/\/+$/,'');if(!/^https?:\/\//i.test(v)){status('Нужен полный адрес http:// или https://');return}localStorage.setItem(MOSNET_API_KEY,v);status('Адрес сервера сохранён');if(token)loadOnline()};
 const authenticate=async(mode)=>{const name=el.querySelector('#mosnetName').value.trim(),password=el.querySelector('#mosnetPassword').value;if(!name||!password){status('Введи имя и пароль');return}try{const d=await mosnetRequest('/api/'+mode,{method:'POST',body:JSON.stringify({username:name,password})});token=d.token;username=d.username;localStorage.setItem('mosnetToken',token);localStorage.setItem('mosnetUser',username);status('Вход выполнен: '+username);await loadOnline()}catch(e){status(e.message)}};
 authForm();el.querySelector('#mosnetRegister').onclick=()=>authenticate('register');el.querySelector('#mosnetLogin').onclick=()=>authenticate('login');
 main.onclick=async ev=>{const like=ev.target.closest('[data-onlike]'),send=ev.target.closest('[data-onsend]'),publish=ev.target.closest('#mosnetPublish');try{if(publish){const input=main.querySelector('#mosnetPost'),text=input.value.trim();if(!text)return;await mosnetRequest('/api/posts',{method:'POST',headers:authHeader(),body:JSON.stringify({text})});await loadOnline()}else if(like){await mosnetRequest('/api/posts/'+like.dataset.onlike+'/like',{method:'POST',headers:authHeader()});await loadOnline()}else if(send){const id=send.dataset.onsend,input=main.querySelector(`[data-oncomment="${id}"]`),text=input.value.trim();if(!text)return;await mosnetRequest('/api/posts/'+id+'/comments',{method:'POST',headers:authHeader(),body:JSON.stringify({text})});await loadOnline()}}catch(e){status(e.message)}};
 if(token)loadOnline();else main.innerHTML='<p>Онлайн-профиль не подключён.</p>';
 drawLocal();
}

function escapeHTML(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderShop(el,type){const items=shopCatalog[type]||[];el.innerHTML='<b>'+type+' • Магазин</b><p>Покупай товары для повседневной жизни и дома.</p>'+items.map((it,i)=>`<div class="shopItem"><span>${it.name} — ${it.price.toLocaleString('ru-RU')} ₽</span><button data-buy="${i}">Купить</button></div>`).join('')+'<hr><b>Продажа предметов</b><p>Вода, еда и материалы можно продать за половину цены.</p><select id="sellItem">'+items.map(it=>`<option value="${it.key}">${it.name} (есть: ${inventory[it.key]||0})</option>`).join('')+'</select><button id="sellOne">Продать 1 предмет</button>';
 el.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{const it=items[Number(b.dataset.buy)];if(playerState.money<it.price){toast('Недостаточно денег');return}playerState.money-=it.price;inventory[it.key]=(inventory[it.key]||0)+1;updateHUD();toast('Куплено: '+it.name);save();renderShop(el,type)});
 el.querySelector('#sellOne').onclick=()=>{const key=el.querySelector('#sellItem').value,it=items.find(x=>x.key===key);if(!it||!inventory[key]){toast('Такого предмета нет в инвентаре');return}inventory[key]--;playerState.money+=Math.floor(it.price/2);updateHUD();toast('Продажа: +'+Math.floor(it.price/2)+' ₽');save();renderShop(el,type)};
}
function renderHousing(el){
 const owned=housing.ownedHomes||[];const cards=propertyCatalog.map(p=>{const isOwned=owned.includes(p.name),isRented=housing.rentedHome===p.id;return `<section class="shopItem"><div><b>${p.name}</b><p>${p.district} · ${p.size} · ${p.rooms} комн.</p><small>Покупка: ${p.price.toLocaleString('ru-RU')} ₽ · аренда: ${p.rent.toLocaleString('ru-RU')} ₽ / 7 дней</small></div><div>${isOwned?'<button data-sethome="'+p.id+'">Сделать домом</button><button data-sellhome="'+p.id+'">Продать</button>':isRented?'<button data-setrent="'+p.id+'">Жить здесь</button><button data-renewrent="'+p.id+'">Продлить на 7 дней</button>':'<button data-buyhome="'+p.id+'">Купить</button><button data-renthome="'+p.id+'">Арендовать 7 дней</button>'}</div></section>`}).join('');
 el.innerHTML='<b>Недвижимость Москвы</b><p>Текущее жильё: <b>'+escapeHTML(housing.current)+'</b></p><p>Собственность: '+(owned.length?owned.map(escapeHTML).join(', '):'нет')+'</p><p>Аренда: '+(housing.rentedHome?escapeHTML(propertyCatalog.find(p=>p.id===housing.rentedHome)?.name||'объект')+' · оплачено до игрового дня '+housing.rentUntilDay:'не оформлена')+'</p><p>Покупай жильё, сдавай старое и выбирай, где жить. Каждый объект имеет отдельный интерьер.</p>'+cards+'<p>Домашнее хранилище: '+housing.storage.length+' предметов.</p><small>Для входа в здание подойди к его двери на карте и нажми «ДЕЙСТВИЕ».</small>';
 const refresh=()=>renderHousing(el);
 el.querySelectorAll('[data-buyhome]').forEach(b=>b.onclick=()=>{const p=propertyCatalog.find(x=>x.id===b.dataset.buyhome);if(!p)return;if(owned.includes(p.name)){toast('Эта недвижимость уже принадлежит тебе');return}if(playerState.money<p.price){toast('Не хватает '+(p.price-playerState.money).toLocaleString('ru-RU')+' ₽');return}playerState.money-=p.price;housing.ownedHomes.push(p.name);housing.propertyStats[p.id]={boughtDay:gameDay,condition:100};housing.current=p.name;housing.activeProperty=p.id;housing.owned=true;updateHUD();save();toast('Покупка оформлена: '+p.name);refresh()});
 el.querySelectorAll('[data-renthome]').forEach(b=>b.onclick=()=>{const p=propertyCatalog.find(x=>x.id===b.dataset.renthome);if(!p)return;if(playerState.money<p.rent){toast('Не хватает денег на 7 дней аренды');return}playerState.money-=p.rent;housing.rentedHome=p.id;housing.rentUntilDay=gameDay+7;housing.current=p.name;housing.activeProperty=p.id;housing.rentPaid=true;updateHUD();save();toast('Аренда оплачена на 7 игровых дней');refresh()});
 el.querySelectorAll('[data-renewrent]').forEach(b=>b.onclick=()=>{const p=propertyCatalog.find(x=>x.id===b.dataset.renewrent);if(!p||housing.rentedHome!==p.id)return;if(playerState.money<p.rent){toast('Не хватает денег для продления аренды');return}playerState.money-=p.rent;housing.rentUntilDay=Math.max(gameDay,housing.rentUntilDay||gameDay)+7;housing.rentPaid=true;updateHUD();save();toast('Аренда продлена до игрового дня '+housing.rentUntilDay);refresh()});
 el.querySelectorAll('[data-sethome],[data-setrent]').forEach(b=>b.onclick=()=>{const p=propertyCatalog.find(x=>x.id===(b.dataset.sethome||b.dataset.setrent));if(!p)return;housing.current=p.name;housing.activeProperty=p.id;housing.owned=owned.includes(p.name);save();toast('Теперь это твоё основное жильё');refresh()});
 el.querySelectorAll('[data-sellhome]').forEach(b=>b.onclick=()=>{const p=propertyCatalog.find(x=>x.id===b.dataset.sellhome);if(!p)return;const i=housing.ownedHomes.indexOf(p.name);if(i<0)return;const value=Math.floor(p.price*.8);housing.ownedHomes.splice(i,1);playerState.money+=value;if(housing.current===p.name){housing.current='Общежитие';housing.activeProperty='dorm';housing.owned=false}delete housing.propertyStats[p.id];updateHUD();save();toast('Недвижимость продана за '+value.toLocaleString('ru-RU')+' ₽');refresh()});
}

const phone=document.querySelector('#phone');
const creatorPanel=document.querySelector('#creator');
const continueButton=document.querySelector('#continue');
function refreshSaveButton(){const hasSave=!!localStorage.getItem('moscowlife_save');continueButton.disabled=!hasSave;continueButton.title=hasSave?'Загрузить последнее сохранение':'Сохранений пока нет'}
document.querySelector('#start').onclick=()=>{menu.classList.add('hidden');creatorPanel.classList.remove('hidden')};
document.querySelector('#backToMenu').onclick=()=>{creatorPanel.classList.add('hidden');menu.classList.remove('hidden')};
document.querySelector('#createCharacter').onclick=()=>{initAudio();characterName=document.querySelector('#charName').value.trim()||'Кирилл';const hairChoice=document.querySelector('#charHair').value,clothesChoice=document.querySelector('#charClothes').value;localStorage.setItem('moscowlife_appearance',JSON.stringify({name:characterName,hair:hairChoice,clothes:clothesChoice}));hair.color.setHex(appearanceColors.hair[hairChoice]);jacket.color.setHex(appearanceColors.clothes[clothesChoice]);creatorPanel.classList.add('hidden');document.body.classList.add('playing');active=true;toast('Добро пожаловать, '+characterName+'!')};
continueButton.onclick=()=>{initAudio();if(load()){active=true;document.body.classList.add('playing');menu.classList.add('hidden')}else{refreshSaveButton()}};
document.querySelector('#settings').onclick=showAudioSettings;
document.querySelector('#about').onclick=()=>{const old=document.querySelector('#aboutPanel');if(old)old.remove();const panel=document.createElement('div');panel.id='aboutPanel';panel.className='panel';panel.innerHTML='<button class="close" id="aboutClose">×</button><h2>Moscow Life</h2><p>Открытый мир, вдохновлённый Москвой. Создай персонажа, учись, работай, знакомься с жителями и строй собственную историю.</p><small>Ранняя версия проекта. Часть систем находится в разработке.</small>';document.querySelector('#game').appendChild(panel);panel.querySelector('#aboutClose').onclick=()=>panel.remove()};

function showMetroPanel(){const old=document.querySelector('#dialog');if(old)old.remove();const panel=document.createElement('div');panel.id='dialog';panel.className='panel';const destinations=[['Центр Москвы',0,0],['Парк Горького',-65,-12],['Зарядье',62,54],['Москва-Сити',-60,-65],['Университет',-30,25]];panel.innerHTML='<button class="close" id="metroClose">×</button><h2>Московский метрополитен</h2><p>Проезд — 65 ₽. Выбери станцию назначения.</p>'+destinations.map((d,i)=>'<button data-metro="'+i+'">'+d[0]+'</button>').join('')+'<button id="metroExit">Выйти на улицу</button>';document.querySelector('#game').appendChild(panel);panel.querySelector('#metroClose').onclick=()=>panel.remove();panel.querySelector('#metroExit').onclick=()=>{sfx('door');panel.remove();atMetro=false;metroInterior.visible=false;player.position.set(metroX,0,metroZ-7);toast('Ты вышел из метро')};panel.querySelectorAll('[data-metro]').forEach(b=>b.onclick=()=>{if(playerState.money<65){toast('Не хватает 65 ₽ на проезд');return}const d=destinations[Number(b.dataset.metro)];playerState.money-=65;sfx('cash');clockMinutes=(clockMinutes+12)%1440;player.position.set(d[1],0,d[2]+5);atMetro=false;metroInterior.visible=false;panel.remove();updateHUD();sfx('metro');toast('Поезд прибыл: '+d[0]);save()})}
function showBusPanel(stop){const old=document.querySelector('#dialog');if(old)old.remove();const available=buses.filter(b=>b.userData.dwell>0&&Math.abs(b.position.x-stop.position.x)<8);const panel=document.createElement('div');panel.id='dialog';panel.className='panel';panel.innerHTML='<button class="close" id="busClose">×</button><h2>Остановка «'+stop.name+'»</h2><p>Билет — 55 ₽. Автобус следует по реальному игровому маршруту и останавливается на следующих остановках.</p>'+(available.length?available.map((b,i)=>'<button data-board="'+i+'">Сесть на маршрут №'+b.userData.route+' · '+(b.userData.direction>0?'в сторону Набережной':'в сторону Центральной')+'</button>').join(''):'<p>Сейчас автобуса у остановки нет. Подожди его прибытия.</p>')+'<small>Остановки: Центральная → Площадь → Набережная.</small>';document.querySelector('#game').appendChild(panel);panel.querySelector('#busClose').onclick=()=>panel.remove();panel.querySelectorAll('[data-board]').forEach(btn=>btn.onclick=()=>{const b=available[Number(btn.dataset.board)];if(!b||playerState.money<55){toast(playerState.money<55?'Не хватает 55 ₽ на билет':'Автобус уже уехал');return}playerState.money-=55;sfx('cash');busRide={bus:b,currentStop:stop.name};player.visible=false;b.userData.dwell=0;b.userData.door.visible=false;panel.remove();refreshBusHUD();updateHUD();sfx('car');sfx('door');toast('Ты сел в автобус №'+b.userData.route);save()})}
document.querySelector('#interact').onclick=()=>{
 if(busRide){toast('Чтобы выйти из автобуса, нажми кнопку «Выйти»');return}
 if(drivingCar){if(Math.abs(drivingCar.userData.speed)>.8){toast('Сначала останови автомобиль');return}sfx('door');const side=drivingCar.position.clone().add(new THREE.Vector3(Math.cos(drivingCar.rotation.y)*1.8,0,-Math.sin(drivingCar.rotation.y)*1.8));player.position.copy(side);drivingCar.userData.speed=0;drivingCar=null;player.visible=true;refreshCarHUD();save();sfx('door');toast('Ты вышел из автомобиля');return}
 if(atShop){if(player.position.distanceTo(new THREE.Vector3(0,0,4.2))<3.2){atShop=false;shopInterior.visible=false;if(currentShop)currentShop.door.rotation.y=0;player.position.set(currentShop.position.x,currentShop.position.y,currentShop.position.z+7);toast('Ты вышел из магазина');currentShop=null;return}if(player.position.distanceTo(new THREE.Vector3(0,0,-4.7))<3.2){phone.classList.remove('hidden');const el=document.querySelector('#phoneContent');renderShop(el,currentShop.type);document.querySelector('#phone h2').textContent=currentShop.name;return}toast('Подойди к кассе или выходу');return}
 if(atMetro){showMetroPanel();return}
 if(atUniversity){
  if(player.position.distanceTo(new THREE.Vector3(0,0,-3.8))<4){showUniversityPanel();return}
  if(player.position.distanceTo(new THREE.Vector3(0,0,4.2))<3.5){atUniversity=false;universityInterior.visible=false;universityBody.visible=true;player.position.set(universityX,0,universityZ-9);toast('Ты вышел из университета');return}
  toast('Подойди к стойке приёма или ко входу');return;
 }
 if(!atUniversity&&player.position.distanceTo(new THREE.Vector3(universityX,0,universityZ-8))<5){gameProgress.visitedUniversity=true;updateObjectives();atUniversity=true;universityInterior.visible=true;universityBody.visible=false;player.position.set(0,0,4.2);sfx('door');toast('Ты вошёл в университет');return}
 if(atStation){
  if(player.position.distanceTo(new THREE.Vector3(0,0,-3.6))<4){
   const panel=document.createElement('div');panel.id='dialog';panel.className='panel';panel.innerHTML='<button class="close" id="stationClose">×</button><h2>Рабочее место</h2><p>Дежурная часть • Отдел кадров</p><div id="stationText">Здесь можно оформить службу и получить патрульное задание.</div><button id="joinPolice">'+(policeCareer?'Вы уже служите в полиции':'Устроиться в полицию')+'</button><button id="policeShift">Начать патрульную смену</button><button id="stationLeave">Выйти из отделения</button>';
   document.querySelector('#game').appendChild(panel);panel.querySelector('#stationClose').onclick=()=>panel.remove();panel.querySelector('#stationLeave').onclick=()=>{panel.remove();atStation=false;stationInterior.visible=false;stationBody.visible=true;player.position.set(stationX,0,stationZ-8)};
   panel.querySelector('#joinPolice').onclick=()=>{policeCareer=true;panel.querySelector('#stationText').textContent='Кадровик: Заявление принято. Теперь вы младший сотрудник патрульной службы. Служебная форма пока условная.';save()};
   panel.querySelector('#policeShift').onclick=()=>{if(!policeCareer){panel.querySelector('#stationText').textContent='Сначала оформитесь на службу.';return}if(policeShiftDone){panel.querySelector('#stationText').textContent='На сегодня патрульная смена уже завершена. Возвращайтесь позже.';return}policeShiftDone=true;playerState.money+=4500;gameProgress.totalEarned+=4500;updateObjectives();clockMinutes=(clockMinutes+480)%1440;gameDay+=1;updateHUD();panel.querySelector('#stationText').textContent='Смена завершена: вы прошли патрульный маршрут и приняли обращения жителей. Начислено 4 500 ₽.';save()};return;
  }
  if(player.position.distanceTo(new THREE.Vector3(0,0,2))>7){player.position.set(0,0,0);toast('Ты вернулся в зал отделения');}return;
 }
 if(!atStation&&player.position.distanceTo(new THREE.Vector3(stationX,0,stationZ-7))<5){atStation=true;stationInterior.visible=true;stationBody.visible=false;player.position.set(0,0,2.8);sfx('door');toast('Ты вошёл в отделение полиции');return}
 const officer=nearestPolice();if(officer){speakNPC('Здравствуйте. Чем могу помочь?');showPoliceDialog(officer);return}
 const downed=npcs.find(n=>n.downed&&n.group.position.distanceTo(player.position)<4.5);if(downed){showPrankMenu(downed);return}
 const npc=nearestTalkableNPC();if(npc){speakNPC('Привет! Рад тебя видеть.');showDialog(npc);return}
 const car=nearestCar();if(car){drivingCar=car;car.userData.speed=0;player.visible=false;refreshCarHUD();toast('Ты сел: вперёд — газ, назад — тормоз/задний ход, влево и вправо — руль.');return}
 if(propertyInterior.visible&&activeProperty){if(player.position.distanceTo(new THREE.Vector3(0,0,4.5))<4.2){propertyInterior.visible=false;player.position.set(activeProperty.x,0,activeProperty.z+8);toast('Ты вышел из '+activeProperty.name);activeProperty=null;return}toast('Подойди к двери, чтобы выйти');return}
 const nearbyProperty=propertyMarkers.find(m=>m.position.distanceTo(player.position)<7);
 if(nearbyProperty){const p=nearbyProperty.data;const canEnter=(housing.ownedHomes||[]).includes(p.name)||housing.rentedHome===p.id;if(!canEnter){toast('Это чужая недвижимость. Оформи покупку или аренду в телефоне.');return}if(housing.rentedHome===p.id&&gameDay>housing.rentUntilDay){toast('Срок аренды закончился. Продли её через телефон.');return}enterProperty(p);return}
 if(!atHome&&player.position.distanceTo(homeMarker.position)<5){atHome=true;interior.visible=true;homeMarker.visible=false;player.position.set(0,0,0);toast('Ты дома. Можно отдохнуть и восстановить силы.');return}
 if(atHome){if(player.position.distanceTo(new THREE.Vector3(-3,0,-2))<4){playerState.health=Math.min(100,playerState.health+25);playerState.hunger=Math.max(0,playerState.hunger-8);playerState.thirst=Math.max(0,playerState.thirst-10);clockMinutes=(clockMinutes+480)%1440;gameDay+=1;policeShiftDone=false;updateHUD();toast('Ты поспал 8 часов и восстановил силы');save();return}if(player.position.distanceTo(new THREE.Vector3(3,0,-2))<4){const panel=document.createElement('div');panel.id='dialog';panel.className='panel';panel.innerHTML='<button class="close" id="storeClose">×</button><h2>Домашнее хранилище</h2><p>Переложи в хранилище еду и материалы.</p><select id="storageItem">'+Object.keys(inventory).map(k=>'<option value="'+k+'">'+k+' ('+inventory[k]+')</option>').join('')+'</select><button id="putStorage">Положить 1 предмет</button><button id="takeStorage">Забрать 1 предмет</button>';document.querySelector('#game').appendChild(panel);panel.querySelector('#storeClose').onclick=()=>panel.remove();panel.querySelector('#putStorage').onclick=()=>{const k=panel.querySelector('#storageItem').value;if(!inventory[k]){toast('Нет такого предмета');return}inventory[k]--;housing.storage.push(k);save();toast('Предмет убран домой')};panel.querySelector('#takeStorage').onclick=()=>{const k=panel.querySelector('#storageItem').value,i=housing.storage.indexOf(k);if(i<0){toast('В хранилище такого нет');return}housing.storage.splice(i,1);inventory[k]=(inventory[k]||0)+1;save();toast('Предмет забран')};return}atHome=false;interior.visible=false;homeMarker.visible=true;player.position.set(-8,0,15);toast('Ты вышел из дома');return}
 const metroDistance=Math.hypot(player.position.x-metroX,player.position.z-(metroZ-4));if(metroDistance<5){atMetro=true;metroInterior.visible=true;player.position.set(0,0,5.5);sfx('door');toast('Ты спустился на станцию метро');showMetroPanel();return}
 const nearbyStop=busStops.find(st=>st.position.distanceTo(player.position)<5);if(nearbyStop){showBusPanel(nearbyStop);return}
 const nearbyStore=storeMarkers.find(st=>st.position.distanceTo(player.position)<7);if(nearbyStore){currentShop=nearbyStore;atShop=true;shopInterior.visible=true;nearbyStore.door.rotation.y=-.95;player.position.set(0,0,4.2);sfx('door');toast('Ты вошёл: '+nearbyStore.name+'. Подойди к кассе или выходу.');return}
 // Подбор предметов: подойди к светящемуся предмету и нажми «ДЕЙСТВИЕ».
 const pickup=pickups.find(p=>p.active&&p.mesh.position.distanceTo(player.position)<3.2);
 if(pickup){sfx('pickup');pickup.active=false;scene.remove(pickup.mesh);if(pickup.kind==='money'){const amount=500;playerState.money+=amount;toast('Подобрано: '+amount+' ₽')}else if(pickup.kind==='water'){inventory.water++;toast('Подобрана бутылка воды')}else{inventory.food++;toast('Подобрана еда')}updateHUD();save();return}
 if(activePublicBuilding){
  publicInterior.visible=false;activePublicBuilding=null;document.querySelector('#buildingFloorPanel')?.classList.add('hidden');buildingActionPanel?.classList.add('hidden');player.position.set(0,0,0);
  toast('Ты вышел из здания на улицу');sfx('door');return;
 }
 const nearbyPublic=buildingMarkers.find(b=>Math.hypot(b.data.x-player.position.x,b.data.z-player.position.z)<12);
 if(nearbyPublic&&!atHome&&!atStation&&!atShop&&!atMetro){
  activePublicBuilding=nearbyPublic.data;activeBuildingFloor=1;buildPublicInterior(activePublicBuilding.type);finalizePublicInterior();renderBuildingFloors();buildingServiceAction();
  publicInterior.visible=true;player.position.set(0,0,4.5);sfx('door');
  toast('Ты вошёл: '+activePublicBuilding.name+'. Нажми «ДЕЙСТВИЕ», чтобы выйти.');return;
 }
 const door=worldDoors.find(d=>Math.hypot(d.x-player.position.x,d.z-player.position.z)<3.2);
 if(door){sfx('door');door.open=!door.open;door.mesh.rotation.y=door.open?-.95:0;toast(door.name+': '+(door.open?'дверь открыта':'дверь закрыта'));return}
 if(player.position.distanceTo(kiosk.position)<5){if(playerState.money>=60){playerState.money-=60;playerState.thirst=Math.min(100,playerState.thirst+25);toast('Куплена вода за 60 ₽. Жажда восстановлена.')}else toast('Недостаточно денег!');updateHUD()}
 else phone.classList.remove('hidden');
};

const facultySubjects={
 'Информационные технологии':['Программирование','Алгоритмы и структуры данных','Базы данных','Компьютерные сети','Математика','Проектная практика'],
 'Медицина':['Анатомия','Физиология','Биохимия','Основы диагностики','Фармакология','Клиническая практика'],
 'Юриспруденция':['Теория государства и права','Конституционное право','Гражданское право','Уголовное право','Процесс','Юридическая практика'],
 'Инженерия':['Высшая математика','Физика','Сопротивление материалов','Инженерная графика','Материаловедение','Проектирование'],
 'Экономика':['Микроэкономика','Макроэкономика','Статистика','Финансы','Бухгалтерский учёт','Экономический анализ'],
 'Педагогика':['Педагогика','Психология','Методика преподавания','Возрастная физиология','Дидактика','Педагогическая практика']
};
const weekDayNames=['Понедельник','Вторник','Среда','Четверг','Пятница'];
function getStudySubjects(){return facultySubjects[education.program]||[]}
function getDailyStudySchedule(day){
 const subjects=getStudySubjects();if(!subjects.length)return [];
 return [0,1,2].map(k=>subjects[(day*2+k+education.semester)%subjects.length]);
}
function renderStudySchedule(panel){
 const box=panel.querySelector('#studySchedule');if(!box)return;
 if(!education.program){box.innerHTML='<p>Сначала выбери факультет и поступи.</p>';return}
 const day=Math.max(0,Math.min(4,education.studyDay||0)),done=education.lessonsToday||0,classes=getDailyStudySchedule(day);
 box.innerHTML='<section class="studySchedule"><div class="studyHead"><b>Расписание · '+weekDayNames[day]+'</b><span>Неделя '+((education.attendance||0)+1)+'/7</span></div><div class="studyGrid">'+classes.map((subject,i)=>'<div class="studyLesson '+(i<done?'studied':'')+'"><small>'+(9+i*2)+':00–'+(11+i*2)+':00</small><b>'+subject+'</b><span>'+(i<done?'Посещено':'Занятие '+(i+1))+'</span></div>').join('')+'</div><p>Посещено занятий сегодня: '+done+'/3 · Всего недель семестра: 7</p><button id="attendLesson" '+(done>=3?'disabled':'')+'>НАЧАТЬ СЛЕДУЮЩЕЕ ЗАНЯТИЕ</button><div id="lessonQuiz"></div><button id="nextStudyDay" '+(done<3?'disabled':'')+'>ЗАВЕРШИТЬ УЧЕБНЫЙ ДЕНЬ</button></section>';
 const attend=box.querySelector('#attendLesson');if(attend)attend.onclick=()=>openUniversityLesson(panel);
 const next=box.querySelector('#nextStudyDay');if(next)next.onclick=()=>advanceUniversityDay(panel);
}

const universityQuestions={
 'Информационные технологии':[
  ['Что хранит переменная в программе?',['Значение данных','Только картинку','Сетевой кабель'],0],
  ['Для чего нужен SQL?',['Работа с базами данных','Монтаж видео','Настройка двигателя'],0],
  ['Что такое алгоритм?',['Последовательность шагов решения','Название процессора','Тип монитора'],0],
  ['Что делает маршрутизатор?',['Пересылает сетевые пакеты','Печатает документы','Хранит пароли на бумаге'],0],
  ['Что такое цикл в программировании?',['Повторение блока команд','Остановка компьютера','Формат изображения'],0],
  ['Зачем нужны тесты?',['Проверять корректность программы','Увеличивать яркость','Сжимать клавиатуру'],0]
 ],
 'Медицина':[
  ['Какой орган перекачивает кровь?',['Сердце','Печень','Желудок'],0],
  ['Что измеряет термометр?',['Температуру тела','Давление воздуха в лёгких','Уровень сахара'],0],
  ['Что нужно сделать перед осмотром пациента?',['Гигиена рук','Назначить лечение вслепую','Не задавать вопросы'],0],
  ['Как называется наука о лекарствах?',['Фармакология','Геология','Астрономия'],0],
  ['Что оценивают при первичном осмотре?',['Жалобы и основные показатели','Цвет одежды','Профессию родственников'],0],
  ['Что фиксируют в медицинской карте?',['Сведения об осмотре и лечении','Покупки пациента','Маршрут автобуса'],0]
 ],
 'Юриспруденция':[
  ['Что является основным законом государства?',['Конституция','Расписание автобусов','Договор аренды'],0],
  ['Что означает презумпция невиновности?',['Виновность должна быть доказана','Каждый обязан доказать невиновность','Суд не рассматривает доказательства'],0],
  ['Что такое договор?',['Соглашение сторон','Устное пожелание без условий','Список покупок'],0],
  ['Кто выносит судебное решение?',['Суд','Свидетель','Секретарь магазина'],0],
  ['Что такое доказательство?',['Сведения, подтверждающие обстоятельства','Любое предположение','Личное настроение'],0],
  ['Для чего нужен иск?',['Для обращения за судебной защитой','Для регистрации автомобиля','Для оплаты коммунальных услуг'],0]
 ],
 'Инженерия':[
  ['В какой единице измеряется сила?',['Ньютон','Ватт','Литр'],0],
  ['Что показывает масштаб чертежа?',['Соотношение размеров изображения и объекта','Цвет материала','Вес инструмента'],0],
  ['Для чего нужен коэффициент запаса прочности?',['Учесть допустимую нагрузку и риск разрушения','Изменить цвет детали','Уменьшить число чертежей'],0],
  ['Что такое допуск размера?',['Разрешённое отклонение','Название крепежа','Тип двигателя'],0],
  ['Что описывает электрическое сопротивление?',['Препятствие току','Скорость света','Массу проводника'],0],
  ['Зачем проверяют проект перед выпуском?',['Чтобы найти ошибки и риски','Чтобы скрыть расчёты','Чтобы убрать спецификацию'],0]
 ],
 'Экономика':[
  ['Что такое инфляция?',['Рост общего уровня цен','Снижение температуры','Увеличение числа магазинов'],0],
  ['Что такое спрос?',['Желание и возможность купить товар','Количество складов','Размер упаковки'],0],
  ['Что отражает бюджет?',['Доходы и расходы','Только погоду','Число сотрудников в офисе'],0],
  ['Что такое выручка?',['Доход от продаж до вычета расходов','Чистая прибыль всегда','Размер кредита'],0],
  ['Что показывает процентная ставка?',['Плату за использование денег','Курс автобуса','Срок гарантии'],0],
  ['Что такое себестоимость?',['Затраты на производство товара или услуги','Розничная цена всегда','Сумма налогов гражданина'],0]
 ],
 'Педагогика':[
  ['Что такое учебная цель?',['Планируемый результат обучения','Список мебели','Оценка погоды'],0],
  ['Для чего нужна обратная связь?',['Помогает понять прогресс и ошибки','Заменяет все занятия','Отменяет проверку знаний'],0],
  ['Что такое дидактика?',['Теория обучения','Наука о минералах','Раздел механики'],0],
  ['Что важно при планировании урока?',['Цели, содержание и методы','Только цвет доски','Количество окон'],0],
  ['Что помогает учитывать возраст учеников?',['Возрастная психология','Геодезия','Бухгалтерский учёт'],0],
  ['Что такое формирующее оценивание?',['Оценка прогресса в ходе обучения','Только итоговый диплом','Случайный выбор оценки'],0]
 ]
};
function openUniversityLesson(panel){
 if(!education.program||education.degree||education.semester>=8)return;
 const day=education.studyDay||0,idx=education.lessonsToday||0;
 if(idx>=3){toast('Все занятия на сегодня завершены');return}
 const subject=getDailyStudySchedule(day)[idx],bank=universityQuestions[education.program]||universityQuestions['Информационные технологии'];
 const q=bank[(day*3+idx+education.semester)%bank.length];
 const box=panel.querySelector('#lessonQuiz');
 if(!box)return;
 box.innerHTML='<section class="lessonQuiz"><small>ЗАНЯТИЕ · '+subject+'</small><h3>'+q[0]+'</h3>'+q[1].map((answer,i)=>'<button data-answer="'+i+'">'+answer+'</button>').join('')+'</section>';
 box.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>submitUniversityAnswer(panel,subject,q,Number(b.dataset.answer)));
}
function submitUniversityAnswer(panel,subject,q,answer){
 const correct=answer===q[2],day=education.studyDay||0;
 education.lessonsToday=(education.lessonsToday||0)+1;
 education.semesterQuality=(education.semesterQuality||0)+(correct?7:2);
 education.lessonLog=Array.isArray(education.lessonLog)?education.lessonLog:[];
 education.lessonLog.push({day:day+1,subject,semester:education.semester,attended:true,correct,grade:correct?5:3});
 education.lessonLog=education.lessonLog.slice(-120);
 education.subjectGrades=education.subjectGrades||{};education.subjectGrades[subject]=Math.round(((education.subjectGrades[subject]||0)+ (correct?5:3))/2);
 clockMinutes=(clockMinutes+120)%1440;playerState.hunger=Math.max(0,playerState.hunger-1.5);playerState.thirst=Math.max(0,playerState.thirst-2);
 const box=panel.querySelector('#lessonQuiz');box.innerHTML='<p class="quizResult">'+(correct?'Верно! Отличный ответ.':'Ответ неверный. Правильный ответ: '+q[1][q[2]])+'</p>';
 toast(correct?'Занятие пройдено: '+subject:'Занятие посещено, но допущена ошибка');
 renderStudySchedule(panel);updateHUD();save();
}

function attendUniversityLesson(panel){
 if(!education.program||education.degree||education.semester>=8){toast('Сейчас нельзя посещать занятия');return}
 if((education.lessonsToday||0)>=3){toast('Все занятия на сегодня завершены');return}
 const day=education.studyDay||0,idx=education.lessonsToday||0,subject=getDailyStudySchedule(day)[idx];
 education.lessonsToday=idx+1;education.semesterQuality=(education.semesterQuality||0)+1;
 education.lessonLog=Array.isArray(education.lessonLog)?education.lessonLog:[];
 education.lessonLog.push({day:day+1,subject,semester:education.semester,attended:true,grade:4+(Math.random()>.45?1:0)});
 education.lessonLog=education.lessonLog.slice(-120);
 clockMinutes=(clockMinutes+120)%1440;playerState.hunger=Math.max(0,playerState.hunger-1.5);playerState.thirst=Math.max(0,playerState.thirst-2);
 toast('Посещено занятие: '+subject);updateHUD();renderStudySchedule(panel);save();
}
function advanceUniversityDay(panel){
 if((education.lessonsToday||0)<3){toast('Сначала посети все три занятия');return}
 education.studyDay=(education.studyDay||0)+1;education.lessonsToday=0;gameDay++;clockMinutes=480;
 if(education.studyDay>=5){education.studyDay=0;education.attendance=(education.attendance||0)+1;toast('Учебная неделя завершена. Посещение: '+education.attendance+'/7')}
 else toast('Учебный день завершён. Завтра новые занятия.');
 updateHUD();renderStudySchedule(panel);save();
}

function showUniversityPanel(){
 const old=document.querySelector('#dialog');if(old)old.remove();
 const programOptions=Object.keys(studyPrograms).map(p=>'<option>'+p+'</option>').join('');
 const panel=document.createElement('div');panel.id='dialog';panel.className='panel';
 panel.innerHTML='<button class="close" id="uniClose">×</button><h2>Московский университет</h2><p>Учебная часть и студенческий офис</p><div id="uniText"></div><div id="studySchedule"></div><select id="programSelect">'+programOptions+'</select><button id="enroll">Поступить на программу</button><button id="attend">Посетить занятие по расписанию</button><button id="exam">Сдать экзамены за семестр</button><button id="dorm">Общежитие: заселиться / продлить</button><button id="uniLeave">Выйти из университета</button>';
 document.querySelector('#game').appendChild(panel);
 const info=()=>{const p=education.program;panel.querySelector('#uniText').innerHTML='Образование: <b>'+(education.degree||'Среднее')+'</b><br>Факультет: '+(p||'не выбран')+'<br>Семестр: '+education.semester+'/8<br>Посещено учебных недель: '+(education.attendance||0)+'/7<br>Последняя оценка: '+(education.lastGrade||'—')+'<br>Стипендия: '+(education.scholarship?'назначена':'не назначена')+'<br>Общежитие: '+(education.dormitory?'место закреплено':'не заселён')+'<p>Для допуска к экзамену нужно посетить минимум 5 учебных недель. Семестр стоит '+(p?studyPrograms[p].fee.toLocaleString('ru-RU'):'—')+' ₽.</p>'};info();renderStudySchedule(panel);
 panel.querySelector('#uniClose').onclick=()=>panel.remove();panel.querySelector('#uniLeave').onclick=()=>{panel.remove();atUniversity=false;universityInterior.visible=false;universityBody.visible=true;player.position.set(universityX,0,universityZ-9)};
 panel.querySelector('#enroll').onclick=()=>{const chosen=panel.querySelector('#programSelect').value;if(education.degree){panel.querySelector('#uniText').textContent='У тебя уже есть образование: '+education.degree+'. Можно устроиться на соответствующую работу.';return}if(education.program&&education.program!==chosen&&education.semester>0){panel.querySelector('#uniText').textContent='Ты уже начал обучение по программе «'+education.program+'». Сначала закончи её.';return}education.program=chosen;education.semester=education.semester||0;education.attendance=education.attendance||0;panel.querySelector('#uniText').innerHTML='Заявление принято. Направление: <b>'+chosen+'</b>. Теперь посещай занятия, затем сдавай экзамены.';info();save()};
 panel.querySelector('#attend').onclick=()=>{if(!education.program){panel.querySelector('#uniText').textContent='Сначала поступи на факультет.';return}renderStudySchedule(panel);panel.querySelector('#uniText').textContent='Посещай три занятия каждый учебный день, пять дней в неделю. По завершении пяти дней засчитывается учебная неделя.'};
 panel.querySelector('#exam').onclick=()=>{if(!education.program){panel.querySelector('#uniText').textContent='Сначала поступи на факультет.';return}if((education.attendance||0)<5){panel.querySelector('#uniText').textContent='Недостаточно посещений. Нужно минимум 5 учебных недель из 7.';return}if(education.semester>=8||education.degree){panel.querySelector('#uniText').textContent='Ты уже окончил университет.';return}const course=studyPrograms[education.program];if(playerState.money<course.fee){panel.querySelector('#uniText').textContent='Не хватает денег на оплату семестра: '+course.fee.toLocaleString('ru-RU')+' ₽.';return}playerState.money-=course.fee;const attendanceBonus=education.attendance>=7?1:education.attendance===6?0: -1;const grade=Math.max(3,Math.min(5,Math.round(2+(education.semesterQuality||0)/245)+attendanceBonus));education.lastGrade=grade;education.semester++;education.attendance=0;education.studyDay=0;education.lessonsToday=0;education.semesterQuality=0;education.scholarship=grade>=4;if(education.scholarship){playerState.money+=2500}if(education.semester===8){education.degree=course.degree;panel.querySelector('#uniText').innerHTML='Поздравляем! Ты сдал выпускные экзамены на <b>'+grade+'</b> и получил диплом: <b>'+education.degree+'</b>.'}else panel.querySelector('#uniText').innerHTML='Семестр закрыт! Оценка: <b>'+grade+'</b>. '+(education.scholarship?'Назначена стипендия 2 500 ₽.':'Стипендия не назначена.')+' Следующий семестр открыт.';updateHUD();info();save()};
 panel.querySelector('#dorm').onclick=()=>{if(!education.program){panel.querySelector('#uniText').textContent='Сначала поступи в университет.';return}if(!education.dormitory){education.dormitory=true;panel.querySelector('#uniText').textContent='Тебе предоставлено место в студенческом общежитии. Проживание стоит 1 500 ₽ за 7 игровых дней.'}else if(playerState.money>=1500){playerState.money-=1500;gameDay+=7;panel.querySelector('#uniText').textContent='Оплачено проживание в общежитии на следующие 7 игровых дней.';updateHUD()}else{panel.querySelector('#uniText').textContent='Не хватает 1 500 ₽ на продление проживания.';return}info();save()};
}
document.querySelector('#closePhone').onclick=()=>phone.classList.add('hidden');
document.querySelector('#openPhone').onclick=()=>phone.classList.toggle('hidden');
document.querySelector('#quickFood').onclick=()=>{if(inventory.food>0){inventory.food--;playerState.hunger=Math.min(100,playerState.hunger+35);toast('Ты съел еду');updateHUD();save()}else toast('В сумке нет еды')};
document.querySelector('#quickWater').onclick=()=>{if(inventory.water>0){inventory.water--;playerState.thirst=Math.min(100,playerState.thirst+40);toast('Ты выпил воду');updateHUD();save()}else toast('В сумке нет воды')};
function buyHome(name,price){if(playerState.money<price){toast('Пока недостаточно денег для покупки');return}playerState.money-=price;housing.current=name;housing.owned=true;updateHUD();toast('Поздравляем с покупкой: '+name);save()}
document.querySelectorAll('[data-app]').forEach(b=>b.onclick=()=>{const app=b.dataset.app,el=document.querySelector('#phoneContent');if(app==='profile')el.textContent=characterName+' • 18 лет • Москва. Деньги: '+playerState.money+' ₽. Здоровье: '+playerState.health+'%. Любимый клуб: Спартак Москва.';if(app==='work'){
 const options=Object.keys(careerData).map(j=>{const c=careerData[j],locked=c.degree&&(!education.degree||education.program!==c.degree);return '<option value="'+j+'">'+j+' — '+c.salary.toLocaleString('ru-RU')+' ₽/смена'+(locked?' (нужен диплом: '+c.degree+')':'')+'</option>'}).join('');
 const current=careerData[currentCareer];
 el.innerHTML='<b>Центр карьеры и занятости</b><p>Текущая работа: '+currentCareer+'</p><p>Работодатель: '+(employment.employer||'нет')+' · ставка: '+(current?current.salary.toLocaleString('ru-RU')+' ₽/смена':'—')+'</p><p>'+employmentSummary()+'</p><p>Смен сегодня: '+(employment.lastShiftDay===gameDay?employment.shiftsToday:0)+'/1 · рабочий день — 8 часов · между сменами требуется отдых.</p><select id="careerSelect">'+options+'</select><button id="applyCareer">Подписать трудовой договор</button><button id="workShift">Начать полноценную смену (8 часов)</button><button id="quitCareer">Уволиться</button><h3>История трудоустройства</h3><div>'+(employment.history.slice(0,8).map(x=>'<p>День '+x.day+': '+x.text+(x.amount?' · '+x.amount.toLocaleString('ru-RU')+' ₽':'')+'</p>').join('')||'Записей пока нет')+'</div><div id="activeWorkShift"></div><p>Специализированные профессии требуют диплома соответствующего направления. За смены начисляется опыт, рост опыта повышает должность и оплату.</p><p>Полиция: '+(policeCareer?'служишь в патруле':'оформление в отделении полиции')+'</p>';
 if(employment.activeShift)renderActiveWorkShift(el);
 el.querySelector('#applyCareer').onclick=()=>{if(employment.activeShift){toast('Сначала заверши текущую смену');return}const job=el.querySelector('#careerSelect').value,c=careerData[job],req=c.degree;if(req&&(!education.degree||!education.program||education.program!==req)){toast('Для этой профессии нужен диплом: '+req);return}currentCareer=job;employment.level=1;employment.xp=0;employment.performance=70;employment.discipline=100;employment.shiftsToday=0;employment.lastShiftDay=0;employment.contractDays=30;employment.employer=c.employer||job;employment.hiredDay=gameDay;employment.careerTitle='Стажёр';recordEmploymentEvent('Подписан договор: '+job+' в организации «'+employment.employer+'»');gameProgress.firstJob=true;updateObjectives();toast('Договор подписан: '+job);save()};
 el.querySelector('#workShift').onclick=()=>startEmploymentShift(el);
 el.querySelector('#quitCareer').onclick=()=>{if(employment.activeShift){toast('Нельзя уволиться посреди смены');return}if(currentCareer==='Без работы'){toast('Ты сейчас не работаешь');return}recordEmploymentEvent('Увольнение с должности: '+currentCareer);currentCareer='Без работы';employment.employer='';employment.contractDays=0;employment.careerTitle='Безработный';employment.shiftsToday=0;toast('Ты уволился. Можно искать новую вакансию.');save()};
}if(app==='shop'){el.innerHTML='<b>Сеть магазинов Москвы</b><p>Выбери магазин:</p>'+Object.keys(shopCatalog).map(t=>'<button data-storetype="'+t+'">'+t+'</button>').join('');el.querySelectorAll('[data-storetype]').forEach(b=>b.onclick=()=>renderShop(el,b.dataset.storetype))}if(app==='social')renderSocialApp(el);if(app==='inventory'){el.innerHTML='<b>Инвентарь Кирилла</b><p>'+Object.entries(inventory).map(([k,v])=>k+': '+v).join('<br>')+'</p><p>Домашнее хранилище: '+housing.storage.length+' предметов</p>'}if(app==='needs'){el.innerHTML='Голод: '+Math.round(playerState.hunger)+'% · Жажда: '+Math.round(playerState.thirst)+'%<br>В сумке: вода '+inventory.water+' · еда '+inventory.food+'<br><button id="eatFood">Съесть еду</button><button id="drinkWater">Выпить воду</button>';el.querySelector('#eatFood').onclick=()=>{if(inventory.food>0){inventory.food--;playerState.hunger=Math.min(100,playerState.hunger+35);toast('Ты перекусил');save()}else toast('В сумке нет еды')};el.querySelector('#drinkWater').onclick=()=>{if(inventory.water>0){inventory.water--;playerState.thirst=Math.min(100,playerState.thirst+40);toast('Ты выпил воды');save()}else toast('В сумке нет воды')}}
if(app==='housing')renderHousing(el);
if(app==='wardrobe'){el.innerHTML='Выбери цвет куртки:<select id="wardrobeColor"><option value="blue">Синяя</option><option value="black">Чёрная</option><option value="red">Красная</option><option value="green">Зелёная</option></select><button id="wearColor">Надеть</button>';el.querySelector('#wearColor').onclick=()=>{const c=el.querySelector('#wardrobeColor').value;jacket.color.setHex(appearanceColors.clothes[c]);const a=JSON.parse(localStorage.getItem('moscowlife_appearance')||'{}');a.name=characterName;a.clothes=c;localStorage.setItem('moscowlife_appearance',JSON.stringify(a));toast('Одежда изменена');};}
if(app==='save')save()});
const runButton=document.querySelector('#run');
runButton.addEventListener('pointerdown',e=>{e.preventDefault();runButton.setPointerCapture(e.pointerId);running=true;runButton.classList.add('pressed')});
function stopRun(){running=false;runButton.classList.remove('pressed')}
runButton.addEventListener('pointerup',stopRun);runButton.addEventListener('pointercancel',stopRun);runButton.addEventListener('lostpointercapture',stopRun);
document.querySelector('#jump').onclick=()=>{if(player.position.y<.03){initAudio();sfx('jump');player.userData.vy=5.5;toast('Прыжок')}};
document.querySelector('#fight').onclick=()=>{initAudio();meleeAttack()};
const blockButton=document.createElement('button');blockButton.id='block';blockButton.className='controlFight';blockButton.textContent='🛡 БЛОК';document.querySelector('.rightbuttons').insertBefore(blockButton,document.querySelector('#weapon'));blockButton.addEventListener('pointerdown',e=>{e.preventDefault();setCombatBlock(true)});['pointerup','pointercancel','pointerleave'].forEach(ev=>blockButton.addEventListener(ev,()=>setCombatBlock(false)));
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='q')setCombatBlock(true)});addEventListener('keyup',e=>{if(e.key.toLowerCase()==='q')setCombatBlock(false)});
const weaponButton=document.querySelector('#weapon');
function switchWeapon(){initAudio();sfx('click');weaponEquipped=!weaponEquipped;weaponMesh.visible=weaponEquipped;weaponButton.textContent=weaponEquipped?'🔫 ПИСТОЛЕТ':'🔄 КУЛАКИ';weaponButton.setAttribute('aria-label',weaponEquipped?'Выбрать кулаки':'Достать пистолет');toast(weaponEquipped?'Выбран пистолет':'Выбраны кулаки')}
weaponButton.onclick=switchWeapon;
document.querySelector('#fire').onclick=()=>{initAudio();shoot()};

const stick=document.querySelector('#stick'),knob=document.querySelector('#knob');let stickId=null;
stick.addEventListener('pointerdown',e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);moveStick(e)});
stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)moveStick(e)});
function moveStick(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,len=Math.min(38,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);moveX=Math.cos(a)*len/38;moveY=Math.sin(a)*len/38;knob.style.transform=`translate(${moveX*38}px,${moveY*38}px)`}
function resetStick(){stickId=null;moveX=moveY=0;knob.style.transform='translate(0,0)'}stick.addEventListener('pointerup',resetStick);stick.addEventListener('pointercancel',resetStick);
let lookPointer=null,lastLookX=0,lastLookY=0;
renderer.domElement.addEventListener('pointerdown',e=>{if(e.clientX<innerWidth*.38)return;lookPointer=e.pointerId;lastLookX=e.clientX;lastLookY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});
renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerId!==lookPointer)return;camYaw-=(e.clientX-lastLookX)*.006;camPitch=Math.max(-.05,Math.min(.75,camPitch+(e.clientY-lastLookY)*.003));lastLookX=e.clientX;lastLookY=e.clientY});
renderer.domElement.addEventListener('pointerup',()=>lookPointer=null);renderer.domElement.addEventListener('pointercancel',()=>lookPointer=null);
addEventListener('keydown',e=>{if(e.key==='w'||e.key==='ArrowUp')moveY=-1;if(e.key==='s'||e.key==='ArrowDown')moveY=1;if(e.key==='a'||e.key==='ArrowLeft')moveX=-1;if(e.key==='d'||e.key==='ArrowRight')moveX=1;if(e.key==='Shift'){running=true;}if(e.code==='Space'){if(player.position.y<.03)player.userData.vy=5.5}if(e.key.toLowerCase()==='f')meleeAttack();if(e.key.toLowerCase()==='r'){weaponEquipped=!weaponEquipped;weaponMesh.visible=weaponEquipped}if(e.key.toLowerCase()==='g')shoot();if(e.key.toLowerCase()==='e')document.querySelector('#interact').click();if(e.key.toLowerCase()==='p')phone.classList.toggle('hidden')});
addEventListener('keyup',e=>{if(['w','s','ArrowUp','ArrowDown'].includes(e.key))moveY=0;if(['a','d','ArrowLeft','ArrowRight'].includes(e.key))moveX=0;if(e.key==='Shift')running=false;if(e.key==='Escape'&&document.body.classList.contains('playing')){phone.classList.add('hidden');active=false;document.body.classList.remove('playing');menu.classList.remove('hidden');refreshSaveButton()}});
const mapCanvas=document.querySelector('#minimap'),mapCtx=mapCanvas?.getContext('2d');
function drawMinimap(){if(!mapCtx)return;const c=mapCtx,w=mapCanvas.width,h=mapCanvas.height,scale=w/220;c.clearRect(0,0,w,h);c.fillStyle='#31443f';c.fillRect(0,0,w,h);
 const xy=(x,z)=>[(x+110)*scale,(z+110)*scale];
 c.fillStyle='#397d9c';let r=xy(-95,66);c.fillRect(r[0],r[1],190*scale,24*scale);
 c.fillStyle='#747a78';for(const [x,z,ww,dd] of [[0,0,180,13],[0,0,13,180],[0,-42,180,10],[-42,0,10,180],[42,0,10,180]]){r=xy(x-ww/2,z-dd/2);c.fillRect(r[0],r[1],ww*scale,dd*scale)}
 c.fillStyle='#4b7650';for(const [x,z,ww,dd] of [[-65,-12,34,26],[62,54,30,18]]){r=xy(x-ww/2,z-dd/2);c.fillRect(r[0],r[1],ww*scale,dd*scale)}
 c.fillStyle='#c78a52';for(const st of storeMarkers){const q=xy(st.position.x,st.position.z);c.fillRect(q[0]-3,q[1]-3,6,6)}
 c.fillStyle='#56c4df';for(const st of busStops){const q=xy(st.position.x,st.position.z);c.beginPath();c.arc(q[0],q[1],3,0,Math.PI*2);c.fill()}
 c.fillStyle='#d94b4b';{const q=xy(metroX,metroZ-4);c.fillRect(q[0]-4,q[1]-4,8,8)}
 c.fillStyle='#c9c4b8';for(const b of blocks){const q=xy(b.position.x,b.position.z);c.fillRect(q[0]-2,q[1]-2,4,4)}
 c.fillStyle='#e3b85c';for(const n of npcs){if(n.downed)continue;const q=xy(n.group.position.x,n.group.position.z);c.fillRect(q[0]-1,q[1]-1,2,2)}
 const q=xy(player.position.x,player.position.z);c.fillStyle='#fff';c.beginPath();c.arc(q[0],q[1],5,0,Math.PI*2);c.fill();c.strokeStyle='#9e302f';c.lineWidth=2;c.stroke();
}

// Полноценная обзорная карта: районы, магистрали, POI и постановка маршрутной цели.
let worldWaypoint=null;
const waypointMarker=new THREE.Group();scene.add(waypointMarker);waypointMarker.visible=false;
const wpRing=new THREE.Mesh(new THREE.TorusGeometry(2.2,.22,8,24),new THREE.MeshBasicMaterial({color:0xffd15c}));
wpRing.rotation.x=Math.PI/2;wpRing.position.y=.35;waypointMarker.add(wpRing);
const wpBeam=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,5,8),new THREE.MeshBasicMaterial({color:0xffd15c,transparent:true,opacity:.65}));
wpBeam.position.y=2.8;waypointMarker.add(wpBeam);

// Этап 14: поисковый справочник карты — районы, улицы, адресные ориентиры.
const mapDirectory=[
 ...districtLabels.map(d=>({name:d[0],address:'Район Москвы',x:d[1],z:d[2],kind:'Район'})),
 ...streetDirectory.map(s=>({name:s[0],address:streetAddressBook[s[0]]||('улица '+s[0]+', Москва'),x:s[1],z:s[2],kind:'Улица'})),
 ...cityPOIs.map(p=>({name:p.name,address:p.address,x:p.x,z:p.z,kind:'Ориентир'})),
 ...publicBuildings.map(b=>({name:b.name,address:publicBuildingAddresses[b.name]||('Москва · '+b.name),x:b.x,z:b.z,kind:'Здание'}))
];
function renderMapDirectory(query=''){
 const el=document.querySelector('#worldMapResults');if(!el)return;
 const q=query.trim().toLocaleLowerCase('ru');
 const results=mapDirectory.filter(d=>(mapCategory==='all'||d.kind===mapCategory)&&(!q||(d.name+' '+d.address+' '+d.kind).toLocaleLowerCase('ru').includes(q))).slice(0,14);
 const countLabel=document.querySelector('#worldMapInfo');if(countLabel)countLabel.textContent='Найдено: '+results.length+' · всего объектов: '+mapDirectory.length;
 el.innerHTML=results.map((d,i)=>'<button class="mapResult" data-map-result="'+i+'"><b>'+d.name+'</b><small>'+d.kind+' · '+d.address+'</small></button>').join('')||'<span>Ничего не найдено</span>';
 el.querySelectorAll('[data-map-result]').forEach((b,i)=>b.addEventListener('click',()=>{
  const d=results[i];setWorldMapTarget(d.x,d.z,d.name);
  const selectedKind=document.querySelector('#mapSelectedInfo');if(selectedKind)selectedKind.textContent='Выбрано: '+d.kind+' · '+d.address;
  const info=document.querySelector('#worldMapAddress');if(info)info.textContent=d.name+' · '+d.address+' · Маршрут отмечен.';
 }));
}
document.querySelector('#worldMapSearch')?.addEventListener('input',e=>renderMapDirectory(e.target.value));


// Этапы 21–28: расширенные инструменты навигации и слои карты.
let mapZoom=1,mapCenterX=0,mapCenterZ=0,mapCategory='all';
const mapSavedPoints=JSON.parse(localStorage.getItem('moscowlife_map_points')||'[]');
let mapRouteCheckpoints=[];
function mapWorldToCanvas(x,z,w,h){
 const span=900/mapZoom;
 return [((x-mapCenterX+span/2)/span)*w,((z-mapCenterZ+span/2)/span)*h];
}
function mapCanvasToWorld(px,pz,w,h){
 const span=900/mapZoom;
 return [mapCenterX-span/2+px/w*span,mapCenterZ-span/2+pz/h*span];
}
function mapLayer(id){return document.querySelector('#'+id)?.checked!==false}
function renderSavedMapPoints(){
 const el=document.querySelector('#mapSavedPoints');if(!el)return;
 el.innerHTML='<b>Избранные точки</b> '+(mapSavedPoints.length?mapSavedPoints.map((p,i)=>'<button data-fav="'+i+'">'+p.name+'</button>').join(''):'<small>Пока нет сохранённых мест</small>');
 el.querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>{const p=mapSavedPoints[Number(b.dataset.fav)];setWorldMapTarget(p.x,p.z,p.name);});
}
function setWorldMapTarget(x,z,name='Выбранная точка'){
 worldWaypoint={x,z};waypointMarker.position.set(x,0,z);waypointMarker.visible=true;localStorage.setItem('moscowlife_active_map_route',JSON.stringify({x,z,name}));
 mapRouteCheckpoints=[{x:(player.position.x+x)/2,z:(player.position.z+z)/2},{x,z}];
 const info=document.querySelector('#worldMapAddress');if(info)info.textContent=name+' · маршрут установлен';
 drawWorldMap();renderMapDistrictInfo(x,z);renderMapSelectedInfo(name,x,z);toast('Маршрут установлен: '+name);
}
function refreshNearestMapPlaces(){
 const el=document.querySelector('#mapNearest');if(!el)return;
 const near=mapDirectory.map(p=>({...p,distance:Math.hypot(p.x-player.position.x,p.z-player.position.z)})).sort((a,b)=>a.distance-b.distance).slice(0,3);
 el.innerHTML='<b>Ближайшие места</b> '+near.map(p=>'<button data-near="'+p.name.replace(/"/g,'&quot;')+'">'+p.name+' · '+Math.round(p.distance)+' м</button>').join('');
 el.querySelectorAll('[data-near]').forEach(b=>b.onclick=()=>{const p=near.find(x=>x.name===b.dataset.near);if(p)setWorldMapTarget(p.x,p.z,p.name)});
}
document.querySelector('#mapCategory')?.addEventListener('change',e=>{mapCategory=e.target.value;drawWorldMap()});
['layerDistricts','layerPOI','layerBuildings','layerRoute'].forEach(id=>document.querySelector('#'+id)?.addEventListener('change',drawWorldMap));
document.querySelector('#mapZoomIn')?.addEventListener('click',()=>{mapZoom=Math.min(3,mapZoom+.25);drawWorldMap()});
document.querySelector('#mapZoomOut')?.addEventListener('click',()=>{mapZoom=Math.max(.75,mapZoom-.25);drawWorldMap()});
document.querySelector('#mapCenterPlayer')?.addEventListener('click',()=>{mapCenterX=player.position.x;mapCenterZ=player.position.z;drawWorldMap()});
document.querySelector('#mapSavePoint')?.addEventListener('click',()=>{
 if(!worldWaypoint){toast('Сначала выбери точку на карте');return}
 const name=prompt('Название сохранённой точки:','Моё место');if(!name)return;
 mapSavedPoints.push({name:name.slice(0,40),x:worldWaypoint.x,z:worldWaypoint.z});
 localStorage.setItem('moscowlife_map_points',JSON.stringify(mapSavedPoints));renderSavedMapPoints();toast('Точка сохранена');
});

function drawWorldMap(){
 const canvas=document.querySelector('#worldMapCanvas');if(!canvas)return;
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const xy=(x,z)=>mapWorldToCanvas(x,z,w,h),p0=xy(-450,-450),p1=xy(450,450);
 ctx.fillStyle='#455a49';ctx.fillRect(0,0,w,h);
 // Этап 47: координатная сетка обзорной карты.
 if(document.querySelector('#mapGridToggle')?.checked){ctx.strokeStyle='rgba(235,225,190,.18)';ctx.lineWidth=1;for(let v=-400;v<=400;v+=50){let a=xy(v,-450),b=xy(v,450),c=xy(-450,v),d=xy(450,v);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.moveTo(c[0],c[1]);ctx.lineTo(d[0],d[1]);ctx.stroke()}}
 // Stage 22: switchable visual layers.
 if(mapLayer('layerPOI')){ctx.fillStyle='#397d9c';let p=xy(-450,66);ctx.fillRect(p[0],p[1],900/mapZoom*w/900,24/mapZoom*h/900)}
 ctx.fillStyle='#747a78';
 for(let q=-3;q<=3;q++){let v=q*110,p=xy(v,-450),p2=xy(v,450);ctx.fillRect(p[0]-3,p[1],6,p2[1]-p[1]);p=xy(-450,v);p2=xy(450,v);ctx.fillRect(p[0],p[1]-3,p2[0]-p[0],6)}
 if(mapLayer('layerDistricts')){ctx.fillStyle='#4b7650';for(const [x,z,ww,dd] of [[-65,-12,34,26],[62,54,30,18],[-220,0,48,42],[-110,220,48,42],[220,110,48,42],[330,220,48,42],[-330,-220,48,42]]){const p=xy(x-ww/2,z-dd/2),q=xy(x+ww/2,z+dd/2);ctx.fillRect(p[0],p[1],q[0]-p[0],q[1]-p[1])}}
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 12px sans-serif';ctx.fillStyle='#f0dfb5';
 if(mapLayer('layerDistricts')&&document.querySelector('#mapNamesToggle')?.checked!==false)for(const [name,x,z] of districtLabels){const p=xy(x,z);if(p[0]>0&&p[0]<w&&p[1]>0&&p[1]<h)ctx.fillText(name,p[0],p[1])}
 // Этап 76: условные границы районов на обзорной карте.
 if(mapLayer('layerDistricts')){
  ctx.save();ctx.strokeStyle='rgba(245,232,198,.34)';ctx.lineWidth=1;ctx.setLineDash([4,5]);
  for(const [name,x,z] of districtLabels){const a=xy(x-48,z-48),b=xy(x+48,z+48);ctx.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1])}
  ctx.restore();
 }

 if(mapLayer('layerPOI')){ctx.fillStyle='#e2b45a';for(const poi of cityPOIs){const p=xy(poi.x,poi.z);ctx.beginPath();ctx.arc(p[0],p[1],5,0,Math.PI*2);ctx.fill()}}
 // Этап 66: подписи улиц на обзорной карте.
 if(document.querySelector('#mapStreetNamesToggle')?.checked!==false){
  ctx.font='10px sans-serif';ctx.fillStyle='rgba(255,245,220,.9)';
  for(const s of streetDirectory){const p=xy(s[1],s[2]);if(p[0]>8&&p[0]<w-8&&p[1]>8&&p[1]<h-8)ctx.fillText(s[0],p[0],p[1]-7)}
 }
 // Этап 67: подписи достопримечательностей.
 if(document.querySelector('#mapPoiNamesToggle')?.checked!==false&&mapLayer('layerPOI')){
  ctx.font='bold 10px sans-serif';ctx.fillStyle='#ffe0a0';
  for(const poi of cityPOIs){const p=xy(poi.x,poi.z);if(p[0]>8&&p[0]<w-8&&p[1]>8&&p[1]<h-8)ctx.fillText(poi.name,p[0]+7,p[1]+10)}
 }

 if(mapLayer('layerBuildings')){ctx.fillStyle='#c8d6e0';for(const b of publicBuildings){const p=xy(b.x,b.z);ctx.fillRect(p[0]-3,p[1]-3,6,6)}}
 const here=xy(player.position.x,player.position.z);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(here[0],here[1],7,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#9e302f';ctx.lineWidth=3;ctx.stroke();
 if(worldWaypoint&&mapLayer('layerRoute')){const goal=xy(worldWaypoint.x,worldWaypoint.z);ctx.strokeStyle='#ffd15c';ctx.lineWidth=4;ctx.setLineDash([10,7]);ctx.beginPath();ctx.moveTo(here[0],here[1]);ctx.lineTo(goal[0],goal[1]);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(goal[0],goal[1],9,0,Math.PI*2);ctx.stroke()}
 const coord=document.querySelector('#mapCoordinates');if(coord)coord.textContent='Координаты игрока: '+Math.round(player.position.x)+', '+Math.round(player.position.z)+' · масштаб ×'+mapZoom.toFixed(2);renderMapCompass(ctx,w);renderMapScale(ctx,w,h);
 // Этап 86: текстовое направление компаса для доступности и быстрого чтения.
 const compassText=document.querySelector('#mapCompassText');if(compassText)compassText.textContent='Ориентация карты: север сверху · игрок отмечен белой точкой';

}

// Этап 68: сохранение положения и масштаба карты на устройстве.
function saveWorldMapView(){
 const view={x:mapCenterX,z:mapCenterZ,zoom:mapZoom};
 localStorage.setItem('moscowlife_map_view',JSON.stringify(view));
 toast('Вид карты сохранён');
}
function loadWorldMapView(){
 try{
  const v=JSON.parse(localStorage.getItem('moscowlife_map_view')||'null');
  if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.z)||!Number.isFinite(v.zoom)){toast('Сохранённый вид не найден');return}
  mapCenterX=v.x;mapCenterZ=v.z;mapZoom=Math.max(.75,Math.min(3,v.zoom));drawWorldMap();toast('Сохранённый вид восстановлен');
 }catch(e){toast('Не удалось восстановить вид карты')}
}
// Этап 69: поиск ближайшей улицы по условным координатам.
function showNearestMapStreet(){
 const near=streetDirectory.map(s=>({name:s[0],distance:Math.hypot(s[1]-player.position.x,s[2]-player.position.z)})).sort((a,b)=>a.distance-b.distance)[0];
 const el=document.querySelector('#mapStreetInfo');
 if(el)el.textContent=near?'Ближайшая улица: '+near.name+' · примерно '+Math.round(near.distance)+' игровых метров':'Улицы не найдены';
}
// Этап 70: подробная сводка текущего маршрута.
function showMapRouteDetails(){
 const el=document.querySelector('#mapRouteDetailsInfo');if(!el)return;
 if(!worldWaypoint){el.textContent='Маршрут не выбран.';return}
 const d=Math.hypot(worldWaypoint.x-player.position.x,worldWaypoint.z-player.position.z);
 const target=localStorage.getItem('moscowlife_active_map_route');
 let name='Выбранная точка';try{if(target)name=JSON.parse(target).name||name}catch(e){}
 el.textContent='Цель: '+name+' · расстояние по прямой: '+Math.round(d)+' игровых метров · направление: '+routeBearing();
}
// Этап 71: быстрая информация о ближайшем районе.
function showNearestMapDistrict(){
 const d=districtLabels.reduce((best,item)=>Math.hypot(item[1]-player.position.x,item[2]-player.position.z)<Math.hypot(best[1]-player.position.x,best[2]-player.position.z)?item:best,districtLabels[0]);
 const el=document.querySelector('#mapStreetInfo');if(el)el.textContent='Ближайший район: '+d[0]+' · условные координаты '+d[1]+', '+d[2];
}
// Этап 72: проверка границ игровой карты и подсказка о выходе за область.
function updateMapBoundsHint(){
 const el=document.querySelector('#mapCoordinates');if(!el)return;
 const outside=Math.abs(player.position.x)>450||Math.abs(player.position.z)>450;
 el.textContent+=' · '+(outside?'За пределами условной карты':'В пределах игровой карты');
}
// Этап 73: быстрый переход к ближайшей достопримечательности.
function setNearestLandmarkTarget(){
 const p=cityPOIs.reduce((best,item)=>Math.hypot(item.x-player.position.x,item.z-player.position.z)<Math.hypot(best.x-player.position.x,best.z-player.position.z)?item:best,cityPOIs[0]);
 if(p)setWorldMapTarget(p.x,p.z,p.name);
}
// Этап 74: отображение ближайшего общественного здания в справочной панели.
function showNearestPublicBuilding(){
 const b=publicBuildings.reduce((best,item)=>Math.hypot(item.x-player.position.x,item.z-player.position.z)<Math.hypot(best.x-player.position.x,best.z-player.position.z)?item:best,publicBuildings[0]);
 const el=document.querySelector('#mapStreetInfo');if(el)el.textContent=b?'Ближайшее здание: '+b.name+' · '+Math.round(Math.hypot(b.x-player.position.x,b.z-player.position.z))+' игровых метров':'Здания не найдены';
}
// Этап 75: события новых инструментов карты.
document.querySelector('#mapSaveView')?.addEventListener('click',saveWorldMapView);
document.querySelector('#mapLoadView')?.addEventListener('click',loadWorldMapView);
document.querySelector('#mapNearestStreet')?.addEventListener('click',showNearestMapStreet);
document.querySelector('#mapRouteDetails')?.addEventListener('click',showMapRouteDetails);
document.querySelector('#mapNearestDistrict')?.addEventListener('click',showNearestMapDistrict);
document.querySelector('#mapNearestLandmark')?.addEventListener('click',setNearestLandmarkTarget);
document.querySelector('#mapNearestBuilding')?.addEventListener('click',showNearestPublicBuilding);

['mapStreetNamesToggle','mapPoiNamesToggle'].forEach(id=>document.querySelector('#'+id)?.addEventListener('change',drawWorldMap));


// Этап 77: список районов с выбором района как цели.
function showMapDistrictList(){
 const el=document.querySelector('#mapNearbyResults');if(!el)return;
 el.innerHTML='<b>Районы Москвы</b>'+districtLabels.map((d,i)=>'<button data-district-index="'+i+'">'+d[0]+'</button>').join('');
 el.querySelectorAll('[data-district-index]').forEach(btn=>btn.addEventListener('click',()=>{
  const d=districtLabels[Number(btn.dataset.districtIndex)];setWorldMapTarget(d[1],d[2],d[0]);renderMapDistrictInfo(d[1],d[2]);
 }));
}
// Этап 78: список улиц с возможностью построить маршрут к условной точке улицы.
function showMapStreetList(){
 const el=document.querySelector('#mapNearbyResults');if(!el)return;
 el.innerHTML='<b>Улицы и проспекты</b>'+streetDirectory.map((s,i)=>'<button data-street-index="'+i+'">'+s[0]+'</button>').join('');
 el.querySelectorAll('[data-street-index]').forEach(btn=>btn.addEventListener('click',()=>{
  const s=streetDirectory[Number(btn.dataset.streetIndex)];setWorldMapTarget(s[1],s[2],s[0]);
 }));
}
// Этап 79: каталог общественных зданий.
function showMapBuildingList(){
 const el=document.querySelector('#mapNearbyResults');if(!el)return;
 el.innerHTML='<b>Общественные здания</b>'+publicBuildings.map((b,i)=>'<button data-building-index="'+i+'">'+b.name+'</button>').join('');
 el.querySelectorAll('[data-building-index]').forEach(btn=>btn.addEventListener('click',()=>{
  const b=publicBuildings[Number(btn.dataset.buildingIndex)];setWorldMapTarget(b.x,b.z,b.name);
 }));
}
// Этап 80: пять ближайших мест всех типов.
function showFiveNearestMapPlaces(){
 const el=document.querySelector('#mapNearbyResults');if(!el)return;
 const list=mapDirectory.map(p=>({...p,distance:Math.hypot(p.x-player.position.x,p.z-player.position.z)})).sort((a,b)=>a.distance-b.distance).slice(0,5);
 el.innerHTML='<b>Пять ближайших мест</b>'+list.map((p,i)=>'<button data-nearby-index="'+i+'">'+p.name+' · '+Math.round(p.distance)+' м · '+p.kind+'</button>').join('');
 el.querySelectorAll('[data-nearby-index]').forEach(btn=>btn.addEventListener('click',()=>{
  const p=list[Number(btn.dataset.nearbyIndex)];if(p)setWorldMapTarget(p.x,p.z,p.name);
 }));
}
// Этап 81: сводка количества объектов и типов справочника.
function showMapDirectorySummary(){
 const el=document.querySelector('#mapDirectorySummary');if(!el)return;
 const counts={Район:districtLabels.length,Улица:streetDirectory.length,Ориентир:cityPOIs.length,Здание:publicBuildings.length};
 el.textContent='Справочник: '+Object.entries(counts).map(([k,v])=>k+': '+v).join(' · ')+' · всего: '+Object.values(counts).reduce((a,b)=>a+b,0);
}
// Этап 82: быстрый выбор ближайшего объекта указанной категории.
function targetNearestMapCategory(category){
 const list=category==='park'||category==='culture'||category==='transport'
  ?cityPOIs.filter(p=>p.type===category)
  :mapDirectory.filter(p=>p.kind===category);
 if(!list.length){toast('Объекты этой категории не найдены');return}
 const p=list.reduce((best,item)=>Math.hypot(item.x-player.position.x,item.z-player.position.z)<Math.hypot(best.x-player.position.x,best.z-player.position.z)?item:best,list[0]);
 setWorldMapTarget(p.x,p.z,p.name);
}
// Этап 83: вывод карточки ближайшего ориентира с адресом.
function showNearestLandmarkCard(){
 const p=cityPOIs.reduce((best,item)=>Math.hypot(item.x-player.position.x,item.z-player.position.z)<Math.hypot(best.x-player.position.x,best.z-player.position.z)?item:best,cityPOIs[0]);
 const el=document.querySelector('#mapNearbyResults');if(el)el.innerHTML=p?'<b>Ближайшая достопримечательность</b><p>'+p.name+' · '+p.address+'</p><button id="mapNearestLandmarkGo">Построить маршрут</button>':'Достопримечательностей пока нет';
 document.querySelector('#mapNearestLandmarkGo')?.addEventListener('click',()=>setWorldMapTarget(p.x,p.z,p.name));
}
// Этап 84: показать расстояние до выбранного района и ближайший ориентир.
function showSelectedDistrictContext(){
 const el=document.querySelector('#mapDirectorySummary');if(!el)return;
 const d=districtLabels.reduce((best,item)=>Math.hypot(item[1]-player.position.x,item[2]-player.position.z)<Math.hypot(best[1]-player.position.x,best[2]-player.position.z)?item:best,districtLabels[0]);
 const p=cityPOIs.reduce((best,item)=>Math.hypot(item.x-player.position.x,item.z-player.position.z)<Math.hypot(best.x-player.position.x,best.z-player.position.z)?item:best,cityPOIs[0]);
 el.textContent='Ближайший район: '+d[0]+' · ближайший ориентир: '+p.name;
}
// Этап 85: подключение новых каталогов и быстрых маршрутов.
document.querySelector('#mapShowNearby')?.addEventListener('click',showFiveNearestMapPlaces);
document.querySelector('#mapShowDistrictList')?.addEventListener('click',showMapDistrictList);
document.querySelector('#mapShowStreetList')?.addEventListener('click',showMapStreetList);
document.querySelector('#mapShowBuildingList')?.addEventListener('click',showMapBuildingList);
document.querySelector('#mapTargetNearestPark')?.addEventListener('click',()=>targetNearestMapCategory('park'));
document.querySelector('#mapTargetNearestCulture')?.addEventListener('click',()=>targetNearestMapCategory('culture'));
document.querySelector('#mapTargetNearestTransport')?.addEventListener('click',()=>targetNearestMapCategory('transport'));


// Этап 87: отдельные каталоги достопримечательностей, парков и транспортных объектов.
function showMapQuickCategory(category,title){
 const el=document.querySelector('#mapQuickCategoryResults');if(!el)return;
 const list=cityPOIs.filter(p=>p.type===category);
 el.innerHTML='<b>'+title+'</b>'+list.map((p,i)=>'<button data-quick-poi="'+i+'">'+p.name+' · '+p.address+'</button>').join('');
 el.querySelectorAll('[data-quick-poi]').forEach(btn=>btn.addEventListener('click',()=>{
  const p=list[Number(btn.dataset.quickPoi)];setWorldMapTarget(p.x,p.z,p.name);
 }));
}
// Этап 88: копирование списка ближайших мест в буфер обмена.
function copyNearestMapPlaces(){
 const list=mapDirectory.map(p=>({...p,distance:Math.hypot(p.x-player.position.x,p.z-player.position.z)})).sort((a,b)=>a.distance-b.distance).slice(0,5);
 const textValue=list.map((p,i)=>(i+1)+'. '+p.name+' — '+Math.round(p.distance)+' м').join('\n');
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(textValue).then(()=>toast('Список ближайших мест скопирован')).catch(()=>toast('Не удалось скопировать список'));
 else toast('Копирование недоступно в этом браузере');
}
// Этап 89: центрирование карты на ближайшем справочном объекте.
function centerMapOnNearestPlace(){
 const p=mapDirectory.reduce((best,item)=>Math.hypot(item.x-player.position.x,item.z-player.position.z)<Math.hypot(best.x-player.position.x,best.z-player.position.z)?item:best,mapDirectory[0]);
 if(!p)return;mapCenterX=p.x;mapCenterZ=p.z;drawWorldMap();toast('Карта центрирована: '+p.name);
}
// Этап 90: сброс масштаба и центра к общему обзору.
function resetWorldMapZoom(){mapZoom=1;mapCenterX=0;mapCenterZ=0;drawWorldMap();toast('Общий масштаб восстановлен')}
// Этап 91: выбор района игрока как навигационной цели.
function targetPlayerDistrict(){
 const d=districtLabels.reduce((best,item)=>Math.hypot(item[1]-player.position.x,item[2]-player.position.z)<Math.hypot(best[1]-player.position.x,best[2]-player.position.z)?item:best,districtLabels[0]);
 setWorldMapTarget(d[1],d[2],d[0]);
}
// Этап 92: сводка доступных объектов карты с количеством по категориям.
function showMapTypeSummary(){
 const el=document.querySelector('#mapDirectorySummary');if(!el)return;
 const summary=[['Районы',districtLabels.length],['Улицы',streetDirectory.length],['Ориентиры',cityPOIs.length],['Здания',publicBuildings.length]];
 el.textContent='Объекты карты: '+summary.map(x=>x[0]+' — '+x[1]).join(' · ');
}
// Этап 93: отображение адреса и расстояния выбранной цели в отдельной строке.
function refreshMapTargetAddress(){
 const el=document.querySelector('#mapRouteDetailsInfo');if(!el)return;
 if(!worldWaypoint){el.textContent='Цель маршрута не выбрана';return}
 const d=Math.round(Math.hypot(worldWaypoint.x-player.position.x,worldWaypoint.z-player.position.z));
 const saved=localStorage.getItem('moscowlife_active_map_route');let name='Точка на карте';
 try{if(saved)name=JSON.parse(saved).name||name}catch(e){}
 const p=mapDirectory.find(x=>x.name===name);
 el.textContent='Цель: '+name+(p?' · '+p.address:'')+' · '+d+' игровых метров по прямой';
}
// Этап 94: центрирование карты на игроке с сохранением текущего масштаба.
function centerMapOnPlayer(){mapCenterX=player.position.x;mapCenterZ=player.position.z;drawWorldMap();toast('Карта центрирована на игроке')}
// Этап 95: подключение новых каталогов и инструментов.
document.querySelector('#mapCopyNearby')?.addEventListener('click',copyNearestMapPlaces);
document.querySelector('#mapShowLandmarks')?.addEventListener('click',()=>showMapQuickCategory('culture','Достопримечательности'));
document.querySelector('#mapShowParks')?.addEventListener('click',()=>showMapQuickCategory('park','Парки'));
document.querySelector('#mapShowTransport')?.addEventListener('click',()=>showMapQuickCategory('transport','Транспортные объекты'));
document.querySelector('#mapCenterNearest')?.addEventListener('click',centerMapOnNearestPlace);
document.querySelector('#mapResetZoom')?.addEventListener('click',resetWorldMapZoom);
document.querySelector('#mapTargetPlayerArea')?.addEventListener('click',targetPlayerDistrict);

function openWorldMap(){const panel=document.querySelector('#worldMapPanel');if(!panel)return;panel.classList.remove('hidden');const summary=document.querySelector('#worldMapOverviewStats');if(summary)summary.textContent='Справочник: '+districtLabels.length+' районов · '+streetDirectory.length+' улиц · '+cityPOIs.length+' ориентиров · '+publicBuildings.length+' зданий';renderMapDirectory(document.querySelector('#worldMapSearch')?.value||'');showMapDirectorySummary();showSelectedDistrictContext();refreshMapTargetAddress();renderSavedMapPoints();renderMapHistory();refreshNearestMapPlaces();refreshMapReferencePanels();drawWorldMap()}
document.querySelector('#openWorldMap')?.addEventListener('click',openWorldMap);
document.querySelector('#closeWorldMap')?.addEventListener('click',()=>document.querySelector('#worldMapPanel')?.classList.add('hidden'));
document.querySelector('#worldMapCanvas')?.addEventListener('click',ev=>{
 const canvas=ev.currentTarget,rect=canvas.getBoundingClientRect(),pos=mapCanvasToWorld((ev.clientX-rect.left)/rect.width*canvas.width,(ev.clientY-rect.top)/rect.height*canvas.height,canvas.width,canvas.height),x=pos[0],z=pos[1];
 setWorldMapTarget(x,z,'Точка на карте');
 renderMapDistrictInfo(x,z);
 const poi=cityPOIs.reduce((best,p)=>Math.hypot(p.x-x,p.z-z)<Math.hypot(best.x-x,best.z-z)?p:best,cityPOIs[0]);
 const district=districtLabels.reduce((best,d)=>Math.hypot(d[1]-x,d[2]-z)<Math.hypot(best[1]-x,best[2]-z)?d:best,districtLabels[0]);
 const info=document.querySelector('#worldMapAddress');
 info.textContent=(describeMapPoint(x,z)||(Math.hypot(poi.x-x,poi.z-z)<45?poi.name+' · '+poi.address:'Район: '+district[0]))+' · Маршрут отмечен на карте.';
 drawWorldMap();toast('Маршрут отмечен. Дистанция: '+Math.round(Math.hypot(player.position.x-x,player.position.z-z))+' м');
});

// Этап 15: навигация по выбранной цели — расстояние, направление и линия на обзорной карте.
function routeBearing(){
 if(!worldWaypoint)return '';
 const dx=worldWaypoint.x-player.position.x,dz=worldWaypoint.z-player.position.z;
 const angle=(Math.atan2(dx,-dz)*180/Math.PI+360)%360;
 const dirs=['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'];
 return dirs[Math.round(angle/45)%8];
}
const routeHud=document.createElement('div');routeHud.id='routeHud';routeHud.className='routeHud';routeHud.textContent='МАРШРУТ НЕ ВЫБРАН';document.querySelector('#game').appendChild(routeHud);
function updateRouteHud(){
 if(!worldWaypoint){routeHud.textContent='МАРШРУТ НЕ ВЫБРАН';routeHud.classList.remove('routeActive');return}
 const d=Math.round(Math.hypot(player.position.x-worldWaypoint.x,player.position.z-worldWaypoint.z));
 routeHud.textContent='◎ '+d+' м · '+routeBearing()+(mapRouteCheckpoints.length?' · цель маршрута':'');routeHud.classList.add('routeActive');
}

function updateWaypointHUD(){
 if(!worldWaypoint)return;
 const d=Math.round(Math.hypot(player.position.x-worldWaypoint.x,player.position.z-worldWaypoint.z));
 const el=document.querySelector('#worldMapInfo');if(el)el.textContent='Маршрут: '+d+' м · цель отмечена золотым маркером';
 if(d<8){worldWaypoint=null;waypointMarker.visible=false;toast('Ты прибыл к точке назначения');}
}

let mapTick=0;
function animate(now){requestAnimationFrame(animate);const dt=Math.min(.04,(now-last)/1000);last=now;if(active){
 const forward=new THREE.Vector3(-Math.sin(camYaw),0,-Math.cos(camYaw)),right=new THREE.Vector3(Math.cos(camYaw),0,-Math.sin(camYaw));
 const dir=forward.clone().multiplyScalar(-moveY).add(right.clone().multiplyScalar(moveX));
 if(drivingCar){
  const data=drivingCar.userData;
  const throttle=Math.max(0,-moveY),brake=Math.max(0,moveY),steer=Math.max(-1,Math.min(1,moveX));
  const oldSpeed=data.speed;
  if(throttle>0.02&&data.fuel>0&&data.condition>0){
   if(data.speed<0)data.speed=Math.min(0,data.speed+data.accel*2.4*dt);
   else data.speed+=data.accel*(1-data.damage/145)*throttle*dt;
   data.fuel=Math.max(0,data.fuel-(.018+Math.abs(data.speed)*.0009)*throttle*dt);
  }else if(brake>0.02){
   if(data.speed>0)data.speed=Math.max(0,data.speed-data.accel*2.8*brake*dt);
   else data.speed=Math.max(-data.maxSpeed*.28,data.speed-data.accel*1.05*brake*dt);
  }else{
   data.speed*=Math.pow(.992,dt*60);
   if(Math.abs(data.speed)<.08)data.speed=0;
  }
  data.speed=Math.max(-data.maxSpeed*.28,Math.min(data.maxSpeed*(data.condition/100)*(weatherKind==='Снег'?.82:1),data.speed));
  const speedRatio=Math.min(1,Math.abs(data.speed)/Math.max(1,data.maxSpeed));
  data.steering+=(steer-data.steering)*Math.min(1,dt*7);
  if(Math.abs(data.speed)>.25){
   const steerFactor=(.18+speedRatio*.82)*data.handling*weatherTraction;
   drivingCar.rotation.y+=data.steering*steerFactor*dt*Math.sign(data.speed);
  }
  const heading=new THREE.Vector3(Math.sin(drivingCar.rotation.y),0,Math.cos(drivingCar.rotation.y));
  const before=drivingCar.position.clone();
  // Сопротивление качению и боковое сцепление: машина не перемещается как пеший персонаж.
  const forwardDistance=data.speed*dt;
  drivingCar.position.addScaledVector(heading,forwardDistance);
  const bounds=435,edgeHit=Math.abs(drivingCar.position.x)>bounds||Math.abs(drivingCar.position.z)>bounds;
  if(edgeHit){
   drivingCar.position.copy(before);data.speed*=-.18;data.damage=Math.min(100,data.damage+3);
   toast('Удар о край дороги: повреждение кузова');
  }
  // Столкновения с другими автомобилями с импульсом и передачей повреждений.
  for(const other of cars){
   if(other===drivingCar)continue;
   const delta=drivingCar.position.clone().sub(other.position);delta.y=0;const d=delta.length();
   if(d<2.65){
    const impact=Math.max(1,Math.round(Math.abs(data.speed)*1.35));
    drivingCar.position.copy(before);
    data.damage=Math.min(100,data.damage+impact);
    data.condition=Math.max(0,data.condition-impact*.45);
    data.speed*=-.24;
    if(other.userData.traffic){other.userData.aiDirection*=-1;other.userData.speed=0}
    toast('ДТП! Урон автомобилю: '+impact+'%');
    break;
   }
  }
  data.wheels.forEach((w,i)=>{w.rotation.x+=data.speed*dt/.39;if(i<2)w.rotation.y=data.steering*.28});
  if(data.damage>=100||data.condition<=0)data.speed*=.96;
  if(Math.abs(data.speed)>.5&&now-lastCarSound>1500){sfx('car');lastCarSound=now}
  refreshCarHUD();
 }else if(dir.lengthSq()>0.01){dir.normalize();if(now-lastFootstep>(running?300:430)){sfx('step');lastFootstep=now}const speed=(running?8:4)*(weatherKind==='Дождь'?.94:weatherKind==='Снег'?.86:1);player.position.addScaledVector(dir,speed*dt);player.position.x=Math.max(-438,Math.min(438,player.position.x));player.position.z=Math.max(-438,Math.min(438,player.position.z));player.rotation.y=Math.atan2(dir.x,dir.z);walkT+=dt*(running?12:8);legs[0].rotation.x=Math.sin(walkT)*.65;legs[1].rotation.x=-Math.sin(walkT)*.65;torso.position.y=1.35+Math.abs(Math.sin(walkT))*.035}else{legs.forEach(l=>l.rotation.x*=.8);torso.position.y=1.35}
 player.userData.vy=(player.userData.vy||0)-15*dt;player.position.y+=player.userData.vy*dt;if(player.position.y<0){if(player.userData.vy< -1)sfx('land');player.position.y=0;player.userData.vy=0}
 // Автономный городской поток: машины держат полосу, соблюдают интервал и разворачиваются у границ района.
 cars.forEach((c,i)=>{
  if(c===drivingCar)return;
  const d=c.userData;
  if(!d.traffic)return;
  const targetSpeed=d.aiCruise*(d.condition/100);
  d.speed+=(targetSpeed-d.speed)*Math.min(1,dt*.7);
  const laneZ=-3.1+(i%2)*3.2;
  c.position.z+=(laneZ-c.position.z)*Math.min(1,dt*1.5);
  c.position.x+=d.aiDirection*d.speed*dt;
  c.rotation.y=d.aiDirection>0?Math.PI/2:-Math.PI/2;
  if(c.position.x>420){c.position.x=420;d.aiDirection=-1}
  if(c.position.x< -420){c.position.x=-420;d.aiDirection=1}
  d.wheels.forEach(w=>w.rotation.x+=d.speed*dt/.39);
  if(drivingCar&&c.position.distanceTo(drivingCar.position)<2.7){
   const impact=Math.max(1,Math.round(Math.abs(drivingCar.userData.speed)*.8));
   drivingCar.userData.damage=Math.min(100,drivingCar.userData.damage+impact);
   drivingCar.userData.condition=Math.max(0,drivingCar.userData.condition-impact*.35);
   drivingCar.userData.speed*=-.2;d.aiDirection*=-1;
   toast('Столкновение с городским трафиком');
  }
 });
 combatUpdate(dt,now);updateDestructibleProps();updateTrafficSignals(now);const followed=drivingCar?drivingCar.position:player.position;const target=new THREE.Vector3(followed.x+Math.sin(camYaw)*8,followed.y+4+camPitch*5,followed.z+Math.cos(camYaw)*8);camera.position.lerp(target,1-Math.pow(.001,dt));camera.lookAt(followed.x,followed.y+(drivingCar?1.1:1.4),followed.z);
 npcs.forEach(n=>{if(n.downed)return;const delta=n.goal.clone().sub(n.group.position);if(delta.length()<1.2){const hour=clockMinutes/60,night=['сотрудник метро','охранник','врач','таксист'].includes(n.job)&&(hour>=20||hour<7),student=n.job==='студент'&&hour>=8&&hour<15,tourist=n.job==='турист'&&hour>=9&&hour<20,musician=n.job==='уличный музыкант'&&hour>=11&&hour<21,working=(hour>=8&&hour<18&&!['турист','студент','уличный музыкант','сотрудник метро','охранник','врач','таксист'].includes(n.job))||night||student||tourist||musician;if(working){n.goal=n.workplace.clone();n.scheduleState=night?'ночная смена':student?'учёба':tourist?'осмотр города':musician?'выступление':'работа'}else{const evening=hour>=18&&hour<22;n.goal=new THREE.Vector3((Math.random()-.5)*(evening?48:75),0,(Math.random()-.5)*(evening?48:75));n.scheduleState=evening?'прогулка':'отдых'}}else{delta.normalize();const fleeing=n.fleeUntil&&performance.now()<n.fleeUntil;n.group.position.addScaledVector(delta,dt*(fleeing?2.8:.8));n.group.rotation.y=Math.atan2(delta.x,delta.z);n.phase+=dt*4;n.legs[0].rotation.x=Math.sin(n.phase)*.35;n.legs[1].rotation.x=-Math.sin(n.phase)*.35}});
 // Социальное поведение 470 облегчённых жителей: распорядок, реакция на игрока и короткие встречи.
 const crowdHour=clockMinutes/60,crowdSlot=crowdHour<6?0:crowdHour<8?1:crowdHour<12?2:crowdHour<14?3:crowdHour<18?4:crowdHour<22?5:6;
 for(let i=0;i<crowdCount;i++){const p=crowdPeople[i];if(p.scheduleSlot!==crowdSlot){
  p.scheduleSlot=crowdSlot;
  let tx=p.homeX,tz=p.homeZ,destination='Дом';
  const hub=socialHubs[(i*7+Math.floor(gameDay||1))%socialHubs.length];
  if(crowdSlot===1||crowdSlot===2||crowdSlot===4){
   tx=p.workX;tz=p.workZ;destination='Работа: '+p.job;
   p.socialActivity='занят делами';p.lifeActivity='работает: '+p.job;
   if(crowdSlot===1)p.workShiftCount=(p.workShiftCount||0)+1;
  }else if(crowdSlot===3){
   if(i%3===0){tx=p.leisureX;tz=p.leisureZ;destination='Парк или прогулка';p.socialActivity='гуляет и отдыхает';p.lifeActivity='гуляет в свободное время';}
   else{tx=hub.x+(i%4-1.5)*1.2;tz=hub.z+((i%3)-1)*1.2;destination='Обеденное место';p.socialActivity='обедает и общается';p.lifeActivity='обедает';}
  }else if(crowdSlot===5){
   const choice=(i+Math.floor(gameDay||1))%4;
   if(choice===0){tx=hub.x;tz=hub.z;destination='Встреча со знакомыми';p.socialActivity='встречается со знакомыми';}
   else if(choice===1){tx=p.leisureX;tz=p.leisureZ;destination='Вечерняя прогулка';p.socialActivity='гуляет после работы';}
   else if(choice===2){tx=p.workX*.35;tz=p.workZ*.35;destination='Магазины и городские дела';p.socialActivity='занимается покупками';}
   else{tx=p.homeX;tz=p.homeZ;destination='Дом';p.socialActivity='отдыхает дома';}
   p.lifeActivity=p.socialActivity;
  }else{
   tx=p.homeX;tz=p.homeZ;destination='Семейный дом';
   p.socialActivity='возвращается в семейный дом';p.lifeActivity='возвращается домой';
   p.restCount=(p.restCount||0)+1;
  }
  p.lastDestination=destination;
  decideCrowdResident(p,i,crowdSlot,now);
  if(p.aiDecision==='следует распорядку дня'){p.tx=tx+(Math.random()-.5)*1.2;p.tz=tz+(Math.random()-.5)*1.2;}
 }
 if((crowdSlot===0||crowdSlot===6)&&p.familyMembers.length&&now-p.familyTick>20000){
  p.familyTick=now;
  const relative=p.familyMembers[(Math.floor(now/20000)+i)%p.familyMembers.length];
  const other=crowdPeople[relative.index];
  if(other){
   const distance=Math.hypot(p.x-other.x,p.z-other.z);
   // Members of the same household gather at home in the evening.
   if(crowdSlot===6){
    const members=crowdPeople.filter(member=>member.householdId===p.householdId);
    const slot=members.indexOf(p);
    const offsets=[[-1.3,-.8],[1.3,-.8],[-1.3,.8],[1.3,.8]];
    const off=offsets[Math.max(0,slot)%4];
    p.tx=p.homeX+off[0];p.tz=p.homeZ+off[1];
    p.socialActivity='дома с семьёй';p.lifeActivity='проводит вечер с семьёй';
    p.lastFamilyEvent='Семья собралась дома вечером';
   }
   // Calm households grow closer; strained relationships can argue and later reconcile.
   const tension=p.householdConflict||0;
   if(relative.bond<28&&tension<3&&((i+Math.floor(now/20000))%9===0)){
    relative.bond=Math.max(0,relative.bond-4);
    p.householdConflict=Math.min(3,tension+1);
    p.socialMood='раздражение';p.lastFamilyEvent='Поспорил(а) с '+other.name;
    p.socialActivity='ссорится с членом семьи';
   }else if(tension>0&&relative.bond>=28&&((i+Math.floor(now/20000))%5===0)){
    relative.bond=Math.min(100,relative.bond+5);
    p.householdConflict=Math.max(0,tension-1);
    p.socialMood='примирение';p.lastFamilyEvent='Помирился(ась) с '+other.name;
    p.socialActivity='мирится с родственником';
   }else{
    relative.bond=Math.min(100,relative.bond+.6);
    p.lastFamilyEvent='Провёл(а) время с '+other.name;
    p.socialActivity='общается с родственником';
   }
   p.lastLifeEvent=p.lastFamilyEvent;p.lifeEventCount=(p.lifeEventCount||0)+1;
   p.eventMemory=Array.isArray(p.eventMemory)?p.eventMemory:[];
   p.eventMemory.unshift({text:p.lastFamilyEvent,at:now});
   if(p.eventMemory.length>6)p.eventMemory.length=6;
   p.familyEventTick=now;
   p.group.rotation.y=Math.atan2(other.x-p.x,other.z-p.z);
  }
 }
 // Личные покупки: житель тратит собственные виртуальные деньги и запоминает покупку.
 if(crowdSlot===5&&p.lastDestination==='Магазины и городские дела'&&now-(p.errandTick||0)>24000){
  p.errandTick=now;p.shoppingBag=(p.shoppingBag||0)+1;
  const items=['хлеб','молоко','фрукты','воду','бытовые мелочи'];
  p.lastPurchase=items[(i+Math.floor(now/24000))%items.length];
  const price=20+((i*13)%180);p.wallet=Math.max(0,(p.wallet||0)-price);
  p.lastLifeEvent='Купил(а) '+p.lastPurchase+' за '+price+' ₽';
  p.lifeEventCount=(p.lifeEventCount||0)+1;
  p.eventMemory=Array.isArray(p.eventMemory)?p.eventMemory:[];
  p.eventMemory.unshift({text:p.lastLifeEvent,at:now});
  if(p.eventMemory.length>6)p.eventMemory.length=6;
 }
 // Ежедневный расчёт бюджета жителя: зарплата, питание и жильё.
 if(crowdSlot===0&&p.lastPaidDay!==gameDay){
  p.lastPaidDay=gameDay;
  const wageTable={'Программист':5200,'Врач':5600,'Юрист':5000,'Учитель':3400,'Инженер':4600,'Таксист':3000,'Повар':2800,'Официант':2300,'Бариста':2200,'Продавец':2400,'Курьер':2500,'Дворник':2100,'Охранник':2600};
  const basePay=wageTable[p.job]||2700;
  const attendance=Math.min(1,(p.workShiftCount||0)/2);
  const income=Math.round(basePay*attendance);
  const rent=450+((i*37)%650),food=220+((i*19)%380),transport=80+((i*11)%140);
  const expenses=rent+food+transport;
  p.wallet=(p.wallet||0)+income-expenses;
  if(p.wallet<0){p.debt=(p.debt||0)+Math.abs(p.wallet);p.wallet=0;}
  p.dailyIncome=income;p.dailyExpenses=expenses;
  p.financialHistory=Array.isArray(p.financialHistory)?p.financialHistory:[];
  p.financialHistory.unshift({day:gameDay,income,expenses,balance:p.wallet});
  if(p.financialHistory.length>7)p.financialHistory.length=7;
  p.lastLifeEvent='Получил(а) '+income+' ₽, потратил(а) '+expenses+' ₽ на жильё, еду и транспорт';
  p.lifeEventCount=(p.lifeEventCount||0)+1;
  p.eventMemory=Array.isArray(p.eventMemory)?p.eventMemory:[];
  p.eventMemory.unshift({text:p.lastLifeEvent,at:now});
  if(p.eventMemory.length>6)p.eventMemory.length=6;
 }
 // Общее семейное событие: один участник запускает событие для всего домохозяйства.
 if(crowdSlot===6&&p.familyMembers.length&&now-(p.familyEventTick||0)>55000){
  const household=crowdPeople.filter(member=>member.householdId===p.householdId);
  const leader=household.reduce((best,member)=>Math.min(best,crowdPeople.indexOf(member)),i);
  if(i===leader){
   const eventTypes=[
    {name:'Семейный ужин',activity:'ужинает вместе с семьёй',mood:'уют и спокойствие'},
    {name:'Домашний вечер кино',activity:'смотрит фильм с семьёй',mood:'радость'},
    {name:'Семейные дела по дому',activity:'занимается домашними делами вместе с семьёй',mood:'сотрудничество'},
    {name:'Семейный совет',activity:'обсуждает планы с родственниками',mood:'вовлечённость'},
    {name:'Совместная прогулка',activity:'гуляет с семьёй',mood:'радость'}
   ];
   const event=eventTypes[(gameDay+p.householdId+(p.familyEventCount||0))%eventTypes.length];
   household.forEach((member,memberIndex)=>{
    member.familyEventTick=now;member.familyEventCount=(member.familyEventCount||0)+1;
    member.familyTradition=event.name;member.familyLastActivity=event.activity;
    member.lastFamilyEvent=event.name;
    member.lifeActivity=event.activity;member.socialActivity=event.activity;
    member.socialMood=event.mood;member.lastLifeEvent=event.name+' с домохозяйством';
    member.lifeEventCount=(member.lifeEventCount||0)+1;
    member.eventMemory=Array.isArray(member.eventMemory)?member.eventMemory:[];
    member.eventMemory.unshift({text:member.lastLifeEvent,at:now});
    if(member.eventMemory.length>6)member.eventMemory.length=6;
    if(event.name==='Совместная прогулка'){
     const offsets=[[-1.2,-.7],[1.2,-.7],[-1.2,.7],[1.2,.7]];
     const offset=offsets[memberIndex%4];
     member.tx=member.leisureX+offset[0];member.tz=member.leisureZ+offset[1];
     member.lastDestination='Семейная прогулка';
    }else{
     const offsets=[[-1.1,-.7],[1.1,-.7],[-1.1,.7],[1.1,.7]];
     const offset=offsets[memberIndex%4];
     member.tx=member.homeX+offset[0];member.tz=member.homeZ+offset[1];
     member.lastDestination='Семейный дом';
    }
   });
  }
 }
 // Индивидуальная жизнь каждого жителя: потребности, энергия, работа и события.
 if(now-(p.lifeTick||0)>14000){
  p.lifeTick=now;
  const before=p.dailyNeed;
  p.hungerNeed=Math.min(100,(p.hungerNeed||20)+((crowdSlot===1||crowdSlot===2||crowdSlot===4)?2.4:1.1));
  p.thirstNeed=Math.min(100,(p.thirstNeed||15)+((crowdSlot===1||crowdSlot===2||crowdSlot===4)?3.1:1.6));
  p.socialNeed=Math.min(100,(p.socialNeed||25)+((crowdSlot===0||crowdSlot===6)?0.5:1.4));
  p.comfortNeed=Math.min(100,(p.comfortNeed||15)+0.55);
  if(crowdSlot===1||crowdSlot===2||crowdSlot===4){
   p.dailyNeed=Math.max(15,(p.dailyNeed||75)-1.2);
   p.energy=Math.max(10,(p.energy||80)-1.0);
   p.lifeActivity='работает: '+p.job;
  }else if(crowdSlot===3){
   p.hungerNeed=Math.max(8,p.hungerNeed-34);p.thirstNeed=Math.max(5,p.thirstNeed-24);p.socialNeed=Math.max(5,p.socialNeed-8);
   p.dailyNeed=Math.min(100,(p.dailyNeed||75)+.8);
   p.energy=Math.min(100,(p.energy||80)+.4);
   p.lifeActivity='обедает и отдыхает';
  }else if(crowdSlot===5){
   p.dailyNeed=Math.min(100,(p.dailyNeed||75)+.5);
   p.energy=Math.min(100,(p.energy||80)+.2);
   p.lifeActivity=p.partnerIndex>=0?'проводит вечер с партнёром':'встречается со знакомыми';
  }else{
   p.hungerNeed=Math.max(8,p.hungerNeed-5);p.thirstNeed=Math.max(5,p.thirstNeed-8);p.socialNeed=Math.max(5,p.socialNeed-3);p.comfortNeed=Math.max(5,p.comfortNeed-5);
   p.energy=Math.min(100,(p.energy||80)+1.4);
   p.dailyNeed=Math.min(100,(p.dailyNeed||75)+.4);
   p.lifeActivity=p.familyMembers.length?'отдыхает дома, рядом семья':'отдыхает дома';
  }
  if(before>=25&&p.dailyNeed<25){p.lastLifeEvent='Устал и проголодался после дел';p.lifeEventCount=(p.lifeEventCount||0)+1;}
  if(p.energy<25&&crowdSlot>=5){p.lastLifeEvent='Рано завершил день и отправился отдыхать';p.lifeEventCount=(p.lifeEventCount||0)+1;}
  if(crowdSlot===0&&p.energy>=75){p.lastLifeEvent='Выспался и начал новый день';p.lifeEventCount=(p.lifeEventCount||0)+1;}
  if(p.hungerNeed>84||p.thirstNeed>82||p.socialNeed>88||p.energy<18)decideCrowdResident(p,i,crowdSlot,now);
 }

 if((crowdSlot===3||crowdSlot===5)&&p.friends.length&&now-p.socialTick>12000){p.socialTick=now;for(const link of p.friends){link.affinity=Math.min(100,link.affinity+.35)}}
 // Романтические отношения: только взрослые, не состоящие в родстве жители.
 if(crowdSlot===5&&p.age>=18&&p.partnerIndex<0&&now-(p.romanceTick||0)>22000){
  p.romanceTick=now;
  for(const link of p.friends){
   const other=crowdPeople[link.index];
   if(!other||other.age<18||other.partnerIndex>=0||other.gender===p.gender)continue;
   if(p.familyMembers.some(f=>f.index===link.index)||other.familyMembers.some(f=>f.index===i))continue;
   const reverse=other.friends.find(f=>f.index===i);
   if(!reverse)continue;
   if(link.affinity>=32&&reverse.affinity>=32){
    p.romance=Math.min(100,(p.romance||0)+1.2);
    other.romance=Math.min(100,(other.romance||0)+1.2);
    if(p.romance>=65&&other.romance>=65){
     p.partnerIndex=link.index;other.partnerIndex=i;
     p.partner=other.partner=true;p.romanceStage=other.romanceStage='в отношениях';
     p.socialActivity='гуляет со своей парой';other.socialActivity='гуляет со своей парой';
    }else{p.romanceStage=other.romanceStage='развивается симпатия'}
    break;
   }
  }
 }
 if(p.partnerIndex>=0&&crowdPeople[p.partnerIndex]&&crowdSlot===5&&now-(p.lastDateAt||0)>18000&&i<p.partnerIndex){
  const partner=crowdPeople[p.partnerIndex];p.lastDateAt=partner.lastDateAt=now;
  p.dateCount=(p.dateCount||0)+1;partner.dateCount=(partner.dateCount||0)+1;
  p.socialActivity=partner.socialActivity='гуляет вместе как пара';
  const hub=socialHubs[Math.floor(i/4)%socialHubs.length];
  p.tx=hub.x-1.2;p.tz=hub.z;partner.tx=hub.x+1.2;partner.tz=hub.z;
 }

 // Автоматическое приветствие между знакомыми из одной четвёрки во время общей встречи.
 if((crowdSlot===3||crowdSlot===5)&&i%4===0&&now-(p.lastGreeting||0)>18000){
  const group=crowdPeople.slice(i,i+4);let pair=null;
  for(let a=0;a<group.length&&!pair;a++)for(let b=a+1;b<group.length;b++){
   if(Math.hypot(group[a].x-group[b].x,group[a].z-group[b].z)<4.5){pair=[group[a],group[b]];break;}
  }
  if(pair){p.lastGreeting=now;const a=pair[0],b=pair[1],ai=crowdPeople.indexOf(a),bi=crowdPeople.indexOf(b),ab=a.friends.find(f=>f.index===bi),ba=b.friends.find(f=>f.index===ai),affinity=Math.min(ab?ab.affinity:0,ba?ba.affinity:0);let event='greeting';if(now-Math.max(a.lastConflictAt||0,b.lastConflictAt||0)>30000&&affinity<24&&((i+Math.floor(now/18000))%7===0)){event='conflict';a.conflictLevel=Math.min(3,(a.conflictLevel||0)+1);b.conflictLevel=Math.min(3,(b.conflictLevel||0)+1);a.lastConflictAt=b.lastConflictAt=now;if(ab)ab.affinity=Math.max(0,ab.affinity-7);if(ba)ba.affinity=Math.max(0,ba.affinity-7);a.socialMood='раздражение';b.socialMood='обида';a.socialActivity='ссорится со знакомым';b.socialActivity='обижен после ссоры'}else if((a.conflictLevel||0)>0||(b.conflictLevel||0)>0){event='reconcile';a.conflictLevel=Math.max(0,(a.conflictLevel||0)-1);b.conflictLevel=Math.max(0,(b.conflictLevel||0)-1);if(ab)ab.affinity=Math.min(100,ab.affinity+5);if(ba)ba.affinity=Math.min(100,ba.affinity+5);a.socialMood=b.socialMood='примирение';a.socialActivity=b.socialActivity='мирится со знакомым'}for(const person of pair){const other=person===a?b:a,link=person.friends.find(f=>f.index===crowdPeople.indexOf(other)),level=link?link.affinity:0;if(event==='greeting'){let mood='сдержанность';if(person.traits==='весёлый'||person.traits==='энергичный')mood=level>=25?'радость':'любопытство';else if(person.traits==='общительный')mood='дружелюбие';else if(person.traits==='осторожный'||person.traits==='застенчивый')mood='настороженность';else if(person.traits==='серьёзный')mood='спокойствие';else if(level>=65)mood='радость';else if(level>=35)mood='дружелюбие';else if(level>=20)mood='лёгкая неловкость';person.socialMood=mood;person.socialActivity=mood==='радость'?'радостно приветствует знакомого':'обменивается коротким приветствием';if(link)link.affinity=Math.min(100,link.affinity+2)}person.socialMoodUntil=now+6500;person.phase+=event==='conflict'?.25:1;person.group.rotation.y=Math.atan2(other.x-person.x,other.z-person.z)}}
 }
 // Живые короткие беседы между жителями одной компании.
 // Событие создаётся раз в несколько игровых секунд для каждой группы.
 if((crowdSlot===3||crowdSlot===5)&&i%4===0&&now-(p.lastTalkAt||0)>26000){
  const group=crowdPeople.slice(i,i+4);
  const a=group[0],b=group[1+((Math.floor(now/26000)+i)%3)];
  if(a&&b&&Math.hypot(a.x-b.x,a.z-b.z)<9){
   const topics=[
    'обсуждают новости Москвы','говорят о работе и зарплате',
    'делятся планами на выходные','обсуждают футбол и любимые команды',
    'рассказывают о поездке в метро','говорят о музыке и фильмах',
    'обсуждают учёбу и экзамены','делятся впечатлениями о погоде'
   ];
   const topic=topics[(i+Math.floor(now/26000))%topics.length];
   const ai=crowdPeople.indexOf(a),bi=crowdPeople.indexOf(b);
   const moodFor=person=>{
    if(person.traits==='весёлый'||person.traits==='энергичный')return 'весёлое';
    if(person.traits==='осторожный'||person.traits==='застенчивый')return 'сдержанное';
    if(person.traits==='любознательный')return 'заинтересованное';
    if(person.traits==='серьёзный')return 'деловое';
    if(person.traits==='общительный')return 'дружелюбное';
    return 'спокойное';
   };
   const moodA=moodFor(a),moodB=moodFor(b);
   a.lastTalkAt=b.lastTalkAt=now;
   a.lastTalkText=b.lastTalkText=topic;
   a.talkCount=(a.talkCount||0)+1;b.talkCount=(b.talkCount||0)+1;
   a.conversationMood=moodA;b.conversationMood=moodB;
   a.knownPeople=Array.isArray(a.knownPeople)?a.knownPeople:[];b.knownPeople=Array.isArray(b.knownPeople)?b.knownPeople:[];
   if(!a.knownPeople.includes(bi))a.knownPeople.push(bi);
   if(!b.knownPeople.includes(ai))b.knownPeople.push(ai);
   const remember=(person,event)=>{
    person.eventMemory=Array.isArray(person.eventMemory)?person.eventMemory:[];
    person.eventMemory.unshift({text:event,at:now});
    if(person.eventMemory.length>6)person.eventMemory.length=6;
   };
   remember(a,'Разговор с '+b.name+': '+topic);
   remember(b,'Разговор с '+a.name+': '+topic);
   const ab=a.friends.find(f=>f.index===bi),ba=b.friends.find(f=>f.index===ai);
   if(ab)ab.affinity=Math.min(100,ab.affinity+1.5);
   if(ba)ba.affinity=Math.min(100,ba.affinity+1.5);
   a.socialMood=moodA;b.socialMood=moodB;
   a.socialActivity='разговаривает: '+topic;
   b.socialActivity='разговаривает: '+topic;
   a.socialMoodUntil=b.socialMoodUntil=now+8500;
   a.group.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
   b.group.rotation.y=Math.atan2(a.x-b.x,a.z-b.z);
  }
 }
 const px=p.x-player.position.x,pz=p.z-player.position.z,playerDist=Math.hypot(px,pz);
 // Житель иногда сам решается пригласить Кирилла на встречу.
 if(playerDist<3.2&&now>(p.inviteCooldown||0)&&!p.pendingInvite&&p.playerTrust>=5&&((i+gameDay)%7===0)){
  p.inviteCooldown=now+90000;
  const invitations=['прогулку','кофе','встречу в городе'];
  p.pendingInvite=invitations[(i+gameDay)%invitations.length];
  p.playerLastInteraction='Пригласил Кирилла на '+p.pendingInvite;
  p.lastLifeEvent='Решил(а) пригласить Кирилла на '+p.pendingInvite;
  p.eventMemory=Array.isArray(p.eventMemory)?p.eventMemory:[];
  p.eventMemory.unshift({text:p.lastLifeEvent,at:now});if(p.eventMemory.length>6)p.eventMemory.length=6;
  toast(p.name+' приглашает тебя на '+p.pendingInvite+'. Подойди и поговори с ним.');
 }
 if(p.activeMeeting){
  const elapsed=now-(p.meetingStartedAt||now);
  const targetX=player.position.x+(i%2===0?1.15:-1.15),targetZ=player.position.z+1.0;
  p.tx=targetX;p.tz=targetZ;
  if(playerDist<3.6&&Math.hypot(p.tx-p.x,p.tz-p.z)<2.1){
   p.activeMeeting=false;p.completedMeetings=(p.completedMeetings||0)+1;p.playerMeetings=(p.playerMeetings||0)+1;
   p.playerTrust=Math.min(100,(p.playerTrust||0)+(p.meetingType==='кофе'?12:9));
   relationshipEvent(p,'Встреча с Кириллом завершилась: '+p.meetingType, p.meetingType==='свидание'?12:8,8,p.meetingType==='свидание'?10:3,0);
   p.playerResentment=Math.max(0,(p.playerResentment||0)-4);
   p.friend=Math.min(100,(p.friend||0)+7);p.lastMeetingResult='Встреча завершилась: '+p.meetingType;
   p.playerLastInteraction='Провёл встречу с Кириллом: '+p.meetingType;
   p.lastLifeEvent=p.playerLastInteraction;p.lifeActivity='провёл встречу с Кириллом';
   p.eventMemory=Array.isArray(p.eventMemory)?p.eventMemory:[];
   p.eventMemory.unshift({text:p.lastLifeEvent,at:now});if(p.eventMemory.length>6)p.eventMemory.length=6;
   toast(p.name+' встретился с тобой. Отношения улучшились.');
  }else if(elapsed>90000){
   p.activeMeeting=false;p.failedMeetings=(p.failedMeetings||0)+1;relationshipEvent(p,'Кирилл не пришёл на встречу',-5,-6,0,10);p.playerResentment=Math.min(100,(p.playerResentment||0)+2);
   p.lastMeetingResult='Встреча не состоялась: Кирилл не подошёл';
   p.playerLastInteraction=p.lastMeetingResult;
   toast(p.name+' не дождался встречи.');
  }
 }
 if(!p.activeMeeting&&playerDist<4&&now>p.reactionUntil){p.reactionUntil=now+3500;if(i%5===0){p.reactionMode='отходит от игрока';p.tx=p.x+(px/(playerDist||1))*5;p.tz=p.z+(pz/(playerDist||1))*5}else if(i%3===0){p.reactionMode='замечает игрока';p.tx=p.x-pz*.7;p.tz=p.z+px*.7}else{p.reactionMode='смотрит на игрока';p.tx=p.x;p.tz=p.z}}
 const dx=p.tx-p.x,dz=p.tz-p.z,len=Math.hypot(dx,dz);if(len<1.5){if(crowdSlot===3||crowdSlot===5){p.phase+=dt*1.1;p.tx+=Math.sin(p.phase)*dt*.12;p.tz+=Math.cos(p.phase)*dt*.12}else{const spread=crowdSlot===2||crowdSlot===4?12:5;p.tx+=(Math.random()-.5)*spread;p.tz+=(Math.random()-.5)*spread}p.reactionMode='обычно'}else{p.x+=dx/len*p.speed*dt;p.z+=dz/len*p.speed*dt;p.phase+=dt*2;crowdDummy.position.set(p.x,.85+Math.abs(Math.sin(p.phase))*.035,p.z);crowdDummy.rotation.y=Math.atan2(dx,dz);crowdDummy.scale.setScalar(.85);crowdDummy.updateMatrix();crowdBody.setMatrixAt(i,crowdDummy.matrix);crowdDummy.position.set(p.x,1.48+Math.abs(Math.sin(p.phase))*.035,p.z);crowdDummy.updateMatrix();crowdHead.setMatrixAt(i,crowdDummy.matrix)}}crowdBody.instanceMatrix.needsUpdate=true;crowdHead.instanceMatrix.needsUpdate=true;
 pickups.forEach(p=>{if(p.active){p.phase+=dt*1.8;p.mesh.position.y=p.baseY+Math.sin(p.phase)*.12;p.mesh.rotation.y+=dt}});police.forEach(p=>{p.phase+=dt*.7;p.group.position.x+=Math.sin(p.phase)*dt*.6;p.group.rotation.y=Math.sin(p.phase)*.25;p.legs[0].rotation.x=Math.sin(p.phase*2)*.12;p.legs[1].rotation.x=-Math.sin(p.phase*2)*.12});
 cars.forEach(c=>{if(c!==drivingCar&&c.userData.traffic){c.position.x+=5*dt;if(c.position.x>85)c.position.x=-85}});
 buses.forEach((b)=>{const u=b.userData;if(u.dwell>0){u.dwell-=dt;u.door.visible=true;if(u.dwell<=0)u.door.visible=false;return}const target=busStops[u.nextStop];const dx=target.position.x-b.position.x;if(Math.abs(dx)<1.2){b.position.x=target.position.x;u.dwell=busRide&&busRide.bus===b?0:3.2;u.door.visible=u.dwell>0;u.nextStop+=u.direction;if(u.nextStop>=busStops.length){u.nextStop=busStops.length-2;u.direction=-1;b.rotation.y=Math.PI}else if(u.nextStop<0){u.nextStop=1;u.direction=1;b.rotation.y=0}if(busRide&&busRide.bus===b){busRide.currentStop=target.name;refreshBusHUD();toast('Автобус остановился: '+target.name+' · можно выйти кнопкой на экране')}}else{const step=Math.sign(dx)*u.speed*dt;b.position.x+=Math.abs(step)>Math.abs(dx)?dx:step;b.rotation.y=u.direction>0?0:Math.PI}});
 if(busRide){player.position.copy(busRide.bus.position)}
 player.position.x=THREE.MathUtils.clamp(player.position.x,-103,103);player.position.z=THREE.MathUtils.clamp(player.position.z,-103,103);
 clockMinutes=(clockMinutes+dt*.8)%1440;playerState.hunger=Math.max(0,playerState.hunger-dt*.018);playerState.thirst=Math.max(0,playerState.thirst-dt*.03);if(playerState.hunger<=0||playerState.thirst<=0){playerState.health=Math.max(0,playerState.health-dt*.7);updateHUD()}if(playerState.health<=0){active=false;const over=document.createElement('div');over.className='panel';over.id='gameOver';over.innerHTML='<h2>Ты потерял сознание</h2><p>Здоровье закончилось. Загрузи последнее сохранение или начни заново.</p><button id="reloadSave">Загрузить сохранение</button><button id="backMenu">В меню</button>';document.querySelector('#game').appendChild(over);over.querySelector('#reloadSave').onclick=()=>{over.remove();load();active=true};over.querySelector('#backMenu').onclick=()=>{over.remove();menu.classList.remove('hidden')};}const hh=String(Math.floor(clockMinutes/60)).padStart(2,'0'),mm=String(Math.floor(clockMinutes%60)).padStart(2,'0');document.querySelector('#clock').textContent='День '+gameDay+' · '+hh+':'+mm+' · NPC '+npcTotal;
 setWeather(gameDay);updateWeather(dt,now);
 const daylight=THREE.MathUtils.clamp((clockMinutes-300)/150,0,1)*THREE.MathUtils.clamp((1260-clockMinutes)/150,0,1);
 const night=daylight<.22;sun.intensity=(.28+daylight*1.85)*(weatherKind==='Облачно'?.78:(weatherKind==='Дождь'||weatherKind==='Снег')?.66:1);sun.color.set(daylight<.25?0x9db9e4:0xffe2b4);scene.background.set(daylight<.2?0x111c31:(daylight<.55?0x8a9eae:0x9dbbd0));scene.fog.color.copy(scene.background);
 streetLampHeads.forEach(m=>{m.emissiveIntensity=night?1.8:0});
 if(now-mapTick>250){drawMinimap();updateHUD();updateWaypointHUD();updateRouteHud();if(!document.querySelector('#worldMapPanel')?.classList.contains('hidden')){refreshNearestMapPlaces();renderMapHistory();updateMapTravelEstimate();drawWorldMap()}mapTick=now;}
}
renderer.render(scene,camera)}
camera.position.set(0,5,17);camera.lookAt(0,1,0);requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))});
document.querySelector('#continue').style.opacity=localStorage.getItem('moscowlife_save')?'1':'.45';
updateObjectives();updateHUD();drawMinimap();refreshSaveButton();document.body.classList.remove('playing');loading.style.display='none';

// Этап 29: управление активным маршрутом и восстановление выбранной цели.
function clearWorldMapRoute(){
 worldWaypoint=null;waypointMarker.visible=false;mapRouteCheckpoints=[];
 localStorage.removeItem('moscowlife_active_map_route');
 const a=document.querySelector('#worldMapAddress');if(a)a.textContent='Маршрут сброшен.';
 toast('Маршрут удалён');drawWorldMap();updateRouteHud();
}
document.querySelector('#mapClearRoute')?.addEventListener('click',clearWorldMapRoute);
document.querySelector('#mapResetView')?.addEventListener('click',()=>{mapZoom=1;mapCenterX=0;mapCenterZ=0;drawWorldMap()});
document.querySelector('#mapShareCoords')?.addEventListener('click',()=>{
 const t='Координаты в игре: '+Math.round(player.position.x)+', '+Math.round(player.position.z);
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(t).then(()=>toast('Координаты скопированы')).catch(()=>toast(t));else toast(t);
});
const savedRouteRaw=localStorage.getItem('moscowlife_active_map_route');
if(savedRouteRaw){try{const r=JSON.parse(savedRouteRaw);if(Number.isFinite(r.x)&&Number.isFinite(r.z)){worldWaypoint={x:r.x,z:r.z};waypointMarker.position.set(r.x,0,r.z);waypointMarker.visible=true}}catch(e){}}

// Этап 30: удаление избранных точек из локального списка.
function renderSavedMapPoints(){
 const el=document.querySelector('#mapSavedPoints');if(!el)return;
 el.innerHTML='<b>Избранные точки</b> '+(mapSavedPoints.length?mapSavedPoints.map((p,i)=>'<span class="mapFavorite"><button data-fav="'+i+'">'+p.name+'</button><button data-fav-remove="'+i+'" aria-label="Удалить">×</button></span>').join(''):'<small>Пока нет сохранённых мест</small>');
 el.querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>{const p=mapSavedPoints[Number(b.dataset.fav)];setWorldMapTarget(p.x,p.z,p.name);});
 el.querySelectorAll('[data-fav-remove]').forEach(b=>b.onclick=()=>{mapSavedPoints.splice(Number(b.dataset.fav),1);localStorage.setItem('moscowlife_map_points',JSON.stringify(mapSavedPoints));renderSavedMapPoints();toast('Точка удалена из избранного')});
}

// Этап 31: история последних выбранных пунктов назначения.
const mapRecentTargets=JSON.parse(localStorage.getItem('moscowlife_map_recent')||'[]');
function renderMapHistory(){
 const el=document.querySelector('#mapHistory');if(!el)return;
 el.innerHTML='<b>Недавние цели</b> '+(mapRecentTargets.length?mapRecentTargets.slice(0,5).map((p,i)=>'<button data-recent="'+i+'">'+p.name+'</button>').join(''):'<small>История пока пуста</small>');
 el.querySelectorAll('[data-recent]').forEach(b=>b.onclick=()=>{const p=mapRecentTargets[Number(b.dataset.recent)];setWorldMapTarget(p.x,p.z,p.name)});
}
const oldSetWorldMapTarget=setWorldMapTarget;
setWorldMapTarget=function(x,z,name='Выбранная точка'){
 oldSetWorldMapTarget(x,z,name);
 mapRecentTargets.unshift({name:String(name).slice(0,50),x,z});
 mapRecentTargets.splice(8);
 localStorage.setItem('moscowlife_map_recent',JSON.stringify(mapRecentTargets));
 localStorage.setItem('moscowlife_active_map_route',JSON.stringify({x,z,name}));
 renderMapHistory();
};

// Этап 32: расширенная строка состояния карты.
function updateMapRouteStats(){
 const el=document.querySelector('#mapRouteStats');if(!el)return;
 if(!worldWaypoint){el.textContent='Активного маршрута нет';return}
 const d=Math.round(Math.hypot(player.position.x-worldWaypoint.x,player.position.z-worldWaypoint.z));
 const minutes=Math.max(1,Math.ceil(d/75));
 el.textContent='До цели: '+d+' м · пешком примерно '+minutes+' игровых мин.';
}

// Этап 33: компас и легенда карты.
function renderMapCompass(ctx,w){
 ctx.save();ctx.translate(w-34,34);ctx.fillStyle='#f4e7ca';ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.fillText('N',0,-13);
 ctx.strokeStyle='#f4e7ca';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(0,10);ctx.stroke();
 ctx.fillStyle='#c94b43';ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(-5,0);ctx.lineTo(5,0);ctx.fill();ctx.restore();
}

// Этап 34: линейка масштаба на обзорной карте.
function renderMapScale(ctx,w,h){
 const meters= Math.round(180/mapZoom/10)*10,px=meters*mapZoom/900*w;
 ctx.save();ctx.strokeStyle='#f3e7d0';ctx.fillStyle='#f3e7d0';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(18,h-24);ctx.lineTo(18+px,h-24);ctx.moveTo(18,h-29);ctx.lineTo(18,h-19);ctx.moveTo(18+px,h-29);ctx.lineTo(18+px,h-19);ctx.stroke();
 ctx.font='11px sans-serif';ctx.fillText(meters+' м',18,h-32);ctx.restore();
}

// Этап 35: карточка ближайшего объекта при выборе точки на карте.
function describeMapPoint(x,z){
 const candidates=[...cityPOIs.map(p=>({...p,kind:'Достопримечательность'})),...publicBuildings.map(p=>({...p,kind:'Здание'}))];
 const nearest=candidates.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
 if(!nearest||Math.hypot(nearest.x-x,nearest.z-z)>55)return null;
 return nearest.name+' · '+nearest.kind+(nearest.address?' · '+nearest.address:'');
}

// Этап 36: оценка времени прибытия и автоматическое обновление статуса маршрута.
function updateMapTravelEstimate(){
 const el=document.querySelector('#mapRouteStats');if(!el)return;
 if(!worldWaypoint){el.textContent='Активного маршрута нет';return}
 const d=Math.round(Math.hypot(player.position.x-worldWaypoint.x,player.position.z-worldWaypoint.z));
 const speed=drivingCar?Math.max(3,Math.abs(drivingCar.userData.speed||0)*3.6):4.5;
 const mins=Math.max(1,Math.ceil(d/(speed*16.67)));
 el.textContent='Осталось '+d+' м · '+(drivingCar?'на транспорте':'пешком')+' · ориентир '+mins+' игровых мин.';
}

// Этап 37: выбор режима маршрута — пешком или на машине.
let mapTravelMode=localStorage.getItem('moscowlife_map_mode')||'walk';
function setMapTravelMode(mode){
 mapTravelMode=mode;localStorage.setItem('moscowlife_map_mode',mode);
 document.querySelector('#mapRouteModeWalk')?.classList.toggle('selected',mode==='walk');
 document.querySelector('#mapRouteModeCar')?.classList.toggle('selected',mode==='car');
 updateMapTravelEstimate();
}
document.querySelector('#mapRouteModeWalk')?.addEventListener('click',()=>setMapTravelMode('walk'));
document.querySelector('#mapRouteModeCar')?.addEventListener('click',()=>setMapTravelMode('car'));

// Этап 38: управление историей навигации.
document.querySelector('#mapClearHistory')?.addEventListener('click',()=>{
 mapRecentTargets.splice(0);localStorage.removeItem('moscowlife_map_recent');renderMapHistory();toast('История маршрутов очищена');
});

// Этап 39: счётчики объектов справочника карты.
function renderMapCategoryCounts(){
 const el=document.querySelector('#mapCategoryCounts');if(!el)return;
 const counts={};mapDirectory.forEach(p=>counts[p.kind]=(counts[p.kind]||0)+1);
 el.textContent='Объекты: '+Object.entries(counts).map(([k,v])=>k+' — '+v).join(' · ');
}

// Этап 40: карточка района при выборе точки на карте.
function renderMapDistrictInfo(x,z){
 const el=document.querySelector('#mapDistrictInfo');if(!el)return;
 const d=districtLabels.reduce((a,b)=>Math.hypot(a[1]-x,a[2]-z)<Math.hypot(b[1]-x,b[2]-z)?a:b,districtLabels[0]);
 el.textContent='Ближайший район: '+d[0]+' · игровая координата '+Math.round(x)+', '+Math.round(z);
}

// Этап 41: заметки к избранным точкам.
const mapPinNotes=JSON.parse(localStorage.getItem('moscowlife_map_notes')||'{}');
function renderMapPinNotes(){
 const el=document.querySelector('#mapPinNotes');if(!el)return;
 const entries=Object.entries(mapPinNotes);
 el.innerHTML='<b>Заметки к точкам</b> '+(entries.length?entries.map(([k,v])=>'<div>'+k+': '+v+'</div>').join(''):'<small>Заметок пока нет</small>');
}
document.querySelector('#mapPinNotes')?.addEventListener('dblclick',()=>{
 if(!worldWaypoint){toast('Сначала выбери точку');return}
 const note=prompt('Заметка к выбранной точке:');if(!note)return;
 const key=Math.round(worldWaypoint.x)+','+Math.round(worldWaypoint.z);
 mapPinNotes[key]=note.slice(0,120);localStorage.setItem('moscowlife_map_notes',JSON.stringify(mapPinNotes));renderMapPinNotes();
});

// Этап 42: экспорт текущего вида карты как PNG.
document.querySelector('#mapExport')?.addEventListener('click',()=>{
 const canvas=document.querySelector('#worldMapCanvas');if(!canvas)return;
 const a=document.createElement('a');a.download='moscow-life-map.png';a.href=canvas.toDataURL('image/png');a.click();toast('Изображение карты подготовлено');
});

// Этап 43: единая панель справочной информации карты.
function refreshMapReferencePanels(){
 renderMapCategoryCounts();renderMapPinNotes();
 if(worldWaypoint)renderMapDistrictInfo(worldWaypoint.x,worldWaypoint.z);
}

// Этап 44: оценка времени по выбранному режиму движения.
function updateMapTravelEstimate(){
 const el=document.querySelector('#mapRouteStats');if(!el)return;
 if(!worldWaypoint){el.textContent='Активного маршрута нет';return}
 const d=Math.round(Math.hypot(player.position.x-worldWaypoint.x,player.position.z-worldWaypoint.z));
 const speed=mapTravelMode==='car'?35:4.5;
 const mins=Math.max(1,Math.ceil(d/(speed*16.67)));
 el.textContent='Осталось '+d+' м · '+(mapTravelMode==='car'?'на машине':'пешком')+' · ориентир '+mins+' игровых мин.';
}
// Этап 45: карточка выбранной цели с ближайшим ориентиром и игровой координатой.
function renderMapSelectedInfo(name,x,z){
 const el=document.querySelector('#mapSelectedInfo');if(!el)return;
 const nearest=mapDirectory.map(p=>({...p,d:Math.hypot(p.x-x,p.z-z)})).sort((a,b)=>a.d-b.d)[0];
 el.innerHTML='<b>Выбранная цель</b><br>'+String(name).replace(/[<>]/g,'')+'<br>Координаты: '+Math.round(x)+', '+Math.round(z)+(nearest?' · рядом: '+nearest.name+' ('+Math.round(nearest.d)+' м)':'');
}
// Этап 46: переключение подписей мест без изменения самих объектов.
document.querySelector('#mapNamesToggle')?.addEventListener('change',drawWorldMap);
// Этап 47: координатная сетка включается отдельным флажком.
document.querySelector('#mapGridToggle')?.addEventListener('change',drawWorldMap);
// Этап 48: копирование текстового описания активного маршрута.
document.querySelector('#mapCopyRoute')?.addEventListener('click',()=>{
 if(!worldWaypoint){toast('Сначала выбери цель маршрута');return}
 const d=Math.round(Math.hypot(player.position.x-worldWaypoint.x,player.position.z-worldWaypoint.z));
 const text='Moscow Life — маршрут к точке: '+Math.round(worldWaypoint.x)+', '+Math.round(worldWaypoint.z)+'. Осталось примерно '+d+' игровых метров.';
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>toast('Описание маршрута скопировано')).catch(()=>toast(text));else toast(text);
});
// Этап 49: пользовательское название активной цели (координаты не меняются).
document.querySelector('#mapRenameTarget')?.addEventListener('click',()=>{
 if(!worldWaypoint){toast('Сначала выбери цель маршрута');return}
 const name=prompt('Новое название цели:','Моя цель');if(!name||!name.trim())return;
 const clean=name.trim().slice(0,40);const saved={x:worldWaypoint.x,z:worldWaypoint.z,name:clean};
 localStorage.setItem('moscowlife_active_map_route',JSON.stringify(saved));
 const a=document.querySelector('#worldMapAddress');if(a)a.textContent=clean+' · название изменено';renderMapSelectedInfo(clean,worldWaypoint.x,worldWaypoint.z);toast('Название цели обновлено');
});
// Этап 50: очистка избранных точек с подтверждением.
document.querySelector('#mapClearFavorites')?.addEventListener('click',()=>{
 if(!mapSavedPoints.length){toast('Избранное уже пусто');return}
 if(!confirm('Удалить все сохранённые точки карты?'))return;
 mapSavedPoints.splice(0);localStorage.removeItem('moscowlife_map_points');renderSavedMapPoints();toast('Избранные точки очищены');
});
// Этап 51: сводка по справочнику и сохранённым точкам.
function renderMapOverviewStats(){
 const el=document.querySelector('#mapOverviewStats');if(!el)return;
 const kinds={};mapDirectory.forEach(p=>kinds[p.kind]=(kinds[p.kind]||0)+1);
 el.innerHTML='<b>Справочник карты</b><br>Всего объектов: '+mapDirectory.length+' · Районы: '+(kinds['Район']||0)+' · Улицы: '+(kinds['Улица']||0)+' · Ориентиры: '+(kinds['Ориентир']||0)+' · Здания: '+(kinds['Здание']||0)+'<br>Избранное: '+mapSavedPoints.length+' · '+(worldWaypoint?'Маршрут активен':'Маршрут не выбран');
}
// Этап 52: единое обновление сводки карты при открытии и изменении маршрута.
const mapOverviewRefreshBase=refreshMapReferencePanels;
refreshMapReferencePanels=function(){mapOverviewRefreshBase();renderMapOverviewStats();if(worldWaypoint){const route=JSON.parse(localStorage.getItem('moscowlife_active_map_route')||'null');renderMapSelectedInfo(route?.name||'Выбранная точка',worldWaypoint.x,worldWaypoint.z)}};
document.querySelector('#mapSavePoint')?.addEventListener('click',()=>setTimeout(renderMapOverviewStats,0));
document.querySelector('#mapClearRoute')?.addEventListener('click',()=>setTimeout(renderMapOverviewStats,0));

setMapTravelMode(mapTravelMode);


// Этап 96: прогресс активного маршрута — расстояние от старта до цели и остаток.
let mapRouteOrigin=null;
const mapRouteProgressEl=()=>document.querySelector('#mapRouteProgress');
const mapSetTargetBeforeProgress=setWorldMapTarget;
setWorldMapTarget=function(x,z,name='Выбранная точка'){
 mapRouteOrigin={x:player.position.x,z:player.position.z};
 mapSetTargetBeforeProgress(x,z,name);
 updateMapRouteProgress();
};
function updateMapRouteProgress(){
 const el=mapRouteProgressEl();if(!el)return;
 if(!worldWaypoint){el.textContent='Прогресс маршрута: маршрут не выбран';return}
 if(!mapRouteOrigin)mapRouteOrigin={x:player.position.x,z:player.position.z};
 const total=Math.hypot(mapRouteOrigin.x-worldWaypoint.x,mapRouteOrigin.z-worldWaypoint.z);
 const left=Math.hypot(player.position.x-worldWaypoint.x,player.position.z-worldWaypoint.z);
 const pct=total<1?100:Math.max(0,Math.min(100,Math.round((1-left/total)*100)));
 el.innerHTML='<b>Прогресс маршрута · '+pct+'%</b><div class="mapProgressTrack"><i style="width:'+pct+'%"></i></div><small>Пройдено около '+Math.round(Math.max(0,total-left))+' м из '+Math.round(total)+' м</small>';
}

// Этап 97: настройка радиуса поиска ближайших объектов.
function renderMapNearbyRadius(){
 const el=document.querySelector('#mapNearbyRadiusResults');if(!el)return;
 const radius=Number(document.querySelector('#mapSearchRadius')?.value||50);
 const x=player.position.x,z=player.position.z;
 const list=mapDirectory.map(o=>({...o,d:Math.hypot(o.x-x,o.z-z)})).filter(o=>o.d<=radius);
 const sort=document.querySelector('#mapNearbySort')?.value||'distance';
 list.sort(sort==='name'?((a,b)=>a.name.localeCompare(b.name,'ru')):((a,b)=>a.d-b.d));
 el.innerHTML='<b>Места в радиусе '+radius+' м</b> · найдено: '+list.length+(list.length?list.slice(0,12).map((o,i)=>'<button class="mapNearbyRadiusItem" data-nearby-index="'+i+'">'+escapeMapText(o.name)+' <small>'+Math.round(o.d)+' м · '+escapeMapText(o.kind||'Объект')+'</small></button>').join(''):'<small>В этом радиусе объектов нет.</small>');
 el.querySelectorAll('[data-nearby-index]').forEach((b,i)=>b.addEventListener('click',()=>{const o=list[i];setWorldMapTarget(o.x,o.z,o.name);mapCenterX=o.x;mapCenterZ=o.z;drawWorldMap();}));
}
function escapeMapText(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
document.querySelector('#mapSearchRadius')?.addEventListener('change',renderMapNearbyRadius);
document.querySelector('#mapNearbySort')?.addEventListener('change',renderMapNearbyRadius);
document.querySelector('#mapRefreshNearby')?.addEventListener('click',renderMapNearbyRadius);

// Этап 98: быстрый выбор ближайших мест с сортировкой по расстоянию или названию.
const mapNearbySortControl=document.querySelector('#mapNearbySort');
if(mapNearbySortControl)mapNearbySortControl.value=localStorage.getItem('moscowlife_map_nearby_sort')||'distance';
mapNearbySortControl?.addEventListener('change',()=>{localStorage.setItem('moscowlife_map_nearby_sort',mapNearbySortControl.value);renderMapNearbyRadius()});

// Этап 99: установка цели по игровым координатам с проверкой границ мира.
document.querySelector('#mapSetCoordinates')?.addEventListener('click',()=>{
 const x=Number(document.querySelector('#mapCoordX')?.value),z=Number(document.querySelector('#mapCoordZ')?.value);
 if(!Number.isFinite(x)||!Number.isFinite(z)){toast('Введи обе координаты');return}
 if(Math.abs(x)>103||Math.abs(z)>103){toast('Координаты вне доступной игровой карты (−103…103)');return}
 setWorldMapTarget(x,z,'Точка по координатам');mapCenterX=x;mapCenterZ=z;drawWorldMap();
});

// Этап 100: экспорт избранных точек в JSON-файл.
document.querySelector('#mapExportFavorites')?.addEventListener('click',()=>{
 const data=JSON.stringify({format:'MoscowLifeMapFavorites',version:1,points:mapSavedPoints},null,2);
 const blob=new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='moscow-life-favorites.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Файл избранного подготовлен');
});

// Этап 101: импорт избранного из резервного JSON с проверкой формата и координат.
document.querySelector('#mapImportFavorites')?.addEventListener('click',()=>document.querySelector('#mapFavoritesFile')?.click());
document.querySelector('#mapFavoritesFile')?.addEventListener('change',async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{
  if(file.size>200000){toast('Файл слишком большой');return}
  const data=JSON.parse(await file.text()),items=Array.isArray(data)?data:data.points;
  if((data.format&&data.format!=='MoscowLifeMapFavorites')||!Array.isArray(items))throw new Error('format');
  const valid=items.filter(o=>o&&typeof o.name==='string'&&Number.isFinite(Number(o.x))&&Number.isFinite(Number(o.z))&&Math.abs(Number(o.x))<=103&&Math.abs(Number(o.z))<=103).slice(0,100);
  if(!valid.length){toast('В файле нет подходящих точек');return}
  const merged=[...mapSavedPoints];valid.forEach(o=>{if(!merged.some(p=>Math.hypot(p.x-o.x,p.z-o.z)<.5))merged.push({name:o.name.slice(0,50),x:Number(o.x),z:Number(o.z)})});
  mapSavedPoints.splice(0,mapSavedPoints.length,...merged.slice(0,100));localStorage.setItem('moscowlife_map_points',JSON.stringify(mapSavedPoints));renderSavedMapPoints();renderMapOverviewStats();toast('Импортировано точек: '+valid.length);
 }catch(err){toast('Не удалось прочитать файл избранного')}
 finally{e.target.value=''}
});

// Этап 102: однократное уведомление при приближении к цели маршрута.
let mapArrivalNotified=false;
function updateMapArrivalStatus(){
 const el=document.querySelector('#mapArrivalStatus');if(!el)return;
 if(!worldWaypoint){el.textContent='Уведомление о прибытии: нет активной цели';mapArrivalNotified=false;return}
 const d=Math.hypot(player.position.x-worldWaypoint.x,player.position.z-worldWaypoint.z);
 el.textContent=d<=8?'Ты рядом с выбранной целью · '+Math.round(d)+' м':'До уведомления о прибытии: '+Math.max(0,Math.round(d-8))+' м';
 if(d<=8&&!mapArrivalNotified){mapArrivalNotified=true;toast('Ты прибыл к выбранной точке!')}
 if(d>12)mapArrivalNotified=false;
}

// Этап 103: копирование названия и координат активной цели.
document.querySelector('#mapCopyTarget')?.addEventListener('click',()=>{
 if(!worldWaypoint){toast('Сначала выбери цель');return}
 let r=null;try{r=JSON.parse(localStorage.getItem('moscowlife_active_map_route')||'null')}catch(e){}
 const value=(r?.name||'Выбранная точка')+' · игровые координаты '+Math.round(worldWaypoint.x)+', '+Math.round(worldWaypoint.z);
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(value).then(()=>toast('Описание цели скопировано')).catch(()=>toast(value));else toast(value);
});

// Этап 104: актуальная сводка района игрока и ближайшего объекта.
function updateMapLiveArea(){
 const el=document.querySelector('#mapDistrictInfo');if(!el)return;
 const x=player.position.x,z=player.position.z;
 const d=districtLabels.reduce((a,b)=>Math.hypot(a[1]-x,a[2]-z)<Math.hypot(b[1]-x,b[2]-z)?a:b,districtLabels[0]);
 el.textContent='Текущий район: '+d[0]+' · игровые координаты '+Math.round(x)+', '+Math.round(z);
}

// Этап 105: объединённое обновление новых инструментов при открытой карте.
function refreshMapStages96to105(){updateMapRouteProgress();updateMapArrivalStatus();updateMapLiveArea();renderMapNearbyRadius()}
const mapStage105RefreshBase=refreshMapReferencePanels;
refreshMapReferencePanels=function(){mapStage105RefreshBase();refreshMapStages96to105()};
const mapStage105UpdateBase=updateMapTravelEstimate;
updateMapTravelEstimate=function(){mapStage105UpdateBase();updateMapRouteProgress();updateMapArrivalStatus()};
document.querySelector('#mapClearRoute')?.addEventListener('click',()=>{mapRouteOrigin=null;mapArrivalNotified=false;setTimeout(refreshMapStages96to105,0)});


// Этап 106: фильтр ближайших объектов по типу.
// Этап 107: выбор количества результатов в списке ближайших мест.
const mapNearbyKindControl=document.querySelector('#mapNearbyKind');
const mapNearbyLimitControl=document.querySelector('#mapNearbyLimit');
const mapNearbyRadiusBase=renderMapNearbyRadius;
renderMapNearbyRadius=function(){
 const el=document.querySelector('#mapNearbyRadiusResults');if(!el)return;
 const radius=Number(document.querySelector('#mapSearchRadius')?.value||50);
 const kind=mapNearbyKindControl?.value||'all';
 const limit=Math.max(1,Math.min(20,Number(mapNearbyLimitControl?.value||10)));
 const x=player.position.x,z=player.position.z;
 const list=mapDirectory.map(o=>({...o,d:Math.hypot(o.x-x,o.z-z)})).filter(o=>o.d<=radius&&(kind==='all'||o.kind===kind));
 const sort=document.querySelector('#mapNearbySort')?.value||'distance';
 list.sort(sort==='name'?((a,b)=>a.name.localeCompare(b.name,'ru')):((a,b)=>a.d-b.d));
 el.innerHTML='<b>Места в радиусе '+radius+' м</b> · '+(kind==='all'?'все типы':escapeMapText(kind))+' · найдено: '+list.length+(list.length?list.slice(0,limit).map((o,i)=>'<button class="mapNearbyRadiusItem" data-nearby-index="'+i+'">'+escapeMapText(o.name)+' <small>'+Math.round(o.d)+' м · '+escapeMapText(o.kind||'Объект')+'</small></button>').join(''):'<small>Подходящих объектов в этом радиусе нет.</small>');
 el.querySelectorAll('[data-nearby-index]').forEach((b,i)=>b.addEventListener('click',()=>{const o=list[i];setWorldMapTarget(o.x,o.z,o.name);mapCenterX=o.x;mapCenterZ=o.z;drawWorldMap();}));
};
mapNearbyKindControl?.addEventListener('change',renderMapNearbyRadius);
mapNearbyLimitControl?.addEventListener('change',renderMapNearbyRadius);

// Этап 108: направление к цели в градусах относительно севера игровой карты.
// Этап 109: словесная подсказка направления.
function updateMapRouteDirection(){
 const el=document.querySelector('#mapRouteDirection');if(!el)return;
 if(!worldWaypoint){el.textContent='Направление к цели: маршрут не выбран';return}
 const dx=worldWaypoint.x-player.position.x,dz=worldWaypoint.z-player.position.z;
 const deg=(Math.atan2(dx,-dz)*180/Math.PI+360)%360;
 const names=['север','северо-восток','восток','юго-восток','юг','юго-запад','запад','северо-запад'];
 const compass=names[Math.round(deg/45)%8];
 el.textContent='Направление: '+compass+' · азимут '+Math.round(deg)+'° · по прямой '+Math.round(Math.hypot(dx,dz))+' игровых м';
}

// Этап 110: копирование текущих игровых координат игрока.
document.querySelector('#mapCopyPlayerCoords')?.addEventListener('click',()=>{
 const value='Moscow Life · мои игровые координаты X: '+player.position.x.toFixed(1)+', Z: '+player.position.z.toFixed(1);
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(value).then(()=>toast('Текущие координаты скопированы')).catch(()=>toast(value));else toast(value);
});

// Этап 111: быстрая очистка строки поиска карты.
document.querySelector('#mapClearMapSearch')?.addEventListener('click',()=>{
 const input=document.querySelector('#worldMapSearch');if(input){input.value='';renderMapDirectory('');input.focus()}
});

// Этап 112: поиск и сортировка избранных точек без изменения исходных данных.
function renderMapFavoriteTools(){
 const el=document.querySelector('#mapFavoriteSummary');if(!el)return;
 const q=(document.querySelector('#mapFavoriteSearch')?.value||'').trim().toLocaleLowerCase('ru');
 const mode=document.querySelector('#mapFavoriteSort')?.value||'saved';
 const list=mapSavedPoints.map((p,i)=>({...p,_i:i,_d:Math.hypot(p.x-player.position.x,p.z-player.position.z)})).filter(p=>p.name.toLocaleLowerCase('ru').includes(q));
 if(mode==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
 if(mode==='distance')list.sort((a,b)=>a._d-b._d);
 el.innerHTML='<b>Избранное: '+mapSavedPoints.length+' · найдено: '+list.length+'</b>'+(list.length?list.map(p=>'<button class="mapFavoriteToolItem" data-favorite-tool="'+p._i+'">'+escapeMapText(p.name)+' <small>'+Math.round(p._d)+' м</small></button>').join(''):'<small>Совпадений нет.</small>');
 el.querySelectorAll('[data-favorite-tool]').forEach(b=>b.addEventListener('click',()=>{const p=mapSavedPoints[Number(b.dataset.favoriteTool)];if(p){setWorldMapTarget(p.x,p.z,p.name);mapCenterX=p.x;mapCenterZ=p.z;drawWorldMap()}}));
}
document.querySelector('#mapFavoriteSearch')?.addEventListener('input',renderMapFavoriteTools);
document.querySelector('#mapFavoriteSort')?.addEventListener('change',renderMapFavoriteTools);

// Этап 113: сводка избранных точек по расстоянию до игрока.
function updateMapFavoriteSummary(){
 const el=document.querySelector('#mapFavoriteSummary');if(!el)return;
 renderMapFavoriteTools();
}

// Этап 114: экспорт активного маршрута в обычный текстовый файл.
document.querySelector('#mapExportRouteText')?.addEventListener('click',()=>{
 if(!worldWaypoint){toast('Сначала выбери цель маршрута');return}
 let saved=null;try{saved=JSON.parse(localStorage.getItem('moscowlife_active_map_route')||'null')}catch(e){}
 const dx=worldWaypoint.x-player.position.x,dz=worldWaypoint.z-player.position.z;
 const distance=Math.hypot(dx,dz),bearing=(Math.atan2(dx,-dz)*180/Math.PI+360)%360;
 const content=['MOSCOW LIFE — МАРШРУТ','Цель: '+(saved?.name||'Выбранная точка'),'Координаты цели: X '+worldWaypoint.x.toFixed(1)+', Z '+worldWaypoint.z.toFixed(1),'Координаты игрока: X '+player.position.x.toFixed(1)+', Z '+player.position.z.toFixed(1),'Расстояние по прямой: '+Math.round(distance)+' игровых м','Направление: '+Math.round(bearing)+'°','Примечание: игровая схема, не реальная навигация.'].join('\n');
 const blob=new Blob([content],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='moscow-life-route.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Текст маршрута подготовлен');
});

// Этап 115: общий цикл обновления новых инструментов при открытой карте.
const mapStage115Base=refreshMapStages96to105;
refreshMapStages96to105=function(){mapStage115Base();updateMapRouteDirection();updateMapFavoriteSummary()};
const mapStage115TravelBase=updateMapTravelEstimate;
updateMapTravelEstimate=function(){mapStage115TravelBase();updateMapRouteDirection()};
document.querySelector('#mapClearRoute')?.addEventListener('click',()=>setTimeout(updateMapRouteDirection,0));
document.querySelector('#mapSavePoint')?.addEventListener('click',()=>setTimeout(updateMapFavoriteSummary,0));
renderMapNearbyRadius();renderMapFavoriteTools();updateMapRouteDirection();


// Этапы 116–125: локальный план поездки по нескольким точкам карты.
const MAP_TRIP_KEY='moscowlife_map_trip_v1';
let mapTripStops=[];
try{const raw=JSON.parse(localStorage.getItem(MAP_TRIP_KEY)||'[]');if(Array.isArray(raw))mapTripStops=raw.filter(p=>p&&typeof p.name==='string'&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.z))).slice(0,30).map(p=>({name:p.name.slice(0,60),x:Number(p.x),z:Number(p.z)}));}catch(e){mapTripStops=[]}
function saveMapTrip(){localStorage.setItem(MAP_TRIP_KEY,JSON.stringify(mapTripStops));renderMapTrip();}
// Этап 116: добавление активной цели в список остановок.
document.querySelector('#mapTripAdd')?.addEventListener('click',()=>{
 if(!worldWaypoint){toast('Сначала выбери цель на карте');return}
 if(mapTripStops.length>=30){toast('В поездке уже максимум 30 остановок');return}
 let route=null;try{route=JSON.parse(localStorage.getItem('moscowlife_active_map_route')||'null')}catch(e){}
 const stop={name:String(route?.name||'Остановка '+(mapTripStops.length+1)).slice(0,60),x:Number(worldWaypoint.x),z:Number(worldWaypoint.z)};
 if(mapTripStops.some(p=>Math.hypot(p.x-stop.x,p.z-stop.z)<1)){toast('Эта точка уже есть в поездке');return}
 mapTripStops.push(stop);saveMapTrip();toast('Остановка добавлена в план поездки');
});
// Этап 117: список остановок с расстоянием от игрока и суммарной длиной прямых отрезков.
function renderMapTrip(){
 const listEl=document.querySelector('#mapTripStops'),summary=document.querySelector('#mapTripSummary');if(!listEl||!summary)return;
 let total=0,px=player.position.x,pz=player.position.z;
 mapTripStops.forEach(p=>{total+=Math.hypot(p.x-px,p.z-pz);px=p.x;pz=p.z});
 summary.textContent='План поездки: '+mapTripStops.length+' остановок · около '+Math.round(total)+' игровых м по прямым отрезкам';
 listEl.innerHTML=mapTripStops.length?mapTripStops.map((p,i)=>'<div class="mapTripStop"><button data-trip-go="'+i+'">'+(i+1)+'. '+escapeMapText(p.name)+' <small>('+Math.round(Math.hypot(p.x-player.position.x,p.z-player.position.z))+' м от игрока)</small></button><button data-trip-remove="'+i+'" aria-label="Удалить остановку">×</button></div>').join(''):'<small>Список поездки пуст. Выбери цель и добавь её в список.</small>';
 listEl.querySelectorAll('[data-trip-go]').forEach(b=>b.addEventListener('click',()=>{const p=mapTripStops[Number(b.dataset.tripGo)];if(p){setWorldMapTarget(p.x,p.z,p.name);mapCenterX=p.x;mapCenterZ=p.z;drawWorldMap();}}));
 listEl.querySelectorAll('[data-trip-remove]').forEach(b=>b.addEventListener('click',()=>{mapTripStops.splice(Number(b.dataset.tripRemove),1);saveMapTrip();}));
}
// Этап 118: удаление отдельной остановки через кнопку в её строке (обработчики создаются renderMapTrip).
// Этап 119: переход к следующей остановке — активная цель становится первой в очереди.
document.querySelector('#mapTripNext')?.addEventListener('click',()=>{
 if(!mapTripStops.length){toast('В списке поездки нет остановок');return}
 const p=mapTripStops.shift();setWorldMapTarget(p.x,p.z,p.name);mapCenterX=p.x;mapCenterZ=p.z;saveMapTrip();drawWorldMap();toast('Следующая остановка: '+p.name);
});
// Этап 120: очистка плана поездки с подтверждением.
document.querySelector('#mapTripClear')?.addEventListener('click',()=>{
 if(!mapTripStops.length){toast('Список поездки уже пуст');return}
 if(!confirm('Очистить все остановки поездки?'))return;mapTripStops=[];saveMapTrip();toast('План поездки очищен');
});
// Этап 121: экспорт списка остановок в JSON.
document.querySelector('#mapTripExport')?.addEventListener('click',()=>{
 const payload={format:'MoscowLifeTripPlan',version:1,stops:mapTripStops};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='moscow-life-trip-plan.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Файл плана поездки подготовлен');
});
// Этап 122: импорт плана поездки с проверкой формата и координат.
document.querySelector('#mapTripImport')?.addEventListener('click',()=>document.querySelector('#mapTripFile')?.click());
document.querySelector('#mapTripFile')?.addEventListener('change',async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{const data=JSON.parse(await file.text());if(data?.format!=='MoscowLifeTripPlan'||!Array.isArray(data.stops))throw new Error('Неверный формат файла');
 const valid=data.stops.filter(p=>p&&typeof p.name==='string'&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.z))&&Math.abs(Number(p.x))<=103&&Math.abs(Number(p.z))<=103).slice(0,30).map(p=>({name:p.name.slice(0,60),x:Number(p.x),z:Number(p.z)}));
 if(!valid.length)throw new Error('В файле нет подходящих остановок');mapTripStops=valid;saveMapTrip();toast('Импортировано остановок: '+valid.length);
 }catch(err){toast('Не удалось импортировать: '+err.message)}finally{e.target.value=''}
});
// Этап 123: перестановка остановок по ближайшему следующему пункту (эвристика, без дорожной сети).
document.querySelector('#mapTripOptimize')?.addEventListener('click',()=>{
 if(mapTripStops.length<2){toast('Для сортировки нужно минимум две остановки');return}
 const pool=mapTripStops.slice(),ordered=[];let x=player.position.x,z=player.position.z;
 while(pool.length){let best=0;for(let i=1;i<pool.length;i++)if(Math.hypot(pool[i].x-x,pool[i].z-z)<Math.hypot(pool[best].x-x,pool[best].z-z))best=i;const p=pool.splice(best,1)[0];ordered.push(p);x=p.x;z=p.z}
 mapTripStops=ordered;saveMapTrip();toast('Порядок остановок оптимизирован приблизительно');
});
// Этап 124: суммарная длина плана считается по прямым отрезкам и обновляется при перемещении.
function updateMapTripDistance(){renderMapTrip()}
// Этап 125: единое обновление списка поездки вместе с остальными панелями карты.
const mapTripRefreshBase=refreshMapStages96to105;
refreshMapStages96to105=function(){mapTripRefreshBase();updateMapTripDistance()};
renderMapTrip();


// Этапы 126–135: управление очередью, пройденными точками и оценкой времени поездки.
const MAP_TRIP_DONE_KEY='moscowlife_map_trip_done_v1';
let mapTripDone=[];
try{const raw=JSON.parse(localStorage.getItem(MAP_TRIP_DONE_KEY)||'[]');if(Array.isArray(raw))mapTripDone=raw.filter(p=>p&&typeof p.name==='string'&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.z))).slice(-50).map(p=>({name:p.name.slice(0,60),x:Number(p.x),z:Number(p.z),doneAt:Number(p.doneAt)||Date.now()}));}catch(e){mapTripDone=[]}
function saveMapTripDone(){localStorage.setItem(MAP_TRIP_DONE_KEY,JSON.stringify(mapTripDone));renderMapTripDone()}
// Этап 126: отметка остановки как пройденной с сохранением в отдельную историю.
document.querySelector('#mapTripMarkDone')?.addEventListener('click',()=>{
 if(!mapTripStops.length){toast('Нет остановок для отметки');return}
 const p=mapTripStops.shift();mapTripDone.push({...p,doneAt:Date.now()});mapTripDone=mapTripDone.slice(-50);saveMapTripDone();saveMapTrip();toast('Остановка отмечена как пройденная: '+p.name);
});
// Этап 127: возврат последней пройденной остановки в начало очереди.
document.querySelector('#mapTripReturn')?.addEventListener('click',()=>{
 if(!mapTripDone.length){toast('История пройденных остановок пуста');return}
 const p=mapTripDone.pop();mapTripStops.unshift({name:p.name,x:p.x,z:p.z});saveMapTripDone();saveMapTrip();toast('Остановка возвращена в план');
});
// Этап 128: изменение порядка остановок кнопками вверх/вниз.
function moveMapTripStop(index,delta){const target=index+delta;if(target<0||target>=mapTripStops.length)return;[mapTripStops[index],mapTripStops[target]]=[mapTripStops[target],mapTripStops[index]];saveMapTrip()}
const mapTripRender126=renderMapTrip;
renderMapTrip=function(){mapTripRender126();const el=document.querySelector('#mapTripStops');if(!el)return;el.querySelectorAll('[data-trip-go]').forEach((b)=>{const i=Number(b.dataset.tripGo);const wrap=b.parentElement;if(!wrap||wrap.querySelector('[data-trip-up]'))return;const up=document.createElement('button');up.textContent='↑';up.title='Переместить выше';up.dataset.tripUp=String(i);up.disabled=i===0;const down=document.createElement('button');down.textContent='↓';down.title='Переместить ниже';down.dataset.tripDown=String(i);down.disabled=i===mapTripStops.length-1;wrap.append(up,down);up.addEventListener('click',()=>moveMapTripStop(i,-1));down.addEventListener('click',()=>moveMapTripStop(i,1));});};
// Этап 129: разворот очереди остановок.
document.querySelector('#mapTripReverse')?.addEventListener('click',()=>{if(mapTripStops.length<2){toast('Нужно минимум две остановки');return}mapTripStops.reverse();saveMapTrip();toast('Порядок остановок развёрнут')});
// Этап 130: очистка только истории завершённых остановок.
document.querySelector('#mapTripClearDone')?.addEventListener('click',()=>{if(!mapTripDone.length){toast('История уже пуста');return}if(!confirm('Очистить историю пройденных остановок?'))return;mapTripDone=[];saveMapTripDone();toast('История очищена')});
// Этап 131: отдельный список завершённых остановок.
function renderMapTripDone(){const el=document.querySelector('#mapTripDone');if(!el)return;el.innerHTML='<b>Пройдено: '+mapTripDone.length+'</b>'+(mapTripDone.length?mapTripDone.slice().reverse().map(p=>'<div class="mapTripDoneItem">✓ '+escapeMapText(p.name)+'</div>').join(''):'<small>Пока нет пройденных остановок.</small>')}
// Этап 132: оценка времени пешком для оставшегося плана.
const mapTripSummary132=renderMapTrip;
renderMapTrip=function(){mapTripSummary132();const el=document.querySelector('#mapTripSummary');if(!el)return;const speed=Number(document.querySelector('#mapTripSpeed')?.value)||4;let total=0,x=player.position.x,z=player.position.z;mapTripStops.forEach(p=>{total+=Math.hypot(p.x-x,p.z-z);x=p.x;z=p.z});const mins=Math.round(total/(speed*1000)*60);el.textContent+=' · пешком примерно '+(mins<60?mins+' мин':Math.floor(mins/60)+' ч '+mins%60+' мин')+' (оценка по прямой)'};
document.querySelector('#mapTripSpeed')?.addEventListener('change',renderMapTrip);
// Этап 133: экспорт плана остановок в CSV для таблиц.
document.querySelector('#mapTripExportCsv')?.addEventListener('click',()=>{const rows=[['№','Название','X','Z'],...mapTripStops.map((p,i)=>[i+1,p.name,p.x,p.z])];const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='moscow-life-trip-plan.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('CSV-файл плана подготовлен')});
// Этап 134: запись текущей активной цели как следующей остановки без дублирования.
document.querySelector('#mapTripQueueTarget')?.addEventListener('click',()=>{if(!worldWaypoint){toast('Сначала выбери цель');return}let r=null;try{r=JSON.parse(localStorage.getItem('moscowlife_active_map_route')||'null')}catch(e){}const p={name:String(r?.name||'Активная цель').slice(0,60),x:Number(worldWaypoint.x),z:Number(worldWaypoint.z)};if(mapTripStops.length>=30){toast('Достигнут лимит в 30 остановок');return}if(mapTripStops.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<1)){toast('Эта точка уже в плане');return}mapTripStops.push(p);saveMapTrip();toast('Активная цель добавлена в конец очереди')});
// Этап 135: синхронизация статистики поездки и истории при обновлении карты.
const mapTripRefresh135=refreshMapStages96to105;
refreshMapStages96to105=function(){mapTripRefresh135();renderMapTrip();renderMapTripDone()};
renderMapTrip();renderMapTripDone();


// Этапы 136–145: расширенное планирование и контроль поездки.
const MAP_TRIP_META_KEY='moscowlife_map_trip_meta_v1';
let mapTripMeta={name:'Моя поездка',notes:'',returnToStart:false};
try{const m=JSON.parse(localStorage.getItem(MAP_TRIP_META_KEY)||'null');if(m&&typeof m==='object')mapTripMeta={name:String(m.name||'Моя поездка').slice(0,48),notes:String(m.notes||'').slice(0,500),returnToStart:!!m.returnToStart}}catch(e){}
function saveMapTripMeta(){localStorage.setItem(MAP_TRIP_META_KEY,JSON.stringify(mapTripMeta));}
const tripNameInput=document.querySelector('#mapTripName'),tripNotesInput=document.querySelector('#mapTripNotes'),tripReturnInput=document.querySelector('#mapTripReturnToStart');
if(tripNameInput)tripNameInput.value=mapTripMeta.name;
if(tripNotesInput)tripNotesInput.value=mapTripMeta.notes;
if(tripReturnInput)tripReturnInput.checked=mapTripMeta.returnToStart;
// Этап 136: сохранение отдельного названия поездки.
tripNameInput?.addEventListener('change',()=>{mapTripMeta.name=(tripNameInput.value.trim()||'Моя поездка').slice(0,48);tripNameInput.value=mapTripMeta.name;saveMapTripMeta();renderMapTripAdvanced()});
// Этап 137: заметки к поездке сохраняются локально.
tripNotesInput?.addEventListener('input',()=>{mapTripMeta.notes=tripNotesInput.value.slice(0,500);saveMapTripMeta()});
// Этап 138: опциональное возвращение в стартовую точку в расчёте плана.
tripReturnInput?.addEventListener('change',()=>{mapTripMeta.returnToStart=!!tripReturnInput.checked;saveMapTripMeta();renderMapTrip()});
// Этап 139: список расстояний между последовательными остановками.
function renderMapTripLegs(){const el=document.querySelector('#mapTripLegs');if(!el)return;let x=player.position.x,z=player.position.z,total=0;const rows=[];mapTripStops.forEach((p,i)=>{const d=Math.hypot(p.x-x,p.z-z);total+=d;rows.push((i+1)+'. '+escapeMapText(p.name)+': '+Math.round(d)+' м');x=p.x;z=p.z});if(mapTripMeta.returnToStart&&mapTripStops.length){const d=Math.hypot(x-player.position.x,z-player.position.z);total+=d;rows.push('Возврат к старту: '+Math.round(d)+' м')}el.innerHTML='<b>Участки маршрута</b>'+(rows.length?'<div>'+rows.join('</div><div>')+'</div>':'<small>Добавь остановки, чтобы увидеть расстояния между ними.</small>')+'<b>Итого по прямым отрезкам: '+Math.round(total)+' м</b>';}
// Этап 140: индикатор прогресса по завершённым и оставшимся остановкам.
function renderMapTripProgress(){const el=document.querySelector('#mapTripProgress');if(!el)return;const total=mapTripDone.length+mapTripStops.length,pct=total?Math.round(mapTripDone.length/total*100):0;el.innerHTML='<b>Прогресс поездки: '+pct+'%</b><progress max="100" value="'+pct+'"></progress><small>Пройдено '+mapTripDone.length+' · осталось '+mapTripStops.length+'</small>';}
// Этап 141: общая сводка с названием и заметками.
function renderMapTripAdvanced(){renderMapTripProgress();renderMapTripLegs();const el=document.querySelector('#mapTripSummary');if(el){const note=mapTripMeta.notes.trim();el.title=note?'Заметка: '+note:'';}}
// Этап 142: удаление повторяющихся остановок с сохранением первого появления.
document.querySelector('#mapTripRemoveDuplicates')?.addEventListener('click',()=>{const before=mapTripStops.length,seen=new Set();mapTripStops=mapTripStops.filter(p=>{const k=Math.round(p.x*10)+'|'+Math.round(p.z*10);if(seen.has(k))return false;seen.add(k);return true});saveMapTrip();toast('Удалено повторов: '+(before-mapTripStops.length))});
// Этап 143: копирование текстовой сводки поездки.
document.querySelector('#mapTripCopySummary')?.addEventListener('click',async()=>{let x=player.position.x,z=player.position.z,total=0;const lines=['MOSCOW LIFE — '+mapTripMeta.name,'Остановок осталось: '+mapTripStops.length,'Уже пройдено: '+mapTripDone.length];mapTripStops.forEach((p,i)=>{const d=Math.hypot(p.x-x,p.z-z);total+=d;lines.push((i+1)+'. '+p.name+' — '+Math.round(d)+' м');x=p.x;z=p.z});if(mapTripMeta.returnToStart&&mapTripStops.length)total+=Math.hypot(x-player.position.x,z-player.position.z);lines.push('Общая длина по прямым: около '+Math.round(total)+' м');if(mapTripMeta.notes)lines.push('Заметки: '+mapTripMeta.notes);try{await navigator.clipboard.writeText(lines.join('\n'));toast('Сводка поездки скопирована')}catch(e){toast('Не удалось скопировать: проверь разрешение буфера обмена')}});
// Этап 144: повторное обновление панели прогресса при изменении истории и очереди.
const mapTripAdvancedRefreshBase=refreshMapStages96to105;
refreshMapStages96to105=function(){mapTripAdvancedRefreshBase();renderMapTripAdvanced()};
const mapTripAdvancedRenderBase=renderMapTrip;
renderMapTrip=function(){mapTripAdvancedRenderBase();renderMapTripAdvanced()};
const mapTripAdvancedDoneBase=renderMapTripDone;
renderMapTripDone=function(){mapTripAdvancedDoneBase();renderMapTripProgress()};
// Этап 145: при запуске карты показываются сохранённые метаданные и актуальный прогресс.
renderMapTripAdvanced();


// Этапы 146–160: контроль, диагностика и резервирование плана поездки.
const MAP_TRIP_START_KEY='moscowlife_map_trip_start_v1';
const MAP_TRIP_PAUSED_KEY='moscowlife_map_trip_paused_v1';
const MAP_TRIP_UNDO_KEY='moscowlife_map_trip_undo_v1';
let mapTripStart=null,mapTripPaused=false,mapTripArrivalNotified='';
try{const v=JSON.parse(localStorage.getItem(MAP_TRIP_START_KEY)||'null');if(v&&Number.isFinite(Number(v.x))&&Number.isFinite(Number(v.z)))mapTripStart={x:Number(v.x),z:Number(v.z)}}catch(e){}
try{mapTripPaused=localStorage.getItem(MAP_TRIP_PAUSED_KEY)==='1'}catch(e){}
function saveMapTripStart(){if(mapTripStart)localStorage.setItem(MAP_TRIP_START_KEY,JSON.stringify(mapTripStart));else localStorage.removeItem(MAP_TRIP_START_KEY)}
let mapTripLastStable={stops:JSON.parse(JSON.stringify(mapTripStops)),done:JSON.parse(JSON.stringify(mapTripDone)),meta:JSON.parse(JSON.stringify(mapTripMeta))};
function saveMapTripUndo(){try{localStorage.setItem(MAP_TRIP_UNDO_KEY,JSON.stringify(mapTripLastStable))}catch(e){}}
function renderMapTripStageStatus(){const el=document.querySelector('#mapTripStatus');if(!el)return;const start=mapTripStart?'Старт зафиксирован ('+mapTripStart.x.toFixed(1)+', '+mapTripStart.z.toFixed(1)+')':'Старт не задан';el.textContent=start+' · '+(mapTripPaused?'План приостановлен':'План активен')+' · радиус прибытия '+(document.querySelector('#mapTripArrivalRadius')?.value||5)+' м';const pause=document.querySelector('#mapTripPause');if(pause)pause.textContent=mapTripPaused?'Продолжить план':'Приостановить план'}
// 146: сохранение исходной позиции игрока как стартовой точки поездки.
document.querySelector('#mapTripSetStart')?.addEventListener('click',()=>{mapTripStart={x:Number(player.position.x),z:Number(player.position.z)};saveMapTripStart();renderMapTripStageStatus();renderMapTripLegs();toast('Старт поездки зафиксирован')});
// 147: удаление стартовой точки и пересчёт маршрута без возврата к ней.
document.querySelector('#mapTripClearStart')?.addEventListener('click',()=>{mapTripStart=null;saveMapTripStart();renderMapTripStageStatus();renderMapTripLegs();toast('Стартовая точка удалена')});
// 148: переименование первой остановки без изменения её координат.
document.querySelector('#mapTripRenameStop')?.addEventListener('click',()=>{if(!mapTripStops.length){toast('Нет остановок для переименования');return}const name=prompt('Новое название первой остановки',mapTripStops[0].name);if(name===null)return;const clean=name.trim().slice(0,60);if(!clean){toast('Название не может быть пустым');return}saveMapTripUndo();mapTripStops[0].name=clean;saveMapTrip();toast('Остановка переименована')});
// 149: переход к первой остановке плана и назначение её активной целью.
document.querySelector('#mapTripNavigateFirst')?.addEventListener('click',()=>{if(!mapTripStops.length){toast('Список поездки пуст');return}const p=mapTripStops[0];setWorldMapTarget(p.x,p.z,p.name);mapCenterX=p.x;mapCenterZ=p.z;drawWorldMap();toast('Активная цель: '+p.name)});
// 150: выбор радиуса, в котором точка считается достигнутой.
document.querySelector('#mapTripArrivalRadius')?.addEventListener('change',()=>{mapTripArrivalNotified='';renderMapTripStageStatus()});
// 151: поиск по истории завершённых остановок.
function renderMapTripDoneSearch(){const el=document.querySelector('#mapTripDone');if(!el)return;const q=(document.querySelector('#mapTripDoneSearch')?.value||'').trim().toLocaleLowerCase('ru');const rows=mapTripDone.slice().reverse().filter(p=>p.name.toLocaleLowerCase('ru').includes(q));el.innerHTML='<b>Пройдено: '+mapTripDone.length+' · найдено: '+rows.length+'</b>'+(rows.length?rows.map(p=>'<div class="mapTripDoneItem">✓ '+escapeMapText(p.name)+'</div>').join(''):'<small>Подходящих посещённых мест нет.</small>')}
document.querySelector('#mapTripDoneSearch')?.addEventListener('input',renderMapTripDoneSearch);
// 152: сохранение снимка плана перед изменением для возможности отката.
const mapTripStageSaveBase=saveMapTrip;
saveMapTrip=function(){saveMapTripUndo();mapTripStageSaveBase();mapTripLastStable={stops:JSON.parse(JSON.stringify(mapTripStops)),done:JSON.parse(JSON.stringify(mapTripDone)),meta:JSON.parse(JSON.stringify(mapTripMeta))}};
// 153: отмена последнего изменения очереди и истории.
document.querySelector('#mapTripUndo')?.addEventListener('click',()=>{let snap=null;try{snap=JSON.parse(localStorage.getItem(MAP_TRIP_UNDO_KEY)||'null')}catch(e){}if(!snap||!Array.isArray(snap.stops)||!Array.isArray(snap.done)){toast('Нет сохранённого изменения для отмены');return}mapTripStops=snap.stops.filter(p=>p&&typeof p.name==='string'&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.z))).slice(0,30);mapTripDone=snap.done.filter(p=>p&&typeof p.name==='string'&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.z))).slice(-50);if(snap.meta&&typeof snap.meta==='object')mapTripMeta={...mapTripMeta,...snap.meta};localStorage.setItem(MAP_TRIP_KEY,JSON.stringify(mapTripStops));localStorage.setItem(MAP_TRIP_DONE_KEY,JSON.stringify(mapTripDone));renderMapTrip();renderMapTripDoneSearch();renderMapTripAdvanced();toast('Последнее изменение отменено')});
// 154: приостановка расчётных уведомлений поездки без удаления её данных.
document.querySelector('#mapTripPause')?.addEventListener('click',()=>{mapTripPaused=!mapTripPaused;localStorage.setItem(MAP_TRIP_PAUSED_KEY,mapTripPaused?'1':'0');mapTripArrivalNotified='';renderMapTripStageStatus();toast(mapTripPaused?'План поездки приостановлен':'План поездки продолжен')});
// 155: проверка корректности координат и границ игровой карты.
document.querySelector('#mapTripValidate')?.addEventListener('click',()=>{const bad=mapTripStops.filter(p=>!Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.abs(p.x)>103||Math.abs(p.z)>103);const duplicates=mapTripStops.length-new Set(mapTripStops.map(p=>Math.round(p.x*10)+'|'+Math.round(p.z*10))).size;toast(bad.length||duplicates?'Проверка: вне карты — '+bad.length+', повторов — '+duplicates:'Проверка пройдена: координаты допустимы, повторов нет')});
// 156: вычисление времени до первой остановки и всей оставшейся поездки.
function renderMapTripEta(){const el=document.querySelector('#mapTripStatus');if(!el)return;let d=0,x=player.position.x,z=player.position.z;mapTripStops.forEach(p=>{d+=Math.hypot(p.x-x,p.z-z);x=p.x;z=p.z});if(mapTripMeta.returnToStart&&mapTripStart&&mapTripStops.length)d+=Math.hypot(x-mapTripStart.x,z-mapTripStart.z);const speed=Number(document.querySelector('#mapTripSpeed')?.value)||4;const min=Math.round(d/(speed*1000)*60);el.title='Ориентировочное время оставшейся поездки: '+min+' мин по прямым отрезкам'}
// 157: автоматическое уведомление о прибытии в радиус первой остановки.
function checkMapTripArrival(){if(mapTripPaused||!mapTripStops.length)return;const p=mapTripStops[0],r=Number(document.querySelector('#mapTripArrivalRadius')?.value)||5,d=Math.hypot(p.x-player.position.x,p.z-player.position.z);if(d<=r&&mapTripArrivalNotified!==p.name+'|'+p.x+'|'+p.z){mapTripArrivalNotified=p.name+'|'+p.x+'|'+p.z;toast('Ты рядом с остановкой: '+p.name)}}
// 158: экспорт полной резервной копии поездки, включая историю и настройки.
document.querySelector('#mapTripExportFull')?.addEventListener('click',()=>{const data={format:'MoscowLifeTripBackup',version:2,stops:mapTripStops,done:mapTripDone,meta:mapTripMeta,start:mapTripStart,paused:mapTripPaused};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='moscow-life-trip-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Полная резервная копия подготовлена')});
// 159: восстановление полной резервной копии с проверкой полей и координат.
document.querySelector('#mapTripImportFull')?.addEventListener('click',()=>document.querySelector('#mapTripFullFile')?.click());
document.querySelector('#mapTripFullFile')?.addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{const d=JSON.parse(await f.text());if(d?.format!=='MoscowLifeTripBackup'||!Array.isArray(d.stops)||!Array.isArray(d.done))throw new Error('Формат резервной копии не распознан');const clean=a=>a.filter(p=>p&&typeof p.name==='string'&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.z))&&Math.abs(Number(p.x))<=103&&Math.abs(Number(p.z))<=103).slice(0,50).map(p=>({name:p.name.slice(0,60),x:Number(p.x),z:Number(p.z),...(p.doneAt?{doneAt:Number(p.doneAt)}:{})}));const stops=clean(d.stops).slice(0,30),done=clean(d.done);saveMapTripUndo();mapTripStops=stops;mapTripDone=done;if(d.meta&&typeof d.meta==='object')mapTripMeta={name:String(d.meta.name||'Моя поездка').slice(0,48),notes:String(d.meta.notes||'').slice(0,500),returnToStart:!!d.meta.returnToStart};mapTripStart=d.start&&Number.isFinite(Number(d.start.x))&&Number.isFinite(Number(d.start.z))?{x:Number(d.start.x),z:Number(d.start.z)}:null;mapTripPaused=!!d.paused;localStorage.setItem(MAP_TRIP_KEY,JSON.stringify(mapTripStops));localStorage.setItem(MAP_TRIP_DONE_KEY,JSON.stringify(mapTripDone));localStorage.setItem(MAP_TRIP_META_KEY,JSON.stringify(mapTripMeta));localStorage.setItem(MAP_TRIP_PAUSED_KEY,mapTripPaused?'1':'0');saveMapTripStart();renderMapTrip();renderMapTripDoneSearch();renderMapTripAdvanced();renderMapTripStageStatus();toast('Резервная копия восстановлена')}catch(err){toast('Ошибка импорта: '+err.message)}finally{e.target.value=''}});
// 160: единая панель статуса и актуализация новых инструментов вместе с картой.
const mapTripStageRefreshBase=refreshMapStages96to105;
refreshMapStages96to105=function(){mapTripStageRefreshBase();renderMapTripStageStatus();renderMapTripEta();checkMapTripArrival()};
const mapTripStageRenderBase=renderMapTrip;
renderMapTrip=function(){mapTripStageRenderBase();renderMapTripStageStatus();renderMapTripEta()};
renderMapTripStageStatus();renderMapTripDoneSearch();renderMapTripEta();


// Этапы 161–175: расширенное управление остановками и планированием поездки.
function saveMapTripStage161(){localStorage.setItem(MAP_TRIP_KEY,JSON.stringify(mapTripStops));renderMapTrip();renderMapTripLegs();renderMapTripStageExtras()}
function renderMapTripStageExtras(){
 const el=document.querySelector('#mapTripExtraSummary');if(!el)return;
 const counts={};let dwell=0;mapTripStops.forEach(p=>{const c=p.category||'Другое';counts[c]=(counts[c]||0)+1;dwell+=Math.max(0,Number(p.dwell)||0)});
 const cats=Object.entries(counts).map(([k,v])=>k+': '+v).join(' · ')||'Категорий пока нет';
 const distance=mapTripStops.reduce((a,p,i)=>a+Math.hypot(p.x-(i?mapTripStops[i-1].x:player.position.x),p.z-(i?mapTripStops[i-1].z:player.position.z)),0);
 const speed=Number(document.querySelector('#mapTripSpeed')?.value)||4;const travel=distance/(speed*1000)*60;
 el.textContent='Остановок: '+mapTripStops.length+' · '+cats+' · время на местах: '+dwell+' мин · поездка ориентировочно: '+Math.round(travel+dwell)+' мин (прямые отрезки)';
 const note=document.querySelector('#mapTripStopNote');if(note&&document.activeElement!==note)note.value=mapTripStops[0]?.note||'';
 const dwellSelect=document.querySelector('#mapTripDwell');if(dwellSelect&&mapTripStops.length)dwellSelect.value=String(Number(mapTripStops[0].dwell)||0);
}
// 161: категории остановок с сохранением в локальном плане.
document.querySelector('#mapTripSetCategory')?.addEventListener('click',()=>{if(!mapTripStops.length){toast('Сначала добавь остановку');return}saveMapTripUndo();mapTripStops[0].category=document.querySelector('#mapTripStopCategory')?.value||'Другое';saveMapTripStage161();toast('Категория первой остановки обновлена')});
// 162: заметка к первой остановке.
document.querySelector('#mapTripSaveStopNote')?.addEventListener('click',()=>{if(!mapTripStops.length){toast('Нет остановки для заметки');return}saveMapTripUndo();mapTripStops[0].note=(document.querySelector('#mapTripStopNote')?.value||'').trim().slice(0,160);saveMapTripStage161();toast('Заметка сохранена')});
// 163: планируемая длительность посещения первой остановки.
document.querySelector('#mapTripSetDwell')?.addEventListener('click',()=>{if(!mapTripStops.length){toast('Нет остановки для настройки');return}saveMapTripUndo();mapTripStops[0].dwell=Number(document.querySelector('#mapTripDwell')?.value)||0;saveMapTripStage161();toast('Время на первой остановке сохранено')});
// 164: фильтрация списка по категории без изменения исходного плана.
document.querySelector('#mapTripCategoryFilter')?.addEventListener('change',()=>{const filter=document.querySelector('#mapTripCategoryFilter').value;const el=document.querySelector('#mapTripStops');if(!el)return;el.querySelectorAll('[data-trip-go]').forEach(b=>{const p=mapTripStops[Number(b.dataset.tripGo)];b.parentElement.style.display=filter==='all'||(p.category||'Другое')===filter?'':'none'})});
// 165: центрирование обзорной карты на первой остановке.
document.querySelector('#mapTripFocusFirst')?.addEventListener('click',()=>{const p=mapTripStops[0];if(!p){toast('Список поездки пуст');return}mapCenterX=p.x;mapCenterZ=p.z;drawWorldMap();toast('Карта центрирована на первой остановке')});
// 166: группировка остановок по категориям с сохранением относительного порядка внутри группы.
document.querySelector('#mapTripSortCategory')?.addEventListener('click',()=>{if(mapTripStops.length<2){toast('Нужно минимум две остановки');return}saveMapTripUndo();const order=['Парк','Культура','Еда','Транспорт','Покупки','Отдых','Другое'];mapTripStops=mapTripStops.map((p,i)=>({...p,__i:i})).sort((a,b)=>order.indexOf(a.category||'Другое')-order.indexOf(b.category||'Другое')||a.__i-b.__i).map(({__i,...p})=>p);saveMapTripStage161();toast('Остановки сгруппированы по категориям')});
// 167: копирование списка с координатами, категориями и заметками.
document.querySelector('#mapTripCopyList')?.addEventListener('click',async()=>{if(!mapTripStops.length){toast('Список поездки пуст');return}const out=mapTripStops.map((p,i)=>(i+1)+'. '+p.name+' ['+(p.category||'Другое')+'] X='+p.x.toFixed(1)+' Z='+p.z.toFixed(1)+(p.note?' — '+p.note:'')).join('\n');try{await navigator.clipboard.writeText(out);toast('Список остановок скопирован')}catch(e){toast(out)}});
// 168: очистка только заметки первой остановки.
document.querySelector('#mapTripStopNote')?.addEventListener('keydown',e=>{if(e.key==='Escape'){e.target.value='';e.target.blur()}});
// 169: проверка заполненности категорий и заметок в плане.
function auditMapTripDetails(){const missing=mapTripStops.filter(p=>!p.category).length,notes=mapTripStops.filter(p=>p.note&&p.note.trim()).length;toast('Проверка деталей: без категории — '+missing+', с заметками — '+notes+', всего — '+mapTripStops.length)}
// 170: отдельная кнопка диагностики подробностей плана.
const auditBtn=document.createElement('button');auditBtn.id='mapTripAuditDetails';auditBtn.textContent='Проверить детали остановок';document.querySelector('#mapTripExtraSummary')?.insertAdjacentElement('afterend',auditBtn);auditBtn.addEventListener('click',auditMapTripDetails);
// 171: перенос первой остановки в конец очереди.
const rotateBtn=document.createElement('button');rotateBtn.id='mapTripRotateFirst';rotateBtn.textContent='Перенести первую в конец';document.querySelector('#mapTripExtraSummary')?.insertAdjacentElement('afterend',rotateBtn);rotateBtn.addEventListener('click',()=>{if(mapTripStops.length<2){toast('Нужно минимум две остановки');return}saveMapTripUndo();mapTripStops.push(mapTripStops.shift());saveMapTripStage161();toast('Первая остановка перенесена в конец')});
// 172: перенос последней остановки в начало очереди.
const promoteBtn=document.createElement('button');promoteBtn.id='mapTripPromoteLast';promoteBtn.textContent='Последнюю сделать первой';document.querySelector('#mapTripExtraSummary')?.insertAdjacentElement('afterend',promoteBtn);promoteBtn.addEventListener('click',()=>{if(mapTripStops.length<2){toast('Нужно минимум две остановки');return}saveMapTripUndo();mapTripStops.unshift(mapTripStops.pop());saveMapTripStage161();toast('Последняя остановка теперь первая')});
// 173: экспорт краткого маршрутного отчёта в текстовый файл.
document.querySelector('#mapTripExtraSummary')?.insertAdjacentHTML('afterend','<button id="mapTripExportReport">Сохранить отчёт поездки TXT</button>');
document.querySelector('#mapTripExportReport')?.addEventListener('click',()=>{const lines=['MOSCOW LIFE — '+mapTripMeta.name,'Остановок: '+mapTripStops.length,'Заметки поездки: '+(mapTripMeta.notes||'нет'),''];mapTripStops.forEach((p,i)=>lines.push((i+1)+'. '+p.name+' | '+(p.category||'Другое')+' | X '+p.x+' Z '+p.z+' | время на месте '+(Number(p.dwell)||0)+' мин'+(p.note?' | '+p.note:'')));const blob=new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='moscow-life-trip-report.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Отчёт поездки сохранён')});
// 174: очистка подробностей остановок без удаления самих точек.
const clearDetails=document.createElement('button');clearDetails.id='mapTripClearDetails';clearDetails.textContent='Очистить детали остановок';document.querySelector('#mapTripExtraSummary')?.insertAdjacentElement('afterend',clearDetails);clearDetails.addEventListener('click',()=>{if(!mapTripStops.length){toast('Нет остановок');return}if(!confirm('Удалить категории, заметки и время посещения у всех остановок?'))return;saveMapTripUndo();mapTripStops=mapTripStops.map(({category,note,dwell,...p})=>p);saveMapTripStage161();toast('Детали остановок очищены')});
// 175: единое обновление сводки деталей при изменении плана и его восстановлении.
const mapTripStage161RenderBase=renderMapTrip;renderMapTrip=function(){mapTripStage161RenderBase();renderMapTripStageExtras()};
renderMapTripStageExtras();

// Этапы 176–190: расширенное управление выбранной остановкой и шаблонами поездок.
(function initMapTripStages176to190(){
 const host=document.querySelector('#mapTripExtraSummary');
 if(!host || document.querySelector('#mapTripStage176Panel')) return;
 const panel=document.createElement('section'); panel.id='mapTripStage176Panel'; panel.className='mapTripAdvancedPanel';
 panel.innerHTML=`<h3>Дополнительные инструменты поездки</h3>
 <label for="mapTripSelectedStop">Выбранная остановка</label>
 <select id="mapTripSelectedStop"></select>
 <div class="mapTripStageButtons">
 <button id="mapTripFocusSelected">Показать на карте</button><button id="mapTripRenameSelected">Переименовать</button>
 <button id="mapTripDeleteSelected">Удалить выбранную</button><button id="mapTripMoveSelectedUp">Выше</button><button id="mapTripMoveSelectedDown">Ниже</button>
 <button id="mapTripInsertPlayerAfter">Вставить мою позицию после неё</button><button id="mapTripSortNearest">Сортировать от игрока</button>
 <button id="mapTripRemoveDuplicates">Удалить дубликаты</button><button id="mapTripClearDoneStops">Убрать посещённые из плана</button>
 <button id="mapTripLegReport">Расчёт участков</button><button id="mapTripCategoryReport">Сводка категорий</button>
 <button id="mapTripAddPlayerStop">Добавить мою позицию</button>
 </div>
 <label for="mapTripPresetName">Название шаблона поездки</label><input id="mapTripPresetName" maxlength="48" placeholder="Например, прогулка по центру">
 <div class="mapTripStageButtons"><button id="mapTripSavePreset">Сохранить шаблон</button><button id="mapTripLoadPreset">Загрузить шаблон</button><button id="mapTripDeletePreset">Удалить шаблон</button></div>
 <div id="mapTripStage176Status" aria-live="polite"></div>`;
 host.insertAdjacentElement('afterend',panel);
 const $=id=>document.getElementById(id);
 const presetKey='moscowlife_map_trip_presets_v1'; let selected=0;
 const readPresets=()=>{try{const x=JSON.parse(localStorage.getItem(presetKey)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch(e){return {}}};
 const writePresets=x=>localStorage.setItem(presetKey,JSON.stringify(x));
 const status=s=>{$('mapTripStage176Status').textContent=s};
 function refresh(){const sel=$('mapTripSelectedStop');if(!sel)return;const old=selected;sel.innerHTML='';mapTripStops.forEach((p,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=(i+1)+'. '+p.name;sel.append(o)});if(mapTripStops.length){selected=Math.min(Math.max(0,old),mapTripStops.length-1);sel.value=String(selected)}else{selected=0;const o=document.createElement('option');o.textContent='Нет остановок';o.value='';sel.append(o)} }
 $('mapTripSelectedStop').addEventListener('change',e=>{selected=Number(e.target.value)||0;status(mapTripStops[selected]?'Выбрано: '+mapTripStops[selected].name:'')});
 const mutate=(fn,msg)=>{if(!mapTripStops.length){toast('Список поездки пуст');return}saveMapTripUndo();fn();localStorage.setItem(MAP_TRIP_KEY,JSON.stringify(mapTripStops));renderMapTrip();refresh();status(msg)};
 $('mapTripFocusSelected').addEventListener('click',()=>{const p=mapTripStops[selected];if(!p)return toast('Выбери остановку');setWorldMapTarget(p.x,p.z,p.name);mapCenterX=p.x;mapCenterZ=p.z;drawWorldMap();status('Карта центрирована: '+p.name)});
 $('mapTripRenameSelected').addEventListener('click',()=>{const p=mapTripStops[selected];if(!p)return toast('Выбери остановку');const v=prompt('Новое название остановки',p.name);if(v===null)return;const n=v.trim().slice(0,60);if(!n)return toast('Название не может быть пустым');mutate(()=>{mapTripStops[selected].name=n},'Остановка переименована')});
 $('mapTripDeleteSelected').addEventListener('click',()=>{if(!mapTripStops[selected])return toast('Выбери остановку');mutate(()=>{mapTripStops.splice(selected,1);selected=Math.max(0,selected-1)},'Выбранная остановка удалена')});
 $('mapTripMoveSelectedUp').addEventListener('click',()=>{if(selected<1)return toast('Остановка уже первая');mutate(()=>{[mapTripStops[selected-1],mapTripStops[selected]]=[mapTripStops[selected],mapTripStops[selected-1]];selected--},'Остановка перемещена выше')});
 $('mapTripMoveSelectedDown').addEventListener('click',()=>{if(selected>=mapTripStops.length-1)return toast('Остановка уже последняя');mutate(()=>{[mapTripStops[selected+1],mapTripStops[selected]]=[mapTripStops[selected],mapTripStops[selected+1]];selected++},'Остановка перемещена ниже')});
 $('mapTripInsertPlayerAfter').addEventListener('click',()=>mutate(()=>{mapTripStops.splice(selected+1,0,{name:'Моя позиция',x:Number(player.position.x),z:Number(player.position.z),category:'Другое'});selected++},'Текущая позиция вставлена после выбранной'));
 $('mapTripSortNearest').addEventListener('click',()=>{if(mapTripStops.length<2)return toast('Нужно минимум две остановки');mutate(()=>{mapTripStops=mapTripStops.map((p,i)=>({...p,__i:i})).sort((a,b)=>Math.hypot(a.x-player.position.x,a.z-player.position.z)-Math.hypot(b.x-player.position.x,b.z-player.position.z)||a.__i-b.__i).map(({__i,...p})=>p);selected=0},'Остановки отсортированы по расстоянию от игрока')});
 $('mapTripRemoveDuplicates').addEventListener('click',()=>{const before=mapTripStops.length;mutate(()=>{const seen=new Set();mapTripStops=mapTripStops.filter(p=>{const k=String(p.name).trim().toLowerCase()+'|'+Number(p.x).toFixed(2)+'|'+Number(p.z).toFixed(2);if(seen.has(k))return false;seen.add(k);return true});selected=Math.min(selected,Math.max(0,mapTripStops.length-1))},'Удалено повторов: '+(before-mapTripStops.length))});
 $('mapTripClearDoneStops').addEventListener('click',()=>{if(!mapTripDone.length)return toast('Посещённых остановок нет');const doneKeys=new Set(mapTripDone.map(p=>String(p.name).toLowerCase()+'|'+Number(p.x).toFixed(2)+'|'+Number(p.z).toFixed(2)));mutate(()=>{mapTripStops=mapTripStops.filter(p=>!doneKeys.has(String(p.name).toLowerCase()+'|'+Number(p.x).toFixed(2)+'|'+Number(p.z).toFixed(2)));selected=Math.min(selected,Math.max(0,mapTripStops.length-1))},'Посещённые точки удалены из текущего плана')});
 $('mapTripLegReport').addEventListener('click',()=>{if(!mapTripStops.length)return toast('Список поездки пуст');let prev={x:player.position.x,z:player.position.z},sum=0;const lines=mapTripStops.map((p,i)=>{const d=Math.hypot(p.x-prev.x,p.z-prev.z);sum+=d;prev=p;return (i+1)+'. '+p.name+': '+d.toFixed(1)+' м'});lines.push('Всего по прямым отрезкам: '+sum.toFixed(1)+' м');status(lines.join(' · '));toast('Расчёт участков показан в панели')});
 $('mapTripCategoryReport').addEventListener('click',()=>{const c={};mapTripStops.forEach(p=>{const k=p.category||'Другое';c[k]=(c[k]||0)+1});status('Категории: '+(Object.entries(c).map(([k,v])=>k+' — '+v).join('; ')||'остановок нет'))});
 $('mapTripAddPlayerStop').addEventListener('click',()=>mutate(()=>{mapTripStops.push({name:'Моя позиция',x:Number(player.position.x),z:Number(player.position.z),category:'Другое'});selected=mapTripStops.length-1},'Текущая позиция добавлена в конец плана'));
 $('mapTripSavePreset').addEventListener('click',()=>{if(!mapTripStops.length)return toast('Нечего сохранять');const name=$('mapTripPresetName').value.trim().slice(0,48);if(!name)return toast('Введи название шаблона');const p=readPresets();p[name]=JSON.parse(JSON.stringify(mapTripStops));writePresets(p);status('Шаблон сохранён: '+name)});
 $('mapTripLoadPreset').addEventListener('click',()=>{const p=readPresets(),name=$('mapTripPresetName').value.trim();if(!p[name])return toast('Шаблон с таким названием не найден');saveMapTripUndo();mapTripStops=p[name].filter(x=>x&&typeof x.name==='string'&&Number.isFinite(Number(x.x))&&Number.isFinite(Number(x.z))).slice(0,30);localStorage.setItem(MAP_TRIP_KEY,JSON.stringify(mapTripStops));selected=0;renderMapTrip();refresh();status('Загружен шаблон: '+name)});
 $('mapTripDeletePreset').addEventListener('click',()=>{const p=readPresets(),name=$('mapTripPresetName').value.trim();if(!p[name])return toast('Шаблон не найден');if(!confirm('Удалить шаблон «'+name+'»?'))return;delete p[name];writePresets(p);status('Шаблон удалён: '+name)});
 const baseRender=renderMapTrip;renderMapTrip=function(){baseRender();refresh()};refresh();
})();


// Этапы 191–205: библиотека шаблонов, расписание и расширенная диагностика поездки.
(function initMapTripStages191to205(){
 const anchor=document.querySelector('#mapTripStage176Panel');
 if(!anchor || document.querySelector('#mapTripStage191Panel')) return;
 const panel=document.createElement('section'); panel.id='mapTripStage191Panel'; panel.className='mapTripAdvancedPanel';
 panel.innerHTML=`<h3>Библиотека маршрутов и расписание</h3>
 <label for="mapTripPresetSelect191">Сохранённые шаблоны</label><select id="mapTripPresetSelect191"><option value="">Выбери шаблон</option></select>
 <div class="mapTripStageButtons"><button id="mapTripDuplicatePreset191">Создать копию</button><button id="mapTripRenamePreset191">Переименовать шаблон</button><button id="mapTripExportPreset191">Экспортировать шаблон</button><button id="mapTripImportPreset191">Импортировать шаблон</button><button id="mapTripDeleteAllPresets191">Удалить все шаблоны</button><input id="mapTripPresetFile191" type="file" accept="application/json,.json" hidden></div>
 <label for="mapTripDeparture191">Время начала поездки</label><input id="mapTripDeparture191" type="time" value="09:00">
 <div class="mapTripStageButtons"><button id="mapTripSchedule191">Рассчитать расписание</button><button id="mapTripRoundTrip191">Рассчитать путь туда и обратно</button><button id="mapTripSortCategory191">Сортировать по категории</button><button id="mapTripPriority191">Переключить приоритет остановки</button><button id="mapTripClearPriority191">Снять все приоритеты</button><button id="mapTripCopySchedule191">Копировать расписание</button><button id="mapTripAudit191">Полная диагностика</button></div>
 <div id="mapTripStage191Output" aria-live="polite"></div>`;
 anchor.insertAdjacentElement('afterend',panel);
 const $=id=>document.getElementById(id), key='moscowlife_map_trip_presets_v1';
 const read=()=>{try{const v=JSON.parse(localStorage.getItem(key)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch(e){return {}}};
 const write=v=>localStorage.setItem(key,JSON.stringify(v));
 const say=t=>{$('mapTripStage191Output').textContent=t};
 const safeStops=a=>Array.isArray(a)?a.filter(p=>p&&typeof p.name==='string'&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.z))&&Math.abs(Number(p.x))<=103&&Math.abs(Number(p.z))<=103).slice(0,30).map(p=>({...p,name:p.name.slice(0,60),x:Number(p.x),z:Number(p.z)})):[];
 function refresh(){const sel=$('mapTripPresetSelect191'),old=sel.value,all=read();sel.innerHTML='<option value="">Выбери шаблон</option>';Object.keys(all).sort((a,b)=>a.localeCompare(b,'ru')).forEach(n=>{const o=document.createElement('option');o.value=n;o.textContent=n;sel.append(o)});if(all[old])sel.value=old}
 function selected(){const n=$('mapTripPresetSelect191').value;const p=read();return n&&p[n]?{name:n,stops:p[n]}:null}
 function saveCurrent(){localStorage.setItem(MAP_TRIP_KEY,JSON.stringify(mapTripStops));renderMapTrip();renderMapTripStageExtras?.()}
 function copyText(t){if(navigator.clipboard?.writeText){navigator.clipboard.writeText(t).then(()=>toast('Скопировано')).catch(()=>fallback(t))}else fallback(t)}
 function fallback(t){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();try{document.execCommand('copy');toast('Скопировано')}catch(e){say(t)}a.remove()}
 $('mapTripDuplicatePreset191').addEventListener('click',()=>{const p=selected();if(!p)return toast('Выбери шаблон');const n=prompt('Название копии',p.name+' — копия');if(n===null)return;const name=n.trim().slice(0,48);if(!name)return toast('Название не может быть пустым');const all=read();if(all[name])return toast('Шаблон с таким названием уже есть');all[name]=JSON.parse(JSON.stringify(p.stops));write(all);refresh();$('mapTripPresetSelect191').value=name;say('Создана копия шаблона: '+name)});
 $('mapTripRenamePreset191').addEventListener('click',()=>{const p=selected();if(!p)return toast('Выбери шаблон');const n=prompt('Новое название шаблона',p.name);if(n===null)return;const name=n.trim().slice(0,48);if(!name)return toast('Название не может быть пустым');const all=read();if(name!==p.name&&all[name])return toast('Такое название уже занято');all[name]=all[p.name];delete all[p.name];write(all);refresh();$('mapTripPresetSelect191').value=name;say('Шаблон переименован: '+name)});
 $('mapTripExportPreset191').addEventListener('click',()=>{const p=selected();if(!p)return toast('Выбери шаблон');const blob=new Blob([JSON.stringify({format:'MoscowLifeTripPreset',name:p.name,stops:p.stops},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='MoscowLife_'+p.name.replace(/[^\p{L}\p{N}_-]+/gu,'_')+'.json';a.click();URL.revokeObjectURL(a.href);toast('Шаблон экспортирован')});
 $('mapTripImportPreset191').addEventListener('click',()=>$('mapTripPresetFile191').click());
 $('mapTripPresetFile191').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{const d=JSON.parse(await f.text());if(d?.format!=='MoscowLifeTripPreset'||!Array.isArray(d.stops))throw new Error('Неверный формат шаблона');const stops=safeStops(d.stops);if(!stops.length)throw new Error('В файле нет корректных остановок');const name=String(d.name||f.name.replace(/\.json$/i,'')).trim().slice(0,48)||'Импортированный маршрут';const all=read();if(all[name]&&!confirm('Шаблон уже существует. Заменить его?'))return;all[name]=stops;write(all);refresh();$('mapTripPresetSelect191').value=name;say('Импортирован шаблон «'+name+'»: '+stops.length+' остановок')}catch(err){toast('Ошибка импорта: '+err.message)}finally{e.target.value=''}});
 $('mapTripDeleteAllPresets191').addEventListener('click',()=>{const all=read(),n=Object.keys(all).length;if(!n)return toast('Сохранённых шаблонов нет');if(!confirm('Удалить все '+n+' шаблонов поездок?'))return;write({});refresh();say('Все шаблоны удалены')});
 $('mapTripSchedule191').addEventListener('click',()=>{if(!mapTripStops.length)return toast('Список поездки пуст');const [h,m]=($('mapTripDeparture191').value||'09:00').split(':').map(Number);let mins=h*60+m,prev={x:player.position.x,z:player.position.z};const speed=Number($('mapTripSpeed')?.value)||4,lines=[];mapTripStops.forEach((p,i)=>{const d=Math.hypot(p.x-prev.x,p.z-prev.z);mins+=d/(speed*1000)*60;const arrive=mins;mins+=Math.max(0,Number(p.dwell)||0);const fmt=v=>String(Math.floor(v/60)%24).padStart(2,'0')+':'+String(Math.floor(v%60)).padStart(2,'0');lines.push((i+1)+'. '+p.name+' — прибытие '+fmt(arrive)+(p.dwell?' · стоянка '+p.dwell+' мин':''));prev=p});say('Расписание ориентировочное (по прямым игровым отрезкам):\n'+lines.join('\n'))});
 $('mapTripRoundTrip191').addEventListener('click',()=>{if(!mapTripStops.length)return toast('Список поездки пуст');const start=mapTripStart||{x:player.position.x,z:player.position.z};let prev=start,sum=0;mapTripStops.forEach(p=>{sum+=Math.hypot(p.x-prev.x,p.z-prev.z);prev=p});sum+=Math.hypot(start.x-prev.x,start.z-prev.z);say('Маршрут туда и обратно: '+sum.toFixed(1)+' игровых метров по прямым отрезкам. Старт: ('+start.x.toFixed(1)+', '+start.z.toFixed(1)+').')});
 $('mapTripSortCategory191').addEventListener('click',()=>{if(mapTripStops.length<2)return toast('Нужно минимум две остановки');saveMapTripUndo();mapTripStops=mapTripStops.map((p,i)=>({...p,__i:i})).sort((a,b)=>String(a.category||'Другое').localeCompare(String(b.category||'Другое'),'ru')||a.__i-b.__i).map(({__i,...p})=>p);saveCurrent();say('Остановки сгруппированы по категориям')});
 $('mapTripPriority191').addEventListener('click',()=>{const i=Number(document.querySelector('#mapTripSelectedStop')?.value);if(!mapTripStops[i])return toast('Выбери остановку в панели выше');saveMapTripUndo();mapTripStops[i].priority=!mapTripStops[i].priority;saveCurrent();say('Приоритет '+(mapTripStops[i].priority?'включён':'снят')+': '+mapTripStops[i].name)});
 $('mapTripClearPriority191').addEventListener('click',()=>{if(!mapTripStops.some(p=>p.priority))return toast('Приоритетных остановок нет');saveMapTripUndo();mapTripStops=mapTripStops.map(({priority,...p})=>p);saveCurrent();say('Приоритеты сняты со всех остановок')});
 $('mapTripCopySchedule191').addEventListener('click',()=>{const t=$('mapTripStage191Output').textContent;if(!t)return toast('Сначала рассчитай расписание или сводку');copyText(t)});
 $('mapTripAudit191').addEventListener('click',()=>{const issues=[],seen=new Set();mapTripStops.forEach((p,i)=>{if(!p.name.trim())issues.push('Остановка '+(i+1)+': пустое название');if(!Number.isFinite(p.x)||!Number.isFinite(p.z))issues.push('Остановка '+(i+1)+': некорректные координаты');if(Math.abs(p.x)>103||Math.abs(p.z)>103)issues.push('Остановка '+(i+1)+': вне границ игровой карты');const k=p.name.trim().toLowerCase()+'|'+p.x.toFixed(2)+'|'+p.z.toFixed(2);if(seen.has(k))issues.push('Повтор: '+p.name);seen.add(k);if(Number(p.dwell)<0)issues.push('Остановка '+(i+1)+': отрицательное время посещения')});say(issues.length?'Диагностика нашла замечания:\n'+issues.join('\n'):'Диагностика завершена: ошибок в остановках не найдено. Проверены '+mapTripStops.length+' точек.');});
 refresh();
})();
// Этапы 206–220: расширенная аналитика, режимы передвижения и контрольные копии маршрута.
(function initMapTripStages206to220(){
 const anchor=document.querySelector('#mapTripStage191Panel');
 if(!anchor || document.querySelector('#mapTripStage206Panel')) return;
 const panel=document.createElement('section'); panel.id='mapTripStage206Panel'; panel.className='mapTripAdvancedPanel';
 panel.innerHTML=`<h3>Планирование и аналитика поездки · 206–220</h3>
 <div class="mapTripStageButtons"><label>Режим <select id="mapTripMode206"><option value="walk">Пешком</option><option value="bike">Велосипед</option><option value="car">Автомобиль (условно)</option></select></label><label>Скорость, км/ч <input id="mapTripSpeed206" type="number" min="1" max="120" step="0.5" value="4"></label><label><input id="mapTripDwellToggle206" type="checkbox" checked> Учитывать время стоянок</label><button id="mapTripEstimate206">Рассчитать время</button></div>
 <div class="mapTripStageButtons"><label>Выбранная остановка <select id="mapTripStop206"></select></label><label>Стоянка, мин <input id="mapTripDwell206" type="number" min="0" max="1440" value="10"></label><button id="mapTripSetDwell206">Задать стоянку</button><button id="mapTripPriorityTop206">Поднять приоритетную наверх</button></div>
 <div class="mapTripStageButtons"><button id="mapTripBounds206">Границы маршрута</button><button id="mapTripSortName206">Сортировать по названию</button><button id="mapTripSortDwell206">Сортировать по времени стоянки</button><button id="mapTripCleanNear206">Удалить близкие дубликаты</button></div>
 <div class="mapTripStageButtons"><button id="mapTripCheckpointSave206">Сохранить контрольную копию</button><button id="mapTripCheckpointLoad206">Восстановить контрольную копию</button><button id="mapTripExportDetailed206">Экспорт подробного CSV</button><button id="mapTripImportCsv206">Импорт CSV</button><input id="mapTripCsvFile206" type="file" accept=".csv,text/csv" hidden></div>
 <div id="mapTripStage206Output" aria-live="polite"></div>`;
 anchor.insertAdjacentElement('afterend',panel);
 const $=id=>document.getElementById(id), checkpointKey='moscowlife_trip_checkpoint_206_v1';
 const say=s=>{$('mapTripStage206Output').textContent=s};
 const save=()=>{localStorage.setItem(MAP_TRIP_KEY,JSON.stringify(mapTripStops));renderMapTrip();refreshStops()};
 const snapshot=()=>({stops:JSON.parse(JSON.stringify(mapTripStops)),done:JSON.parse(JSON.stringify(mapTripDone)),meta:JSON.parse(JSON.stringify(mapTripMeta)),savedAt:Date.now()});
 function refreshStops(){const sel=$('mapTripStop206');if(!sel)return;const old=sel.value;sel.innerHTML='';mapTripStops.forEach((p,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=(i+1)+'. '+p.name;sel.append(o)});if(!mapTripStops.length){const o=document.createElement('option');o.value='';o.textContent='Нет остановок';sel.append(o)}else if([...sel.options].some(o=>o.value===old))sel.value=old;}
 $('mapTripMode206').addEventListener('change',e=>{const speeds={walk:4,bike:15,car:35};$('mapTripSpeed206').value=speeds[e.target.value];say('Выбран режим: '+e.target.selectedOptions[0].textContent+'. Скорость можно изменить вручную.')});
 $('mapTripEstimate206').addEventListener('click',()=>{if(!mapTripStops.length)return toast('Список поездки пуст');const speed=Math.max(1,Math.min(120,Number($('mapTripSpeed206').value)||4));let meters=0,x=Number(player.position.x),z=Number(player.position.z),dwell=0;mapTripStops.forEach(p=>{meters+=Math.hypot(p.x-x,p.z-z);x=p.x;z=p.z;dwell+=Math.max(0,Number(p.dwell)||0)});if(mapTripMeta.returnToStart&&mapTripStart)meters+=Math.hypot(x-mapTripStart.x,z-mapTripStart.z);const travel=meters/(speed*1000)*60,total=travel+($('mapTripDwellToggle206').checked?dwell:0);say('Оценка по прямым игровым отрезкам: '+Math.round(meters)+' м. В пути: '+Math.round(travel)+' мин. Стоянки: '+($('mapTripDwellToggle206').checked?dwell:0)+' мин. Всего: '+Math.round(total)+' мин. Это не дорожная навигация.')});
 $('mapTripSetDwell206').addEventListener('click',()=>{const i=Number($('mapTripStop206').value),p=mapTripStops[i];if(!p)return toast('Выбери остановку');const dwell=Math.max(0,Math.min(1440,Math.round(Number($('mapTripDwell206').value)||0)));saveMapTripUndo();p.dwell=dwell;save();say('Для «'+p.name+'» задано время стоянки: '+dwell+' мин.')});
 $('mapTripPriorityTop206').addEventListener('click',()=>{const i=Number($('mapTripStop206').value);if(!mapTripStops[i])return toast('Выбери остановку');saveMapTripUndo();const p=mapTripStops.splice(i,1)[0];p.priority=true;mapTripStops.unshift(p);save();$('mapTripStop206').value='0';say('Остановка «'+p.name+'» перемещена на первое место и отмечена приоритетной.')});
 $('mapTripBounds206').addEventListener('click',()=>{if(!mapTripStops.length)return toast('Список поездки пуст');const xs=mapTripStops.map(p=>p.x),zs=mapTripStops.map(p=>p.z);say('Границы плана: X '+Math.min(...xs).toFixed(1)+'…'+Math.max(...xs).toFixed(1)+'; Z '+Math.min(...zs).toFixed(1)+'…'+Math.max(...zs).toFixed(1)+'. Остановок: '+mapTripStops.length+'. Это игровые координаты.')});
 $('mapTripSortName206').addEventListener('click',()=>{if(mapTripStops.length<2)return toast('Нужно минимум две остановки');saveMapTripUndo();mapTripStops=mapTripStops.map((p,i)=>({...p,__i:i})).sort((a,b)=>a.name.localeCompare(b.name,'ru')||a.__i-b.__i).map(({__i,...p})=>p);save();say('Остановки отсортированы по названию.')});
 $('mapTripSortDwell206').addEventListener('click',()=>{if(mapTripStops.length<2)return toast('Нужно минимум две остановки');saveMapTripUndo();mapTripStops=mapTripStops.map((p,i)=>({...p,__i:i})).sort((a,b)=>(Number(b.dwell)||0)-(Number(a.dwell)||0)||a.__i-b.__i).map(({__i,...p})=>p);save();say('Остановки отсортированы по времени стоянки: от большего к меньшему.')});
 $('mapTripCleanNear206').addEventListener('click',()=>{if(mapTripStops.length<2)return toast('Недостаточно остановок');const before=mapTripStops.length;saveMapTripUndo();const kept=[];mapTripStops.forEach(p=>{if(!kept.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<1))kept.push(p)});mapTripStops=kept;save();say('Удалено близких дубликатов (менее 1 игровой единицы): '+(before-kept.length)+'.')});
 $('mapTripCheckpointSave206').addEventListener('click',()=>{localStorage.setItem(checkpointKey,JSON.stringify(snapshot()));say('Контрольная копия сохранена на этом устройстве: '+mapTripStops.length+' остановок.')});
 $('mapTripCheckpointLoad206').addEventListener('click',()=>{let s;try{s=JSON.parse(localStorage.getItem(checkpointKey)||'null')}catch(e){}if(!s||!Array.isArray(s.stops))return toast('Контрольная копия не найдена');if(!confirm('Заменить текущий план данными контрольной копии?'))return;saveMapTripUndo();mapTripStops=s.stops.filter(p=>p&&typeof p.name==='string'&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.z))).slice(0,30).map(p=>({...p,x:Number(p.x),z:Number(p.z)}));if(Array.isArray(s.done))mapTripDone=s.done.slice(-50);if(s.meta&&typeof s.meta==='object')mapTripMeta={...mapTripMeta,...s.meta};localStorage.setItem(MAP_TRIP_DONE_KEY,JSON.stringify(mapTripDone));localStorage.setItem(MAP_TRIP_META_KEY,JSON.stringify(mapTripMeta));save();renderMapTripDone();say('Контрольная копия восстановлена. Остановок: '+mapTripStops.length+'.')});
 $('mapTripExportDetailed206').addEventListener('click',()=>{const rows=[['№','Название','X','Z','Категория','Время стоянки, мин','Приоритет','Заметка'],...mapTripStops.map((p,i)=>[i+1,p.name,p.x,p.z,p.category||'Другое',Number(p.dwell)||0,p.priority?'Да':'Нет',p.note||''])];const csv='\ufeff'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='moscow-life-trip-detailed.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('Подробный CSV экспортирован: '+mapTripStops.length+' остановок.')});
 $('mapTripImportCsv206').addEventListener('click',()=>$('mapTripCsvFile206').click());
 $('mapTripCsvFile206').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{const lines=(await f.text()).replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean);if(lines.length<2)throw new Error('В файле нет строк с остановками');const split=line=>{const out=[];let cur='',quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&line[i+1]==='"'&&quoted){cur+='"';i++}else if(c==='"')quoted=!quoted;else if((c===';'||c===',')&&!quoted){out.push(cur);cur=''}else cur+=c}out.push(cur);return out};const parsed=lines.slice(1).map(split).map(c=>({name:String(c[1]||c[0]||'Импортированная точка').trim().slice(0,60),x:Number(c[2]),z:Number(c[3]),category:String(c[4]||'Другое').slice(0,30),dwell:Math.max(0,Math.min(1440,Number(c[5])||0)),priority:String(c[6]||'').toLowerCase()==='да',note:String(c[7]||'').slice(0,200)})).filter(p=>p.name&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=103&&Math.abs(p.z)<=103).slice(0,30);if(!parsed.length)throw new Error('Не найдены корректные строки: нужны название, X и Z');if(mapTripStops.length+parsed.length>30)throw new Error('В поездке максимум 30 остановок');if(!confirm('Добавить '+parsed.length+' остановок из CSV к текущему плану?'))return;saveMapTripUndo();mapTripStops.push(...parsed);save();say('Импортировано остановок из CSV: '+parsed.length+'.')}catch(err){toast('Ошибка CSV: '+err.message)}finally{e.target.value=''}});
 const baseRender=renderMapTrip;renderMapTrip=function(){baseRender();refreshStops()};refreshStops();
})();

// Moscow Life · этапы 221–235: граф улиц, перекрёстки, A* и движение по дорожному маршруту.
(function initRoadNetwork221to235(){
 const mapPanel=document.querySelector('#worldMapPanel');
 if(!mapPanel||document.querySelector('#roadNetwork221Panel'))return;
 const panel=document.createElement('section');panel.id='roadNetwork221Panel';panel.className='mapTripAdvancedPanel';
 panel.innerHTML=`<h3>Дорожная навигация · этапы 221–235</h3>
 <p class="roadNetNote">Маршруты строятся по игровому графу улиц и перекрёстков. Это условная игровая схема, не точная дорожная карта Москвы.</p>
 <div class="mapTripStageButtons"><label>Передвижение <select id="roadNetMode221"><option value="walk">Пешком</option><option value="bike">Велосипед</option><option value="car">Автомобиль</option></select></label><label>Скорость, км/ч <input id="roadNetSpeed221" type="number" min="2" max="100" value="4"></label><button id="roadNetBuild221">Построить по улицам</button></div>
 <div class="mapTripStageButtons"><button id="roadNetStart221">Начать движение по маршруту</button><button id="roadNetStop221">Остановить</button><button id="roadNetRebuild221">Перестроить от моей позиции</button><button id="roadNetClear221">Очистить трассу</button></div>
 <div id="roadNetStatus221" aria-live="polite">Выбери цель на карте и построй маршрут.</div><div id="roadNetTurns221"></div>`;
 mapPanel.append(panel);
 const $=id=>document.getElementById(id),axes=[-330,-220,-165,-110,-55,0,55,110,165,220,330];
 const graph=new Map(),routeState={points:[],segments:[],distance:0,mode:'walk',active:false,index:0,progress:0,last:0,turns:[]};
 const key=(x,z)=>x+','+z;
 for(const x of axes)for(const z of axes)graph.set(key(x,z),{x,z,edges:[]});
 for(const x of axes)for(let i=0;i<axes.length;i++){
  const z=axes[i],n=graph.get(key(x,z));
  if(i>0){const p=graph.get(key(x,axes[i-1]));n.edges.push({to:key(p.x,p.z),cost:Math.abs(z-p.z)})}
  if(i<axes.length-1){const p=graph.get(key(x,axes[i+1]));n.edges.push({to:key(p.x,p.z),cost:Math.abs(z-p.z)})}
  const ix=axes.indexOf(x);
  if(ix>0){const p=graph.get(key(axes[ix-1],z));n.edges.push({to:key(p.x,p.z),cost:Math.abs(x-p.x)})}
  if(ix<axes.length-1){const p=graph.get(key(axes[ix+1],z));n.edges.push({to:key(p.x,p.z),cost:Math.abs(x-p.x)})}
 }
 const nearestNode=(p,mode)=>{let best=null,bd=Infinity;for(const n of graph.values()){if(mode!=='car'&&(Math.abs(n.x)>55||Math.abs(n.z)>55))continue;const d=Math.hypot(n.x-p.x,n.z-p.z);if(d<bd){bd=d;best=n}}return best};
 function findPath(start,end,mode){
  const a=nearestNode(start,mode),b=nearestNode(end,mode);if(!a||!b)return null;
  const open=new Set([key(a.x,a.z)]),came=new Map(),g=new Map([[key(a.x,a.z),0]]),f=new Map([[key(a.x,a.z),Math.hypot(a.x-b.x,a.z-b.z)]]);
  while(open.size){let cur=null,best=Infinity;for(const k of open){const v=f.get(k)??Infinity;if(v<best){best=v;cur=k}}if(cur===key(b.x,b.z)){const out=[];let k=cur;while(k){const n=graph.get(k);out.unshift({x:n.x,z:n.z});k=came.get(k)}return {nodes:out,startNode:a,endNode:b}}
   open.delete(cur);const node=graph.get(cur);for(const e of node.edges){const tentative=(g.get(cur)??Infinity)+e.cost;if(tentative<(g.get(e.to)??Infinity)){came.set(e.to,cur);g.set(e.to,tentative);const n=graph.get(e.to);f.set(e.to,tentative+Math.hypot(n.x-b.x,n.z-b.z));open.add(e.to)}}
  }return null;
 }
 function build(){
  if(!worldWaypoint){say('Сначала выбери точку назначения на карте.');return false}
  const mode=$('roadNetMode221').value,start={x:drivingCar?drivingCar.position.x:player.position.x,z:drivingCar?drivingCar.position.z:player.position.z},end={x:Number(worldWaypoint.x),z:Number(worldWaypoint.z)};
  const found=findPath(start,end,mode);if(!found){say('Не удалось найти дорожный путь. Попробуй другую цель.');return false}
  const pts=[start,{x:found.startNode.x,z:found.startNode.z},...found.nodes.slice(1,-1),{x:found.endNode.x,z:found.endNode.z},end];
  routeState.points=pts.filter((p,i)=>!i||Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z)>.01);routeState.mode=mode;routeState.distance=0;routeState.segments=[];
  for(let i=1;i<routeState.points.length;i++){const p=routeState.points[i-1],q=routeState.points[i],d=Math.hypot(q.x-p.x,q.z-p.z);routeState.distance+=d;routeState.segments.push(d)}
  routeState.turns=makeTurns(routeState.points);routeState.active=false;routeState.index=1;routeState.progress=0;renderTurns();drawRoadRoute();
  const labels={walk:'пешком',bike:'на велосипеде',car:'на автомобиле'};say('Маршрут построен '+labels[mode]+': '+routeState.points.length+' точек · '+routeState.turns.length+' манёвров · '+Math.round(routeState.distance)+' игровых м.');return true;
 }
 function makeTurns(points){const out=[];for(let i=1;i<points.length-1;i++){const a=points[i-1],b=points[i],c=points[i+1],v1={x:b.x-a.x,z:b.z-a.z},v2={x:c.x-b.x,z:c.z-b.z},cross=v1.x*v2.z-v1.z*v2.x,dot=v1.x*v2.x+v1.z*v2.z;if(Math.abs(cross)<.01&&dot>0)continue;const side=Math.abs(cross)<.01?'разворот':cross>0?'налево':'направо';out.push({at:i,name:side,point:b})}return out}
 function say(s){$('roadNetStatus221').textContent=s}
 function renderTurns(){const el=$('roadNetTurns221');el.innerHTML=routeState.turns.length?'<b>Повороты:</b>'+routeState.turns.map((t,i)=>'<div>'+(i+1)+'. '+t.name+' · перекрёсток ('+t.point.x+', '+t.point.z+')</div>').join(''):'<small>Поворотов нет: маршрут прямой или ещё не построен.</small>'}
 function drawRoadRoute(){const canvas=document.querySelector('#worldMapCanvas');if(!canvas||!routeState.points.length)return;const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;const xy=(x,z)=>mapWorldToCanvas(x,z,w,h);ctx.save();ctx.strokeStyle='#ff5a45';ctx.lineWidth=5;ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash([]);ctx.beginPath();routeState.points.forEach((p,i)=>{const q=xy(p.x,p.z);if(i)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1])});ctx.stroke();routeState.points.forEach((p,i)=>{const q=xy(p.x,p.z);ctx.fillStyle=i===0?'#ffffff':i===routeState.points.length-1?'#ffcf55':'#f6a15c';ctx.beginPath();ctx.arc(q[0],q[1],i===0||i===routeState.points.length-1?6:3.5,0,Math.PI*2);ctx.fill()});ctx.restore()}
 const baseDraw=drawWorldMap;drawWorldMap=function(){baseDraw();drawRoadRoute()};
 $('roadNetBuild221').addEventListener('click',build);$('roadNetRebuild221').addEventListener('click',build);
 $('roadNetMode221').addEventListener('change',e=>{const s={walk:4,bike:15,car:35};$('roadNetSpeed221').value=s[e.target.value];say('Режим изменён. Построй маршрут заново, чтобы пересчитать его по дорожной сети.')});
 $('roadNetClear221').addEventListener('click',()=>{routeState.active=false;routeState.points=[];routeState.turns=[];routeState.distance=0;renderTurns();drawWorldMap();say('Дорожный маршрут очищен.')});
 $('roadNetStop221').addEventListener('click',()=>{routeState.active=false;if(drivingCar)drivingCar.userData.speed=0;say('Движение по маршруту остановлено.')});
 $('roadNetStart221').addEventListener('click',()=>{if(routeState.points.length<2&&!build())return;if(routeState.mode==='car'&&!drivingCar){say('Для автомобильного режима сначала сядь в игровой автомобиль, затем построй маршрут.');return}if(routeState.mode!=='car'&&drivingCar){say('Выйди из автомобиля для пешего или велосипедного режима.');return}routeState.active=true;routeState.index=1;routeState.progress=0;routeState.last=performance.now();moveX=0;moveY=0;say('Движение началось. Следуй по выделенной трассе; повороты отображаются ниже.')});
 function tick(now){requestAnimationFrame(tick);if(!routeState.active||!active)return;const dt=Math.min(.05,Math.max(0,(now-routeState.last)/1000));routeState.last=now;const target=routeState.points[routeState.index];if(!target){routeState.active=false;say('Маршрут завершён. Ты прибыл к цели.');toast('Прибытие к точке назначения');return}
  const obj=routeState.mode==='car'?drivingCar:player;if(!obj){routeState.active=false;return}const dx=target.x-obj.position.x,dz=target.z-obj.position.z,d=Math.hypot(dx,dz),kmh=Math.max(2,Math.min(100,Number($('roadNetSpeed221').value)||4)),speed=kmh/3.6;
  if(d<.75){obj.position.x=target.x;obj.position.z=target.z;routeState.index++;if(routeState.index>=routeState.points.length){routeState.active=false;if(drivingCar)drivingCar.userData.speed=0;say('Маршрут завершён. Ты прибыл к цели.');toast('Ты прибыл к точке назначения')}else say('Движение по улицам · следующий узел '+routeState.index+'/'+(routeState.points.length-1));return}
  const step=Math.min(d,speed*dt);obj.position.x+=dx/d*step;obj.position.z+=dz/d*step;obj.rotation.y=Math.atan2(dx,dz);if(routeState.mode==='car'){drivingCar.userData.speed=0;drivingCar.userData.wheels?.forEach(w=>{w.rotation.x+=step/.39})}else{player.rotation.y=Math.atan2(dx,dz);player.position.x=THREE.MathUtils.clamp(player.position.x,-103,103);player.position.z=THREE.MathUtils.clamp(player.position.z,-103,103)}
  const done=routeState.points.slice(1,routeState.index).reduce((s,p,i)=>s+Math.hypot(p.x-routeState.points[i].x,p.z-routeState.points[i].z),0)+Math.max(0,routeState.segments[routeState.index-1]-(d));const pct=Math.min(100,Math.round(done/Math.max(1,routeState.distance)*100));say('Движение по дорожной сети · '+pct+'% · осталось около '+Math.round(Math.max(0,routeState.distance-done))+' м.');
 }
 requestAnimationFrame(tick);
 const speedDefaults={walk:4,bike:15,car:35};$('roadNetMode221').value='walk';$('roadNetSpeed221').value=speedDefaults.walk;
 // Перехватываем перерисовку карты и сохраняем маршрут в игровом формате, без внешних API.
 window.addEventListener('beforeunload',()=>{if(routeState.active)routeState.active=false});
})();


// Moscow Life · этапы 236–250: импорт реальной геометрии улиц OpenStreetMap и маршрутизация по ней.
(function initOsmRoadNetwork236to250(){
 const mapPanel=document.querySelector('#worldMapPanel');if(!mapPanel||document.querySelector('#osmRoadPanel236'))return;
 const panel=document.createElement('section');panel.id='osmRoadPanel236';panel.className='mapTripAdvancedPanel';
 panel.innerHTML=`<h3>Реальная дорожная сеть · OpenStreetMap · этапы 236–250</h3>
 <p>Загрузи GeoJSON дорог Москвы из OpenStreetMap. После импорта маршруты будут строиться по геометрии улиц, а не по условной квадратной сетке. Данные не встроены в архив: их нужно импортировать отдельным файлом.</p>
 <div class="mapTripStageButtons"><input id="osmRoadFile236" type="file" accept=".geojson,.json,application/geo+json,application/json"><button id="osmRoadImport236">Импортировать GeoJSON</button><button id="osmRoadClear236">Удалить загруженную сеть</button></div>
 <div class="mapTripStageButtons"><label>Режим <select id="osmRoadMode236"><option value="walk">Пешком</option><option value="bike">Велосипед</option><option value="car">Автомобиль</option></select></label><label>Скорость км/ч <input id="osmRoadSpeed236" type="number" min="2" max="120" value="35"></label><button id="osmRoadBuild236">Построить по улицам</button></div>
 <div class="mapTripStageButtons"><button id="osmRoadStart236">Начать движение</button><button id="osmRoadStop236">Остановить</button><button id="osmRoadRebuild236">Перестроить маршрут</button></div>
 <div id="osmRoadStats236" aria-live="polite">Дорожная сеть не загружена.</div><div id="osmRoadTurns236"></div>
 <small>Источник данных: OpenStreetMap contributors · ODbL 1.0. Импортируй GeoJSON с полями highway, name, oneway, foot, bicycle и motor_vehicle, если они доступны.</small>`;
 mapPanel.append(panel);
 const $=id=>document.getElementById(id), storageKey='moscowlife_osm_roads_v236';
 let roads=[],nodes=new Map(),edges=0,route=[],routeDist=0,routeTurns=[],active=false,routeIndex=1,lastTick=0,routeMode='car',geoBounds=null;
 const modes={walk:{speed:4,access:['foot','yes','designated','permissive']},bike:{speed:15,access:['bicycle','yes','designated','permissive']},car:{speed:35,access:['motor_vehicle','motorcar','yes','designated','permissive']}};
 const key=(x,z)=>x.toFixed(3)+','+z.toFixed(3);
 function project(lon,lat){const b=geoBounds;return {x:-100+(lon-b.minLon)/(b.maxLon-b.minLon||1)*200,z:100-(lat-b.minLat)/(b.maxLat-b.minLat||1)*200}}
 function unproject(x,z){const b=geoBounds;return {lon:b.minLon+(x+100)/200*(b.maxLon-b.minLon),lat:b.minLat+(100-z)/200*(b.maxLat-b.minLat)}}
 function addNode(p){const k=key(p.x,p.z);if(!nodes.has(k))nodes.set(k,{key:k,x:p.x,z:p.z,edges:[]});return nodes.get(k)}
 function allowed(props,mode){const hw=String(props.highway||'');if(!hw||['construction','proposed','abandoned','raceway','platform','services'].includes(hw))return false;const access=String(props.access||'');if(['no','private'].includes(access))return false;const field=mode==='walk'?'foot':mode==='bike'?'bicycle':'motor_vehicle';if(String(props[field]||'')==='no')return false;if(mode==='car'&&['footway','path','pedestrian','cycleway','steps','bridleway'].includes(hw))return false;if(mode==='bike'&&['motorway','motorway_link'].includes(hw))return false;if(mode==='walk'&&['motorway','motorway_link'].includes(hw)&&String(props.foot||'')!=='yes')return false;return true}
 function buildGraph(mode){nodes=new Map();edges=0;for(const road of roads){if(!allowed(road.props,mode))continue;for(let i=1;i<road.points.length;i++){const a=addNode(road.points[i-1]),b=addNode(road.points[i]);const len=Math.hypot(b.x-a.x,b.z-a.z);if(len<.01)continue;const oneway=String(road.props.oneway||'').toLowerCase();const forward={to:b.key,cost:len,road:road.name,highway:road.props.highway||'',maxspeed:road.props.maxspeed||''};const backward={to:a.key,cost:len,road:road.name,highway:road.props.highway||'',maxspeed:road.props.maxspeed||''};if(oneway!=='-1')a.edges.push(forward);if(oneway!=='yes'&&oneway!=='1'&&oneway!=='true')b.edges.push(backward);edges++}}
 }
 function nearest(p){let best=null,bd=Infinity;for(const n of nodes.values()){const d=Math.hypot(n.x-p.x,n.z-p.z);if(d<bd){bd=d;best=n}}return best?{node:best,distance:bd}:null}
 function astar(start,end){const a=nearest(start),b=nearest(end);if(!a||!b)return null;const open=new Set([a.node.key]),came=new Map(),g=new Map([[a.node.key,0]]),f=new Map([[a.node.key,Math.hypot(a.node.x-b.node.x,a.node.z-b.node.z)]]);while(open.size){let cur=null,best=Infinity;for(const k of open){const v=f.get(k)??Infinity;if(v<best){best=v;cur=k}}if(cur===b.node.key){const path=[];let k=cur;while(k){path.unshift(nodes.get(k));k=came.get(k)}return {path,snapStart:a,snapEnd:b}}open.delete(cur);const n=nodes.get(cur);for(const e of n.edges){const ng=(g.get(cur)??Infinity)+e.cost;if(ng<(g.get(e.to)??Infinity)){came.set(e.to,cur);g.set(e.to,ng);const q=nodes.get(e.to);f.set(e.to,ng+Math.hypot(q.x-b.node.x,q.z-b.node.z));open.add(e.to)}}}return null}
 function turnsFor(points){const out=[];for(let i=1;i<points.length-1;i++){const a=points[i-1],b=points[i],c=points[i+1],v1={x:b.x-a.x,z:b.z-a.z},v2={x:c.x-b.x,z:c.z-b.z},cross=v1.x*v2.z-v1.z*v2.x,dot=v1.x*v2.x+v1.z*v2.z;if(Math.abs(cross)<.03&&dot>0)continue;const angle=Math.atan2(cross,dot)*180/Math.PI;out.push({name:Math.abs(angle)>150?'разворот':angle>0?'налево':'направо',point:b,road:b.road||'улица без названия'})}return out}
 function draw(){const canvas=document.querySelector('#worldMapCanvas');if(!canvas||!route.length)return;const ctx=canvas.getContext('2d'),xy=(x,z)=>mapWorldToCanvas(x,z,canvas.width,canvas.height);ctx.save();ctx.strokeStyle='#00e5ff';ctx.lineWidth=4;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();route.forEach((p,i)=>{const q=xy(p.x,p.z);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])});ctx.stroke();ctx.restore()}
 const baseDraw=drawWorldMap;drawWorldMap=function(){baseDraw();draw()};
 function status(t){$('osmRoadStats236').textContent=t}
 function renderTurns(){ $('osmRoadTurns236').innerHTML=routeTurns.length?'<b>Манёвры:</b>'+routeTurns.map((t,i)=>'<div>'+(i+1)+'. '+t.name+' · '+String(t.road).replace(/[&<>"']/g,'')+' · ('+t.point.x.toFixed(1)+', '+t.point.z.toFixed(1)+')</div>').join(''):'<small>Манёвры появятся после построения маршрута.</small>' }
 function importGeo(data){const features=data.type==='FeatureCollection'?data.features:data.type==='Feature'?[data]:[];if(!features.length)throw Error('Ожидается GeoJSON FeatureCollection с линейными объектами.');const parsed=[];let minLon=Infinity,maxLon=-Infinity,minLat=Infinity,maxLat=-Infinity;for(const f of features){const p=f.properties||{},g=f.geometry;if(!g)continue;let lines=[];if(g.type==='LineString')lines=[g.coordinates];else if(g.type==='MultiLineString')lines=g.coordinates;else continue;for(const line of lines){if(!Array.isArray(line)||line.length<2)continue;const coords=line.filter(c=>Array.isArray(c)&&Number.isFinite(+c[0])&&Number.isFinite(+c[1])).map(c=>[+c[0],+c[1]]);if(coords.length<2)continue;coords.forEach(c=>{minLon=Math.min(minLon,c[0]);maxLon=Math.max(maxLon,c[0]);minLat=Math.min(minLat,c[1]);maxLat=Math.max(maxLat,c[1])});parsed.push({coords,props:p,name:String(p.name||p['name:ru']||p.ref||'Без названия').slice(0,100)})}}
 if(!parsed.length||!Number.isFinite(minLon)||maxLon-minLon<.001||maxLat-minLat<.001)throw Error('В файле не найдены подходящие линии дорог или неверные координаты.');geoBounds={minLon,maxLon,minLat,maxLat};roads=parsed.map(r=>({name:r.name,props:r.props,points:r.coords.map(c=>project(c[0],c[1]))}));localStorage.setItem(storageKey,JSON.stringify({roads,geoBounds,source:'OpenStreetMap'}));buildGraph($('osmRoadMode236').value);status('Загружено дорожных линий: '+roads.length.toLocaleString('ru-RU')+' · узлов: '+nodes.size.toLocaleString('ru-RU')+' · сегментов: '+edges.toLocaleString('ru-RU')+'. Геометрия импортирована из GeoJSON.');}
 $('osmRoadImport236').addEventListener('click',()=>$('osmRoadFile236').click());
 $('osmRoadFile236').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>100*1024*1024)throw Error('Файл больше 100 МБ. Используй обрезанный городской GeoJSON дорог.');const data=JSON.parse(await f.text());importGeo(data);sayAttribution()}catch(err){status('Ошибка импорта: '+err.message)}finally{e.target.value=''}});
 function sayAttribution(){const el=panel.querySelector('small');el.textContent='Данные: © OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright. Геометрия спроецирована в игровые координаты.'}
 $('osmRoadMode236').addEventListener('change',()=>{if(!roads.length)return;buildGraph($('osmRoadMode236').value);status('Режим изменён. Доступных узлов: '+nodes.size+'. Построй маршрут заново.')});
 function buildRoute(){if(!roads.length){status('Сначала импортируй GeoJSON дорожной сети Москвы.');return false}if(!worldWaypoint){status('Сначала выбери точку назначения на карте.');return false}const start={x:player.position.x,z:player.position.z},end={x:Number(worldWaypoint.x),z:Number(worldWaypoint.z)},found=astar(start,end);if(!found){status('Маршрут не найден: проверь доступность улиц для выбранного режима.');return false}route=[{x:start.x,z:start.z},...found.path.map(n=>({x:n.x,z:n.z,road:n.edges?.[0]?.road||''})),{x:end.x,z:end.z}];route=route.filter((p,i)=>!i||Math.hypot(p.x-route[i-1].x,p.z-route[i-1].z)>.05);routeDist=route.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-route[i].x,p.z-route[i].z),0);routeTurns=turnsFor(route);routeMode=$('osmRoadMode236').value;active=false;routeIndex=1;renderTurns();draw();const speed=Number($('osmRoadSpeed236').value)||modes[routeMode].speed;status('Маршрут по OSM-улицам построен: '+route.length+' точек · '+routeTurns.length+' поворотов · '+routeDist.toFixed(1)+' игровых единиц · около '+Math.round(routeDist/(speed/3.6)/60)+' мин.');return true}
 $('osmRoadBuild236').addEventListener('click',buildRoute);$('osmRoadRebuild236').addEventListener('click',buildRoute);
 $('osmRoadClear236').addEventListener('click',()=>{roads=[];nodes.clear();route=[];routeTurns=[];active=false;localStorage.removeItem(storageKey);renderTurns();drawWorldMap();status('Загруженная дорожная сеть удалена.')});
 $('osmRoadStop236').addEventListener('click',()=>{active=false;status('Движение по маршруту остановлено.')});
 $('osmRoadStart236').addEventListener('click',()=>{if(!route.length&&!buildRoute())return;if(routeMode==='car'&&!drivingCar){status('Для автомобиля сначала сядь в игровой автомобиль.');return}if(routeMode!=='car'&&drivingCar){status('Выйди из автомобиля для пешего или велосипедного режима.');return}active=true;routeIndex=1;lastTick=performance.now();status('Движение по импортированной дорожной сети началось.')});
 function tick(now){requestAnimationFrame(tick);if(!active||!window.active)return;const dt=Math.min(.05,Math.max(0,(now-lastTick)/1000));lastTick=now;const obj=routeMode==='car'?drivingCar:player,target=route[routeIndex];if(!obj||!target){active=false;return}const dx=target.x-obj.position.x,dz=target.z-obj.position.z,d=Math.hypot(dx,dz);if(d<.6){obj.position.x=target.x;obj.position.z=target.z;routeIndex++;if(routeIndex>=route.length){active=false;status('Прибытие: маршрут по дорожной сети завершён.');toast('Ты прибыл по маршруту OpenStreetMap');return}return}const kmh=Math.max(2,Math.min(120,Number($('osmRoadSpeed236').value)||modes[routeMode].speed)),step=Math.min(d,kmh/3.6*dt);obj.position.x+=dx/d*step;obj.position.z+=dz/d*step;obj.rotation.y=Math.atan2(dx,dz);if(routeMode==='car'&&drivingCar.userData.wheels)drivingCar.userData.wheels.forEach(w=>w.rotation.x+=step/.39);const pct=Math.min(100,Math.round(route.slice(1,routeIndex).reduce((s,p,i)=>s+Math.hypot(p.x-route[i].x,p.z-route[i].z),0)/Math.max(1,routeDist)*100));status('Движение по OSM-сети · '+pct+'% · узел '+routeIndex+'/'+(route.length-1))}
 requestAnimationFrame(tick);
 // Восстановление ранее импортированной дорожной сети из локального хранилища.
 try{const saved=JSON.parse(localStorage.getItem(storageKey)||'null');if(saved?.roads?.length&&saved.geoBounds){roads=saved.roads;geoBounds=saved.geoBounds;buildGraph('car');status('Восстановлена импортированная сеть: '+roads.length+' дорожных линий · '+nodes.size+' узлов.');sayAttribution()}}catch(e){localStorage.removeItem(storageKey)}
})();

// Moscow Life · этапы 251–300: расширенная дорожная сеть OSM и навигация.
(function initRoadNetwork251to300(){
 'use strict';
 const mapPanel=document.querySelector('#worldMapPanel');
 if(!mapPanel||document.querySelector('#realRoad251Panel'))return;
 const panel=document.createElement('section');panel.id='realRoad251Panel';panel.className='mapTripAdvancedPanel';
 panel.innerHTML=`<h3>Реальная дорожная сеть · этапы 251–300</h3>
 <p class="roadNetNote">Импортируй дорожный GeoJSON OpenStreetMap. Маршрут использует геометрию импортированных улиц и реальные длины сегментов. Данные не входят в архив.</p>
 <div class="mapTripStageButtons"><input id="roadFile251" type="file" accept=".geojson,.json,application/geo+json,application/json"><button id="roadImport251">Загрузить дорожные данные</button><button id="roadClear251">Удалить сеть</button></div>
 <div class="mapTripStageButtons"><label>Режим <select id="roadMode251"><option value="walk">Пешком</option><option value="bike">Велосипед</option><option value="car">Автомобиль</option></select></label><label>Скорость, км/ч <input id="roadSpeed251" type="number" min="2" max="130" value="35"></label><button id="roadBuild251">Построить маршрут</button></div>
 <div class="mapTripStageButtons"><button id="roadStart251">Начать движение</button><button id="roadPause251">Пауза</button><button id="roadRebuild251">Перестроить от меня</button><button id="roadReverse251">Обратный маршрут</button></div>
 <div class="mapTripStageButtons"><button id="roadSave251">Сохранить маршрут</button><button id="roadLoad251">Загрузить маршрут</button><button id="roadExport251">Экспорт GeoJSON</button><button id="roadReport251">Отчёт о сети</button></div>
 <div id="roadStats251" aria-live="polite">Дорожная сеть не загружена.</div><div id="roadInstructions251"></div><div id="roadDiagnostics251"></div>
 <small>© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright</small>`;
 mapPanel.append(panel);
 const $=id=>document.getElementById(id),STORE='moscowlife_osm_road_engine_251',ROUTE='moscowlife_osm_route_251';
 const modeCfg={walk:{speed:4,field:'foot',blocked:['motorway','motorway_link']},bike:{speed:15,field:'bicycle',blocked:['motorway','motorway_link']},car:{speed:35,field:'motor_vehicle',blocked:['footway','path','pedestrian','cycleway','steps','bridleway']}};
 let roads=[],nodes=new Map(),edges=[],route=[],routeMeters=0,routeMode='car',routeIndex=1,moving=false,lastFrame=0,geoBounds=null,projection=null,diagnostics={},worldMetersPerUnit=1;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function say(s){$('roadStats251').textContent=s}
 function hav(a,b){const R=6371008.8,p1=a.lat*Math.PI/180,p2=b.lat*Math.PI/180,dp=(b.lat-a.lat)*Math.PI/180,dl=(b.lon-a.lon)*Math.PI/180;const h=Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
 function merc(lon,lat){const x=lon*Math.PI/180,y=Math.log(Math.tan(Math.PI/4+Math.max(-85,Math.min(85,lat))*Math.PI/360));return {x,y}}
 function project(lon,lat){const p=merc(lon,lat),b=projection;return {x:-100+(p.x-b.minX)/(b.maxX-b.minX||1)*200,z:100-(p.y-b.minY)/(b.maxY-b.minY||1)*200,lon,lat}}
 function parseGeo(data){const fs=data?.type==='FeatureCollection'?data.features:data?.type==='Feature'?[data]:[];if(!Array.isArray(fs)||!fs.length)throw Error('Нужен GeoJSON FeatureCollection.');const raw=[];let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(const f of fs){const p=f.properties||{},g=f.geometry;if(!g)continue;const lines=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];for(const line of lines){if(!Array.isArray(line)||line.length<2)continue;const coords=line.filter(c=>Array.isArray(c)&&Number.isFinite(+c[0])&&Number.isFinite(+c[1])&&Math.abs(+c[0])<=180&&Math.abs(+c[1])<=90).map(c=>({lon:+c[0],lat:+c[1]}));if(coords.length<2)continue;for(const c of coords){const m=merc(c.lon,c.lat);minX=Math.min(minX,m.x);maxX=Math.max(maxX,m.x);minY=Math.min(minY,m.y);maxY=Math.max(maxY,m.y)}raw.push({coords,props:{...p},name:String(p.name||p['name:ru']||p.ref||'Улица без названия').slice(0,100)})}}
  if(!raw.length||maxX-minX<1e-7||maxY-minY<1e-7)throw Error('Не найдены линейные объекты highway.');projection={minX,maxX,minY,maxY};roads=raw.map(r=>({...r,points:r.coords.map(c=>project(c.lon,c.lat))}));let minLon=Infinity,maxLon=-Infinity,minLat=Infinity,maxLat=-Infinity;for(const r of raw)for(const c of r.coords){minLon=Math.min(minLon,c.lon);maxLon=Math.max(maxLon,c.lon);minLat=Math.min(minLat,c.lat);maxLat=Math.max(maxLat,c.lat)}geoBounds={minLon,maxLon,minLat,maxLat};const midLat=(minLat+maxLat)/2,midLon=(minLon+maxLon)/2;worldMetersPerUnit=(hav({lon:minLon,lat:midLat},{lon:maxLon,lat:midLat})+hav({lon:midLon,lat:minLat},{lon:midLon,lat:maxLat}))/400;
  if(roads.length>250000)throw Error('Слишком много дорожных линий для телефона. Раздели данные на районы.');try{localStorage.setItem(STORE,JSON.stringify({roads,geoBounds,projection,source:'OpenStreetMap'}))}catch(storageError){say('Сеть загружена в память, но не помещается в хранилище браузера. После перезапуска потребуется импортировать файл заново.')}buildGraph();}
 function allowed(p,m){const cfg=modeCfg[m],hw=String(p.highway||'');if(!hw||cfg.blocked.includes(hw)||['construction','proposed','abandoned','raceway','platform'].includes(hw))return false;if(['no','private'].includes(String(p.access||'')))return false;if(String(p[cfg.field]||'')==='no')return false;if(m==='walk'&&p.foot==='no'||m==='bike'&&p.bicycle==='no'||m==='car'&&(p.motor_vehicle==='no'||p.motorcar==='no'))return false;return true}
 function nodeKey(p){return p.lon.toFixed(6)+','+p.lat.toFixed(6)}
 function getNode(p){const k=nodeKey(p);if(!nodes.has(k))nodes.set(k,{key:k,x:p.x,z:p.z,lon:p.lon,lat:p.lat,adj:[]});return nodes.get(k)}
 function buildGraph(){nodes=new Map();edges=[];let rejected=0;for(let ri=0;ri<roads.length;ri++){const r=roads[ri];for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i];if(hav(a,b)<.5)continue;const na=getNode(a),nb=getNode(b),m=hav(a,b),p=r.props,one=String(p.oneway||'').toLowerCase(),edge={id:edges.length,a:na.key,b:nb.key,meters:m,road:r.name,highway:p.highway||'',maxspeed:p.maxspeed||'',surface:p.surface||'',lanes:p.lanes||'',oneway:one,props:p,roadIndex:ri};if(one!=='-1'){na.adj.push({to:nb.key,edge,meters:m,forward:true});}if(!['yes','1','true'].includes(one)){nb.adj.push({to:na.key,edge,meters:m,forward:false});}edges.push(edge)}}
  diagnostics={roads:roads.length,nodes:nodes.size,edges:edges.length,deadEnds:[...nodes.values()].filter(n=>n.adj.length===1).length,intersections:[...nodes.values()].filter(n=>n.adj.length>=3).length,isolated:[...nodes.values()].filter(n=>!n.adj.length).length,rejected};say('Сеть построена: '+roads.length+' линий · '+nodes.size+' узлов · '+edges.length+' сегментов · '+diagnostics.intersections+' узлов с 3+ направлениями.');}
 function nearestSegment(p,mode){let best=null,bd=Infinity;for(const e of edges){if(!allowed(e.props,mode))continue;const a=nodes.get(e.a),b=nodes.get(e.b);if(!a||!b)continue;const dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz,t=l2?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/l2)):0,x=a.x+t*dx,z=a.z+t*dz,d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best={edge:e,t,x,z,lon:a.lon+t*(b.lon-a.lon),lat:a.lat+t*(b.lat-a.lat),a,b,distance:d}}}return best}
 class Heap{constructor(){this.a=[]}push(v){const a=this.a;a.push(v);let i=a.length-1;while(i){const p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p}a[i]=v}pop(){const a=this.a;if(!a.length)return null;const top=a[0],v=a.pop();if(a.length){let i=0;while(true){let l=i*2+1,r=l+1,s=i;if(l<a.length&&a[l].f<a[s].f)s=l;if(r<a.length&&a[r].f<a[s].f)s=r;if(s===i)break;a[i]=a[s];i=s}a[i]=v}return top}get length(){return this.a.length}}
 function astar(start,end,mode){const s=nearestSegment(start,mode),t=nearestSegment(end,mode);if(!s||!t)return null;const graph=new Map();for(const n of nodes.values())graph.set(n.key,n.adj.slice());const ss='__START__',tt='__END__';graph.set(ss,[]);graph.set(tt,[]);
  function linkSnap(snap,key,isStart){const e=snap.edge,forwardAllowed=e.oneway!=='-1',backwardAllowed=!['yes','1','true'].includes(e.oneway);const add=(from,to,cost)=>graph.get(from)?.push({to,meters:cost,edge:e,forward:from===e.a});if(isStart){if(snap.t<1e-6&&nodes.has(e.a))graph.get(ss).push({to:e.a,meters:0,edge:e,forward:true});else if(snap.t>1-1e-6)graph.get(ss).push({to:e.b,meters:0,edge:e,forward:false});else{if(forwardAllowed){graph.get(ss).push({to:e.b,meters:(1-snap.t)*e.meters,edge:e,forward:true})}if(backwardAllowed){graph.get(ss).push({to:e.a,meters:snap.t*e.meters,edge:e,forward:false})}}}else{if(snap.t<1e-6)graph.get(e.a)?.push({to:tt,meters:0,edge:e,forward:true});else if(snap.t>1-1e-6)graph.get(e.b)?.push({to:tt,meters:0,edge:e,forward:false});else{if(forwardAllowed)graph.get(e.a)?.push({to:tt,meters:snap.t*e.meters,edge:e,forward:true});if(backwardAllowed)graph.get(e.b)?.push({to:tt,meters:(1-snap.t)*e.meters,edge:e,forward:false})}}}
  linkSnap(s,ss,true);linkSnap(t,tt,false);const h=new Heap(),g=new Map([[ss,0]]),came=new Map();h.push({key:ss,f:0});let visited=0;
  while(h.length){const cur=h.pop();if(cur.key===tt)break;const base=g.get(cur.key);if(cur.g!==undefined&&cur.g>base)continue;if(++visited>600000)throw Error('Слишком большая сеть для поиска на телефоне. Импортируй меньший район.');for(const e of graph.get(cur.key)||[]){if(e.edge?.props&&!allowed(e.edge.props,mode))continue;const ng=base+e.meters;if(ng<(g.get(e.to)??Infinity)){g.set(e.to,ng);came.set(e.to,{from:cur.key,edge:e});const hn=e.to===tt?0:(nodes.has(e.to)?hav(nodes.get(e.to),t):0);h.push({key:e.to,g:ng,f:ng+hn})}}}
  if(!came.has(tt))return null;const steps=[];let k=tt;while(k!==ss){const c=came.get(k);steps.unshift({from:c.from,to:k,edge:c.edge});k=c.from}const points=[{x:start.x,z:start.z,metersFromPrev:0,kind:'start'}, {x:s.x,z:s.z,metersFromPrev:s.distance*worldMetersPerUnit,kind:'snap'}];let total=s.distance*worldMetersPerUnit;for(const st of steps){if(st.to===tt)continue;const n=nodes.get(st.to);if(n){const last=points[points.length-1];const m=st.edge?.meters||0;points.push({x:n.x,z:n.z,lon:n.lon,lat:n.lat,road:st.edge?.edge?.road||st.edge?.road||'',highway:st.edge?.edge?.highway||'',metersFromPrev:m,kind:'junction'});total+=m}}points.push({x:end.x,z:end.z,metersFromPrev:t.distance*worldMetersPerUnit,kind:'destination'});total+=t.distance*worldMetersPerUnit;return {points,total,snapStart:s,snapEnd:t,visited};}
 function turnList(points){const out=[];for(let i=1;i<points.length-1;i++){const a=points[i-1],b=points[i],c=points[i+1],v1={x:b.x-a.x,z:b.z-a.z},v2={x:c.x-b.x,z:c.z-b.z},cross=v1.x*v2.z-v1.z*v2.x,dot=v1.x*v2.x+v1.z*v2.z,ang=Math.atan2(cross,dot)*180/Math.PI;if(Math.abs(ang)<25)continue;out.push({kind:Math.abs(ang)>150?'Разворот':ang>0?'Поворот налево':'Поворот направо',road:b.road||c.road||'Без названия',angle:Math.round(ang),index:i})}return out}
 function drawRoute(){const c=document.querySelector('#worldMapCanvas');if(!c||!route.length||typeof mapWorldToCanvas!=='function')return;const ctx=c.getContext('2d');ctx.save();ctx.strokeStyle='#00e5ff';ctx.lineWidth=5;ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash([]);ctx.beginPath();route.forEach((p,i)=>{const q=mapWorldToCanvas(p.x,p.z,c.width,c.height);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])});ctx.stroke();ctx.restore()}
 function renderInstructions(){const turns=turnList(route);$('roadInstructions251').innerHTML=turns.length?'<b>Манёвры по маршруту</b>'+turns.map((t,i)=>'<div>'+(i+1)+'. '+t.kind+' · '+esc(t.road)+' · '+t.angle+'°</div>').join(''):'<small>Повороты появятся после построения маршрута.</small>';}
 function buildRoute(){if(!roads.length){say('Сначала импортируй GeoJSON дорог.');return false}if(!worldWaypoint){say('Сначала выбери точку назначения на игровой карте.');return false}routeMode=$('roadMode251').value;const start=routeMode==='car'&&drivingCar?{x:drivingCar.position.x,z:drivingCar.position.z}:{x:player.position.x,z:player.position.z},end={x:Number(worldWaypoint.x),z:Number(worldWaypoint.z)};try{const found=astar(start,end,routeMode);if(!found){say('Путь не найден в выбранном режиме. Проверь доступность улиц.');return false}route=found.points;routeMeters=found.total;routeIndex=1;moving=false;renderInstructions();drawRoute();const speed=Math.max(2,Math.min(130,Number($('roadSpeed251').value)||modeCfg[routeMode].speed));say('Маршрут построен: '+(route.length-1)+' участков · '+(routeMeters/1000).toFixed(2)+' км · '+turnList(route).length+' поворотов · '+Math.round(routeMeters/(speed*1000/3600)/60)+' мин.');return true}catch(e){say('Ошибка маршрутизации: '+e.message);return false}}
 $('roadImport251').onclick=()=>$('roadFile251').click();$('roadFile251').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>100*1024*1024)throw Error('Файл больше 100 МБ. Раздели его по районам.');parseGeo(JSON.parse(await f.text()));say('Импортировано '+roads.length+' дорожных линий. © OpenStreetMap contributors.');}catch(err){say('Ошибка импорта: '+err.message)}finally{e.target.value=''}});
 $('roadBuild251').onclick=buildRoute;$('roadRebuild251').onclick=buildRoute;$('roadMode251').onchange=()=>{const v=$('roadMode251').value;$('roadSpeed251').value=modeCfg[v].speed;say('Режим изменён на '+v+'. Построй маршрут заново.')};
 $('roadPause251').onclick=()=>{moving=false;say('Движение приостановлено.')};$('roadStart251').onclick=()=>{if(!route.length&&!buildRoute())return;const mode=$('roadMode251').value;if(mode==='car'&&!drivingCar){say('Для автомобильного режима сначала сядь в машину.');return}if(mode!=='car'&&drivingCar){say('Выйди из машины для пешего или велосипедного режима.');return}moving=true;routeIndex=1;lastFrame=performance.now();say('Движение по импортированной дорожной сети началось.')};
 $('roadReverse251').onclick=()=>{if(route.length<2)return say('Сначала построй маршрут.');route=route.slice().reverse();routeIndex=1;moving=false;routeMeters=route.slice(1).reduce((s,p,i)=>s+(Number(p.metersFromPrev)||0),0);renderInstructions();drawRoute();say('Порядок точек маршрута развёрнут. Для точного обратного учёта односторонних улиц построй новый маршрут от текущей позиции.')};
 $('roadSave251').onclick=()=>{if(!route.length)return say('Нет маршрута для сохранения.');localStorage.setItem(ROUTE,JSON.stringify({route,routeMeters,routeMode,createdAt:Date.now()}));say('Маршрут сохранён на устройстве.')};$('roadLoad251').onclick=()=>{try{const d=JSON.parse(localStorage.getItem(ROUTE)||'null');if(!d||!Array.isArray(d.route)||d.route.length<2)throw Error();route=d.route;routeMeters=Number(d.routeMeters)||0;routeMode=d.routeMode||'car';$('roadMode251').value=routeMode;routeIndex=1;moving=false;renderInstructions();drawRoute();say('Сохранённый маршрут загружен.')}catch(e){say('Сохранённый маршрут не найден или повреждён.')}};
 $('roadExport251').onclick=()=>{if(!roads.length)return say('Нет сети для экспорта.');const fc={type:'FeatureCollection',name:'MoscowLife OSM road network',features:roads.map(r=>({type:'Feature',properties:{...r.props,name:r.name},geometry:{type:'LineString',coordinates:r.coords.map(c=>[c.lon,c.lat])}}))};const blob=new Blob([JSON.stringify(fc)],{type:'application/geo+json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='moscowlife-osm-roads.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);say('GeoJSON сети экспортирован.')};
 $('roadReport251').onclick=()=>{if(!roads.length)return say('Сеть не загружена.');const hw={};roads.forEach(r=>{const k=r.props.highway||'unknown';hw[k]=(hw[k]||0)+1});$('roadDiagnostics251').innerHTML='<b>Отчёт о сети</b><div>Линий: '+diagnostics.roads+'</div><div>Узлов: '+diagnostics.nodes+'</div><div>Сегментов: '+diagnostics.edges+'</div><div>Перекрёстков (3+ выхода): '+diagnostics.intersections+'</div><div>Тупиков: '+diagnostics.deadEnds+'</div><div>Типы дорог: '+Object.entries(hw).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,v])=>esc(k)+': '+v).join(' · ')+'</div>';};
 $('roadClear251').onclick=()=>{if(!confirm('Удалить импортированную дорожную сеть с этого устройства?'))return;roads=[];nodes.clear();edges=[];route=[];moving=false;localStorage.removeItem(STORE);$('roadDiagnostics251').textContent='';$('roadInstructions251').textContent='';say('Дорожная сеть удалена.')};
 function frame(now){requestAnimationFrame(frame);if(!moving||!route.length||!window.active)return;const dt=Math.min(.05,Math.max(0,(now-lastFrame)/1000));lastFrame=now;const obj=$('roadMode251').value==='car'?drivingCar:player,p=route[routeIndex];if(!obj||!p){moving=false;return}const dx=p.x-obj.position.x,dz=p.z-obj.position.z,d=Math.hypot(dx,dz);if(d<.45){obj.position.x=p.x;obj.position.z=p.z;routeIndex++;if(routeIndex>=route.length){moving=false;say('Прибытие: дорожный маршрут завершён.');toast('Ты прибыл по маршруту улиц');return}return}const speed=Math.max(2,Math.min(130,Number($('roadSpeed251').value)||modeCfg[$('roadMode251').value].speed)),segMeters=Math.max(1,Number(p.metersFromPrev)||1),worldPerMeter=d/segMeters,step=Math.min(d,speed*1000/3600*dt*worldPerMeter);obj.position.x+=dx/d*step;obj.position.z+=dz/d*step;obj.rotation.y=Math.atan2(dx,dz);if($('roadMode251').value==='car'&&drivingCar?.userData?.wheels)drivingCar.userData.wheels.forEach(w=>w.rotation.x+=step/.39);say('Следование по OSM-сети · участок '+routeIndex+'/'+(route.length-1)+' · '+Math.round(routeIndex/Math.max(1,route.length-1)*100)+'%')}
 requestAnimationFrame(frame);
 try{const saved=JSON.parse(localStorage.getItem(STORE)||'null');if(saved?.roads?.length){roads=saved.roads;geoBounds=saved.geoBounds;projection=saved.projection;if(geoBounds){const midLat=(geoBounds.minLat+geoBounds.maxLat)/2,midLon=(geoBounds.minLon+geoBounds.maxLon)/2;worldMetersPerUnit=(hav({lon:geoBounds.minLon,lat:midLat},{lon:geoBounds.maxLon,lat:midLat})+hav({lon:midLon,lat:geoBounds.minLat},{lon:midLon,lat:geoBounds.maxLat}))/400}if(!projection){let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const r of roads)for(const c of (r.coords||[])){const m=merc(c.lon,c.lat);minX=Math.min(minX,m.x);maxX=Math.max(maxX,m.x);minY=Math.min(minY,m.y);maxY=Math.max(maxY,m.y)}projection={minX,maxX,minY,maxY};roads=roads.map(r=>({...r,points:r.coords.map(c=>project(c.lon,c.lat))}))}buildGraph()}}catch(e){localStorage.removeItem(STORE)}
 // Диагностические и служебные возможности этапов 251–300.
 window.moscowLifeRoadTools251={getStats:()=>({...diagnostics,routeMeters,routePoints:route.length}),getRoute:()=>route.map(p=>({...p})),rebuild:buildRoute};
})();
// Этапы 301–350: топология OSM, ограничения поворотов и дорожные правила.
(function initRoadRules301to350(){
 'use strict';
 const mapPanel=document.querySelector('#worldMapPanel');
 if(!mapPanel||document.querySelector('#roadRules301Panel'))return;
 const panel=document.createElement('section');panel.id='roadRules301Panel';panel.className='mapTripAdvancedPanel';
 panel.innerHTML=`<h3>Дорожные правила и перекрёстки · этапы 301–350</h3>
 <p>Для полноценной топологии загрузи JSON из Overpass API (элементы nodes, ways и relations). GeoJSON предыдущего этапа остаётся доступен, но обычно не содержит идентификаторов узлов и отношений ограничений поворота.</p>
 <div class="mapTripStageButtons"><input id="osmRulesFile301" type="file" accept=".json,application/json"><button id="osmRulesImport301">Импорт OSM JSON</button><button id="osmRulesClear301">Очистить OSM JSON</button></div>
 <div class="mapTripStageButtons"><label><input id="osmRulesTurns301" type="checkbox" checked> Учитывать запреты поворотов</label><label><input id="osmRulesSignals301" type="checkbox" checked> Показывать светофоры</label><label><input id="osmRulesRoundabouts301" type="checkbox" checked> Учитывать круговое движение</label></div>
 <div class="mapTripStageButtons"><label>Режим <select id="osmRulesMode301"><option value="walk">Пешком</option><option value="bike">Велосипед</option><option value="car">Автомобиль</option></select></label><label>Скорость, км/ч <input id="osmRulesSpeed301" type="number" min="2" max="130" value="35"></label><button id="osmRulesBuild301">Построить маршрут с правилами</button></div>
 <div class="mapTripStageButtons"><button id="osmRulesStart301">Следовать маршруту</button><button id="osmRulesPause301">Пауза</button><button id="osmRulesRebuild301">Перестроить</button><button id="osmRulesExport301">Экспорт манёвров CSV</button></div>
 <div id="osmRulesStats301" aria-live="polite">Данные OSM JSON не загружены.</div><div id="osmRulesTurns301"></div><div id="osmRulesDiagnostics301"></div>`;
 mapPanel.append(panel);
 const $=id=>document.getElementById(id),say=s=>{$('osmRulesStats301').textContent=s};
 const STORE='moscowlife_osm_overpass_301_v1',ROUTE='moscowlife_osm_rules_route_301_v1';
 const modes={walk:{speed:4,blocked:['motorway','motorway_link']},bike:{speed:15,blocked:['motorway','motorway_link']},car:{speed:35,blocked:['footway','path','pedestrian','cycleway','steps','bridleway']}};
 let nodeData=new Map(),ways=[],adj=new Map(),restrictions=[],signals=new Map(),route=[],routeMeters=0,routeIndex=1,moving=false,lastFrame=0,projection=null,stats={};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const merc=(lon,lat)=>({x:lon*Math.PI/180,y:Math.log(Math.tan(Math.PI/4+Math.max(-85,Math.min(85,lat))*Math.PI/360))});
 const hav=(a,b)=>{const R=6371008.8,p1=a.lat*Math.PI/180,p2=b.lat*Math.PI/180,dp=(b.lat-a.lat)*Math.PI/180,dl=(b.lon-a.lon)*Math.PI/180,h=Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
 function project(lon,lat){const p=merc(lon,lat);return {x:-100+(p.x-projection.minX)/(projection.maxX-projection.minX||1)*200,z:100-(p.y-projection.minY)/(projection.maxY-projection.minY||1)*200,lon,lat}}
 function access(w,mode){const t=w.tags||{},hw=t.highway||'';if(!hw||modes[mode].blocked.includes(hw)||['construction','proposed','abandoned','raceway','platform'].includes(hw))return false;if(['no','private'].includes(t.access))return false;if(mode==='walk'&&t.foot==='no')return false;if(mode==='bike'&&(t.bicycle==='no'||t.bicycle==='dismount'))return false;if(mode==='car'&&(t.motor_vehicle==='no'||t.motorcar==='no'||t.access==='destination'&&false))return false;return true}
 function wayId(w){return String(w.id)}
 function addArc(from,to,w,forward){const t=w.tags||{},one=t.oneway||'',motorOneway=t.oneway==='-1';if(forward&&motorOneway)return;if(!forward&&['yes','1','true'].includes(one))return;const a=nodeData.get(String(from)),b=nodeData.get(String(to));if(!a||!b)return;const meters=hav(a,b);if(meters<.3)return;const arc={to:String(to),from:String(from),way:wayId(w),name:t.name||t.ref||'Улица без названия',meters,tags:t,forward};if(!adj.has(String(from)))adj.set(String(from),[]);adj.get(String(from)).push(arc)}
 function build(data){if(!data||!Array.isArray(data.elements))throw Error('Нужен JSON Overpass с массивом elements.');nodeData=new Map();ways=[];restrictions=[];signals=new Map();adj=new Map();for(const e of data.elements){if(e.type==='node'&&Number.isFinite(e.lat)&&Number.isFinite(e.lon)){nodeData.set(String(e.id),{id:String(e.id),lat:e.lat,lon:e.lon,tags:e.tags||{}});if(e.tags?.highway==='traffic_signals')signals.set(String(e.id),e.tags)}}
  for(const e of data.elements){if(e.type==='way'&&Array.isArray(e.nodes)&&e.nodes.length>1){ways.push(e);for(let i=1;i<e.nodes.length;i++){addArc(e.nodes[i-1],e.nodes[i],e,true);addArc(e.nodes[i],e.nodes[i-1],e,false)}}else if(e.type==='relation'&&e.tags?.type==='restriction'){const m=e.members||[],from=m.find(x=>x.role==='from'&&x.type==='way'),via=m.find(x=>x.role==='via'&&x.type==='node'),to=m.find(x=>x.role==='to'&&x.type==='way');if(from&&via&&to)restrictions.push({from:String(from.ref),via:String(via.ref),to:String(to.ref),restriction:String(e.tags.restriction||''),except:String(e.tags.except||''),id:String(e.id)})}}
  const coords=[...nodeData.values()];if(!coords.length||!ways.length)throw Error('В файле нет узлов и дорог OSM.');let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const n of coords){const p=merc(n.lon,n.lat);minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y)}if(maxX-minX<1e-8||maxY-minY<1e-8)throw Error('Географический охват данных слишком мал.');projection={minX,maxX,minY,maxY};for(const n of nodeData.values())Object.assign(n,project(n.lon,n.lat));
  stats={nodes:nodeData.size,ways:ways.length,arcs:[...adj.values()].reduce((s,a)=>s+a.length,0),signals:signals.size,restrictions:restrictions.length,intersections:[...adj.values()].filter(a=>a.length>=3).length,deadEnds:[...adj.values()].filter(a=>a.length===1).length};say('OSM JSON загружен: '+stats.ways+' дорог · '+stats.nodes+' узлов · '+stats.intersections+' перекрёстков · '+stats.signals+' светофоров · '+stats.restrictions+' ограничений поворотов.');
  try{const compact={elements:data.elements,version:data.version,generator:data.generator};const raw=JSON.stringify(compact);if(raw.length<3500000)localStorage.setItem(STORE,raw);else say('Данные загружены в память; набор слишком велик для локального хранилища и потребует повторного импорта после перезапуска. '+stats.ways+' дорог.')}catch(e){say('Данные загружены в память, но браузер не смог сохранить их локально. '+stats.ways+' дорог.')}
 }
 function allowedArc(a,mode){const w={tags:a.tags};return access(w,mode)}
 function banned(prev,cur,next,mode){if(!$('osmRulesTurns301').checked||!prev)return false;const matching=restrictions.filter(r=>r.via===cur&&r.from===prev.way&&r.to===next.way);for(const r of matching){if(r.except&&((mode==='car'&&/motorcar|motor_vehicle/.test(r.except))||(mode==='bike'&&/bicycle/.test(r.except))||(mode==='walk'&&/foot/.test(r.except))))continue;if(r.restriction.startsWith('no_'))return true;if(r.restriction.startsWith('only_'))return false}const only=restrictions.filter(r=>r.via===cur&&r.from===prev.way&&r.restriction.startsWith('only_')&&(!r.except||!(mode==='car'&&/motorcar|motor_vehicle/.test(r.except)||mode==='bike'&&/bicycle/.test(r.except)||mode==='walk'&&/foot/.test(r.except))));return only.length>0&&!only.some(r=>r.to===next.way)}
 class Heap{constructor(){this.a=[]}push(v){const a=this.a;a.push(v);let i=a.length-1;while(i){const p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p}a[i]=v}pop(){const a=this.a;if(!a.length)return null;const top=a[0],v=a.pop();if(a.length){let i=0;while(true){let l=i*2+1,r=l+1,s=i;if(l<a.length&&a[l].f<a[s].f)s=l;if(r<a.length&&a[r].f<a[s].f)s=r;if(s===i)break;a[i]=a[s];i=s}a[i]=v}return top}get length(){return this.a.length}}
 function nearestNode(p,mode){let best=null,bd=Infinity;for(const n of nodeData.values()){const d=Math.hypot(n.x-p.x,n.z-p.z);if(d<bd){bd=d;best=n}}return best}
 function astar(start,end,mode){const s=nearestNode(start,mode),t=nearestNode(end,mode);if(!s||!t)return null;const key=(n,prev)=>n+'|'+(prev?.way||'START'),h=new Heap(),g=new Map(),came=new Map(),sk=key(s.id,null);g.set(sk,0);h.push({key:sk,node:s.id,prev:null,f:hav(s,t)});let finish=null,vis=0;
  while(h.length){const cur=h.pop(),base=g.get(cur.key);if(cur.g!==undefined&&cur.g>base)continue;if(cur.node===t.id){finish=cur.key;break}if(++vis>500000)throw Error('Лимит поиска достигнут; загрузи данные одного района.');for(const a of adj.get(cur.node)||[]){if(!allowedArc(a,mode)||banned(cur.prev,cur.node,a,mode))continue;const nk=key(a.to,a),ng=base+a.meters;if(ng<(g.get(nk)??Infinity)){g.set(nk,ng);came.set(nk,{from:cur.key,arc:a});const n=nodeData.get(a.to);h.push({key:nk,node:a.to,prev:a,g:ng,f:ng+hav(n,t)})}}}
  if(!finish)return null;const arcs=[];let k=finish;while(k!==sk){const c=came.get(k);if(!c)return null;arcs.unshift(c.arc);k=c.from}const points=[{...s,kind:'road-start',metersFromPrev:0}];let total=0;for(const a of arcs){const n=nodeData.get(a.to);if(!n)continue;points.push({...n,kind:'junction',road:a.name,way:a.way,metersFromPrev:a.meters,highway:a.tags.highway,tags:a.tags});total+=a.meters}points.push({...t,kind:'road-end',metersFromPrev:0});return {points,total,visited:vis,start:s,end:t}}
 function turns(points){const out=[];for(let i=1;i<points.length-1;i++){const a=points[i-1],b=points[i],c=points[i+1],v1={x:b.x-a.x,z:b.z-a.z},v2={x:c.x-b.x,z:c.z-b.z},cross=v1.x*v2.z-v1.z*v2.x,dot=v1.x*v2.x+v1.z*v2.z,ang=Math.atan2(cross,dot)*180/Math.PI;if(Math.abs(ang)<25)continue;out.push({node:b.id,kind:Math.abs(ang)>150?'Разворот':ang>0?'Налево':'Направо',road:c.road||b.road||'Без названия',angle:Math.round(ang),signal:signals.has(String(b.id))})}return out}
 function draw(){const c=document.querySelector('#worldMapCanvas');if(!c||!route.length||typeof mapWorldToCanvas!=='function')return;const ctx=c.getContext('2d');ctx.save();ctx.strokeStyle='#ffb020';ctx.lineWidth=5;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();route.forEach((p,i)=>{const q=mapWorldToCanvas(p.x,p.z,c.width,c.height);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])});ctx.stroke();if($('osmRulesSignals301').checked){for(const p of route){if(signals.has(String(p.id))){const q=mapWorldToCanvas(p.x,p.z,c.width,c.height);ctx.fillStyle='#ff4545';ctx.beginPath();ctx.arc(q[0],q[1],5,0,Math.PI*2);ctx.fill()}}}ctx.restore()}
 function showTurns(){const list=turns(route);$('osmRulesTurns301').innerHTML=list.length?'<b>Манёвры и светофоры</b>'+list.map((t,i)=>'<div>'+(i+1)+'. '+t.kind+' · '+esc(t.road)+' · '+t.angle+'°'+(t.signal?' · <b>светофор</b>':'')+'</div>').join(''):'<small>Манёвров нет или маршрут не построен.</small>'}
 function buildRoute(){if(!nodeData.size){say('Сначала импортируй Overpass JSON с nodes, ways и relations.');return false}if(!worldWaypoint){say('Сначала выбери точку назначения на карте.');return false}const mode=$('osmRulesMode301').value,start=mode==='car'&&drivingCar?{x:drivingCar.position.x,z:drivingCar.position.z}:{x:player.position.x,z:player.position.z},end={x:Number(worldWaypoint.x),z:Number(worldWaypoint.z)};try{const result=astar(start,end,mode);if(!result){say('Маршрут не найден с учётом правил движения.');return false}route=result.points;routeMeters=result.total;routeIndex=1;moving=false;showTurns();draw();const speed=Math.max(2,Math.min(130,Number($('osmRulesSpeed301').value)||modes[mode].speed));say('Маршрут по OSM: '+(routeMeters/1000).toFixed(2)+' км · '+turns(route).length+' манёвров · '+Math.round(routeMeters/(speed*1000/3600)/60)+' мин. Ограничения поворотов: '+($('osmRulesTurns301').checked?'включены':'выключены')+'.');return true}catch(e){say('Ошибка маршрута: '+e.message);return false}}
 $('osmRulesImport301').onclick=()=>$('osmRulesFile301').click();$('osmRulesFile301').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>100*1024*1024)throw Error('Файл больше 100 МБ. Используй выгрузку одного или нескольких районов.');build(JSON.parse(await f.text()))}catch(err){say('Ошибка OSM JSON: '+err.message)}finally{e.target.value=''}});
 $('osmRulesBuild301').onclick=buildRoute;$('osmRulesRebuild301').onclick=buildRoute;$('osmRulesMode301').onchange=()=>{$('osmRulesSpeed301').value=modes[$('osmRulesMode301').value].speed;say('Режим изменён. Построй маршрут заново.')};
 $('osmRulesTurns301').onchange=()=>{if(route.length)buildRoute()};$('osmRulesSignals301').onchange=draw;$('osmRulesRoundabouts301').onchange=()=>say('Круговые перекрёстки отмечаются по тегу junction=roundabout; правила одностороннего движения применяются из oneway.')
 $('osmRulesStart301').onclick=()=>{if(!route.length&&!buildRoute())return;const mode=$('osmRulesMode301').value;if(mode==='car'&&!drivingCar){say('Сначала сядь в автомобиль.');return}if(mode!=='car'&&drivingCar){say('Выйди из автомобиля для этого режима.');return}moving=true;routeIndex=1;lastFrame=performance.now();say('Следование по маршруту с учётом OSM-правил началось.')};$('osmRulesPause301').onclick=()=>{moving=false;say('Движение приостановлено.')};
 $('osmRulesClear301').onclick=()=>{if(!confirm('Очистить импортированные OSM JSON данные?'))return;nodeData.clear();ways=[];adj.clear();restrictions=[];signals.clear();route=[];moving=false;localStorage.removeItem(STORE);$('osmRulesTurns301').innerHTML='';$('osmRulesDiagnostics301').innerHTML='';say('OSM JSON очищен.')};
 $('osmRulesExport301').onclick=()=>{if(!route.length)return say('Сначала построй маршрут.');const rows=[['№','Манёвр','Улица','Угол','Светофор','OSM node'],...turns(route).map((t,i)=>[i+1,t.kind,t.road,t.angle,t.signal?'Да':'Нет',t.node])];const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='moscowlife-road-maneuvers.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);say('Экспорт манёвров завершён.')};
 function frame(now){requestAnimationFrame(frame);if(!moving||!route.length||!window.active)return;const dt=Math.min(.05,Math.max(0,(now-lastFrame)/1000));lastFrame=now;const mode=$('osmRulesMode301').value,obj=mode==='car'?drivingCar:player,p=route[routeIndex];if(!obj||!p){moving=false;return}const dx=p.x-obj.position.x,dz=p.z-obj.position.z,d=Math.hypot(dx,dz);if(d<.4){obj.position.x=p.x;obj.position.z=p.z;routeIndex++;if(routeIndex>=route.length){moving=false;say('Прибытие: маршрут с дорожными правилами завершён.');toast('Маршрут по улицам завершён');return}return}const speed=Math.max(2,Math.min(130,Number($('osmRulesSpeed301').value)||modes[mode].speed)),seg=Math.max(1,Number(p.metersFromPrev)||1),step=Math.min(d,speed*1000/3600*dt*(d/seg));obj.position.x+=dx/d*step;obj.position.z+=dz/d*step;obj.rotation.y=Math.atan2(dx,dz);if(mode==='car'&&drivingCar?.userData?.wheels)drivingCar.userData.wheels.forEach(w=>w.rotation.x+=step/.39);say('Следование · '+Math.round(routeIndex/Math.max(1,route.length-1)*100)+'% · узел '+routeIndex+'/'+(route.length-1))}
 requestAnimationFrame(frame);
 try{const saved=JSON.parse(localStorage.getItem(STORE)||'null');if(saved?.elements)build(saved)}catch(e){localStorage.removeItem(STORE)}
 window.moscowLifeRoadRules301={
  getStats:()=>({...stats,restrictions:restrictions.length,routeKm:routeMeters/1000,nodes:nodeData.size,ways:ways.length,signals:signals.size}),
  getTurns:()=>turns(route),
  getRoute:()=>route.map(p=>({...p,tags:p.tags?{...p.tags}:undefined})),
  getNetwork:()=>({nodes:[...nodeData.values()].map(n=>({...n})),ways:ways.map(w=>({id:w.id,nodes:[...(w.nodes||[])],tags:{...(w.tags||{})}})),restrictions:restrictions.map(r=>({...r})),signals:[...signals.keys()]}),
  rebuild:buildRoute,
  pause:()=>{moving=false},
  isMoving:()=>moving,
  getMode:()=>$('osmRulesMode301').value,
  setMode:m=>{if(modes[m]){$('osmRulesMode301').value=m;$('osmRulesSpeed301').value=modes[m].speed}},
  setSpeed:v=>{$('osmRulesSpeed301').value=Math.max(2,Math.min(130,Number(v)||35))},
  getSpeed:()=>Number($('osmRulesSpeed301').value)||35,
  getProjection:()=>projection?({...projection}):null,
  importData:data=>build(data),
  getRawData:()=>localStorage.getItem(STORE),
  getDiagnostics:()=>{
    const nodes=[...nodeData.values()],known=new Set(nodes.map(n=>String(n.id)));
    const missing=ways.reduce((n,w)=>n+(w.nodes||[]).filter(id=>!known.has(String(id))).length,0);
    const degree=new Map();for(const [id,arcs] of adj)degree.set(id,arcs.length);
    return {nodes:nodes.length,ways:ways.length,arcs:[...adj.values()].reduce((n,a)=>n+a.length,0),
      missingReferences:missing,isolated:nodes.filter(n=>(degree.get(String(n.id))||0)===0).length,
      deadEnds:[...degree.values()].filter(d=>d===1).length,
      intersections:[...degree.values()].filter(d=>d>=3).length,
      restrictions:restrictions.length,signals:signals.size,
      coordinateErrors:nodes.filter(n=>!Number.isFinite(n.lat)||!Number.isFinite(n.lon)||Math.abs(n.lat)>90||Math.abs(n.lon)>180).length};
  }
};
})();
