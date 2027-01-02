// 車内の絵(#car)を3D表示に差し替える。index.htmlのメインscriptより後に読み込むこと
(()=>{
if(!window.THREE) return;
let R; try{ R=new THREE.WebGLRenderer({antialias:true}); }catch(e){ return; }
R.setPixelRatio(Math.min(devicePixelRatio,2));
const E=R.domElement;
E.style.cssText='width:100%;height:auto;margin:0;aspect-ratio:10/9;display:block;border-radius:10px;touch-action:pan-y;cursor:grab';
E.setAttribute('aria-label','車内(横にドラッグで見回し、ダブルタップで正面)');
$('car').replaceWith(E);

const S=new THREE.Scene(); S.background=new THREE.Color('#a9d4f5');
const C=new THREE.PerspectiveCamera(62,10/9,.05,60); C.rotation.order='YXZ'; C.position.set(2.7,1.48,0);
S.add(new THREE.HemisphereLight('#ffffff','#6f6862',.82));
const sun=new THREE.DirectionalLight('#fff',.28); sun.position.set(1.5,3,2); S.add(sun);

const mats={};
const M=c=>mats[c]||(mats[c]=new THREE.MeshLambertMaterial({color:c}));
function add(geo,m,x,y,z,p=S){const o=new THREE.Mesh(geo,typeof m=='string'?M(m):m);o.position.set(x,y,z);p.add(o);return o}
const box=(w,h,d,m,x,y,z,p)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,p);
const ball=(r,m,x,y,z,p)=>add(new THREE.SphereGeometry(r,16,12),m,x,y,z,p);
// 2点を結ぶ棒(手すり・手足)
function limb(a,b,r,m,p=S){
  const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);
  const o=add(new THREE.CylinderGeometry(r,r,d.length(),10),m,0,0,0,p);
  o.position.copy(A).add(B).multiplyScalar(.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()); return o;
}
// 角丸の板
function panel(w,h,d,r,m,x,y,z,p){
  const s=new THREE.Shape(),a=w/2,b=h/2;
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);
  s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);
  return add(g,m,x,y,z,p);
}
function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t}
const flat=(t,side)=>new THREE.MeshBasicMaterial({map:t,side:side||THREE.FrontSide});

// ----- 架空の広告 -----
function ad(w,h,[bg1,bg2,ink,sub,title,brand,art]){
  return canvas(w,h,g=>{
    const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,bg1);gr.addColorStop(1,bg2);g.fillStyle=gr;g.fillRect(0,0,w,h);
    const cx=w*.8,cy=h*.5,r=h*.32;
    const circle=(x,y,q,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,q,0,7);g.fill()};
    if(art==='onsen'){circle(cx,cy-r*.4,r*.55,'#fff6');g.fillStyle='#fff';g.beginPath();g.moveTo(cx-r*1.6,h);g.lineTo(cx-r*.3,cy);g.lineTo(cx+r*1.2,h);g.fill();for(let i=0;i<60;i++)circle(Math.random()*w,Math.random()*h,Math.random()*3,'#fffc')}
    if(art==='coffee'){g.fillStyle='#e9d3ae';g.fillRect(cx-r*.55,cy-r,r*1.1,r*2.1);g.fillStyle='#6b3f22';g.fillRect(cx-r*.55,cy-r*.3,r*1.1,r*.8);circle(cx,cy+r*.1,r*.25,'#f4e6c8')}
    if(art==='fish'){for(const[x,y,q,c]of[[0,0,1,'#ffb13d'],[-1.3,-.7,.5,'#ff7a8a'],[.7,.8,.4,'#9ff0d0']]){const X=cx+x*r,Y=cy+y*r,Q=q*r*.7;g.fillStyle=c;g.beginPath();g.ellipse(X,Y,Q,Q*.6,0,0,7);g.moveTo(X+Q*.8,Y);g.lineTo(X+Q*1.6,Y-Q*.6);g.lineTo(X+Q*1.6,Y+Q*.6);g.fill();circle(X-Q*.5,Y-Q*.1,Q*.1,'#123')}}
    if(art==='home'){[[-1,1.2],[0,1.9],[.9,1.5]].forEach(([x,t])=>{g.fillStyle='#fff';g.fillRect(cx+x*r,cy+r-t*r,r*.75,t*r);g.fillStyle='#678';for(let y=cy+r-t*r+6;y<cy+r-8;y+=14)g.fillRect(cx+x*r+5,y,r*.75-10,6)})}
    if(art==='talk'){[[0,-.2,'#fff'],[.6,.4,'#ffd93d']].forEach(([x,y,c])=>{circle(cx+x*r,cy+y*r,r*.65,c);g.fillStyle='#333';g.font=`bold ${r*.5}px sans-serif`;g.textAlign='center';g.fillText(x?'Hi!':'やあ',cx+x*r,cy+y*r+r*.18)})}
    g.fillStyle=ink;g.textAlign='left';
    g.font=`bold ${h*.1}px sans-serif`;g.fillText(sub,w*.05,h*.2,w*.55);
    g.font=`900 ${h*.25}px sans-serif`;g.fillText(title,w*.05,h*.55,w*.58);
    g.fillRect(w*.05,h*.66,w*.5,3);
    g.font=`bold ${h*.13}px sans-serif`;g.fillText(brand,w*.05,h*.86,w*.58);
  });
}
const ADS=[
 ['#1d3b6e','#7fa9d8','#fff','この冬は、湯けむりの向こうへ','雪見の里','雪代温泉郷 観光協会','onsen'],
 ['#f6ead2','#d9a86a','#3b2314','始発の一本、目が覚める','朝凪珈琲','微糖 新発売','coffee'],
 ['#06284a','#1387a6','#fff','夜の水槽、特別開館中','星の水族館','みなと臨海公園内','fish'],
 ['#8fd0a8','#e9f7d9','#13452c','駅から徒歩3分の暮らし','みどり台','ひかり不動産 全48邸','home'],
 ['#ff6b57','#ffb38a','#fff','まずは一言から','話せる春','ひばり英会話 無料体験','talk']
].map(a=>ad(640,320,a));

