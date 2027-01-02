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
const doors=[], lcds=[], seats=[];
function plane(w,h,m,p,y,z,s){const o=add(new THREE.PlaneGeometry(w,h),m,X(p),y,z);if(s>0)o.rotation.y=Math.PI;return o}
function bench(s,p,n,red){
  const len=n*.46;
  for(let i=0;i<n;i++){
    const x=X(p+.23+i*.46), c=red?'#8e2732':i%2?'#1f2990':'#2530a4';
    const cushion=panel(.445,.12,.52,.04,red?'#2b2a30':c,x,.43,s*1.09);
    seats.push(Object.assign(cushion,{userData:{p:p+.23+i*.46,s}}));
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

// ----- 車窓: 都会・田舎・山の中 -----
C.far=220; C.updateProjectionMatrix();
const P=96, G=-1.13;                       // 景色の繰り返し長さ、地面の高さ
let seed=1; const rnd=(a=1,b=0)=>b+(seed=seed*16807%2147483647)/2147483647*a;
const pick=a=>a[Math.floor(rnd(a.length))%a.length];
const tex=(w,h,f,rx=1,ry=1)=>{const t=canvas(w,h,f);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t};
const noise=(g,w,h,cols,n,s=3)=>{for(let i=0;i<n;i++){g.fillStyle=pick(cols);g.fillRect(rnd(w),rnd(h),rnd(s,1),rnd(s,1))}};
const ground=(base,cols,rx,ry,draw)=>tex(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);noise(g,w,h,cols,3500);draw&&draw(g,w,h)},rx,ry);
const lam=o=>new THREE.MeshLambertMaterial(o);
const put=(geo,m,x,y,z,p)=>{const o=add(geo,m,x,y,z,p);o.userData.bg=true;return o};
const cube=new THREE.BoxGeometry(1,1,1);
const blk=(w,h,d,m,x,y,z,p)=>{const o=put(cube,m,x,y,z,p);o.scale.set(w,h,d);return o};
// 外壁: 窓の映り込み、階の目地、汚れ
const facades=[['#b9b4aa','#31475c'],['#8f9aa6','#203a55'],['#d8d3c8','#4a5866'],['#8a5a48','#2a3440'],['#5f7890','#a9c6dc']].map(([wall,win])=>
  lam({map:tex(128,256,(g,w,h)=>{g.fillStyle=wall;g.fillRect(0,0,w,h);
    for(let y=8;y<h-8;y+=22){for(let x=6;x<w-12;x+=20){const a=g.createLinearGradient(x,y,x+14,y+14);a.addColorStop(0,win);a.addColorStop(1,rnd()<.15?'#ffe2a0':'#8fb0c8');g.fillStyle=a;g.fillRect(x,y,14,14)}g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,y+17,w,2)}
    noise(g,w,h,['rgba(0,0,0,.08)','rgba(255,255,255,.08)'],700)})}));
