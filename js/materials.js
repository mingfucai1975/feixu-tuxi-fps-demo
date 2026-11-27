/* =====================================================================
 * materials.js —— 程序化贴图与材质库（Canvas 生成，零外部图片资源）
 * ===================================================================== */
(function(){
"use strict";
const FPS = window.FPS = window.FPS || {};
const T = window.THREE;

function canvasTex(w, h, painter, repeat){
  const c = document.createElement("canvas"); c.width=w; c.height=h;
  painter(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  if(repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  return t;
}
function noisePatch(ctx,w,h,color,count,size,alpha){
  for(let i=0;i<count;i++){
    ctx.fillStyle = "rgba("+color+","+ (Math.random()*alpha).toFixed(3) +")";
    ctx.fillRect(Math.random()*w, Math.random()*h, Math.random()*size+1, Math.random()*size+1);
  }
}
const texConcrete = canvasTex(256,256,(ctx,w,h)=>{
  ctx.fillStyle="#8f8d86"; ctx.fillRect(0,0,w,h);
  noisePatch(ctx,w,h,"60,58,54",900,5,.25);
  noisePatch(ctx,w,h,"200,198,190",500,4,.2);
  ctx.strokeStyle="rgba(40,40,38,.4)"; ctx.lineWidth=2;
  for(let i=0;i<4;i++){ const y=i*h/4; ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke(); }
},[4,4]);
const texAsphalt = canvasTex(256,256,(ctx,w,h)=>{
  ctx.fillStyle="#4a4a4c"; ctx.fillRect(0,0,w,h);
  noisePatch(ctx,w,h,"20,20,22",1200,4,.35);
  noisePatch(ctx,w,h,"110,110,112",400,3,.2);
},[6,6]);
const texBuildingWall = (base,winColor)=> canvasTex(256,256,(ctx,w,h)=>{
  ctx.fillStyle=base; ctx.fillRect(0,0,w,h);
  noisePatch(ctx,w,h,"50,48,44",600,6,.25);
  noisePatch(ctx,w,h,"30,28,26",200,10,.3);
  for(let gx=0;gx<2;gx++)for(let gy=0;gy<2;gy++){
    const x=20+gx*118, y=20+gy*118, ww=100, wh=100;
    ctx.fillStyle="#1c2226"; ctx.fillRect(x,y,ww,wh);
    ctx.fillStyle=winColor; ctx.globalAlpha=.75; ctx.fillRect(x+4,y+4,ww-8,wh-8); ctx.globalAlpha=1;
    ctx.strokeStyle="#33322e"; ctx.lineWidth=4; ctx.strokeRect(x,y,ww,wh);
    ctx.strokeStyle="rgba(0,0,0,.5)"; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(x+ww/2,y); ctx.lineTo(x+ww/2,y+wh); ctx.stroke();
  }
},[2,2]);
const texMetal = color => canvasTex(128,128,(ctx,w,h)=>{
  ctx.fillStyle=color; ctx.fillRect(0,0,w,h);
  noisePatch(ctx,w,h,"90,50,25",300,6,.4);
  noisePatch(ctx,w,h,"30,30,30",200,5,.3);
  ctx.strokeStyle="rgba(0,0,0,.35)"; ctx.lineWidth=3;
  ctx.strokeRect(4,4,w-8,h-8);
},[1,1]);
const texCrate = canvasTex(128,128,(ctx,w,h)=>{
  ctx.fillStyle="#a07a4a"; ctx.fillRect(0,0,w,h);
  noisePatch(ctx,w,h,"60,40,20",300,4,.4);
  ctx.strokeStyle="#5c3d1e"; ctx.lineWidth=6; ctx.strokeRect(3,3,w-6,h-6);
  ctx.beginPath(); ctx.moveTo(0,0);ctx.lineTo(w,h); ctx.moveTo(w,0);ctx.lineTo(0,h);
  ctx.lineWidth=5; ctx.stroke();
});
const texGround = canvasTex(512,512,(ctx,w,h)=>{
  ctx.fillStyle="#6e6a5c"; ctx.fillRect(0,0,w,h);
  noisePatch(ctx,w,h,"40,44,34",1500,6,.3);
  noisePatch(ctx,w,h,"130,124,108",900,5,.3);
  noisePatch(ctx,w,h,"52,58,40",300,14,.25);
},[14,14]);

const M = {
  concrete : new T.MeshStandardMaterial({map:texConcrete, roughness:.92}),
  asphalt  : new T.MeshStandardMaterial({map:texAsphalt, roughness:.95}),
  ground   : new T.MeshStandardMaterial({map:texGround, roughness:1}),
  wallA    : new T.MeshStandardMaterial({map:texBuildingWall("#9a8f7c","#3a4a52"), roughness:.9}),
  wallB    : new T.MeshStandardMaterial({map:texBuildingWall("#7c8288","#2c3840"), roughness:.9}),
  metalDark: new T.MeshStandardMaterial({color:0x3a3f44, roughness:.6, metalness:.6}),
  rust     : new T.MeshStandardMaterial({map:texMetal("#8a4a2a"), roughness:.85, metalness:.3}),
  steel    : new T.MeshStandardMaterial({map:texMetal("#6a727a"), roughness:.55, metalness:.7}),
  crate    : new T.MeshStandardMaterial({map:texCrate, roughness:.9}),
  gunMetal : new T.MeshStandardMaterial({color:0x2b2b2e, roughness:.42, metalness:.85}),
  gunWood  : new T.MeshStandardMaterial({color:0x6e4324, roughness:.65}),
};

FPS.materials = { canvasTex, noisePatch, texConcrete, texAsphalt, texBuildingWall,
                  texMetal, texCrate, texGround, M };
})();
