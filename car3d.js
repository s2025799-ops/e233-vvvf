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
const C=new THREE.PerspectiveCamera(62,10/9,.05,60); C.rotation.order='YXZ'; C.position.set(18.9-10.95,1.48,0);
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
// ----- クハE233-1000の図面寸法(m)。位置pは車両前面からの距離 -----
const X=p=>p-10.95;                       // 客室(2.42〜19.475)の中央を原点に
const DOORS=[3.09,6.7,11.64,16.58];       // 扉の開口1.3
const WINS=[[[5.195,5.895]],[[8.805,9.505],[9.575,10.835]],[[13.745,14.445],[14.515,15.775]],[[18.64,19.42]]];
const BENCH=[[4.625,4],[8.21,7],[13.15,7]]; // [開始位置,人数] 1人0.46
const H=2.27, WIN0=.8, WIN1=1.74;
// 拡幅車体: 腰(高さ1.05m)から下を、床に向かって緩やかに内側へ絞る
const WAIST=1.05, TUCK=.15;
const inset=y=>y<WAIST?TUCK*Math.pow((WAIST-Math.max(y,0))/WAIST,2):0;
function bend(w,h,d,m,x,y,z,p){
  const geo=new THREE.BoxGeometry(w,h,d,1,16,1), a=geo.attributes.position, side=Math.sign(z||(p&&p.position.z));
  for(let i=0;i<a.count;i++) a.setZ(i,a.getZ(i)-side*inset(a.getY(i)+y));
  geo.computeVertexNormals();
  return add(geo,m,x,y,z,p);
}
const span=(a,b,y0,y1,z,m,d=.05)=>bend(b-a,y1-y0,d,m,X((a+b)/2),(y0+y1)/2,z);
const L=17.055;
box(L,.1,2.8,new THREE.MeshLambertMaterial({map:floorT}),0,-.05,0);
box(L,.06,2.8,'#f1efe8',0,H+.03,0);
box(L,.02,.5,'#c9cbc8',0,H-.005,0);
[-.6,.6].forEach(z=>box(L,.02,.12,new THREE.MeshBasicMaterial({color:'#fffdf4'}),0,H-.012,z));
const doors=[], lcds=[];
function plane(w,h,m,p,y,z,s){const o=add(new THREE.PlaneGeometry(w,h),m,X(p),y,z);if(s>0)o.rotation.y=Math.PI;return o}
function bench(s,p,n,red){
  const len=n*.46;
  for(let i=0;i<n;i++){
    const x=X(p+.23+i*.46), c=red?'#8e2732':i%2?'#1f2990':'#2530a4';
    panel(.445,.12,.52,.04,red?'#2b2a30':c,x,.43,s*1.09);
    panel(.445,.48,.09,.1,c,x,.76,s*1.31).rotation.x=s*.1;
  }
  span(p,p+len,.06,.36,s*1.2,'#35363a',.34);
  const pole=red?'#f2b400':'#cfd3d7';
  [p-.035,p+len+.035].forEach(q=>{
    panel(.48,.86,.06,.14,'#f3f1e8',X(q),.75,s*1.07).rotation.y=Math.PI/2;
    limb([X(q),1.15,s*.83],[X(q),H,s*.86],.018,pole);
  });
  if(n===7)[2,5].forEach(i=>limb([X(p+i*.46),.48,s*.84],[X(p+i*.46),H,s*.86],.018,pole));
  [.98,1.12,1.26].forEach(z=>limb([X(p),1.78,s*z],[X(p+len),1.78,s*z],.011,'#b9bec3'));
  for(let i=0;i<=n;i+=2) limb([X(p+i*.46),1.78,s*.98],[X(p+i*.46),1.86,s*1.37],.011,'#b9bec3');
}
[-1,1].forEach(s=>{
  const z=s*1.4, wall='#e6e5df';
  let from=2.42;
  [...DOORS,19.475].forEach((d,i)=>{
    const wins=i?WINS[i-1]:[];
    span(from,d,0,WIN0,z,wall); span(from,d,WIN1,H,z,wall);
    let a=from;
    wins.forEach(([u,v])=>{
      span(a,u,WIN0,WIN1,z,wall); a=v;
      [WIN0,WIN1].forEach(y=>span(u,v,y-.02,y+.02,s*1.37,'#8d9196'));
      [u,v].forEach(q=>span(q-.02,q+.02,WIN0,WIN1,s*1.37,'#8d9196'));
    });
    span(a,d,WIN0,WIN1,z,wall);
    from=d+1.3;
  });
  DOORS.forEach(p=>{
    const c=p+.65;
    span(p,p+1.3,1.85,H,z,wall);
    [-1,1].forEach(e=>{
      const g=new THREE.Group();g.position.set(X(c)+e*.325,0,s*1.45);S.add(g);
      const leaf=(w,h,x,y,m='#e9e9e5',t=.045)=>bend(w,h,t,m,x,y,0,g);
      leaf(.648,.86,0,.43);leaf(.648,.21,0,1.745);
      [-.259,.259].forEach(x=>leaf(.13,.78,x,1.25));
      [.87,1.63].forEach(y=>leaf(.41,.035,0,y,'#25272a',.055));
      [-.2,.2].forEach(x=>leaf(.03,.78,x,1.25,'#25272a',.055));
      leaf(.025,1.84,-e*.312,.925,'#f2c200',.052);
      if(s<0)doors.push({d:g,e,cx:X(c)});
    });
    box(1.16,.3,.03,'#1b1d20',X(c),2.05,s*1.36);
    lcds.push([plane(.52,.25,null,c-.29,2.05,s*1.34,s),plane(.52,.25,null,c+.29,2.05,s*1.34,s)]);
    const t=add(new THREE.PlaneGeometry(1.3,.4),M('#e8bd00'),X(c),.003,s*1.06);t.rotation.x=-Math.PI/2;
  });
  DOORS.forEach(p=>[p-.1,p+1.4].forEach(q=>{
    const bar=(pts,c)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([y,z])=>new THREE.Vector3(X(q),y,s*z))),24,.02,8),c,0,0,0);
    bar([[.18,1.22],[.4,1.05],[.65,.98]],'#cfd3d7');
    bar([[.65,.98],[1.1,.93],[1.6,.98],[1.95,1.12],[2.1,1.33]],'#f2b400');
  }));
  BENCH.forEach(([p,n])=>bench(s,p,n,false));
  [[5.545,0],[9.1,1],[10.5,2],[14,3],[15.5,4]].forEach(([p,i])=>plane(.68,.31,flat(ADS[(i+(s>0?2:0))%5]),p,2.0,s*1.37,s));
  box(.06,.4,.24,'#b9bec3',X(2.47),.27,s*1.08);   // 立席ヒーター
});
bench(1,18.07,3,true);                                  // 優先席(左側後位)
[.75,1.0].forEach(y=>limb([X(18.0),y,-1.3],[X(19.3),y,-1.3],.02,'#f2b400'));  // 車いすスペース(右側後位)
add(new THREE.CylinderGeometry(.07,.07,.4,12),'#c62828',X(19.34),.25,-1.22);   // 消火器
[1,-1].forEach(s=>{const t=add(new THREE.PlaneGeometry(1.5,.55),M(s>0?'#a5444a':'#b9776f'),X(18.7),.002,s*.95);t.rotation.x=-Math.PI/2});
// 乗務員室の仕切り(前位)と後位の貫通扉(幅0.9・高さ1.85)
const sky=new THREE.MeshBasicMaterial({color:'#7fa6c4'}), fx=X(2.4);
[[0,.95,0,2.8],[1.85,H,0,2.8],[.95,1.85,-1.33,.14],[.95,1.85,1.33,.14],[.95,1.85,-.4,.14],[.95,1.85,.4,.14]]
  .forEach(([a,b,z,w])=>box(.06,b-a,w,'#dcdbd5',fx,(a+b)/2,z));
