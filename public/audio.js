const files={inventory:'inventory',tear:'pack-open',click:'button-tap',select:'button-tap',reward:'reward-claim',hit:'hit',skill:'strike',ko:'break',door:'door','battle-start':'charge',victory:'victory',defeat:'defeat'};
const melodic={shiny:[659,988,1319,1760],reveal:[392,494,587,784],support:[330,495,660],jump:[215,425],land:[130,62]};
let ctx,master,bed,active,pending,cinematic=false,desired='hub',settings={};const buffers=new Map(),times=new Map();
function setGain(node,value){node.gain.setTargetAtTime(value,ctx.currentTime,.04)}
export function configureAudio(s){settings=s;if(master){setGain(master,settings.mute?0:(s.masterVolume??.57));setGain(bed,cinematic?0:(s.musicVolume??.4)*.55)}}
function loadEffect(key){
 return fetch('./assets/audio/sfx/'+key+'.mp3').then(response=>{
  if(!response.ok)throw Error('Audio unavailable');
  return response.arrayBuffer();
 }).catch(()=>null);
}
const buttonBytes=loadEffect(files.click);
function effectBuffer(key){
 if(!buffers.has(key))buffers.set(key,(key===files.click?buttonBytes:loadEffect(key))
  .then(bytes=>bytes?ctx.decodeAudioData(bytes):null).catch(()=>null));
 return buffers.get(key);
}
export function wakeAudio(){if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();const limit=ctx.createDynamicsCompressor();limit.threshold.value=-10;limit.connect(ctx.destination);master=ctx.createGain();master.connect(limit);bed=ctx.createGain();bed.connect(master);configureAudio(settings);[...Object.values(files),'rare-tunnel','rare-card'].forEach(effectBuffer)}if(ctx.state==='suspended')ctx.resume().catch(()=>{});music(desired)}
function release(track){
 track.el.pause();track.el.removeAttribute('src');track.el.load();
 track.src.disconnect();track.g.disconnect();
}
export function music(key){
 desired=key;
 if(!ctx||document.hidden||cinematic)return;
 if(pending?.key===key)return;
 if(pending){release(pending);pending=null}
 if(active?.key===key){if(active.el.paused)active.el.play().catch(()=>{});return}
 const el=new Audio('./assets/audio/bgm/'+key+'.mp3'),g=ctx.createGain(),src=ctx.createMediaElementSource(el);
 el.loop=true;g.gain.value=.001;src.connect(g).connect(bed);
 const track={key,el,g,src};
 pending=track;
 el.play().then(()=>{
  if(pending!==track)return;
  pending=null;
  const old=active,t=ctx.currentTime;
  active=track;
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(1,t+1.2);
  if(old){
   old.g.gain.cancelScheduledValues(t);old.g.gain.setTargetAtTime(.001,t,.27);
   setTimeout(()=>release(old),1420);
  }
 }).catch(()=>{
  if(pending!==track)return;
  pending=null;release(track);
 });
}
export function suspendMusicForReveal(enabled){
 if(cinematic===enabled)return;
 cinematic=enabled;
 if(enabled){
  if(pending){release(pending);pending=null}
  active?.el.pause();
  if(bed)bed.gain.setValueAtTime(0,ctx.currentTime);
 }else{
  if(bed)setGain(bed,(settings.musicVolume??.4)*.55);
  music(desired);
 }
}
export function playRevealCue(key,{offset=0,beat=0,onBeat,onEnd,fallbackDuration=0}={}){
 let cancelled=false,source,frame,startTimer,beatTimer,endTimer;
 const finish=()=>{if(!cancelled)onEnd?.()};
 const fallback=()=>{
  if(beat)beatTimer=setTimeout(()=>{if(!cancelled)onBeat?.()},beat*1000);
  if(fallbackDuration)endTimer=setTimeout(finish,fallbackDuration*1000);
 };
 if(!ctx)fallback();
 else{
  const play=buffer=>{
   if(cancelled)return;
   if(!buffer||offset>=buffer.duration){fallback();return}
   const contextTime=ctx.currentTime;
   source=ctx.createBufferSource();
   const gain=ctx.createGain();
   gain.gain.value=Math.min(1.2,(settings.uiVolume??.63)*(key==='rare-tunnel'?1.6:1.28));
   source.buffer=buffer;
   source.connect(gain).connect(master);
   source.onended=()=>{cancelAnimationFrame(frame);source.disconnect();gain.disconnect();finish()};
   source.start(contextTime,offset);
   if(beat){
    const tick=()=>{
     if(cancelled)return;
     if(ctx.currentTime-contextTime+offset>=beat)onBeat?.();
     else frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
   }
  };
  startTimer=setTimeout(()=>{
   startTimer=0;
   fallback();
  },900);
  effectBuffer(key).then(buffer=>{
   if(!startTimer)return;
   clearTimeout(startTimer);startTimer=0;play(buffer);
  });
 }
 return ()=>{
  cancelled=true;clearTimeout(startTimer);clearTimeout(beatTimer);clearTimeout(endTimer);cancelAnimationFrame(frame);
  if(source)try{source.stop()}catch{}
 };
}
export async function sound(key='click'){
 if(!ctx||document.hidden)return;
 const now=performance.now(),button=key==='click'||key==='select';
 if(now-(times.get(key)??-500)<65)return;
 times.set(key,now);
 const group=button?'buttonVolume':key==='reward'?'rewardVolume':
  ['skill','hit','ko','victory','defeat','support','battle-start'].includes(key)?'battleVolume':'uiVolume';
 const vol=settings[group]??.65;
 if(vol===0)return;
 if(files[key]){
  const buffer=await effectBuffer(files[key]);
  if(!buffer||document.hidden||performance.now()-now>(button?110:450))return;
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  const mix=button?1:key==='reward'?1.14:key==='tear'||key==='inventory'?.46:.53;
  gain.gain.value=vol*mix;
  source.buffer=buffer;
  if(key==='hit')source.playbackRate.value=.95+Math.random()*.1;
  source.connect(gain).connect(master);source.start();
  source.onended=()=>{gain.disconnect();source.disconnect()};
  return;
 }
const t=ctx.currentTime;
if(key==='pack-impact'){
 const bass=ctx.createOscillator(),envelope=ctx.createGain();
 bass.type='triangle';bass.frequency.setValueAtTime(105,t);bass.frequency.exponentialRampToValueAtTime(31,t+.3);
 envelope.gain.setValueAtTime(.001,t);envelope.gain.linearRampToValueAtTime(.76*vol+.001,t+.012);
 envelope.gain.exponentialRampToValueAtTime(.001,t+.32);
 bass.connect(envelope).connect(master);bass.start(t);bass.stop(t+.34);
 bass.onended=()=>{bass.disconnect();envelope.disconnect()};
 return
}
if(key==='flip'){const len=.1,b=ctx.createBuffer(1,ctx.sampleRate*len,ctx.sampleRate),a=b.getChannelData(0);for(let j=0;j<a.length;j++){let k=j/a.length;a[j]=(Math.random()*2-1)*Math.exp(-k*3)*(.36+.64*Math.abs(Math.sin(36*k+25*k*k)))}const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=b;f.type='highpass';f.frequency.value=1650;g.gain.value=.28*vol;src.connect(f).connect(g).connect(master);src.start();src.onended=()=>{src.disconnect();g.disconnect();f.disconnect()};return}
;(melodic[key]||[440,660]).forEach((hz,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),start=t+i*.075;o.frequency.value=hz;g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(.13*vol+.0001,start+.01);g.gain.exponentialRampToValueAtTime(.0001,start+.45);o.connect(g).connect(master);o.start(start);o.stop(start+.46);o.onended=()=>{o.disconnect();g.disconnect()}})}
document.addEventListener('visibilitychange',()=>{if(document.hidden){active?.el.pause();if(pending){release(pending);pending=null}ctx?.suspend()}else if(ctx)wakeAudio()})
