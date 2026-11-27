/* =====================================================================
 * core.js —— 场景、渲染器、全局共享状态、碰撞工具
 * 所有模块共享 window.FPS 命名空间，避免 ES Module 在 file:// 下的 CORS 限制
 * ===================================================================== */
(function(){
"use strict";
const FPS = window.FPS = window.FPS || {};
const T = window.THREE;

const MAP = 220;    // 园区半边长（米）
const EYE = 1.62;   // 玩家视点高度

/* ---------- 渲染基础 ---------- */
const scene = new T.Scene();
scene.background = new T.Color(0x9fb2c8);
scene.fog = new T.Fog(0x9fb2c8, 60, 260);

const camera = new T.PerspectiveCamera(75, innerWidth/innerHeight, 0.1, 500);
camera.rotation.order = "YXZ";
camera.position.set(0, EYE, 30);
scene.add(camera);

const renderer = new T.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.getElementById("game").appendChild(renderer.domElement);

/* ---------- 共享数据容器 ---------- */
const colliders      = [];  // AABB 碰撞盒 {min,max}
const solidMeshes    = [];  // 参与射线检测的实体（墙/箱/地面）
const enemyHitMeshes = [];  // 敌人可命中部位
const barrels        = [];  // 爆炸油桶
const enemies        = [];  // 敌人实例
const particles      = [];  // 粒子系统
const tracers        = [];  // 曳光弹
const shells         = [];  // 抛出的弹壳
const decals         = [];  // 弹痕贴片
const explosions     = [];  // 爆炸冲击环
const explosionLights= [];  // 爆炸火光

const player = {
  pos: new T.Vector3(0,0,30),
  vel: new T.Vector3(),
  yaw: 0, pitch: 0,
  hp: 100, maxHp: 100,
  onGround: true, dead: false,
  radius: 0.42, height: 1.75,
  lastStep: 0,
};
const gun = { mag:30, magSize:30, reserve:120, fireInterval:0.105,
              reloading:false, reloadT:0, lastShot:0 };
const keys = {};
const raycaster = new T.Raycaster();
const clock = new T.Clock();

// 可变标量集中存放（跨多个模块读写）
const G = {
  locked:false, started:false, mouseDown:false,
  wave:0, kills:0, sens:1.0,
  recoilPitch:0, recoilRoll:0, weaponKick:0,
  headBob:0, tiltT:0, shake:0, regenT:0,
};

/* ---------- 碰撞工具 ---------- */
function addCollider(cx,cy,cz,sx,sy,sz){
  colliders.push({
    min:{x:cx-sx/2, y:cy-sy/2, z:cz-sz/2},
    max:{x:cx+sx/2, y:cy+sy/2, z:cz+sz/2}
  });
}
function solid(mesh, collide=true, sy=null, sz=null){
  mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh); solidMeshes.push(mesh);
  if(collide){
    const b = new T.Box3().setFromObject(mesh);
    addCollider((b.min.x+b.max.x)/2, (b.min.y+b.max.y)/2, (b.min.z+b.max.z)/2,
      b.max.x-b.min.x, sy!==null?sy:b.max.y-b.min.y, sz!==null?sz:b.max.z-b.min.z);
  }
  return mesh;
}
function collidesAt(p, r, h){
  for(const c of colliders){
    // 允许跨上 0.4m 以内的台阶（低矮平台由 groundHeightAt 抬升）
    if(p.x+r > c.min.x && p.x-r < c.max.x && p.z+r > c.min.z && p.z-r < c.max.z &&
       p.y < c.max.y - 0.4 && p.y+h > c.min.y + 0.05) return true;
  }
  return false;
}
function groundHeightAt(p, r){
  let g = 0;
  for(const c of colliders){
    if(p.x+r > c.min.x && p.x-r < c.max.x && p.z+r > c.min.z && p.z-r < c.max.z){
      if(c.max.y <= p.y + 0.45 && c.max.y > g) g = c.max.y;
    }
  }
  return g;
}

FPS.core = {
  MAP, EYE, scene, camera, renderer, raycaster, clock,
  colliders, solidMeshes, enemyHitMeshes, barrels, enemies,
  particles, tracers, shells, decals, explosions, explosionLights,
  player, gun, keys, G,
  addCollider, solid, collidesAt, groundHeightAt,
};
})();