// ----- 床・天井(拡幅車体: 肩を丸め、腰下は内側へ傾ける) -----
const floorT=canvas(256,256,g=>{g.fillStyle='#b49a84';g.fillRect(0,0,256,256);for(let i=0;i<2500;i++){g.fillStyle=Math.random()<.5?'#a68d78':'#c0a893';g.fillRect(Math.random()*256,Math.random()*256,2,2)}});
floorT.wrapS=floorT.wrapT=THREE.RepeatWrapping;floorT.repeat.set(8,3);
box(8,.1,2.9,new THREE.MeshLambertMaterial({map:floorT}),0,-.05,0);
box(8,.1,2.4,'#ecebe6',0,2.48,0);
box(8,.02,.5,'#c9cbc8',0,2.42,0);
for(let x=-3.8;x<4;x+=.12) box(.04,.01,.42,'#8b8f8e',x,2.405,0);
[-.62,.62].forEach(z=>box(8,.02,.12,new THREE.MeshBasicMaterial({color:'#fffdf4'}),0,2.42,z));

const doors=[];
[-1,1].forEach(s=>{
  box(8,.04,.36,'#e3e2dc',0,2.34,s*1.27).rotation.x=s*.55;
  [-1,1].forEach(e=>{
    box(3.3,.96,.08,'#dcdbd5',e*2.35,.475,s*1.4).rotation.x=s*.07;
    box(3.3,.62,.1,'#e4e3dd',e*2.35,2.11,s*1.42);
    [[.82,.24],[2.45,.14],[3.82,.36]].forEach(([x,w])=>box(w,.86,.1,'#e4e3dd',e*x,1.37,s*1.42));
    [[1.66,1.44],[3.08,1.12]].forEach(([x,w])=>{ // 窓枠
      [.96,1.78].forEach(y=>box(w,.035,.05,'#8d9196',e*x,y,s*1.37));
      [-w/2,w/2].forEach(d=>box(.035,.85,.05,'#8d9196',e*x+d,1.37,s*1.37));
    });
    // 7人掛け座席
    const red=e<0, base=red?'#8e2732':'#2530a4';
    for(let i=0;i<6;i++){
      const x=e*(1.2+i*.45), c=i%2?(red?'#7a1f2a':'#1f2990'):base;
      panel(.435,.13,.5,.04,red?'#2b2a30':c,x,.43,s*1.08);
      panel(.435,.5,.1,.12,c,x,.77,s*1.31).rotation.x=s*.1;
    }
    box(2.7,.3,.36,'#35363a',e*2.33,.19,s*1.2);
    // 袖仕切り: 肩が斜めの白い大型板とドット模様
    const pole=red?'#f2b400':'#cfd3d7';
    [.93,3.74].forEach(x=>{
      const sh=new THREE.Shape();[[-.3,.28],[.3,.28],[.3,.95],[.12,1.2],[-.06,1.2],[-.3,.9]].forEach(([a,b],i)=>sh[i?'lineTo':'moveTo'](a,b));
      const g=new THREE.ExtrudeGeometry(sh,{depth:.07,bevelEnabled:true,bevelSize:.015,bevelThickness:.015});
      const m=add(g,'#f3f1e8',e*x-.035,0,s*1.08);m.rotation.y=Math.PI/2;m.position.set(e*x-.035,0,s*1.08);
      [-.05,.05].forEach(d=>[-.09,-.03,.03,.09].forEach(a=>ball(.012,'#d8d5c9',e*x+d,.62+Math.abs(a)*.1,s*1.08+a)));
      const pts=[[x,.9,.82],[x,1.4,.78],[x,1.85,.84],[x,2.4,.93]].map(([a,b,c])=>new THREE.Vector3(e*a,b,s*c));
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),20,.019,8),pole,0,0,0);
    });
    [2.3].forEach(x=>{limb([e*x,.5,s*.83],[e*x,1.6,s*.83],.019,pole);limb([e*x,1.6,s*.83],[e*x,2.38,s*.93],.019,pole)});
    // 荷棚
    [1.0,1.14,1.28].forEach(z=>limb([e*.93,1.82,s*z],[e*3.74,1.82,s*z],.012,'#b9bec3'));
    for(let x=1;x<3.8;x+=.54) limb([e*x,1.82,s*.98],[e*x,1.9,s*1.37],.012,'#b9bec3');
    // 荷棚上の広告
    for(let i=0;i<3;i++){
      const p=add(new THREE.PlaneGeometry(.68,.34),flat(ADS[(i+(e>0?2:0)+(s>0?1:0))%5]),e*(1.33+i*.78),2.1,s*1.362);
      if(s>0)p.rotation.y=Math.PI;
    }
  });
  box(1.4,.55,.1,'#e4e3dd',0,2.125,s*1.42);
  [-1,1].forEach(e=>{
    box(.09,1.86,.16,'#c3c5c6',e*.695,.93,s*1.41);
    const d=new THREE.Group();d.position.set(e*.325,0,s*1.45);S.add(d);
    box(.645,.86,.045,'#e9e9e5',0,.43,0,d);box(.645,.2,.045,'#e9e9e5',0,1.75,0,d);
    [-.27,.27].forEach(x=>box(.105,.8,.045,'#e9e9e5',x,1.25,0,d));
    [.87,1.64].forEach(y=>box(.45,.035,.055,'#25272a',0,y,0,d));
    [-.22,.22].forEach(x=>box(.035,.8,.055,'#25272a',x,1.255,0,d));
    box(.025,1.84,.052,'#f2c200',-e*.31,.93,0,d);
    box(.645,.1,.05,'#aeb1b3',0,.05,0,d);
    const st=add(new THREE.PlaneGeometry(.2,.13),flat(canvas(200,130,g=>{g.fillStyle='#ffd60a';g.fillRect(0,0,200,130);g.fillStyle='#222';g.textAlign='center';g.font='bold 30px sans-serif';g.fillText('手を挟まれ',100,55);g.fillText('ないように',100,95)}),THREE.DoubleSide),0,1.18,-s*.033,d);
    if(s>0)st.rotation.y=Math.PI;
    if(s<0)doors.push({d,e});
  });
  const t=add(new THREE.PlaneGeometry(1.45,.42),new THREE.MeshLambertMaterial({map:canvas(512,148,g=>{g.fillStyle='#d6a600';g.fillRect(0,0,512,148);g.fillStyle='#f8c900';for(let x=14;x<512;x+=28)for(let y=14;y<148;y+=28){g.beginPath();g.arc(x,y,9,0,7);g.fill()}})}),0,.003,s*1.15);
  t.rotation.x=-Math.PI/2;
});
const stripe=new THREE.MeshLambertMaterial({map:canvas(64,256,g=>{for(let y=0;y<256;y+=32){g.fillStyle='#a5444a';g.fillRect(0,y,64,18);g.fillStyle='#c4837c';g.fillRect(0,y+18,64,14)}})});
box(2.9,.012,1.7,stripe,-2.4,.004,0);
// 車端と貫通扉
[-4,4].forEach(x=>{
  const k=x>0?-1:1;
  box(.1,2.5,2.9,'#e8e4d6',x,1.25,0);
  box(.06,2.02,1.0,'#b9bcbc',x+k*.06,1.01,0);
  box(.03,1.34,.6,'#2a2d30',x+k*.095,1.22,0);
  add(new THREE.PlaneGeometry(.52,1.26),flat(canvas(128,300,g=>{g.fillStyle='#d9dcd6';g.fillRect(0,0,128,300);g.fillStyle='#8a8f90';g.beginPath();g.moveTo(0,300);g.lineTo(45,190);g.lineTo(83,190);g.lineTo(128,300);g.fill();g.fillStyle='#fff';g.fillRect(55,20,18,90);g.fillStyle='#253a9a';g.fillRect(8,170,28,50);g.fillRect(92,170,28,50)})),x+k*.112,1.22,0).rotation.y=k*Math.PI/2;
  box(.04,.22,.04,'#777',x+k*.11,1.05,.4);
  [-.95,.95].forEach(z=>add(new THREE.PlaneGeometry(.45,.34),flat(ADS[z>0?0:2]),x+k*.056,1.62,z).rotation.y=k*Math.PI/2);
});

