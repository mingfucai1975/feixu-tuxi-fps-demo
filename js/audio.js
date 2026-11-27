/* =====================================================================
 * audio.js —— WebAudio 实时合成音效（无需任何音频文件）
 * ===================================================================== */
(function(){
"use strict";
const FPS = window.FPS = window.FPS || {};
const AC = window.AudioContext || window.webkitAudioContext;
let actx = null, noiseBuf = null, masterGain = null;

function initAudio(){
  if(actx){
    if(actx.state === "suspended") actx.resume();
    return;
  }
  actx = new AC();
  masterGain = actx.createGain(); masterGain.gain.value = .5; masterGain.connect(actx.destination);
  const len = actx.sampleRate*1;
  noiseBuf = actx.createBuffer(1,len,actx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
}
function playNoise(dur, filterType, freq, gainVal, freqEnd){
  if(!actx) return;
  const src = actx.createBufferSource(); src.buffer=noiseBuf;
  const f = actx.createBiquadFilter(); f.type=filterType; f.frequency.value=freq;
  if(freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, actx.currentTime+dur);
  const g = actx.createGain();
  g.gain.setValueAtTime(gainVal, actx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime+dur);
  src.connect(f); f.connect(g); g.connect(masterGain);
  src.start(); src.stop(actx.currentTime+dur);
}
function playTone(type, freq, freqEnd, dur, gainVal){
  if(!actx) return;
  const o = actx.createOscillator(); o.type=type;
  o.frequency.setValueAtTime(freq, actx.currentTime);
  if(freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(freqEnd,1), actx.currentTime+dur);
  const g = actx.createGain();
  g.gain.setValueAtTime(gainVal, actx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime+dur);
  o.connect(g); g.connect(masterGain);
  o.start(); o.stop(actx.currentTime+dur);
}
const sfx = {
  shot(){ playNoise(.14,"bandpass",1400,1.1,300); playTone("square",160,40,.12,.5); playNoise(.05,"highpass",4000,.5); },
  enemyShot(){ playNoise(.12,"bandpass",900,.45,200); playTone("square",120,35,.1,.25); },
  reload1(){ playNoise(.08,"highpass",2500,.5); playTone("click",900,500,.06,.2); },
  reload2(){ playNoise(.08,"highpass",1800,.5); playTone("click",600,300,.08,.25); },
  hit(){ playTone("sine",1200,800,.05,.3); },
  headshot(){ playTone("sine",1600,900,.07,.4); },
  playerHurt(){ playNoise(.2,"lowpass",500,.6); playTone("sawtooth",180,60,.2,.3); },
  explosion(){ playNoise(.9,"lowpass",900,1.4,60); playTone("sine",90,25,.7,.9); playNoise(.3,"highpass",3000,.4); },
  shell(){ playTone("triangle",2200,1400,.05,.15); },
  step(){ playNoise(.06,"lowpass",700,.18); },
  dryfire(){ playTone("click",1800,1200,.04,.2); },
  enemyDie(){ playTone("sawtooth",300,80,.4,.25); playNoise(.3,"lowpass",600,.3); },
  wave(){ playTone("sine",440,660,.5,.3); playTone("sine",660,880,.6,.2); },
};
FPS.audio = { initAudio, sfx };
})();
