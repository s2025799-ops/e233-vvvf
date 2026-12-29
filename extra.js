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
  synth.disconnect(); real.disconnect(); synth.connect(bus); real.connect(bus);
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

const baseInit=initAudio;
window.initAudio=async()=>{ await baseInit(); build(); await ambience(); };
})();