// 吊り革
const straps=[];
const tri=new THREE.TorusGeometry(.095,.016,8,3);
[-.74,.74].forEach(z=>{
  limb([-4,2.08,z],[4,2.08,z],.017,'#cfd3d7');
  for(let x=-3.6;x<=3.61;x+=.36){
    const c=x<-1?'#f29b00':'#1d1e20';
    const g=new THREE.Group();g.position.set(x,2.08,z);S.add(g);
    box(.012,.22,.035,c,0,-.11,0,g);box(.045,.06,.04,'#ddd',0,-.02,0,g);
    add(tri,c,0,-.31,0,g).rotation.set(0,Math.PI/2,Math.PI/2);
    straps.push({g,a:0,va:0,b:0,vb:0,k:38+Math.random()*8});
  }
});
// 中吊り広告
[-2.9,-1.55,1.55,2.9].forEach((x,i)=>{
  [-.01,.01].forEach((d,k)=>add(new THREE.PlaneGeometry(.9,.42),flat(ADS[(i+k*2)%5]),x+d,2.12,0).rotation.y=(k?1:-1)*Math.PI/2);
  [-.38,.38].forEach(z=>limb([x,2.32,z],[x,2.43,z],.006,'#999'));
});

// ----- ドア上の2画面 -----
box(1.16,.31,.03,'#1b1d20',0,2.11,-1.355);
const lcd=document.createElement('canvas');lcd.width=512;lcd.height=256;
const lcdT=new THREE.CanvasTexture(lcd);
add(new THREE.PlaneGeometry(.52,.26),flat(lcdT),.29,2.11,-1.338);
const adScreen=flat(ADS[2]);
add(new THREE.PlaneGeometry(.52,.26),adScreen,-.29,2.11,-1.338);
let shown='',clock=0;
function sign(text){
  if(text===shown)return;shown=text;
  const g=lcd.getContext('2d');g.fillStyle='#f4f6f4';g.fillRect(0,0,512,256);
  g.fillStyle='#f15a22';g.fillRect(0,0,512,66);g.fillStyle='#fff';g.textAlign='center';g.font='bold 38px sans-serif';g.fillText('各駅停車',256,47);
  g.fillStyle='#111';g.font='bold 46px sans-serif';g.fillText(text,256,150,490);
  g.fillStyle='#f15a22';g.fillRect(30,205,452,12);for(let x=40;x<500;x+=72){g.fillStyle='#fff';g.beginPath();g.arc(x,211,13,0,7);g.fill()}
  lcdT.needsUpdate=true;
}

