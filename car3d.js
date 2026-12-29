// 車内の絵(#car)を3D表示に差し替える。index.htmlのメインscriptより後に読み込むこと
(()=>{
if(!window.THREE) return;               // 読み込めないときは元の絵のまま
let R;
try{ R=new THREE.WebGLRenderer({antialias:true}); }catch(e){ return; }
R.setPixelRatio(Math.min(devicePixelRatio,1.5));
const E=R.domElement;
E.style.cssText='width:100%;aspect-ratio:10/9;display:block;border-radius:10px;touch-action:pan-y;cursor:grab';
E.setAttribute('aria-label','車内のドアと車窓(横にドラッグで見回し、ダブルタップで正面)');
$('car').replaceWith(E);

const S=new THREE.Scene(); S.background=new THREE.Color('#a9d4f5');
const C=new THREE.PerspectiveCamera(60,10/9,.05,50); C.rotation.order='YXZ';
C.position.set(0,1.4,1.15);
S.add(new THREE.HemisphereLight('#ffffff','#777068',.85));

const mats={};
const M=c=>mats[c]||(mats[c]=new THREE.MeshLambertMaterial({color:c}));
function add(geo,m,x,y,z,p=S){const o=new THREE.Mesh(geo,typeof m=='string'?M(m):m);o.position.set(x,y,z);p.add(o);return o}
const box=(w,h,d,m,x,y,z,p)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,p);
const rod=(x,y,z,len,c,alongX)=>{const o=add(new THREE.CylinderGeometry(.018,.018,len,10),c,x,y,z);if(alongX)o.rotation.z=Math.PI/2};
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));return new THREE.CanvasTexture(c)}
const flat=t=>new THREE.MeshBasicMaterial({map:t});

const stripe=canvasTex(256,128,g=>{g.fillStyle='#a92f3a';g.fillRect(0,0,256,128);g.strokeStyle='#5c1a25';g.lineWidth=16;for(let x=-128;x<384;x+=40){g.beginPath();g.moveTo(x,128);g.lineTo(x+128,0);g.stroke()}});
const dots=canvasTex(256,128,g=>{g.fillStyle='#c99a00';g.fillRect(0,0,256,128);g.fillStyle='#f4c400';for(let x=8;x<256;x+=16)for(let y=8;y<128;y+=16){g.beginPath();g.arc(x,y,6,0,7);g.fill()}});

// 床と天井
box(8,.1,2.9,'#998b87',0,-.05,0);
box(8,.1,2.9,'#e8e7e2',0,2.45,0);

// 側面(-1が正面、1が背面)
const doors=[];
[-1,1].forEach(s=>{
  const z=s*1.42;
  [-1,1].forEach(e=>{
    box(3.3,.95,.1,'#d8d7d1',e*2.35,.475,z);
    box(3.3,.6,.1,'#d8d7d1',e*2.35,2.1,z);
    [[.82,.24],[2.45,.3],[3.82,.36]].forEach(([x,w])=>box(w,.85,.1,'#d8d7d1',e*x,1.38,z));
    const seat=e<0?new THREE.MeshLambertMaterial({map:stripe}):M('#1f6f72');
    box(2.5,.14,.52,e<0?'#333333':'#1d3440',e*2.25,.42,s*1.1);
    box(2.5,.48,.1,seat,e*2.25,.76,s*1.3);
    box(2.5,.34,.4,'#333333',e*2.25,.17,s*1.18);
    box(.07,.95,.56,'#f4f3ee',e*.95,.72,s*1.09);
    rod(e*.93,1.55,s*.82,.72,e<0&&s<0?'#f2b400':'#c9cdd1');
    rod(e*.71,1.15,s*1.33,.9,'#c9cdd1');
  });
  box(1.4,.55,.1,'#d8d7d1',0,2.125,z);
  [-1,1].forEach(e=>{
    box(.08,1.86,.14,'#bbbbbb',e*.69,.93,z);
    const d=new THREE.Group(); d.position.set(e*.325,0,s*1.45); S.add(d);
    box(.64,.9,.05,'#e4e4df',0,.45,0,d);
    box(.64,.2,.05,'#e4e4df',0,1.75,0,d);
    [-.26,.26].forEach(x=>box(.12,.75,.05,'#e4e4df',x,1.275,0,d));
    box(.025,1.84,.056,'#f2c200',-e*.305,.93,0,d);
    if(s<0) doors.push({d,e});
  });
  const mat=add(new THREE.PlaneGeometry(1.45,.42),new THREE.MeshLambertMaterial({map:dots}),0,.002,s*1.15);
  mat.rotation.x=-Math.PI/2;
});
box(.1,2.45,2.9,'#cfcdc7',-4,1.22,0); box(.1,2.45,2.9,'#cfcdc7',4,1.22,0);