const siding=['#e8e2d2','#c9c3b6','#a78b74','#dfe3e4'].map(c=>lam({map:tex(128,64,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);g.fillStyle='#33475a';[14,54,94].forEach(x=>g.fillRect(x,20,20,22));noise(g,w,h,['rgba(0,0,0,.1)'],200)})}));
const roofs=['#3d4650','#5a3b34','#2f4a5e','#555'].map(c=>lam({map:tex(64,64,g=>{g.fillStyle=c;g.fillRect(0,0,64,64);g.fillStyle='rgba(0,0,0,.3)';for(let y=0;y<64;y+=8)g.fillRect(0,y,64,2)},3,2)}));
const leaf=tex(128,128,(g,w,h)=>{g.fillStyle='#2f4a2a';g.fillRect(0,0,w,h);noise(g,w,h,['#3f6134','#587a3c','#213720','#6d8c46'],2600,5)});
const foliage=lam({map:leaf}), cedar=lam({map:leaf,color:'#9db8a0'}), trunk=lam({color:'#5a4434'});
const crown=new THREE.IcosahedronGeometry(1,1), cone=new THREE.ConeGeometry(1,1,9);
{const a=crown.attributes.position;for(let i=0;i<a.count;i++){const k=1+Math.sin(a.getX(i)*9+a.getY(i)*7+a.getZ(i)*5)*.18;a.setXYZ(i,a.getX(i)*k,a.getY(i)*k,a.getZ(i)*k)}}
function forest(p,geo,m,n,place){
  const t=new THREE.InstancedMesh(geo,m,n), o=new THREE.Object3D(); t.userData.bg=true; p.add(t);
  for(let i=0;i<n;i++){const[x,y,z,w,h]=place();o.position.set(x,y+h/2,z);o.scale.set(w,geo===cone?h:h/2,w);o.rotation.y=rnd(6);o.updateMatrix();t.setMatrixAt(i,o.matrix)}
}
function house(p,x,z){
  const w=rnd(2.5,3.5),h=rnd(1,2.4),d=rnd(1.5,3);
  blk(w,h,d,pick(siding),x,G+h/2,z,p);
  const r=put(new THREE.CylinderGeometry(1,1,1,3),pick(roofs),x,G+h+.35,z,p);r.rotation.z=Math.PI/2;r.rotation.x=-Math.PI/2;r.scale.set(.75,w+.3,d*.62);
}
const flatG=(w,d,m,x,y,z,p)=>{const o=put(new THREE.PlaneGeometry(w,d),m,x,y,z,p);o.rotation.x=-Math.PI/2;return o};
const ballast=lam({map:ground('#77716a',['#5c564f','#948d83','#4a4540','#a39b90'],60,3)});
const road=lam({color:'#4a4d52'}), white=new THREE.MeshBasicMaterial({color:'#d8dadd'});
const soil={
  city:lam({map:ground('#8b8a86',['#777','#9a9892','#666'],10,6)}),
  country:lam({map:ground('#7d9a4e',['#6c8a3e','#94ad5c','#b9a862'],8,6,(g,w,h)=>{for(let x=0;x<w;x+=11){g.fillStyle='rgba(60,90,30,.35)';g.fillRect(x,0,4,h)}})}),
  mountain:lam({map:ground('#4d5e38',['#3c4c2c','#66764a','#6b5b43'],10,6)})};