// ----- 乗客(まばらに) -----
function person(x,z,face,sit,top,leg,hair,phone){
  const p=new THREE.Group();p.position.set(x,0,z);p.rotation.y=face;S.add(p);
  const skin='#e2b594', hip=sit?.57:.88, sh=hip+.46;
  const torso=add(new THREE.CylinderGeometry(.17,.13,.5,14),top,0,hip+.25,0,p);torso.scale.z=.68;
  const cap=ball(.17,top,0,sh+.02,0,p);cap.scale.set(1,.55,.68);
  limb([0,sh+.04,0],[0,sh+.14,0],.045,skin,p);
  ball(.105,skin,0,sh+.23,.005,p).scale.y=1.12;
  const h=ball(.115,hair,0,sh+.26,-.022,p);h.scale.set(1,1.02,1);
  [-1,1].forEach(e=>{
    const knee=sit?[e*.1,.56,.38]:[e*.1,.47,0], foot=sit?[e*.1,.07,.42]:[e*.11,.06,.02];
    limb([e*.085,hip,0],knee,.068,leg,p);limb(knee,foot,.055,leg,p);
    box(.1,.07,.22,'#26221f',foot[0],.04,foot[2]+.05,p);
    const up=!sit&&e>0&&!phone, el=up?[.3,sh+.02,.06]:[e*.23,sh-.27,.04];
    const hand=up?[.24,sh+.3,.1]:phone?[e*.06,hip+(sit?.2:.28),.25]:[e*.09,hip+.06,sit?.22:.08];
    limb([e*.18,sh,0],el,.047,top,p);limb(el,hand,.038,top,p);ball(.038,skin,...hand,p);
  });
  if(phone){box(.08,.13,.012,'#15171a',0,hip+(sit?.24:.32),.27,p).rotation.x=-.5}
}
person(-1.65,-1.12,0,true,'#35476b','#2b2d33','#1d1714',true);
person(-3.0,-1.12,0,true,'#b48a5a','#4a5568','#4a2f20',false);
person(2.1,-1.12,0,true,'#8d3f52','#33333a','#15110f',false);
person(1.2,1.12,Math.PI,true,'#5d6f55','#2f3a4f','#6a5a4a',true);
person(-.4,-.6,-.5,false,'#2f3033','#23252b','#141110',false);
person(-2.3,.45,2.3,false,'#c9c2b4','#3d5a80','#3a2618',true);
// 座席のかばん
panel(.3,.24,.14,.07,'#6b4a32',2.55,.62,-1.08);

