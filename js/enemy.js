/* =====================================================================
 * enemy.js —— 敌人模型、AI 状态机（巡逻/追击/攻击躲避/搜索）、命中与死亡
 * ===================================================================== */
(function(){
"use strict";
const FPS = window.FPS = window.FPS || {};
const T = window.THREE;
const c = FPS.core;
const { M } = FPS.materials;
const sfx = FPS.audio.sfx;

function makeEnemyMesh(){
  const g=new T.Group();
  const skin=new T.MeshStandardMaterial({color:0x8a6d55,roughness:.8});
  const cloth=new T.MeshStandardMaterial({color:0x39412e,roughness:.9});
  const clothDark=new T.MeshStandardMaterial({color:0x2a2f22,roughness:.9});
  const vest=new T.MeshStandardMaterial({color:0x1e2124,roughness:.6,metalness:.2});
  const body=new T.Mesh(new T.BoxGeometry(0.62,0.72,0.36),vest);
  body.position.y=1.22;
  const head=new T.Mesh(new T.BoxGeometry(0.3,0.32,0.3),skin);
  head.position.y=1.78;
  const helmet=new T.Mesh(new T.BoxGeometry(0.36,0.16,0.36),clothDark);
  helmet.position.y=1.9;
  const legL=new T.Mesh(new T.BoxGeometry(0.2,0.82,0.22),cloth);
  legL.geometry.translate(0,-0.41,0); legL.position.set(-0.16,0.86,0);
  const legR=legL.clone(); legR.position.x=0.16;
  const armL=new T.Mesh(new T.BoxGeometry(0.14,0.55,0.16),clothDark);
  armL.geometry.translate(0,-0.27,0); armL.position.set(-0.36,1.5,0); armL.rotation.x=-1.1; armL.rotation.z=0.35;
  const armR=new T.Mesh(new T.BoxGeometry(0.14,0.55,0.16),clothDark);
  armR.geometry.translate(0,-0.27,0); armR.position.set(0.36,1.5,0); armR.rotation.x=-1.25; armR.rotation.z=-0.2;
  const gun=new T.Mesh(new T.BoxGeometry(0.08,0.1,0.7),M.gunMetal);
  gun.position.set(0.12,1.28,-0.42);
  const gunMuzzle=new T.Object3D(); gunMuzzle.position.set(0,0,-0.4); gun.add(gunMuzzle);
  g.add(body,head,helmet,legL,legR,armL,armR,gun);
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
  body.userData.part="body"; head.userData.part="head"; helmet.userData.part="head";
  return {group:g,legL,legR,body,head,helmet,gun,gunMuzzle};
}

class Enemy {
  constructor(x,z,waypoints){
    const m=makeEnemyMesh();
    this.mesh=m.group; this.parts=m;
    this.pos=new T.Vector3(x,0,z);
    this.mesh.position.copy(this.pos);
    this.hp=100;
    this.dead=false; this.deathT=0;
    this.speed=4.2+Math.random()*1.2;
    this.state="patrol";
    this.waypoints=waypoints;
    this.wpIdx=0;
    this.target=new T.Vector3(x,0,z);
    this.lastKnown=new T.Vector3();
    this.searchT=0;
    this.fireT=0; this.burst=0;
    this.strafeDir=Math.random()<.5?1:-1;
    this.strafeT=0;
    this.seePlayer=false;
    this.walkT=0;
    this.flashT=0;
    this.hitFlashMat=new T.MeshStandardMaterial({color:0xff5040,emissive:0xff2010,emissiveIntensity:0});
    this.origBodyMat=m.body.material;
    [m.body,m.head,m.helmet].forEach(part=>{
      part.userData.enemy=this;
      c.enemyHitMeshes.push(part);
    });
    c.scene.add(this.mesh);
    this.flashLight=new T.PointLight(0xffb050,0,7,2);
    this.flashLight.position.set(0.12,1.28,-0.6);
    this.mesh.add(this.flashLight);
  }
  eyePos(){ return this.pos.clone().add(new T.Vector3(0,1.7,0)); }
  canSeePlayer(){
    if(c.player.dead) return false;
    const eye=this.eyePos(), tgt=c.camera.position;
    const dir=tgt.clone().sub(eye);
    const dist=dir.length();
    if(dist>70) return false;
    dir.normalize();
    c.raycaster.set(eye,dir); c.raycaster.far=dist;
    const hits=c.raycaster.intersectObjects(c.solidMeshes,false);
    return !(hits.length && hits[0].distance<dist-0.6);
  }
  moveToward(targetPos,dt,speedMul){
    const dir=targetPos.clone().sub(this.pos); dir.y=0;
    const dist=dir.length();
    if(dist<0.3) return dist;
    dir.normalize().multiplyScalar(this.speed*(speedMul||1)*dt);
    const np=this.pos.clone().add(dir);
    if(!c.collidesAt(new T.Vector3(np.x,0.5,np.z),0.5,1.6)){
      this.pos.x=np.x; this.pos.z=np.z;
    } else {
      const side=new T.Vector3(-dir.z,0,dir.x).normalize().multiplyScalar(this.speed*dt*this.strafeDir);
      const np2=this.pos.clone().add(dir.multiplyScalar(0.4)).add(side);
      if(!c.collidesAt(new T.Vector3(np2.x,0.5,np2.z),0.5,1.6)){ this.pos.x=np2.x; this.pos.z=np2.z; }
      else this.strafeDir*=-1;
    }
    this.pos.x=Math.max(-c.MAP+3,Math.min(c.MAP-3,this.pos.x));
    this.pos.z=Math.max(-c.MAP+3,Math.min(c.MAP-3,this.pos.z));
    return dist;
  }
  faceTo(p,dt,rate){
    const want=Math.atan2(p.x-this.pos.x,p.z-this.pos.z);
    let diff=want-this.mesh.rotation.y;
    while(diff>Math.PI) diff-=2*Math.PI; while(diff<-Math.PI) diff+=2*Math.PI;
    this.mesh.rotation.y+=diff*Math.min(1,dt*(rate||10));
  }
  fireAtPlayer(){
    const mzl=new T.Vector3();
    this.parts.gunMuzzle.getWorldPosition(mzl);
    this.flashLight.intensity=2.5;
    sfx.enemyShot();
    const dist=this.pos.distanceTo(c.player.pos);
    const hitChance=Math.max(.12,.55-dist*0.006);
    const aim=c.camera.position.clone();
    if(Math.random()<hitChance){
      FPS.effects.spawnTracer(mzl,aim,0xff8866);
      FPS.player.damagePlayer(6+Math.random()*5);
    } else {
      aim.x+=(Math.random()-.5)*3; aim.y+=(Math.random()-.5)*2; aim.z+=(Math.random()-.5)*3;
      FPS.effects.spawnTracer(mzl,aim,0xff8866);
    }
  }
  update(dt){
    if(this.dead){
      this.deathT+=dt;
      const t=Math.min(1,this.deathT/0.7);
      this.mesh.rotation.x=-Math.PI/2*t*(this.deathDir||1);
      this.mesh.position.y=-0.3*t;
      if(this.deathT>2.5){
        this.mesh.position.y=-0.3-(this.deathT-2.5)*0.6;
        if(this.deathT>4){ this.remove(); return; }
      }
      return;
    }
    // 受击闪红
    this.parts.body.material=this.flashT>0 ? this.hitFlashMat : this.origBodyMat;
    if(this.flashT>0) this.flashT-=dt;
    this.flashLight.intensity=Math.max(0,this.flashLight.intensity-dt*30);

    const distP=this.pos.distanceTo(c.player.pos);
    this.seePlayer=this.canSeePlayer();
    switch(this.state){
      case "patrol": {
        const wp=this.waypoints[this.wpIdx];
        const d=this.moveToward(wp,dt,0.7);
        this.faceTo(wp,dt,6);
        if(d<1.2) this.wpIdx=(this.wpIdx+1)%this.waypoints.length;
        if(this.seePlayer && distP<48){ this.state="chase"; this.lastKnown.copy(c.player.pos); }
        break;
      }
      case "chase": {
        if(this.seePlayer){
          this.lastKnown.copy(c.player.pos);
          if(distP<22){ this.state="attack"; this.strafeT=0; }
        } else {
          const d=this.moveToward(this.lastKnown,dt,1);
          this.faceTo(this.lastKnown,dt,8);
          if(d<1.5){ this.state="search"; this.searchT=0; }
        }
        break;
      }
      case "attack": {
        if(!this.seePlayer){
          if(distP>26) this.state="chase";
          else { this.state="search"; this.searchT=0; this.lastKnown.copy(c.player.pos); }
          break;
        }
        if(distP>26){ this.state="chase"; break; }
        // 躲避：左右横向移动
        this.strafeT-=dt;
        if(this.strafeT<=0){ this.strafeT=0.8+Math.random()*1.2; this.strafeDir=Math.random()<.5?1:-1; }
        const toP=c.player.pos.clone().sub(this.pos); toP.y=0; toP.normalize();
        const side=new T.Vector3(-toP.z,0,toP.x).multiplyScalar(this.strafeDir);
        const np=this.pos.clone().add(side.multiplyScalar(this.speed*0.55*dt));
        if(!c.collidesAt(new T.Vector3(np.x,0.5,np.z),0.5,1.6)){ this.pos.x=np.x; this.pos.z=np.z; }
        else this.strafeDir*=-1;
        if(distP<6) this.moveToward(this.pos.clone().addScaledVector(toP,-3),dt,0.7);
        this.faceTo(c.player.pos,dt,12);
        // 三连发点射
        this.fireT-=dt;
        if(this.fireT<=0){
          if(this.burst<=0){ this.burst=3; this.fireT=0.4+Math.random()*0.7; }
          else { this.burst--; this.fireT=0.13; this.fireAtPlayer(); }
        }
        break;
      }
      case "search": {
        this.searchT+=dt;
        const d=this.moveToward(this.lastKnown,dt,0.8);
        this.faceTo(this.lastKnown,dt,6);
        if(this.seePlayer && distP<48){ this.state=distP<22?"attack":"chase"; break; }
        if(d<1.5 && this.searchT>2){
          this.lastKnown.set(this.pos.x+(Math.random()-.5)*20,0,this.pos.z+(Math.random()-.5)*20);
          this.searchT=0;
        }
        if(this.searchT>12) this.state="patrol";
        break;
      }
    }
    const moving=this.state==="patrol"||this.state==="chase"||this.state==="search";
    if(moving){
      this.walkT+=dt*9;
      this.parts.legL.rotation.x=Math.sin(this.walkT)*0.6;
      this.parts.legR.rotation.x=-Math.sin(this.walkT)*0.6;
    } else {
      this.parts.legL.rotation.x*=0.8; this.parts.legR.rotation.x*=0.8;
    }
    this.mesh.position.x=this.pos.x;
    this.mesh.position.z=this.pos.z;
    this.mesh.position.y=0;
  }
  hit(dmg,isHead,point,dir){
    if(this.dead) return;
    this.hp-=isHead ? dmg*2.4 : dmg;
    this.flashT=0.12;
    FPS.effects.spawnParticles(point,isHead?14:8,0xaa2222,4.5,.4,.05,10,.8,.4);
    if(isHead) sfx.headshot(); else sfx.hit();
    FPS.hud.showHitmarker();
    if(this.state==="patrol"||this.state==="search"){ this.state="chase"; this.lastKnown.copy(c.player.pos); }
    if(this.hp<=0) this.die(dir,isHead);
  }
  die(dir,isHead){
    this.dead=true;
    this.deathDir=Math.random()<.5?1:-1;
    sfx.enemyDie();
    c.G.kills++;
    FPS.hud.updateHUD();
    FPS.hud.showKillFeed(isHead?"爆头击杀！":"");
    for(let i=c.enemyHitMeshes.length-1;i>=0;i--)
      if(c.enemyHitMeshes[i].userData.enemy===this) c.enemyHitMeshes.splice(i,1);
    FPS.effects.spawnParticles(this.pos.clone().add(new T.Vector3(0,1,0)),20,0x882222,4,.6,.06,9,1,.5);
    FPS.waves.checkWave();
  }
  remove(){
    c.scene.remove(this.mesh);
    const i=c.enemies.indexOf(this);
    if(i>=0) c.enemies.splice(i,1);
  }
}

function hitEnemy(enemy,isHead,point,dir){
  enemy.hit(34,isHead,point,dir);   // 身体 3 枪、爆头 1~2 枪
}
function alertEnemies(pos,radius){
  for(const e of c.enemies){
    if(e.dead) continue;
    if(e.pos.distanceTo(pos)<radius && e.state==="patrol"){ e.state="search"; e.target.copy(pos); e.searchT=0; }
  }
}

FPS.enemy = { Enemy, hitEnemy, alertEnemies };
})();
