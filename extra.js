// 発車ベル後の放送と、VVVF音の立体化。index.htmlのメインscriptより後に読み込むこと
(()=>{
// ----- 停車中にベルが鳴り終わったら「ドアが閉まります」 -----
function closing(){
  if(speed>0.5) return;
  announce(ANNOUNCE[2][0], ANNOUNCE[2][1], $('annList').children[2]);
}
const baseOn=bellOn;
window.bellOn=function(){
  baseOn();
  const src=bellSrc, file=BELLS[+$('bellType').value][1];
  if(!src || !file) return;           // 内蔵ベルはOFFを押すまで鳴り続ける
  src.loop=false;                     // メロディは1回だけ
  src.onended=()=>{
    if(bellSrc!==src) return;         // OFFや切替で止めた場合
    bellSrc=null; $('bellOn').classList.remove('pressed'); $('bellMsg').textContent='OFF';
    closing();
  };
};
$('bellOn').onclick=()=>window.bellOn();
$('bellOff').onclick=()=>{
  const ringing=!!bellSrc;
  bellOff(); $('bellMsg').textContent='OFF';
  if(ringing) closing();
};

// ----- VVVF音: 低音の補強、床下からの定位、車体の響き -----
const row=document.createElement('label');
row.innerHTML='<span>重厚感</span><input type="range" min="0" max="1" step="0.05" value="0.7">';
$('mix').closest('label').after(row);
const slider=row.querySelector('input');

function build(){
  const gain=v=>{const g=ctx.createGain(); g.gain.value=v; return g};
  const filter=(type,f,db=0)=>{const n=ctx.createBiquadFilter(); n.type=type; n.frequency.value=f; n.gain.value=db; return n};
  const chain=(...n)=>n.reduce((a,b)=>(a.connect(b),b));
  const bus=gain(1), out=ctx.createDynamicsCompressor();
  out.threshold.value=-14; out.ratio.value=4; out.attack.value=.008; out.release.value=.2;
  synth.disconnect(); real.disconnect(); window.motorGate=ctx.createGain(); motorGate.connect(bus); synth.connect(motorGate); real.connect(motorGate);
  out.connect(master);

  // 正面の音(低音を持ち上げる)
  const shelf=filter('lowshelf',180);
  chain(bus,shelf,gain(.75),out);
  // 低い成分を軽く歪ませて、小さいスピーカーでも聞こえる倍音を足す
  const shaper=ctx.createWaveShaper(), curve=new Float32Array(1024);
  for(let i=0;i<1024;i++) curve[i]=Math.tanh((i/511.5-1)*3);
  shaper.curve=curve;
  const sub=gain(0); chain(bus,filter('lowpass',240),shaper,filter('lowpass',600),sub,out);
  // 前後の床下モーター(ヘッドホンで立体的に聞こえる)
  const space=gain(0); bus.connect(space);
  [[-2.5,-1.4,-2,.007],[2.5,-1.4,1.5,.015]].forEach(([x,y,z,t])=>{
    const d=ctx.createDelay(); d.delayTime.value=t;
    const p=new PannerNode(ctx,{panningModel:'HRTF',positionX:x,positionY:y,positionZ:z,refDistance:3});
    chain(space,d,p,out);
  });
  // 車内の短い反響(左右で別々の残響を作る)
  const sr=ctx.sampleRate, ir=ctx.createBuffer(2,sr*.6,sr);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c); for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.exp(-i/(sr*.11))}
  const conv=ctx.createConvolver(); conv.buffer=ir;
  const wet=gain(0); chain(bus,filter('lowpass',1800),conv,wet,out);

  const apply=()=>{
    const v=+slider.value, t=ctx.currentTime;
    shelf.gain.setTargetAtTime(10*v,t,.05);
    sub.gain.setTargetAtTime(.3*v,t,.05);
    space.gain.setTargetAtTime(.55*v,t,.05);
    wet.gain.setTargetAtTime(.3*v,t,.05);
  };
  slider.oninput=apply; apply();
}
// ----- 車内環境音: 空調と補助電源のうなり(cabin.mp3があればそちらを使う) -----
const ambRow=document.createElement('label');
ambRow.innerHTML='<span>車内環境音</span><input type="range" min="0" max="1" step="0.05" value="0.5">';
row.after(ambRow);
const ambSlider=ambRow.querySelector('input');

