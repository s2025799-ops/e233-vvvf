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
