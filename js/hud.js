/* =====================================================================
 * hud.js —— HUD 数值、命中提示、消息播报、结算界面、指针锁定
 * ===================================================================== */
(function(){
"use strict";
const FPS = window.FPS = window.FPS || {};
const c = FPS.core;
const $ = id => document.getElementById(id);
const overlay = $("overlay");

function updateHUD(){
  const p=c.player, g=c.gun, G=c.G;
  $("hpNum").textContent = Math.ceil(p.hp);
  $("hpBar").style.width = (p.hp/p.maxHp*100)+"%";
  $("hpBar").style.background = p.hp>50
    ? "linear-gradient(90deg,#39c46a,#7dff9e)"
    : p.hp>25 ? "linear-gradient(90deg,#d8a012,#ffd76e)" : "linear-gradient(90deg,#c03030,#ff6655)";
  $("ammoBig").innerHTML =
    `<span style="color:${g.mag===0?"#ff5544":g.mag<=8?"#ffcf66":"#fff"}">${g.mag}</span><span style="font-size:18px;color:#9fbf9f"> / ${g.reserve}</span>`;
  $("enemyLeft").textContent = c.enemies.filter(e=>!e.dead).length;
  $("killBig").textContent = G.kills;
  $("waveBig").textContent = G.wave;
}

let hmT=null;
function showHitmarker(){
  const hm=$("hitmarker");
  hm.style.opacity=1;
  clearTimeout(hmT); hmT=setTimeout(()=>hm.style.opacity=0,120);
}
let kfT=null;
function showKillFeed(extra){
  const kf=$("killFeed");
  kf.textContent="☠ 敌人被击毙！"+(extra||"");
  kf.style.opacity=1;
  clearTimeout(kfT); kfT=setTimeout(()=>kf.style.opacity=0,1400);
}
let msgT=null;
function showMsg(text,dur){
  const m=$("msgCenter");
  m.innerHTML=text; m.style.opacity=1;
  clearTimeout(msgT); msgT=setTimeout(()=>m.style.opacity=0,dur||2200);
}
function gameOver(){
  c.player.dead=true;
  document.exitPointerLock();
  overlay.classList.remove("hidden");
  $("finalStats").style.display="block";
  $("finalStats").innerHTML=`任务失败 —— 最终击杀 ${c.G.kills} · 坚持到第 ${c.G.wave} 波`;
  $("goTip").textContent="— 点击屏幕重新部署 —";
  $("dmgVignette").style.opacity=0.8;
  overlay.onclick=()=>location.reload();
}
function initOverlay(){
  overlay.addEventListener("click",()=>{
    if(c.player.dead) return;   // 死亡后由 gameOver 重新绑定
    FPS.audio.initAudio();
    c.renderer.domElement.requestPointerLock();
  });
  document.addEventListener("pointerlockchange",()=>{
    c.G.locked = document.pointerLockElement === c.renderer.domElement;
    if(c.G.locked){
      overlay.classList.add("hidden");
      if(!c.G.started){ c.G.started=true; FPS.waves.spawnWave(); }
    } else if(!c.player.dead){
      overlay.classList.remove("hidden");
      $("goTip").textContent="— 点击屏幕继续 —";
    }
  });
}
FPS.hud = { updateHUD, showHitmarker, showKillFeed, showMsg, gameOver, initOverlay };
})();