async function ambience(){
  const level=ctx.createGain(); level.connect(master);
  const apply=()=>level.gain.setTargetAtTime(+ambSlider.value,ctx.currentTime,.05);
  ambSlider.oninput=apply; apply();
  let b=await loadSound('cabin.mp3');
  if(!b){
    const sr=ctx.sampleRate, n=sr*4;
    b=ctx.createBuffer(2,n,sr);
    for(let c=0;c<2;c++){
      const d=b.getChannelData(c); let low=0, mid=0;
      for(let i=0;i<n;i++){
        const t=i/sr, w=Math.random()-.5;
        low+=.02*(w-low); mid+=.25*(w-mid);
        d[i]=low*.45                                  // 空調の低いゴー
          +(mid-low)*.07*(1+.08*Math.sin(2*Math.PI*.5*t+c))  // 吹き出し口のサー
          +Math.sin(2*Math.PI*120*t)*.012              // 補助電源のうなり
          +Math.sin(2*Math.PI*360*t+c)*.005;
      }
    }
  }
  const src=ctx.createBufferSource(); src.buffer=b; src.loop=true;
  src.connect(level); src.start();
}

// ----- 車内放送を大きくする -----
function addSlider(after,name,min,max,value){
  const l=document.createElement('label');
  l.innerHTML=`<span>${name}</span><input type="range" min="${min}" max="${max}" step="0.05" value="${value}">`;
  after.after(l); return l;
}
const annRow=addSlider(ambRow,'放送の音量',1,5,3), squealRow=addSlider(annRow,'キィ音',0,1,.6);
const annSlider=annRow.querySelector('input'), squealSlider=squealRow.querySelector('input');

// ----- サハの走行音: 速度に比例して高くなる。ノッチに関係なく鳴る -----
// 車両の切り替え: モーター車はモーター音+サハ走行音、サハ車はサハ走行音だけ
let sahaCar=false;
const carRow=document.createElement('div');
carRow.style.cssText='display:flex;gap:8px;margin:8px 0';
const carButtons=[['モーター車',false],['サハ車',true]].map(([name,saha])=>{
  const b=document.createElement('button');
  b.type='button'; b.textContent=name; b.style.cssText='flex:1;padding:10px';
  b.onclick=()=>{sahaCar=saha; showCar()};
  carRow.append(b); return [b,saha];
});
const showCar=()=>carButtons.forEach(([b,saha])=>{
  const on=saha===sahaCar;
  b.setAttribute('aria-pressed',on);
  b.style.background=on?'#f15a22':''; b.style.color=on?'#000':'';
});
showCar(); squealRow.before(carRow);

// ----- 警笛: 押している間だけ鳴る(H=電笛, J=空笛) -----
const hornRow=document.createElement('div');
hornRow.style.cssText='display:flex;gap:8px;margin:8px 0';
const hornBufs={};
const makeHorn=(name,file,key)=>{
  const b=document.createElement('button');
  b.type='button'; b.textContent=`${name} (${key.toUpperCase()})`;
  b.style.cssText='flex:1;padding:14px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none';
  let held=false, playing=null;
  const on=async()=>{
    if(held || !ctx || !soundOn) return;
    held=true;
    const buf=await (hornBufs[file]=hornBufs[file]||loadSound(file));
    if(!buf || !held || playing) return;
    const src=ctx.createBufferSource(), g=ctx.createGain();
    src.buffer=buf; src.loop=true; src.loopStart=buf.duration*.3; src.loopEnd=buf.duration*.7;
    src.connect(g).connect(master); src.start(); playing={src,g};
  };
  const off=()=>{
    held=false;
    if(!playing) return;
    playing.g.gain.setTargetAtTime(0,ctx.currentTime,.05);
    playing.src.stop(ctx.currentTime+.3); playing=null;
  };
  b.onpointerdown=e=>{e.preventDefault(); on()};
  b.onpointerup=b.onpointercancel=b.onpointerleave=off;
  b.oncontextmenu=e=>e.preventDefault();
  addEventListener('keydown',e=>{if(e.key.toLowerCase()===key && !e.repeat && !e.ctrlKey && !e.metaKey) on()});
  addEventListener('keyup',e=>{if(e.key.toLowerCase()===key) off()});
  addEventListener('blur',off);
  hornRow.append(b);
};
makeHorn('電笛','denteki.mp3','h'); makeHorn('空笛','kuteki.mp3','j');
carRow.after(hornRow);