box(.02,.9,2.75,sky,fx-.5,1.4,0); box(.4,.25,2.75,'#23262b',fx-.3,.95,0);
box(.02,1.85,.62,'#c3c6c6',fx+.035,.925,0); box(.02,.75,.42,'#33424c',fx+.05,1.38,0);
const rx=X(19.5);
box(.06,H,2.8,'#e8e4d6',rx,H/2,0);
box(.02,1.85,.9,'#b9bcbc',rx-.04,.925,0); box(.02,1.25,.52,'#5b6a73',rx-.06,1.15,0);
// 吊り革
const straps=[];
const tri=new THREE.TorusGeometry(.085,.015,8,3);
[-.7,.7].forEach(z=>{
  limb([X(4.4),1.98,z],[X(19.3),1.98,z],.016,'#cfd3d7');
  for(let p=4.6;p<19.2;p+=.4){
    if(DOORS.some(d=>p>d-.1&&p<d+1.4)&&z<0&&p>16) continue;
    const c=z>0&&p>17.9?'#f29b00':'#1d1e20';
    const g=new THREE.Group();g.position.set(X(p),1.98,z);S.add(g);
    box(.012,.17,.032,c,0,-.085,0,g);
    add(tri,c,0,-.25,0,g).rotation.set(0,Math.PI/2,Math.PI/2);
    straps.push({g,a:0,va:0,b:0,vb:0,k:38+Math.random()*8});
  }
});
// 中吊り広告
[5.5,9,10.6,14,15.6].forEach((p,i)=>{
  [-.01,.01].forEach((d,k)=>add(new THREE.PlaneGeometry(.8,.36),flat(ADS[(i+k*2)%5]),X(p)+d,2.02,0).rotation.y=(k?1:-1)*Math.PI/2);
  [-.34,.34].forEach(z=>limb([X(p),2.19,z],[X(p),H,z],.006,'#999'));
});

