/* =====================================================================
 * effects.js —— 粒子、曳光弹、弹壳、弹痕、爆炸与连锁殉爆
 * ===================================================================== */
(function(){
"use strict";
const FPS = window.FPS = window.FPS || {};
const T = window.THREE;
const c = FPS.core;
const sfx = FPS.audio.sfx;
const $ = id => document.getElementById(id);

/* ---------- 粒子 ---------- */
function spawnParticles(pos,count,color,speed,ttl,size,gravity=9,spread=1,up=0.4){
  const geo=new T.BufferGeometry();
  const positions=new Float32Array(count*3);
  const vels=[];
  for(let i=0;i<count;i++){
    positions[i*3]=pos.x; positions[i*3+1]=pos.y; positions[i*3+2]=pos.z;
    const v=new T.Vector3((Math.random()-.5)*2*spread,(Math.random()-.5)*2+up,(Math.random()-.5)*2*spread)
      .normalize().multiplyScalar(speed*(0.3+Math.random()*0.7));
    vels.push(v);
  }
  geo.setAttribute("position",new T.BufferAttribute(positions,3));
  const mat=new T.PointsMaterial({color,size,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending});
  const pts=new T.Points(geo,mat);
  c.scene.add(pts);
  c.particles.push({points:pts,vels,life:0,ttl,gravity,count});
}
function updateParticles(dt){
  for(let i=c.particles.length-1;i>=0;i--){
    const p=c.particles[i]; p.life+=dt;
    const arr=p.points.geometry.attributes.position.array;
    for(let j=0;j<p.count;j++){
      p.vels[j].y-=p.gravity*dt;
      arr[j*3]  +=p.vels[j].x*dt;
      arr[j*3+1]+=p.vels[j].y*dt;
      arr[j*3+2]+=p.vels[j].z*dt;
      if(arr[j*3+1]<0.05){ arr[j*3+1]=0.05; p.vels[j].y*=-0.3; p.vels[j].x*=.6; p.vels[j].z*=.6; }
    }
    p.points.geometry.attributes.position.needsUpdate=true;
    p.points.material.opacity=Math.max(0,1-p.life/p.ttl);
    if(p.life>=p.ttl){ c.scene.remove(p.points); p.points.geometry.dispose(); p.points.material.dispose(); c.particles.splice(i,1); }
  }
}

/* ---------- 弹痕贴片 ---------- */
function addDecal(pos,normal,size){
  const d=new T.Mesh(new T.CircleGeometry(size||0.25,8),
    new T.MeshBasicMaterial({color:0x181818,transparent:true,opacity:.85,depthWrite:false}));
  d.position.copy(pos).addScaledVector(normal,0.02);
  d.lookAt(pos.clone().add(normal));
  c.scene.add(d); c.decals.push({mesh:d,life:0,ttl:8});
  if(c.decals.length>60){ const old=c.decals.shift(); c.scene.remove(old.mesh); }
}
function updateDecals(dt){
  for(let i=c.decals.length-1;i>=0;i--){
    const d=c.decals[i]; d.life+=dt;
    if(d.life>d.ttl-1) d.mesh.material.opacity=Math.max(0,(d.ttl-d.life))*0.85;
    if(d.life>=d.ttl){ c.scene.remove(d.mesh); c.decals.splice(i,1); }
  }
}

/* ---------- 曳光弹 ---------- */
function spawnTracer(from,to,color){
  const geo=new T.BufferGeometry().setFromPoints([from.clone(),to.clone()]);
  const mat=new T.LineBasicMaterial({color:color||0xffdd88,transparent:true,opacity:.9});
  const line=new T.Line(geo,mat);
  c.scene.add(line);
  c.tracers.push({line,life:0,ttl:0.08});
}
function updateTracers(dt){
  for(let i=c.tracers.length-1;i>=0;i--){
    const t=c.tracers[i]; t.life+=dt;
    t.line.material.opacity=Math.max(0,.9*(1-t.life/t.ttl));
    if(t.life>=t.ttl){ c.scene.remove(t.line); t.line.geometry.dispose(); t.line.material.dispose(); c.tracers.splice(i,1); }
  }
}

/* ---------- 弹壳抛射 ---------- */
const shellGeo=new T.CylinderGeometry(0.02,0.02,0.07,6);
const shellMat=new T.MeshStandardMaterial({color:0xd8b25a,metalness:.9,roughness:.35});
function ejectShell(worldPos,rightDir){
  const m=new T.Mesh(shellGeo,shellMat);
  m.position.copy(worldPos); c.scene.add(m);
  c.shells.push({
    mesh:m,
    vel:rightDir.clone().multiplyScalar(2.5+Math.random()).add(new T.Vector3(0,2.2+Math.random(),0)),
    rot:new T.Vector3(Math.random()*14,Math.random()*14,Math.random()*14), life:0
  });
  sfx.shell();
}
function updateShells(dt){
  for(let i=c.shells.length-1;i>=0;i--){
    const s=c.shells[i]; s.life+=dt;
    s.vel.y-=14*dt;
    s.mesh.position.addScaledVector(s.vel,dt);
    s.mesh.rotation.x+=s.rot.x*dt; s.mesh.rotation.y+=s.rot.y*dt;
    if(s.mesh.position.y<0.03){ s.mesh.position.y=0.03; s.vel.y*=-0.35; s.vel.x*=.6; s.vel.z*=.6; s.rot.multiplyScalar(.4); }
    if(s.life>3){ c.scene.remove(s.mesh); c.shells.splice(i,1); }
  }
}

/* ---------- 爆炸油桶 ---------- */
function damageBarrel(b,dmg,point){
  if(b.dead) return;
  b.hp-=dmg;
  spawnParticles(point,6,0xffcc66,4,.3,.05,9,.7,.5);
  if(b.hp<=0) explodeBarrel(b);
}
function explodeBarrel(b){
  if(b.dead) return;
  b.dead=true;
  c.scene.remove(b.mesh); c.scene.remove(b.ring);
  sfx.explosion();
  const p=b.pos.clone();
  spawnParticles(p.clone().add(new T.Vector3(0,0.5,0)),60,0xff8830,12,.9,.16,7,1,1.2);
  spawnParticles(p.clone().add(new T.Vector3(0,0.8,0)),30,0xffdd66,16,.5,.12,6,1,1.4);
  spawnParticles(p.clone().add(new T.Vector3(0,1,0)),26,0x444444,6,1.4,.22,2,1.2,1.6);
  const ring=new T.Mesh(new T.RingGeometry(0.3,0.8,32),
    new T.MeshBasicMaterial({color:0xffcc66,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2; ring.position.copy(p).add(new T.Vector3(0,0.6,0));
  c.scene.add(ring); c.explosions.push({ring,life:0});
  const light=new T.PointLight(0xff7722,6,40,2);
  light.position.copy(p).add(new T.Vector3(0,2,0));
  c.scene.add(light); c.explosionLights.push({light,life:0});
  c.G.shake=Math.max(c.G.shake,Math.max(0,1.2-p.distanceTo(c.player.pos)*0.03));
  // 范围伤害
  const R=9;
  if(c.player.pos.distanceTo(p)<R+1) FPS.player.damagePlayer(55*(1-c.player.pos.distanceTo(p)/(R+2)));
  for(const e of [...c.enemies]){
    if(e.dead) continue;
    const d=e.pos.distanceTo(p);
    if(d<R) e.hit(90*(1-d/(R+2)),false,e.pos.clone().add(new T.Vector3(0,1.2,0)),new T.Vector3(0,-1,0));
  }
  // 连锁引爆
  for(const ob of c.barrels){
    if(!ob.dead && ob.pos.distanceTo(p)<6) setTimeout(()=>explodeBarrel(ob),120+Math.random()*250);
  }
}
function updateExplosions(dt){
  for(let i=c.explosions.length-1;i>=0;i--){
    const e=c.explosions[i]; e.life+=dt;
    const s=1+e.life*22;
    e.ring.scale.set(s,s,1);
    e.ring.material.opacity=Math.max(0,.9-e.life*2.2);
    if(e.life>0.5){ c.scene.remove(e.ring); c.explosions.splice(i,1); }
  }
  for(let i=c.explosionLights.length-1;i>=0;i--){
    const l=c.explosionLights[i]; l.life+=dt;
    l.light.intensity=Math.max(0,6*(1-l.life/0.45));
    if(l.life>0.45){ c.scene.remove(l.light); c.explosionLights.splice(i,1); }
  }
}

FPS.effects = {
  spawnParticles, updateParticles, addDecal, updateDecals,
  spawnTracer, updateTracers, ejectShell, updateShells,
  damageBarrel, explodeBarrel, updateExplosions,
};
})();
