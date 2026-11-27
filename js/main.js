/* =====================================================================
 * main.js —— 输入绑定、世界初始化、主循环（入口模块，最后加载）
 * ===================================================================== */
(function(){
"use strict";
const FPS = window.FPS = window.FPS || {};
const c = FPS.core;

/* ---------- 输入 ---------- */
addEventListener("resize",()=>{
  c.camera.aspect=innerWidth/innerHeight;
  c.camera.updateProjectionMatrix();
  c.renderer.setSize(innerWidth,innerHeight);
});
document.addEventListener("keydown",e=>{
  c.keys[e.code]=true;
  if(e.code==="KeyR") FPS.weapon.tryReload();
});
document.addEventListener("keyup",e=>{ c.keys[e.code]=false; });
document.addEventListener("mousedown",e=>{ if(e.button===0) c.G.mouseDown=true; });
document.addEventListener("mouseup",e=>{ if(e.button===0) c.G.mouseDown=false; });
document.addEventListener("mousemove",e=>{
  if(!c.G.locked || c.player.dead) return;
  const p=c.player, G=c.G;
  p.yaw  -=e.movementX*0.0022*G.sens;
  p.pitch-=e.movementY*0.0022*G.sens;
  p.pitch=Math.max(-Math.PI/2+0.05,Math.min(Math.PI/2-0.05,p.pitch));
});

/* ---------- 初始化 ---------- */
FPS.world.buildWorld();
FPS.hud.initOverlay();
FPS.hud.updateHUD();

/* ---------- 主循环 ---------- */
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(c.clock.getDelta(),0.05);
  const p=c.player, G=c.G;

  if(G.started && G.locked && !p.dead){
    FPS.player.movePlayer(dt);
    if(G.mouseDown) FPS.weapon.shoot();
    FPS.weapon.updateWeapon(dt);
    // 缓慢回血
    G.regenT+=dt;
    if(G.regenT>5 && p.hp<p.maxHp){
      p.hp=Math.min(p.maxHp,p.hp+3*dt);
      FPS.hud.updateHUD();
    }
    for(const e of [...c.enemies]) e.update(dt);
  } else if(G.started && p.dead){
    c.camera.position.y+=((p.pos.y+0.5)-c.camera.position.y)*dt*3;
    c.camera.rotation.z+=(0.6-c.camera.rotation.z)*dt*2;
    for(const e of [...c.enemies]) if(e.dead) e.update(dt);
  }

  // 屏幕震动
  if(G.shake>0){
    G.shake*=Math.pow(0.01,dt);
    c.camera.position.x+=(Math.random()-.5)*G.shake*0.5;
    c.camera.position.y+=(Math.random()-.5)*G.shake*0.5;
    if(G.shake<0.01) G.shake=0;
  }

  FPS.effects.updateParticles(dt);
  FPS.effects.updateTracers(dt);
  FPS.effects.updateShells(dt);
  FPS.effects.updateDecals(dt);
  FPS.effects.updateExplosions(dt);

  c.renderer.render(c.scene,c.camera);
}
animate();
})();