// ----- ドア上の2画面 -----
const lcd=document.createElement('canvas');lcd.width=512;lcd.height=256;
const lcdT=new THREE.CanvasTexture(lcd);
const adScreen=flat(ADS[2]);
lcds.forEach(([a,b])=>{a.material=adScreen;b.material=flat(lcdT)});
let shown='',clock=0;
function sign(text){
  if(text===shown)return;shown=text;
  const g=lcd.getContext('2d');g.fillStyle='#f4f6f4';g.fillRect(0,0,512,256);
  g.fillStyle='#f15a22';g.fillRect(0,0,512,66);g.fillStyle='#fff';g.textAlign='center';g.font='bold 38px sans-serif';g.fillText('各駅停車',256,47);
  g.fillStyle='#111';g.font='bold 46px sans-serif';g.fillText(text,256,150,490);
  g.fillStyle='#f15a22';g.fillRect(30,205,452,12);for(let x=40;x<500;x+=72){g.fillStyle='#fff';g.beginPath();g.arc(x,211,13,0,7);g.fill()}
  lcdT.needsUpdate=true;
}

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
[[5.1,-1,'#35476b',true],[8.9,-1,'#b48a5a',false],[14.6,-1,'#8d3f52',false],[9.8,1,'#5d6f55',true],[15.2,1,'#c9c2b4',true],[18.53,1,'#6a6f7a',false]]
  .forEach(([p,side,top,phone])=>person(X(p),side*1.1,side>0?Math.PI:0,true,top,'#2f3a4f','#241a14',phone));

// ----- 車窓 -----
const city=canvas(1024,256,g=>{
  g.fillStyle='#a9d4f5';g.fillRect(0,0,1024,256);
  for(let x=0;x<1024;x+=54){const h=40+Math.random()*80;g.fillStyle=['#8493a6','#c4bcae','#9b8f8a','#d5d8da'][x/54%4];g.fillRect(x,165-h,48,h);g.fillStyle='#4b5a70';for(let a=x+6;a<x+42;a+=12)for(let b=172-h;b<155;b+=14)g.fillRect(a,b,6,7)}
  g.fillStyle='#7d9b64';g.fillRect(0,165,1024,91);
});
city.wrapS=THREE.RepeatWrapping;
[-1,1].forEach(s=>{const p=add(new THREE.PlaneGeometry(44,7),flat(city),0,1.2,s*6);if(s>0)p.rotation.y=Math.PI});
const poles=[0,1,2,3].map(()=>box(.12,4,.12,'#555',0,1.5,-3.2));
const home=new THREE.Group();S.add(home);
box(24,.1,3,'#999',0,-.12,-3.1,home);box(24,.02,.18,'#f2c200',0,-.06,-2.4,home);box(24,1.3,.1,'#8f9499',0,.55,-4.6,home);
[-8,-4,0,4,8].forEach(x=>box(.2,3,.2,'#6c7177',x,1.4,-3.8,home));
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
const SPOTS=[18.9,15,10.3,5.4];   // 視点の位置(前面からの距離)
let spot=0;
const nav=document.createElement('div');nav.style.cssText='display:flex;gap:8px;margin:6px 0';
[['前の方へ',1],['後ろの方へ',-1]].forEach(([t,d])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText='flex:1;padding:8px';
  b.onclick=()=>spot=Math.max(0,Math.min(SPOTS.length-1,spot+d));nav.append(b)});
E.after(nav);
window.updateScene=dt=>{
  C.position.x+=(SPOTS[spot]-10.95-C.position.x)*Math.min(1,dt*3);
  dist+=speed*dt/3.6;clock+=dt;
  open=doorPos(dt);
  doors.forEach(({d,e,cx})=>d.position.x=cx+e*(.325+.63*open));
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