// 吊り革
[-.78,.78].forEach(z=>{
  rod(0,2.05,z,8,'#aaaaaa',true);
  for(let x=-3.6;x<=3.6;x+=.45){
    const c=x<-2&&z<0?'#f29b00':'#222222';
    box(.035,.22,.012,c,x,1.94,z);
    add(new THREE.TorusGeometry(.085,.016,8,3),c,x,1.77,z).rotation.z=Math.PI/2;
  }
});

// 案内表示
const lcd=document.createElement('canvas'); lcd.width=512; lcd.height=128;
const lcdT=new THREE.CanvasTexture(lcd);
add(new THREE.PlaneGeometry(.88,.22),flat(lcdT),0,2.1,-1.36);
let shown='';
function sign(text){
  if(text===shown) return; shown=text;
  const g=lcd.getContext('2d'); g.fillStyle='#112233'; g.fillRect(0,0,512,128);
  g.fillStyle='#fff'; g.font='44px sans-serif'; g.textAlign='center'; g.textBaseline='middle';
  g.fillText(text,256,64,490); lcdT.needsUpdate=true;
}

// 車窓: 流れる街並みと電柱
const city=canvasTex(512,256,g=>{
  g.fillStyle='#a9d4f5';g.fillRect(0,0,512,256);g.fillStyle='#8493a6';
  [60,95,50,110,70,85,45,100].forEach((h,i)=>g.fillRect(i*64,150-h,54,h));
  g.fillStyle='#7d9b64';g.fillRect(0,150,512,106);
});
city.wrapS=THREE.RepeatWrapping; city.repeat.x=2;
[-1,1].forEach(s=>{const p=add(new THREE.PlaneGeometry(24,7),flat(city),0,1.2,s*6); if(s<0)return; p.rotation.y=Math.PI});
const poles=[0,1,2,3].map(()=>box(.12,4,.12,'#555555',0,1.5,-3.2));
const home=new THREE.Group(); S.add(home);
box(14,.1,3,'#999999',0,-.12,-3.1,home);
box(14,.02,.18,'#f2c200',0,-.06,-2.4,home);
box(14,1.3,.1,'#8f9499',0,.55,-4.6,home);
[-2.1,.9,3.9].forEach(x=>box(.2,3,.2,'#6c7177',x,1.4,-3.8,home));

// 横ドラッグで見回す(縦スワイプはページのスクロール)
let yaw=0, px=null;
E.onpointerdown=e=>{px=e.clientX; E.setPointerCapture(e.pointerId)};
E.onpointermove=e=>{if(px===null)return; yaw+=(e.clientX-px)*.005; px=e.clientX};
E.onpointerup=E.onpointercancel=()=>px=null;
E.ondblclick=()=>yaw=0;

let w=0, dist=0, open=0;
// 元の updateScene を置き換える。speed と doorOpen は本体の値を使う
window.updateScene=dt=>{
  dist+=speed*dt/3.6;
  open+=((doorOpen?1:0)-open)*Math.min(1,dt*3);
  doors.forEach(({d,e})=>d.position.x=e*(.325+.63*open));
  city.offset.x=(dist*.03)%1;
  poles.forEach((p,i)=>p.position.x=6-((dist+i*3)%12));
  home.visible=doorOpen||open>.02||speed<.5;
  poles.forEach(p=>p.visible=!home.visible);
  sign(doorOpen?'ドアが開いています':speed>.5?'走行中 '+Math.floor(speed)+' km/h':'停車中');
  if(!E.clientWidth) return;            // 非表示中は描画しない
  if(E.clientWidth!==w){ w=E.clientWidth; R.setSize(w,w*.9,false); }
  C.rotation.set(-.08,yaw,0);
  R.render(S,C);
};
})();
