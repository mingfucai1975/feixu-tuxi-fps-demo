/* =====================================================================
 * waves.js —— 波次生成、清波补给与推进
 * ===================================================================== */
(function(){
"use strict";
const FPS = window.FPS = window.FPS || {};
const T = window.THREE;
const c = FPS.core;

const SPAWN_ZONES = [
  [[-70,-70],[-90,-40],[-50,-95]],
  [[ 70,-70],[ 90,-40],[ 50,-95]],
  [[-70, 70],[-90, 40],[-50, 95]],
  [[ 70, 70],[ 90, 40],[ 50, 95]],
  [[0,-100],[0,100],[-110,0],[110,0]],
];
const PATROL_SETS = [
  [[-30,-28],[-10,-30],[-36,-20],[-40,-5]],
  [[ 34, 30],[ 50, 20],[ 40, 40],[ 20, 35]],
  [[-55, 40],[-70, 20],[-40, 50],[-60, 55]],
  [[ 55,-40],[ 40,-55],[ 70,-30],[ 45,-25]],
  [[0,-15],[15,-8],[-8,-20],[8,8]],
  [[-15,10],[10,15],[-20,-5],[15,-10]],
];
let pending=false;

function spawnWave(){
  const G=c.G;
  G.wave++;
  const n=Math.min(4+G.wave*2,12);
  const zone=SPAWN_ZONES[(G.wave-1)%SPAWN_ZONES.length];
  for(let i=0;i<n;i++){
    const z=zone[i%zone.length];
    const x=z[0]+(Math.random()-.5)*10, zz=z[1]+(Math.random()-.5)*10;
    const e=new FPS.enemy.Enemy(x,zz,PATROL_SETS[i%PATROL_SETS.length].map(p=>new T.Vector3(p[0],0,p[1])));
    e.speed=4+Math.min(G.wave*0.25,2.5);
    c.enemies.push(e);
  }
  FPS.audio.sfx.wave();
  FPS.hud.showMsg(`第 ${G.wave} 波来袭 · ${n} 名敌人`,2500);
  FPS.hud.updateHUD();
  pending=false;
}
function checkWave(){
  FPS.hud.updateHUD();
  const alive=c.enemies.filter(e=>!e.dead).length;
  if(alive===0 && !c.player.dead && !pending){
    pending=true;
    c.gun.reserve+=90;
    c.player.hp=Math.min(c.player.maxHp,c.player.hp+30);
    setTimeout(()=>{
      FPS.hud.showMsg(`第 ${c.G.wave} 波已肃清！<br><span style="font-size:16px;color:#9fdf9f">补给：+90 弹药 · 生命恢复 +30</span>`,2600);
      setTimeout(spawnWave,2800);
    },900);
  }
}

FPS.waves = { spawnWave, checkWave };
})();