// ----- 動く台車: 車輪の回転・ブレーキ・振動が運転と連動 -----
const bogie=document.createElement('div');
bogie.innerHTML=(()=>{
  const c=(x,y,r,f,a='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${a}/>`;
  const rc=(x,y,w,h,f,r=0,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${a}/>`;
  const wheel=x=>c(x,132,62,'#2b2c2e')+c(x,132,55,'#55585c')+`<g class="bw" data-x="${x}">${c(x,132,44,'#3c3e41')}${[0,90,180,270].map(a=>c(x,97,6,'#17181a',`transform="rotate(${a} ${x} 132)"`)).join('')}${rc(x-3,80,6,14,'#ddd')}</g>`;
  const shoe=(x,d)=>`<g class="bs" data-d="${d}">${rc(x-(d>0?13:0),108,13,48,'#6d5348',5,'class="pad"')}</g>`;
  return `<svg viewBox="0 0 520 200" role="img" aria-label="台車" style="width:100%;display:block;background:#1b1e24;border-radius:8px">
  <g class="bb">${rc(0,0,520,34,'#c6c8c9')}${rc(0,34,520,6,'#777')}</g>
  ${wheel(100)}${wheel(420)}${shoe(33,1)}${shoe(167,-1)}${shoe(353,1)}${shoe(487,-1)}
  <g class="bf">
    ${rc(205,38,110,30,'#222',14)}${rc(222,62,76,12,'#4a4c50',4)}
    <path d="M62 66H178L205 82H315L342 66H458V98H360L325 130H195L160 98H62Z" fill="#46494e" stroke="#25262a" stroke-width="3"/>
    ${c(235,104,17,'#5c5f64')}${c(285,104,17,'#5c5f64')}${rc(250,94,20,22,'#333',4)}
    <g class="mt">${rc(232,132,56,26,'#3a3d42',8)}</g>
    ${[100,420].map(x=>`${rc(x-20,60,40,40,'#393b3f',6)}${[70,78,86].map(y=>rc(x-16,y,32,4,'#17181a',2)).join('')}${rc(x-34,116,68,30,'#4b4e53',14)}${c(x,132,19,'#63666b')}${c(x,132,8,'#25262a')}`).join('')}
  </g>
  ${rc(0,194,520,6,'#8a6a55')}<path class="bg" d="M-40 190H560" stroke="#777" stroke-width="5" stroke-dasharray="4 16" fill="none"/>
  </svg>`;
})();
squealRow.before(bogie);
const bq=s=>[...bogie.querySelectorAll(s)];
let bAngle=0, bDist=0, bLast=performance.now(), bJolt=0, bNotch=0;
(function draw(now){
  requestAnimationFrame(draw);
  const dt=Math.min(.05,Math.max(0,(now-bLast)/1000)); bLast=now;
  const ms=speed/3.6;
  // 実寸(車輪径0.86m)の0.3倍速。実速だと速すぎて止まって見えるため
  bAngle=(bAngle+ms/(Math.PI*.86)*360*.3*dt)%360; bDist+=ms*dt;
  if(notch===-9 && bNotch!==-9 && speed>1) bJolt=1;
  bNotch=notch; bJolt*=Math.exp(-dt*4);
  const joint=d=>{const p=((bDist-d)%25+25)%25; return ms>0 && p<ms*.08 ? 2.5 : 0};  // 25mごとの継ぎ目
  const shake=Math.min(1,speed/80);
  const y=Math.sin(now/37)*shake*1.2+Math.sin(now/91)*shake+joint(0)+joint(2.1)+Math.sin(now/22)*bJolt*6;
  const tilt=(joint(0)-joint(2.1))*.25+bJolt*1.2;
  bq('.bw').forEach(e=>e.setAttribute('transform',`rotate(${bAngle} ${e.dataset.x} 132)`));
  bq('.bf')[0].setAttribute('transform',`translate(0 ${y}) rotate(${tilt} 260 100)`);
  bq('.bb')[0].setAttribute('transform',`translate(0 ${y*.4})`);
  const brake=Math.max(0,-notch)/9;
  bq('.bs').forEach(e=>e.setAttribute('transform',`translate(${brake>0?0:-6*e.dataset.d} 0)`));
  bq('.pad').forEach(e=>e.setAttribute('fill',brake>0&&speed>1?`rgb(${150+105*brake},${85+40*brake},50)`:'#6d5348'));
  bq('.mt')[0].style.display=sahaCar?'none':'';
  bq('.mt rect')[0].setAttribute('fill',notch>0&&speed>0?'#f15a22':notch<0&&speed>5?'#4aa3ff':'#3a3d42');
  bq('.bg')[0].style.strokeDashoffset=(bDist*40)%20;
})(performance.now());
let trailerBuf=null, trailer=null;
setInterval(()=>{
  if(!ctx || !soundOn) return;
  window.motorGate?.gain.setTargetAtTime(sahaCar?0:1,ctx.currentTime,.05);
  if(runBus) runBus.gain.value=sahaCar?0:+runSlider.value;   // サハ車ではレールの合成音も消す
  if(!trailer){
    trailerBuf=trailerBuf||loadSound('trailer.mp3').then(b=>{
      if(!b) return;
      const src=ctx.createBufferSource(), gain=ctx.createGain();
      src.buffer=b; src.loop=true; src.loopStart=.5; src.loopEnd=.5+8.5;
      gain.gain.value=0; src.connect(gain).connect(master); src.start(0,.5);
      trailer={src,gain};
    });
    return;
  }
  const t=ctx.currentTime;
  trailer.src.playbackRate.setTargetAtTime(Math.max(.15,speed/70),t,.08);   // 70km/hで録音そのままの高さ
  trailer.gain.gain.setTargetAtTime(1.3*Math.min(1,speed/15)*(.4+.6*Math.min(1,speed/70)),t,.1);
},50);

function boostVoice(){
  const boost=ctx.createGain(), limit=ctx.createDynamicsCompressor();
  limit.threshold.value=-6; limit.knee.value=3; limit.ratio.value=12; limit.attack.value=.003; limit.release.value=.25;
  ctx.createMediaElementSource(voice).connect(boost).connect(limit).connect(ctx.destination);
  annSlider.oninput=()=>boost.gain.value=+annSlider.value; annSlider.oninput();
}

// ----- 発車・停車の「キィッ」(squeal_start.mp3 / squeal_stop.mp3 があれば使う) -----
let squealStart, squealStop, prevSpeed=0;
async function loadSqueal(){
  [squealStart,squealStop]=await Promise.all(['squeal_start.mp3','squeal_stop.mp3'].map(loadSound));
}
function squeal(file,freq,sec){
  if(!soundOn || !master) return;
  let b=file;
  if(!b){
    const sr=ctx.sampleRate; b=ctx.createBuffer(1,Math.ceil(sr*sec),sr);
    const d=b.getChannelData(0); let ph=0;
    for(let i=0;i<d.length;i++){
      const t=i/sr, k=i/d.length;
      const f=freq*(1-.05*k)+25*Math.sin(2*Math.PI*11*t)+(Math.random()-.5)*60;
      ph+=2*Math.PI*f/sr;
      const env=Math.min(1,t/.12)*Math.min(1,(sec-t)/.15)*(.7+.3*Math.sin(2*Math.PI*7*t));
      d[i]=(Math.sin(ph)+.45*Math.sin(1.48*ph)+.2*Math.sin(2.03*ph))*.13*env;
    }
  }
  const src=ctx.createBufferSource(), g=ctx.createGain();
  src.buffer=b; g.gain.value=+squealSlider.value; src.connect(g).connect(master); src.start();
}
const baseFx=updateFx;
window.updateFx=dt=>{
  baseFx(dt);
  if(prevSpeed===0 && speed>0 && notch>0) squeal(squealStart,1900,.7);
  if(prevSpeed>=5 && speed<5 && notch<0){
    const decel=notch===-9 ? EB_DEC : BRAKE_DEC*-notch/8;
    squeal(squealStop,2900,Math.max(.6,Math.min(2.5,speed/decel)));
  }
  prevSpeed=speed;
};

// ----- 走行音を大きくする -----
const runRow=addSlider(squealRow,'走行音の音量',0,6,2.5);
const runSlider=runRow.querySelector('input');
let runBus, routed;
function boostRun(){
  runBus=ctx.createGain();
  const limit=ctx.createDynamicsCompressor();
  limit.threshold.value=-6; limit.ratio.value=12; limit.attack.value=.003;
  runBus.connect(limit).connect(master);
  runSlider.oninput=()=>runBus.gain.value=+runSlider.value; runSlider.oninput();
  // 録音や合成音ごとの音量差をそろえる
  RUN_TYPES.forEach(type=>{
    const b=runBuf[type], data=[...Array(b.numberOfChannels)].map((_,c)=>b.getChannelData(c));
    let peak=0;
    data.forEach(d=>{for(const v of d) peak=Math.max(peak,Math.abs(v))});
    if(peak>0) data.forEach(d=>{for(let i=0;i<d.length;i++) d[i]*=.8/peak});
  });
}
const baseRun=updateRun;
window.updateRun=()=>{
  baseRun();
  if(runBus && runGain && runGain!==routed){ routed=runGain; runGain.disconnect(); runGain.connect(runBus); }
};

// ----- ホームドア(homedoor_open.mp3 / homedoor_close.mp3) -----
const homeOpen=new Audio('homedoor_open.mp3'), homeClose=new Audio('homedoor_close.mp3');
const baseDoor=setDoor;
window.setDoor=open=>{
  const before=doorOpen;
  baseDoor(open);
  if(doorOpen===before) return;       // 走行中などでドアが動かないときは鳴らさない
  (before?homeOpen:homeClose).pause();
  playFile(doorOpen?homeOpen:homeClose);
};

// ----- brake.mp3は、一気に緩めたとき(0.6秒以内にB3以上から切まで)だけ鳴らす -----
let brakeLog=[], brakeOnBuf=null, ebHitBuf=null;
const baseLever=setLever;
window.setLever=v=>{
  const before=notch, now=performance.now(), keep=seBrake;
  brakeLog=brakeLog.filter(x=>now-x.t<600);
  brakeLog.push({t:now,n:before});
  seBrake=null;                        // 元の処理では鳴らさない
  baseLever(v);
  seBrake=keep;
  // 非常ブレーキの衝撃と軋み
  if(notch===-9 && before!==-9 && soundOn){
    ebHitBuf=ebHitBuf||loadSound('eb_hit.mp3');
    ebHitBuf.then(b=>b && playRelease(b,1));
  }
  // ブレーキを込めた時の音。段が大きく動くほど大きく鳴らす
  if(notch<0 && notch<before && soundOn){
    brakeOnBuf=brakeOnBuf||loadSound('brake_on.mp3');
    const g=Math.min(1, .35+(Math.min(before,0)-notch)*.12);
    brakeOnBuf.then(b=>b && playRelease(b,g));
  }
  if(before<0 && before>-9 && notch>=0){
    if(keep && brakeLog.some(x=>x.n<=-3 && x.n>-9)) playRelease(keep,.9);
    brakeLog=[];
  }
};

// ----- 配置: ドアと発車ベルのスイッチを横並びにし、車内を運転台モニターの下へ -----
const layout=document.createElement('style');
layout.textContent=`
#swRow{display:flex;justify-content:center;align-items:flex-start;gap:14px;margin-top:10px}
#swRow #csw{flex:0 0 170px;width:170px;margin:0;padding:10px}
#bellSide{flex:1 1 0;min-width:0;max-width:180px}
#bellSide label span{display:none}
#platformSec{grid-template-columns:1fr}
@media (orientation:landscape) and (min-width:600px){
  #cab{grid-row:1 / span 2}
  #platformSec{grid-column:1;grid-row:2;margin-top:0}
}`;
document.head.append(layout);
const side=$('bellBox').parentElement, swRow=document.createElement('div');
side.id='bellSide'; swRow.id='swRow';
$('bellType').setAttribute('aria-label','発車ベルの種類');
$('csw').before(swRow);
swRow.append($('csw'),side);

const baseInit=initAudio;
window.initAudio=async()=>{ await baseInit(); build(); boostVoice(); boostRun(); await Promise.all([ambience(),loadSqueal()]); };
})();