const water=new THREE.MeshPhongMaterial({color:'#5f8598',shininess:90,specular:'#ffffff'});
function wires(p,s){ // 架線柱と電線
  for(let x=0;x<P;x+=24){blk(.18,6,.18,M('#7b7e80'),x-P/2,G+3,s*3.4,p);blk(.08,.1,1.6,M('#7b7e80'),x-P/2,G+5,s*2.7,p)}
  [3.9,4.6,5].forEach(y=>blk(P,.015,.015,M('#222'),0,G+y,s*3.4,p));
}
const builders={
  city(p,s){
    flatG(P,3,road,0,G+.02,s*8.5,p); for(let x=0;x<P;x+=6) flatG(2,.1,white,x-P/2,G+.04,s*8.5,p);
    for(let x=0;x<P;x+=4) blk(.05,.9,.05,M('#9aa'),x-P/2,G+.45,s*5.5,p);
    for(const[z,lo,hi,step]of[[13,3,8,5],[22,6,16,7],[36,10,30,8]])
      for(let x=0;x<P-2;x+=step){const h=rnd(hi-lo,lo),w=rnd(2,step-2.5),m=pick(facades);
        blk(w,h,rnd(3,3),m,x-P/2+step/2,G+h/2,s*(z+rnd(2)),p);blk(w*.4,.6,1,M('#777b80'),x-P/2+step/2,G+h+.3,s*z,p)}
  },
  country(p,s){
    for(let x=4;x<P;x+=16){flatG(13,11,water,x-P/2,G+.02,s*13,p);
      forest(p,cone,foliage,140,()=>[x-P/2+rnd(12,-6),G,s*(8+rnd(10)),.08,.3])}
    for(let i=0;i<9;i++) house(p,rnd(P,-P/2),s*(22+rnd(14)));
    forest(p,crown,foliage,50,()=>[rnd(P,-P/2),G,s*(28+rnd(20)),rnd(1,.8),rnd(2,2)]);
    for(let x=0;x<P;x+=16){blk(.14,6,.14,trunk,x-P/2,G+3,s*7,p);blk(16,.012,.012,M('#222'),x-P/2+8,G+5.6,s*7,p)}
  },
  mountain(p,s){
    const near=s<0;
    if(near){flatG(P,7,water,0,G+.03,-13,p);forest(p,crown,M('#8f8d86'),120,()=>[rnd(P,-P/2),G-.2,-(rnd()<.5?9.3:16.7)+rnd(1,-.5),rnd(.7,.2),rnd(.6,.2)])}
    for(let i=0;i<6;i++){ // 斜面の段
      const z=(near?18:5)+i*5, y=G+i*(near?1.5:2.2);
      blk(P,y-G+.2,5.2,soil.mountain,0,(y+G)/2-.1,s*(z+2.5),p);
      forest(p,cone,cedar,80,()=>[rnd(P,-P/2),y,s*(z+rnd(5)),rnd(.7,.6),rnd(2.5,1.8)]);
      forest(p,crown,foliage,30,()=>[rnd(P,-P/2),y,s*(z+rnd(5)),rnd(.8,.7),rnd(1.5,1.2)]);
    }
  }
};
// 遠景(ゆっくり流れる)
const distant=kind=>tex(2048,512,(g,w,h)=>{
  const ridge=(base,amp,c,f)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8){const a=x/w*Math.PI*2;g.lineTo(x,base-amp*(.6*Math.sin(a*f)+.3*Math.sin(a*f*2+1)+.1*Math.sin(a*f*7)))}g.lineTo(w,h);g.fill()};
  if(kind==='city'){for(let i=0;i<260;i++){const bw=rnd(40,14),bh=rnd(150,30),x=rnd(w);g.fillStyle=pick(['#8d9fb3','#9dadbd','#7f90a6','#b4bec8']);g.fillRect(x,360-bh,bw,bh+152);g.fillStyle='rgba(255,255,255,.35)';for(let y=366-bh;y<350;y+=9)g.fillRect(x+3,y,bw-6,2)}}
  else{const m=kind==='mountain';ridge(m?180:290,m?110:45,'#8fa6bd',3);ridge(m?260:330,m?90:30,'#628072',5);ridge(m?350:370,m?60:16,'#42623f',8);noise(g,w,h,['rgba(20,40,20,.12)'],1)}
});
const views={};
Object.keys(builders).forEach(kind=>{
  seed=7+kind.length; const root=new THREE.Group(); S.add(root);
  const far=distant(kind), tiles=[];
  [-1,1].forEach(s=>{const o=put(new THREE.PlaneGeometry(260,52),new THREE.MeshBasicMaterial({map:far,transparent:true,fog:false}),0,G+13,s*72,root);if(s>0)o.rotation.y=Math.PI});
  const start=seed;
  [-1,0,1].forEach(n=>{seed=start;const t=new THREE.Group();root.add(t);tiles.push([t,n]);
    [-1,1].forEach(s=>{flatG(P,2.6,ballast,0,G,s*1.3,t);flatG(P,70,soil[kind],0,G-.02,s*37.6,t);wires(t,s);builders[kind](t,s)});
    [-.53,.53,-4.33,-3.27].forEach(z=>blk(P,.14,.07,M('#6e625a'),0,G+.08,z,t));
  });
  views[kind]={root,far,tiles};
});
const dome=put(new THREE.SphereGeometry(180,32,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,map:tex(1024,512,(g,w,h)=>{
  const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'#4f86c6');a.addColorStop(.5,'#cfe3f2');g.fillStyle=a;g.fillRect(0,0,w,h);
  for(let i=0;i<350;i++){g.fillStyle='rgba(255,255,255,.09)';g.beginPath();g.ellipse((i%14)*75+rnd(90),110+(i%4)*28+rnd(26),rnd(40,10),rnd(12,4),0,0,7);g.fill()}})}),0,0,0);
S.fog=new THREE.Fog('#c3d6e6',30,130);
let view='city';
function showView(k){view=k;Object.entries(views).forEach(([n,v])=>v.root.visible=n===k)}
showView(view);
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
  b.onclick=()=>spot=(sit(null),Math.max(0,Math.min(SPOTS.length-1,spot+d)));nav.append(b)});
