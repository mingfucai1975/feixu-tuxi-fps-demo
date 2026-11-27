/* =====================================================================
 * player.js —— 第一人称控制、物理碰撞、跳跃、受伤与回血
 * ===================================================================== */
(function(){
"use strict";
const FPS = window.FPS = window.FPS || {};
const T = window.THREE;
const c = FPS.core;
const sfx = FPS.audio.sfx;
const $ = id => document.getElementById(id);

function movePlayer(dt){
  const p=c.player, G=c.G, keys=c.keys;
  const sprint=keys["ShiftLeft"]||keys["ShiftRight"];
  const speed=sprint?10.5:6.5;
  const fwd=new T.Vector3(-Math.sin(p.yaw),0,-Math.cos(p.yaw));
  const right=new T.Vector3(-fwd.z,0,fwd.x);
  const dir=new T.Vector3();
  if(keys["KeyW"]) dir.add(fwd);
  if(keys["KeyS"]) dir.sub(fwd);
  if(keys["KeyD"]) dir.add(right);
  if(keys["KeyA"]) dir.sub(right);
  if(dir.lengthSq()>0) dir.normalize().multiplyScalar(speed);
  // 平滑加速
  p.vel.x+=(dir.x-p.vel.x)*Math.min(1,dt*10);
  p.vel.z+=(dir.z-p.vel.z)*Math.min(1,dt*10);
  // 重力与跳跃
  p.vel.y-=24*dt;
  if(keys["Space"] && p.onGround){ p.vel.y=9.2; p.onGround=false; }
  // 分轴碰撞
  const np=p.pos.clone();
  np.x+=p.vel.x*dt;
  if(!c.collidesAt(np,p.radius,p.height)) p.pos.x=np.x; else p.vel.x=0;
  np.set(p.pos.x,p.pos.y,p.pos.z);
  np.z+=p.vel.z*dt;
  if(!c.collidesAt(np,p.radius,p.height)) p.pos.z=np.z; else p.vel.z=0;
  np.set(p.pos.x,p.pos.y,p.pos.z);
  np.y+=p.vel.y*dt;
  if(!c.collidesAt(np,p.radius,p.height)) p.pos.y=np.y; else p.vel.y=0;
  // 地面吸附（支持站上矮平台）
  const gh=c.groundHeightAt(p.pos,p.radius);
  if(p.pos.y<=gh){
    p.pos.y=gh; p.vel.y=Math.max(0,p.vel.y); p.onGround=true;
  } else p.onGround = p.pos.y-gh<0.05 && p.vel.y<=0;
  // 地图边界
  p.pos.x=Math.max(-c.MAP+3,Math.min(c.MAP-3,p.pos.x));
  p.pos.z=Math.max(-c.MAP+3,Math.min(c.MAP-3,p.pos.z));
  // 脚步声
  const moving=Math.hypot(p.vel.x,p.vel.z)>2 && p.onGround;
  if(moving && performance.now()-p.lastStep>(sprint?300:430)){
    p.lastStep=performance.now(); sfx.step();
  }
  // 头部晃动
  G.tiltT+=dt;
  const spd=Math.hypot(p.vel.x,p.vel.z);
  if(spd>1 && p.onGround) G.headBob=Math.sin(performance.now()*0.012)*0.028*Math.min(1,spd/7);
  else G.headBob*=0.9;
  // 应用相机变换（含后坐力）
  c.camera.position.set(p.pos.x,p.pos.y+c.EYE+G.headBob,p.pos.z);
  c.camera.rotation.y=p.yaw;
  c.camera.rotation.x=p.pitch+G.recoilPitch;
  c.camera.rotation.z=Math.sin(G.tiltT*8)*0.012+G.recoilRoll;
}

function damagePlayer(dmg){
  const p=c.player, G=c.G;
  if(p.dead) return;
  p.hp-=dmg;
  sfx.playerHurt();
  G.shake=Math.max(G.shake,Math.min(.6,dmg*0.02));
  const vg=$("dmgVignette");
  vg.style.opacity=Math.min(1,0.4+dmg*0.02);
  setTimeout(()=>{ if(!p.dead) vg.style.opacity=Math.max(0,(100-p.hp)/300); },180);
  G.regenT=0;
  if(p.hp<=0){ p.hp=0; FPS.hud.gameOver(); }
  FPS.hud.updateHUD();
}

FPS.player = { movePlayer, damagePlayer };
})();
