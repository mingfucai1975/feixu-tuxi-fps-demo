/* =====================================================================
 * weapon.js —— AK-47 模型、射击、装弹、后坐力、枪口火焰
 * ===================================================================== */
(function(){
"use strict";
const FPS = window.FPS = window.FPS || {};
const T = window.THREE;
const c = FPS.core;
const { M } = FPS.materials;
const sfx = FPS.audio.sfx;
const $ = id => document.getElementById(id);

/* ---------- 武器模型（挂在相机下） ---------- */
const weapon=new T.Group();
(function(){
  const add=(geo,mat,x,y,z,rx,ry,rz)=>{
    const m=new T.Mesh(geo,mat); m.position.set(x,y,z); m.rotation.set(rx||0,ry||0,rz||0);
    weapon.add(m); return m;
  };
  add(new T.BoxGeometry(0.075,0.10,0.52),M.gunMetal,0,0,-0.05);                    // 机匣
  const barrel=add(new T.CylinderGeometry(0.018,0.018,0.42,10),M.gunMetal,0,0.015,-0.52); // 枪管
  barrel.rotation.x=Math.PI/2;
  add(new T.BoxGeometry(0.03,0.03,0.18),M.gunMetal,0,0.05,-0.34);                 // 导气管
  add(new T.BoxGeometry(0.012,0.05,0.012),M.gunMetal,0,0.075,-0.66);              // 准星
  const muzzle=add(new T.CylinderGeometry(0.024,0.02,0.07,10),M.gunMetal,0,0.015,-0.76);
  muzzle.rotation.x=Math.PI/2;
  add(new T.BoxGeometry(0.05,0.16,0.09),M.gunMetal,0,-0.13,0.02,0.32);            // 弹匣上段
  add(new T.BoxGeometry(0.05,0.13,0.08),M.gunMetal,0,-0.25,0.075,0.62);           // 弹匣下段
  add(new T.BoxGeometry(0.07,0.075,0.24),M.gunWood,0,-0.005,-0.33);               // 护木
  add(new T.BoxGeometry(0.05,0.13,0.06),M.gunWood,0,-0.11,0.16,0.35);             // 握把
  add(new T.BoxGeometry(0.055,0.10,0.30),M.gunWood,0,-0.03,0.36,-0.08);           // 枪托
  add(new T.BoxGeometry(0.06,0.12,0.05),M.gunWood,0,-0.055,0.5);
  add(new T.BoxGeometry(0.014,0.045,0.03),M.gunMetal,0,0.075,0.12);               // 表尺
})();
weapon.position.set(0.26,-0.26,-0.42);
c.camera.add(weapon);

const muzzleTip=new T.Object3D();
muzzleTip.position.set(0,0.015,-0.8); weapon.add(muzzleTip);

/* ---------- 枪口火焰 ---------- */
const flameMat=new T.MeshBasicMaterial({color:0xffc966,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false});
const flame1=new T.Mesh(new T.PlaneGeometry(0.28,0.28),flameMat);
const flame2=new T.Mesh(new T.PlaneGeometry(0.28,0.28),flameMat.clone());
flame2.rotation.y=Math.PI/2;
const flameStar=new T.Mesh(new T.CircleGeometry(0.12,6),flameMat.clone());
const flash=new T.Group();
flash.add(flame1,flame2,flameStar);
flash.position.set(0,0.015,-0.84); weapon.add(flash);
const muzzleLight=new T.PointLight(0xffb050,0,9,2);
muzzleLight.position.set(0,0,-0.85); weapon.add(muzzleLight);

let flashT=0, reloadAnimT=-1, swayX=0, swayY=0;

/* ---------- 装弹 ---------- */
function tryReload(){
  const g=c.gun;
  if(g.reloading || g.mag>=g.magSize || g.reserve<=0 || c.player.dead) return;
  g.reloading=true; reloadAnimT=0; g.reloadT=0;
  sfx.reload1();
}
function finishReload(){
  const g=c.gun;
  const need=g.magSize-g.mag;
  const take=Math.min(need,g.reserve);
  g.mag+=take; g.reserve-=take;
  g.reloading=false; reloadAnimT=-1;
  sfx.reload2();
  FPS.hud.updateHUD();
}

/* ---------- 射击 ---------- */
function shoot(){
  const p=c.player, g=c.gun, G=c.G;
  if(p.dead || g.reloading) return;
  if(g.mag<=0){ sfx.dryfire(); $("reloadTip").style.opacity=1; return; }
  const now=performance.now()/1000;
  if(now-g.lastShot<g.fireInterval) return;
  g.lastShot=now;
  g.mag--;
  sfx.shot();
  // 后坐力
  G.recoilPitch+=0.021+Math.random()*0.008;
  G.recoilRoll +=(Math.random()-.5)*0.012;
  G.weaponKick=1;
  // 枪口火焰
  flashT=0.055;
  muzzleLight.intensity=3;
  flame1.material.opacity=.95; flame2.material.opacity=.8; flameStar.material.opacity=.9;
  flame1.rotation.z=Math.random()*Math.PI;
  // 弹壳
  const mzl=new T.Vector3(); muzzleTip.getWorldPosition(mzl);
  const rightDir=new T.Vector3(1,0,0).applyQuaternion(c.camera.quaternion);
  FPS.effects.ejectShell(mzl.clone().addScaledVector(rightDir,0.1).add(new T.Vector3(0,-0.05,0)),rightDir);
  // 射线命中判定
  const spread=0.012;
  const dir=new T.Vector3(0,0,-1).applyQuaternion(c.camera.quaternion);
  dir.x+=(Math.random()-.5)*spread; dir.y+=(Math.random()-.5)*spread; dir.normalize();
  c.raycaster.set(c.camera.position,dir);
  c.raycaster.far=300;
  const targets=c.solidMeshes.concat(c.enemyHitMeshes, c.barrels.filter(b=>!b.dead).map(b=>b.mesh));
  const hits=c.raycaster.intersectObjects(targets,false);
  let endPoint=c.camera.position.clone().addScaledVector(dir,120);
  if(hits.length){
    const h=hits[0];
    endPoint=h.point;
    const ud=h.object.userData;
    const normal=h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : dir.clone().negate();
    if(ud && ud.enemy){
      FPS.enemy.hitEnemy(ud.enemy,ud.part==="head",h.point,dir);
    } else if(ud && ud.barrelIdx!==undefined){
      FPS.effects.damageBarrel(c.barrels[ud.barrelIdx],30,h.point);
      FPS.effects.spawnParticles(h.point,10,0xffaa33,5,.4,.06,9,.6,.8);
      FPS.effects.addDecal(h.point,normal,.3);
    } else {
      FPS.effects.spawnParticles(h.point,8,0xccccbb,4,.35,.05,10,.7,.5);
      FPS.effects.addDecal(h.point,normal);
    }
  }
  FPS.effects.spawnTracer(mzl.clone(),endPoint);
  FPS.enemy.alertEnemies(p.pos,55);
  FPS.hud.updateHUD();
}

/* ---------- 每帧武器姿态 ---------- */
function updateWeapon(dt){
  const g=c.gun, G=c.G;
  if(g.reloading){
    g.reloadT+=dt;
    if(g.reloadT>1.9) finishReload();
  }
  G.recoilPitch*=Math.pow(0.0018,dt);
  G.recoilRoll *=Math.pow(0.0018,dt);
  G.weaponKick*=Math.pow(0.0005,dt);
  const kick=G.weaponKick*0.06;
  swayX=(Math.random()-.5)*0.0008+swayX*0.9;
  swayY=(Math.random()-.5)*0.0008+swayY*0.9;
  let dipY=0,dipR=0;
  if(reloadAnimT>=0){
    reloadAnimT+=dt;
    const t=reloadAnimT/1.9;
    const s=Math.sin(Math.min(t*Math.PI,Math.PI));
    dipY=-0.18*s; dipR=0.7*s;
  }
  weapon.position.set(
    0.26+swayX,
    -0.26+Math.sin(performance.now()*0.0016)*0.004+swayY+dipY,
    -0.42+kick
  );
  weapon.rotation.set(kick*2.4+dipR,swayX*2,-swayX*3+G.recoilRoll*0.5);
  // 枪口火焰衰减
  flashT-=dt;
  if(flashT<=0){
    flame1.material.opacity=0; flame2.material.opacity=0; flameStar.material.opacity=0;
    muzzleLight.intensity=Math.max(0,muzzleLight.intensity-dt*40);
  } else muzzleLight.intensity=3;
  $("reloadTip").style.opacity=(g.mag===0 && !g.reloading)?1:0;
}

FPS.weapon = { weapon, shoot, tryReload, finishReload, updateWeapon };
})();