// ----- 車窓 -----
const city=canvas(1024,256,g=>{
  g.fillStyle='#a9d4f5';g.fillRect(0,0,1024,256);
  for(let x=0;x<1024;x+=54){const h=40+Math.random()*80;g.fillStyle=['#8493a6','#c4bcae','#9b8f8a','#d5d8da'][x/54%4];g.fillRect(x,165-h,48,h);g.fillStyle='#4b5a70';for(let a=x+6;a<x+42;a+=12)for(let b=172-h;b<155;b+=14)g.fillRect(a,b,6,7)}
  g.fillStyle='#7d9b64';g.fillRect(0,165,1024,91);
});
city.wrapS=THREE.RepeatWrapping;
[-1,1].forEach(s=>{const p=add(new THREE.PlaneGeometry(26,7),flat(city),0,1.2,s*6);if(s>0)p.rotation.y=Math.PI});
const poles=[0,1,2,3].map(()=>box(.12,4,.12,'#555',0,1.5,-3.2));
const home=new THREE.Group();S.add(home);
box(14,.1,3,'#999',0,-.12,-3.1,home);box(14,.02,.18,'#f2c200',0,-.06,-2.4,home);box(14,1.3,.1,'#8f9499',0,.55,-4.6,home);
[-2.1,.9,3.9].forEach(x=>box(.2,3,.2,'#6c7177',x,1.4,-3.8,home));
[-1.3,2.2].forEach((x,i)=>add(new THREE.PlaneGeometry(1.6,.8),flat(ADS[i*3]),x,1.1,-4.53,home));

