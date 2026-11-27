/* =====================================================================
 * world.js —— 废弃工业园区场景搭建
 * 地面/路网/围墙/高楼/烟囱/中央可进入厂房/集装箱/木箱/油桶/车骸/路灯
 * ===================================================================== */
(function(){
"use strict";
const FPS = window.FPS = window.FPS || {};
const T = window.THREE;
const c = FPS.core;
const { M, texConcrete, texMetal } = FPS.materials;

function buildWorld(){
  const { MAP } = c;
  const scene=c.scene, solid=c.solid, addCollider=c.addCollider, solidMeshes=c.solidMeshes, barrels=c.barrels;

  /* ---------- 地面 ---------- */
  const ground=new T.Mesh(new T.PlaneGeometry(MAP*2,MAP*2),M.ground);
  ground.rotation.x=-Math.PI/2; ground.receiveShadow=true;
  scene.add(ground); solidMeshes.push(ground);

  /* ---------- 道路 ---------- */
  function road(x,z,w,l,rot){
    const r=new T.Mesh(new T.PlaneGeometry(w,l),M.asphalt);
    r.rotation.x=-Math.PI/2; if(rot) r.rotation.z=Math.PI/2;
    r.position.set(x,0.02,z); r.receiveShadow=true;
    scene.add(r); solidMeshes.push(r);
  }
  road(0,0,14,MAP*1.7,false); road(0,0,MAP*1.7,14,false);
  road(-60,0,8,MAP*1.2,false); road(60,0,8,MAP*1.2,false);
  road(0,-60,8,MAP*1.2,true);  road(0,60,8,MAP*1.2,true);

  /* ---------- 围墙 ---------- */
  const wallMat=new T.MeshStandardMaterial({map:texConcrete,roughness:.95,color:0x9aa0a6});
  [[0,-MAP,MAP*2,1.2],[0,MAP,MAP*2,1.2],[-MAP,0,1.2,MAP*2],[MAP,0,1.2,MAP*2]].forEach(([x,z,sx,sz])=>{
    const m=new T.Mesh(new T.BoxGeometry(sx,6,sz),wallMat);
    m.position.set(x,3,z); solid(m);
  });

  /* ---------- 主体建筑群 ---------- */
  function building(x,z,w,d,h,mat){
    const b=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
    b.position.set(x,h/2,z); solid(b);
    const trim=new T.Mesh(new T.BoxGeometry(w+0.6,0.5,d+0.6),M.metalDark);
    trim.position.set(x,h+0.25,z); solid(trim,false);
  }
  building(-90,-90,40,30,16,M.wallA);
  building( 90,-85,34,26,12,M.wallB);
  building(-85, 88,30,34,14,M.wallA);
  building( 92, 90,36,30,10,M.wallB);
  building(-40,-160,60,20,9,M.wallB);
  building( 45, 158,52,18,9,M.wallA);
  const chimney=new T.Mesh(new T.CylinderGeometry(5,6.5,34,16),M.rust);
  chimney.position.set(120,17,20); solid(chimney);

  /* ---------- ★ 可进入的中央厂房（室内场景） ---------- */
  (function(){
    const W=36,D=26,H=7,THK=0.8;
    const wm=new T.MeshStandardMaterial({map:texConcrete,roughness:.9,color:0xb0aca0});
    const fm=new T.MeshStandardMaterial({map:texConcrete,roughness:.95,color:0x777470});
    const fl=new T.Mesh(new T.BoxGeometry(W,0.3,D),fm);
    fl.position.set(0,0.15,0); solid(fl,false);
    const roof=new T.Mesh(new T.BoxGeometry(W+1,0.6,D+1),M.metalDark);
    roof.position.set(0,H+0.3,0); solid(roof);
    function wallSeg(x,z,len){
      const m=new T.Mesh(new T.BoxGeometry(len,H,THK),wm);
      m.position.set(x,H/2,z); solid(m);
    }
    // 南北墙各留 6m 门洞（覆盖 -18~-3 与 3~18）
    wallSeg(-10.5,-D/2,15); wallSeg(10.5,-D/2,15);
    wallSeg(-10.5, D/2,15); wallSeg(10.5, D/2,15);
    // 东西墙
    const ew1=new T.Mesh(new T.BoxGeometry(THK,H,D),wm); ew1.position.set(-W/2,H/2,0); solid(ew1);
    const ew2=new T.Mesh(new T.BoxGeometry(THK,H,D),wm); ew2.position.set( W/2,H/2,0); solid(ew2);
    // 室内立柱
    for(const px of [-10,0,10]){
      const col=new T.Mesh(new T.BoxGeometry(1.4,H,1.4),wm);
      col.position.set(px,H/2,0); solid(col);
    }
    // 货架
    const shelf=new T.Mesh(new T.BoxGeometry(10,3.2,2),M.steel);
    shelf.position.set(-11,1.6,-8); solid(shelf);
    const shelf2=shelf.clone(); shelf2.position.set(11,1.6,8); solid(shelf2);
    // 木箱
    for(const [cx,cz] of [[5,-8],[6.5,-8.4],[5.4,-6.6],[-6,7]]){
      const cr=new T.Mesh(new T.BoxGeometry(1.6,1.6,1.6),M.crate);
      cr.position.set(cx,0.95,cz); cr.rotation.y=Math.random()*.6; solid(cr);
    }
    // 吊灯
    const lamp=new T.PointLight(0xffe9b0,1.2,40,2);
    lamp.position.set(0,H-1,0); scene.add(lamp);
    const bulb=new T.Mesh(new T.SphereGeometry(0.25,8,8),new T.MeshBasicMaterial({color:0xfff2c0}));
    bulb.position.copy(lamp.position); scene.add(bulb);
    const sign=new T.PointLight(0xff3020,.8,18,2);
    sign.position.set(0,3.2,-D/2-1); scene.add(sign);
  })();

  /* ---------- 集装箱群 ---------- */
  const containerColors=[0xc0392b,0x276fbf,0xd68910,0x2e8b57,0x7d5ba6,0x95a5a6];
  function container(x,z,rotY,colorIdx,stack){
    const geo=new T.BoxGeometry(12,2.6,2.8);
    for(let i=0;i<stack;i++){
      const hex=containerColors[(colorIdx+i)%containerColors.length].toString(16).padStart(6,"0");
      const mat=new T.MeshStandardMaterial({map:texMetal("#"+hex),roughness:.7,metalness:.4});
      const box=new T.Mesh(geo,mat);
      box.position.set(x,1.3+i*2.6,z); box.rotation.y=rotY;
      solid(box);
    }
  }
  container(-30,-28,0.2,0,2); container(-44,-26,0.2,1,1); container(-36,-21,Math.PI/2,2,1);
  container( 34, 30,-0.15,3,2); container( 46, 33,-0.15,4,1); container( 40, 24,Math.PI/2,5,1);
  container(-55, 40,0.5,1,1); container(-64, 44,0.5,3,2);
  container( 55,-40,-0.4,0,1); container( 64,-44,-0.4,2,2);
  container( 30,-55,0.9,4,1); container(-28,-60,0.1,5,1);

  /* ---------- 木箱 / 路障 ---------- */
  function crate(x,z,s,ry){
    const cr=new T.Mesh(new T.BoxGeometry(s,s,s),M.crate);
    cr.position.set(x,s/2+0.15,z); cr.rotation.y=ry||0; solid(cr);
  }
  crate(8,-20,1.8,.3); crate(10,-22.5,1.4,1.1); crate(9,-21,1.2,.2); crate(9.2,-21.2,1.0,0);
  crate(-14,15,1.8,.7); crate(-16,17,1.5,.1);
  crate(22,-8,2,1.2); crate(24.5,-9,1.5,0);
  crate(-24,52,2,.5); crate(-22,50,1.6,1);
  crate(18,45,1.9,.9); crate(-50,-8,2,.2); crate(48,12,1.8,.6); crate(-8,70,2,.4); crate(6,-70,2,1.3);
  function barrier(x,z,ry){
    const b=new T.Mesh(new T.BoxGeometry(4,1.2,0.9),M.concrete);
    b.position.set(x,0.75,z); b.rotation.y=ry; solid(b);
  }
  barrier(6,-35,.3); barrier(8.5,-36,.3);
  barrier(-12,30,.8); barrier(-14.8,31.4,.8);
  barrier(30,-14,1.2); barrier(28.6,-12.2,1.2);
  barrier(-38,14,.1); barrier(50,-20,.5);

  /* ---------- ★ 爆炸油桶 ---------- */
  function barrel(x,z){
    const b=new T.Mesh(new T.CylinderGeometry(0.55,0.55,1.5,14),M.rust.clone());
    b.material.color=new T.Color(0xb03020);
    b.position.set(x,0.85,z); b.castShadow=b.receiveShadow=true;
    scene.add(b); solidMeshes.push(b);
    const ring=new T.Mesh(new T.CylinderGeometry(0.58,0.58,0.15,14),
      new T.MeshStandardMaterial({color:0xefe25a,roughness:.6}));
    ring.position.set(x,1.0,z); scene.add(ring);
    addCollider(x,0.85,z,1.1,1.6,1.1);
    barrels.push({mesh:b,hp:30,pos:new T.Vector3(x,0.8,z),dead:false,ring});
    b.userData.barrelIdx=barrels.length-1;
  }
  barrel(10,-19.8); barrel(-13,16.5); barrel(23,-7.3); barrel(-23.4,51); barrel(35,25.5);
  barrel(-33,-25.5); barrel(57,-38.5); barrel(17,44); barrel(-52,-9.5); barrel(5,-71);
  barrel(0,-11); barrel(-4,9); barrel(38,10);

  /* ---------- 废弃车辆残骸 ---------- */
  function wreck(x,z,ry){
    const g=new T.Group();
    const body=new T.Mesh(new T.BoxGeometry(4.4,1.3,2),M.rust); body.position.y=0.9;
    const cab =new T.Mesh(new T.BoxGeometry(2.2,1,1.8),M.rust); cab.position.set(-0.4,2,0);
    g.add(body,cab); g.position.set(x,0,z); g.rotation.y=ry;
    g.traverse(o=>{ if(o.isMesh){ o.castShadow=o.receiveShadow=true; solidMeshes.push(o); } });
    scene.add(g);
    addCollider(x,1,z,4.6,2.4,2.2);
  }
  wreck(-18,-38,.7); wreck(26,18,2.2); wreck(-45,22,1.1); wreck(12,62,2.8);

  /* ---------- 路灯（动态点光源） ---------- */
  function streetLamp(x,z){
    const pole=new T.Mesh(new T.CylinderGeometry(0.15,0.2,7,8),M.metalDark);
    pole.position.set(x,3.5,z); pole.castShadow=true; scene.add(pole);
    const head=new T.Mesh(new T.BoxGeometry(1.4,0.3,0.5),M.metalDark);
    head.position.set(x,7,z); scene.add(head);
    const glow=new T.Mesh(new T.PlaneGeometry(1.1,0.25),new T.MeshBasicMaterial({color:0xfff0c0}));
    glow.position.set(x,6.83,z); glow.rotation.x=-Math.PI/2; scene.add(glow);
    const light=new T.PointLight(0xffe2a0,.9,30,2);
    light.position.set(x,6.6,z); scene.add(light);
  }
  streetLamp(-8,-40); streetLamp(8,40); streetLamp(-40,8); streetLamp(40,-8); streetLamp(0,0);

  /* ---------- 光照 ---------- */
  scene.add(new T.HemisphereLight(0xbcc8d8,0x5a5648,.55));
  const sun=new T.DirectionalLight(0xfff2dd,1.15);
  sun.position.set(80,120,50);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.camera.left=-140; sun.shadow.camera.right=140;
  sun.shadow.camera.top=140;   sun.shadow.camera.bottom=-140;
  sun.shadow.camera.far=400;   sun.shadow.bias=-0.0005;
  scene.add(sun);

  /* ---------- 远景塔吊剪影 ---------- */
  const craneMat=new T.MeshStandardMaterial({color:0xb3382a,roughness:.8});
  const tower=new T.Mesh(new T.BoxGeometry(2.5,40,2.5),craneMat);
  tower.position.set(150,20,-140); scene.add(tower);
  const arm=new T.Mesh(new T.BoxGeometry(46,1.6,1.6),craneMat);
  arm.position.set(160,39,-140); scene.add(arm);
}

FPS.world = { buildWorld };
})();