E.after(nav);
// ----- 光と影 -----
R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFSoftShadowMap;
R.toneMapping=THREE.ACESFilmicToneMapping; R.toneMappingExposure=1.15;
S.children.filter(o=>o.isHemisphereLight).forEach(o=>o.intensity=.5);
sun.color.set('#ffe2b8'); sun.intensity=.85; sun.castShadow=true;
sun.position.set(2,4,-5.5); S.add(sun.target);
sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0008; sun.shadow.radius=3;
Object.assign(sun.shadow.camera,{left:-11,right:11,top:6,bottom:-6,near:.5,far:16});
sun.shadow.camera.updateProjectionMatrix();
[5,9,13,17].forEach(p=>{const l=new THREE.PointLight('#f4f8ff',.26,5.5,1.6);l.position.set(X(p),2.12,0);S.add(l)}); // 蛍光灯
const phong=new Map();
S.traverse(o=>{
  const m=o.material;
  if(!o.isMesh || o.userData.bg || !m.isMeshLambertMaterial) return;
  if(!phong.has(m)) phong.set(m,new THREE.MeshPhongMaterial({color:m.color,map:m.map,shininess:28,specular:0x2a2a2a}));
  o.material=phong.get(m); o.castShadow=o.receiveShadow=true;
});
// 壁ぎわの床の陰り
const shade=canvas(8,64,g=>{const a=g.createLinearGradient(0,0,0,64);a.addColorStop(0,'rgba(0,0,0,.45)');a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(0,0,8,64)});
[-1,1].forEach(k=>{const o=add(new THREE.PlaneGeometry(17,.45),new THREE.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,.008,k*1.03);o.rotation.set(-Math.PI/2,0,k>0?Math.PI:0)});

// ----- 着席 -----
const TAKEN=[[5.1,-1],[8.9,-1],[14.6,-1],[9.8,1],[15.2,1],[18.53,1]];
const free=seats.filter(o=>!TAKEN.some(([p,k])=>k===o.userData.s && Math.abs(p-o.userData.p)<.3));
let seat=null, eyeY=1.48, eyeZ=0;
const sitBtn=document.createElement('button'); sitBtn.type='button'; sitBtn.textContent='座る'; sitBtn.style.cssText='flex:1;padding:8px';
function sit(o){
  seat=o?o.userData:null; sitBtn.textContent=seat?'立つ':'座る';
  yaw=seat?(seat.s>0?0:Math.PI):HOME;
}
sitBtn.onclick=()=>{
  if(seat) return sit(null);
  const here=SPOTS[spot]-1.5;
  sit(free.reduce((a,b)=>Math.abs(b.userData.p-here)<Math.abs(a.userData.p-here)?b:a));
};
nav.append(sitBtn);
const viewRow=document.createElement('div');viewRow.style.cssText=nav.style.cssText;
[['都会','city'],['田舎','country'],['山の中','mountain']].forEach(([t,k])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText='flex:1;padding:8px';b.onclick=()=>showView(k);viewRow.append(b)});
nav.after(viewRow);
// 座席を直接タップしても座れる
let downX=0,downY=0;
E.addEventListener('pointerdown',e=>{downX=e.clientX;downY=e.clientY});
E.addEventListener('pointerup',e=>{
  if(Math.hypot(e.clientX-downX,e.clientY-downY)>8) return;
  const r=E.getBoundingClientRect(), ray=new THREE.Raycaster();
  ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},C);
  const hit=ray.intersectObjects(S.children,true)[0];
  if(hit && free.includes(hit.object)) sit(hit.object);
});

window.updateScene=dt=>{
  const k=Math.min(1,dt*4);
  eyeY+=((seat?1.12:1.48)-eyeY)*k; eyeZ+=((seat?seat.s*1.0:0)-eyeZ)*k;
  // 走ると日差しの向きが変わり、建物の影で時々かげる
  sun.position.x=2+Math.sin(dist*.02)*2.5+curve*2;
  sun.intensity=.85*(speed>3?.75+.25*Math.sign(Math.sin(dist*.21)+.6):1);
  C.position.x+=((seat?seat.p:SPOTS[spot])-10.95-C.position.x)*Math.min(1,dt*3);
  dist+=speed*dt/3.6;clock+=dt;
  open=doorPos(dt);
  doors.forEach(({d,e,cx})=>d.position.x=cx+e*(.325+.63*open));
  Object.values(views).forEach(w=>{w.far.offset.x=-(dist*.00025)%1});
  views[view].tiles.forEach(([t,k])=>t.position.x=(dist%P)+k*P);   // 進行方向は-x
  home.visible=doorOpen||open>.02||speed<.5;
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
  C.position.y=eyeY+(Math.sin(clock*23)*.004+Math.sin(clock*9.1)*.005)*v+jolt*.018;
  C.position.z=eyeZ+Math.sin(clock*3.3)*.012*v+curve*.06;
  C.rotation.set(-.08,yaw,curve*.07+Math.sin(clock*2.4)*.006*v+jolt*.006);
  R.render(S,C);
};
})();