// ----- 操作と更新 -----
const HOME=Math.PI/2;
let yaw=HOME,px=null;
E.onpointerdown=e=>{px=e.clientX;E.setPointerCapture(e.pointerId)};
E.onpointermove=e=>{if(px===null)return;yaw+=(e.clientX-px)*.005;px=e.clientX};
E.onpointerup=E.onpointercancel=()=>px=null;
E.ondblclick=()=>yaw=HOME;
let w=0,dist=0,open=0;
let curve=0,target=0,next=5,jolt=0,lastV=0,acc=0;
// ドアの開き具合[秒,割合]。実車の動画を15コマ/秒で測った値
const OPEN=[[0,0],[.2,.03],[.4,.2],[.55,.37],[.75,.5],[1,.7],[1.27,.88],[1.55,.98],[1.9,1]];   // 少し動いて、一気に開き、終わりはゆっくり
const CLOSE=[[0,1],[.2,.99],[.35,.94],[.6,.79],[1,.58],[1.4,.4],[1.5,.13],[2,.03],[2.47,0]];  // 閉まりきる手前で減速
let dWas=false, dT=9;
const at=(k,t)=>{for(let i=1;i<k.length;i++){const[a,u]=k[i-1],[c,v]=k[i];if(t<=c)return u+(v-u)*(t-a)/(c-a)}return k[k.length-1][1]};
function doorPos(dt){
  if(!!doorOpen!==dWas){
    dWas=!!doorOpen; const k=dWas?OPEN:CLOSE; dT=0;
    // 動いている途中で操作した時は、今の位置から続ける
    while(dT<k[k.length-1][0] && (dWas?at(k,dT)<open:at(k,dT)>open)) dT+=.02;
  } else dT+=dt;
  return at(dWas?OPEN:CLOSE,dT);
}
window.updateScene=dt=>{
  dist+=speed*dt/3.6;clock+=dt;
  open=doorPos(dt);
  doors.forEach(({d,e})=>d.position.x=e*(.325+.63*open));
  city.offset.x=(dist*.015)%1;
  home.visible=doorOpen||open>.02||speed<.5;
  poles.forEach((p,i)=>{p.visible=!home.visible;p.position.x=6-((dist+i*3)%12)});
  adScreen.map=ADS[Math.floor(clock/6)%5];
  sign(doorOpen?'ドアが開いています':speed>.5?'走行中 '+Math.floor(speed)+' km/h':'停車中');
  if(!E.clientWidth)return;
  if(E.clientWidth!==w){w=E.clientWidth;R.setSize(w,w*.9,false)}
  // カーブ: 走行中にランダムで左右へ。速いほど大きく傾く
  next-=dt*(speed>5?1:0);
  if(next<=0){target=target?0:(Math.random()<.5?-1:1)*(.5+Math.random()*.5);next=target?4+Math.random()*6:5+Math.random()*12}
  curve+=((speed>5?target*Math.min(1,speed/60):0)-curve)*Math.min(1,dt*.8);
  // 揺れ: 細かい振動と、ときどき大きい突き上げ
  const v=Math.min(1,speed/70);
  if(Math.random()<dt*.6*v) jolt=(Math.random()<.5?-1:1)*(.4+Math.random()*.6);
  jolt*=Math.exp(-dt*5);
  acc+=((dt>0?(speed-lastV)/dt:0)-acc)*Math.min(1,dt*4);lastV=speed;
  straps.forEach(p=>{
    const side=curve*.32+jolt*.18+Math.sin(clock*p.k*.17)*.02*v, fwd=Math.max(-.3,Math.min(.3,-acc*.04));
    const h=Math.min(dt,.03);
    p.va+=((side-p.a)*p.k-p.va*1.6)*h;p.a+=p.va*h;
    p.vb+=((fwd-p.b)*p.k-p.vb*1.6)*h;p.b+=p.vb*h;
    p.g.rotation.x=p.a;p.g.rotation.z=p.b;
  });
  C.position.y=1.48+(Math.sin(clock*23)*.004+Math.sin(clock*9.1)*.005)*v+jolt*.018;
  C.position.z=Math.sin(clock*3.3)*.012*v+curve*.06;
  C.rotation.set(-.08,yaw,curve*.07+Math.sin(clock*2.4)*.006*v+jolt*.006);
  R.render(S,C);
};
})();
