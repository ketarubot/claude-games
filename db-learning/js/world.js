/* ============================================================
   3D 월드 — 작은 방(구역) 4개가 북쪽으로 이어진 하나의 큰 방
   - 구역 k의 중심 z = -24*k, 크기 24×24. 인접 구역은 벽 하나를 공유하고 가운데에 문이 있다.
   - 게임 상태(G, S, R …)는 game.js에 있고, 이 파일은 실행 시점에만 읽는다.
   ============================================================ */
const ZP = 24;
const THEMES = [
  { key:"server",  acc:0x3dff8c, css:"#3dff8c", dim:"#3aa56d", body:0x10211a, leaf:0x24473a, dark:0x0a1310, name:"정전된 서버룸" },
  { key:"lab",     acc:0x6cd2ff, css:"#6cd2ff", dim:"#4a9cc4", body:0x10222c, leaf:0x1f4a5c, dark:0x08141a, name:"분석 연구실" },
  { key:"console", acc:0xffc15a, css:"#ffc15a", dim:"#c9963c", body:0x261f0e, leaf:0x5a4a1c, dark:0x141007, name:"콘솔 관제실" },
  { key:"core",    acc:0xff6aa8, css:"#ff6aa8", dim:"#c45288", body:0x2a0f1e, leaf:0x5a1f3e, dark:0x14060e, name:"코어 반응로" }
];
const MOVE_KEYS = ["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"];
let W = null;
function stop3D(){
  if(!W) return;
  cancelAnimationFrame(W.raf);
  window.removeEventListener("resize", W.onResize);
  try{ W.renderer.dispose(); }catch(e){}
  W = null;
}

/* ---------- 캔버스 텍스처 ---------- */
function canvasTex(w, hgt, draw){
  const c = document.createElement("canvas"); c.width = w; c.height = hgt;
  const tex = new THREE.CanvasTexture(c);
  draw(c.getContext("2d"), w, hgt);
  tex.needsUpdate = true;
  return { c, tex, redraw:(fn)=>{ fn(c.getContext("2d"), w, hgt); tex.needsUpdate = true; } };
}
function repTex(w, hgt, draw){
  const t = canvasTex(w,hgt,draw).tex; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function scaleUV(geo, su, sv){
  const a = geo.attributes.uv; for(let i=0;i<a.count;i++) a.setXY(i, a.getX(i)*su, a.getY(i)*sv);
  a.needsUpdate = true;
}
const lam = c => new THREE.MeshLambertMaterial({color:c});
const bas = c => new THREE.MeshBasicMaterial({color:c});
const mbox = (w,hh,d,mat,x,y,z)=>{ const b = new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),mat); b.position.set(x,y,z); return b; };

function floorTexture(key){
  if(key==="core") return canvasTex(512,512,(x,w,hh)=>{
    x.fillStyle="#1a0914"; x.fillRect(0,0,w,hh);
    for(let r=40;r<260;r+=30){ x.strokeStyle = (r===130||r===250) ? "#ff6aa8" : "#4a1633"; x.lineWidth = (r===130||r===250) ? 3 : 2; x.beginPath(); x.arc(256,256,r,0,Math.PI*2); x.stroke(); }
    x.strokeStyle="#33102a"; x.lineWidth=2;
    for(let i=0;i<24;i++){ const a=i*Math.PI/12; x.beginPath(); x.moveTo(256+Math.cos(a)*30,256+Math.sin(a)*30); x.lineWidth=2; x.lineTo(256+Math.cos(a)*250,256+Math.sin(a)*250); x.stroke(); }
    x.strokeStyle="#ff6aa8"; x.lineWidth=6; x.strokeRect(3,3,w-6,hh-6);
  }).tex;
  return repTex(256,256,(x,w,hh)=>{
    if(key==="server"){
      x.fillStyle="#0b1b15"; x.fillRect(0,0,w,hh);
      x.strokeStyle="#1f4634"; x.lineWidth=2; for(let i=0;i<=w;i+=64){ x.beginPath(); x.moveTo(i,0); x.lineTo(i,hh); x.stroke(); x.beginPath(); x.moveTo(0,i); x.lineTo(w,i); x.stroke(); }
      x.fillStyle="#2c6a4a"; for(let i=0;i<w;i+=64) for(let j=0;j<hh;j+=64){ x.fillRect(i+30,j+30,4,4); }
    } else if(key==="lab"){
      for(let i=0;i<2;i++) for(let j=0;j<2;j++){ x.fillStyle=(i+j)%2?"#0e2d40":"#0a2030"; x.fillRect(i*128,j*128,128,128); }
      x.strokeStyle="#1a6a8a"; x.lineWidth=2; x.strokeRect(1,1,w-2,hh-2); x.beginPath(); x.moveTo(128,0); x.lineTo(128,hh); x.moveTo(0,128); x.lineTo(w,128); x.stroke();
    } else {
      x.fillStyle="#1c1810"; x.fillRect(0,0,w,hh);
      x.strokeStyle="#3a3216"; x.lineWidth=3; x.strokeRect(2,2,128,128); x.strokeRect(130,2,124,128); x.strokeRect(2,130,128,124); x.strokeRect(130,130,124,124);
      x.fillStyle="#6b5a28"; [[10,10],[120,10],[10,120],[120,120],[138,10],[246,10],[138,120],[246,120],[10,138],[120,138],[10,246],[120,246],[138,138],[246,138],[138,246],[246,246]].forEach(([a,b])=>{ x.beginPath(); x.arc(a,b,4,0,7); x.fill(); });
    }
  });
}
function wallTexture(key){
  return repTex(256,128,(x,w,hh)=>{
    if(key==="server"){
      x.fillStyle="#123629"; x.fillRect(0,0,w,hh);
      x.fillStyle="#0a1f17"; x.fillRect(0,0,w,12); x.fillRect(0,0,3,hh); x.fillRect(125,0,3,hh);
      [40,66].forEach(y=>{ x.fillStyle="#0b1c15"; x.fillRect(0,y,w,14); x.fillStyle="#2f7a55"; x.fillRect(0,y+2,w,2); });
      x.fillStyle="#3dff8c"; x.fillRect(60,102,6,6); x.fillStyle="#ffc15a"; x.fillRect(80,102,6,6); x.fillStyle="#3dff8c"; x.fillRect(190,102,6,6);
    } else if(key==="lab"){
      x.fillStyle="#0f3a4f"; x.fillRect(0,0,w,hh);
      [[8,8],[136,8]].forEach(([a,b])=>{ x.fillStyle="rgba(108,210,255,.14)"; x.fillRect(a,b,112,112); x.strokeStyle="#6cd2ff"; x.lineWidth=2; x.strokeRect(a,b,112,112);
        x.strokeStyle="rgba(180,235,255,.35)"; x.lineWidth=3; x.beginPath(); x.moveTo(a+20,b+100); x.lineTo(a+60,b+12); x.stroke(); });
    } else if(key==="console"){
      x.fillStyle="#38300f"; x.fillRect(0,0,w,hh);
      x.strokeStyle="#6b5a1c"; x.lineWidth=3; x.strokeRect(6,22,116,98); x.strokeRect(134,22,116,98);
      ["#ffc15a","#3dff8c","#ff5c7a","#6cd2ff"].forEach((c,i)=>{ x.fillStyle=c; x.fillRect(12+i*16,6,10,8); x.fillRect(140+i*16,6,10,8); });
    } else {
      x.fillStyle="#2a0e1c"; x.fillRect(0,0,w,hh);
      x.fillStyle="#12060d"; x.fillRect(0,96,w,32);
      x.fillStyle="#ff6aa8"; for(let i=-2;i<12;i++){ x.beginPath(); x.moveTo(i*32,128); x.lineTo(i*32+16,128); x.lineTo(i*32+32,96); x.lineTo(i*32+16,96); x.fill(); }
      x.strokeStyle="#5a1f3e"; x.lineWidth=2; for(let i=0;i<w;i+=32){ x.beginPath(); x.moveTo(i,0); x.lineTo(i,90); x.stroke(); }
    }
  });
}

/* ---------- 터미널·단서·상자 그리기 ---------- */
function drawTerm(t, state){
  t.state = state;
  t.ct.redraw((x,w,hh)=>{
    const col = state==="ok" ? "#3dff8c" : state==="bad" ? "#ff5c7a" : state==="near" ? "#ffffff" : t.th.dim;
    x.fillStyle = "#04100b"; x.fillRect(0,0,w,hh);
    x.strokeStyle = col; x.lineWidth = 8; x.strokeRect(4,4,w-8,hh-8);
    x.fillStyle = col; x.textAlign = "center";
    x.font = "bold 62px monospace"; x.fillText(String(t.idx+1).padStart(2,"0"), w/2, 74);
    x.font = "46px sans-serif"; x.fillText(state==="ok" ? "🔓" : "🔒", w/2, 134);
    x.font = "bold 17px monospace"; x.fillText(state==="ok" ? "UNLOCKED" : state==="bad" ? "FAILED" : state==="near" ? "[ E ] ACCESS" : "LOCKED", w/2, 172);
  });
}
function drawBoard(cl, got, near){
  cl.ct.redraw((x,w,hh)=>{
    const col = got ? "#5fae80" : "#ffe27a";
    x.fillStyle = "#0b140f"; x.fillRect(0,0,w,hh);
    x.strokeStyle = near ? "#ffffff" : col; x.lineWidth = 8; x.strokeRect(4,4,w-8,hh-8);
    x.fillStyle = col; x.textAlign = "center";
    let fs = 34; x.font = `bold ${fs}px sans-serif`;
    while(x.measureText(cl.kind).width > w-30 && fs > 16){ fs -= 2; x.font = `bold ${fs}px sans-serif`; }
    x.fillText(cl.kind, w/2, 56);
    x.font = "52px sans-serif"; x.fillText(got ? "✅" : "🔎", w/2, 122);
    x.font = "bold 16px monospace"; x.fillText(got ? "NOTED" : "CLUE  [ E ]", w/2, 158);
  });
  if(cl.mk) cl.mk.redraw((x,w,hh)=>{
    x.clearRect(0,0,w,hh);
    x.beginPath(); x.arc(w/2,hh/2,54,0,7); x.fillStyle = got ? "rgba(40,90,60,.85)" : "rgba(255,226,122,.95)"; x.fill();
    x.fillStyle = got ? "#9fe0b8" : "#2a1f00"; x.font = "bold 84px sans-serif"; x.textAlign = "center"; x.fillText(got ? "✓" : "?", w/2, hh/2+30);
  });
}
function drawChest(b, open){
  b.ct.redraw((x,w,hh)=>{
    x.fillStyle = open ? "#1b2a10" : "#1a1208"; x.fillRect(0,0,w,hh);
    x.strokeStyle = open ? "#7dffb0" : "#ffe27a"; x.lineWidth = 8; x.strokeRect(4,4,w-8,hh-8);
    x.fillStyle = open ? "#7dffb0" : "#ffe27a"; x.textAlign = "center";
    x.font = "bold 50px monospace"; x.fillText(open ? "OPEN" : "LOCK "+String(b.lockedBy+1).padStart(2,"0"), w/2, 86);
    x.font = "46px sans-serif"; x.fillText(open ? "📦" : "🔒", w/2, 146);
  });
  b.lamp.material.color.setHex(open ? 0x3dff8c : 0xff5c7a);
}

function makeChar(acc){
  const g = new THREE.Group();
  const suit = lam(0x1d3d30), skin = lam(0xf0d2b0), dark = lam(0x0b1612);
  g.add(mbox(0.74,0.95,0.42,suit,0,1.3,0));
  g.add(mbox(0.5,0.06,0.44,bas(acc),0,1.5,0));
  g.add(mbox(0.18,0.18,0.02,bas(acc),0,1.28,0.22));
  g.add(mbox(0.52,0.52,0.52,skin,0,2.0,0));
  g.add(mbox(0.58,0.3,0.58,dark,0,2.2,-0.02));
  g.add(mbox(0.1,0.1,0.02,dark,-0.12,2.02,0.27));
  g.add(mbox(0.1,0.1,0.02,dark,0.12,2.02,0.27));
  const limb = (w,len,m,x,y)=>{ const p = new THREE.Group(); p.position.set(x,y,0); p.add(mbox(w,len,w,m,0,-len/2,0)); g.add(p); return p; };
  g.userData = { armL:limb(0.22,0.85,suit,-0.5,1.72), armR:limb(0.22,0.85,suit,0.5,1.72), legL:limb(0.3,0.9,dark,-0.2,0.9), legR:limb(0.3,0.9,dark,0.2,0.9) };
  return g;
}

/* ---------- 구역 만들기 ---------- */
// 터미널 14칸: 북쪽(문 왼쪽 2·오른쪽 2) → 동쪽(북→남 5) → 서쪽(남→북 5), 시계 방향
const SLOTS = [[-9.2,-11.6,0],[-6.3,-11.6,0],[6.3,-11.6,0],[9.2,-11.6,0]]
  .concat([-8,-4,0,4,8].map(z=>[11.6,z,-Math.PI/2]))
  .concat([8,4,0,-4,-8].map(z=>[-11.6,z,Math.PI/2]));
// 열린 단서 판(벽 터미널 사이 빈 곳)
const BOARD_SPOTS = [[-11.85,-6,Math.PI/2],[11.85,-6,-Math.PI/2],[-11.85,-2,Math.PI/2],[11.85,-2,-Math.PI/2],[-11.85,2,Math.PI/2],[11.85,2,-Math.PI/2],[-11.85,6,Math.PI/2],[11.85,6,-Math.PI/2]];
// 잠긴 상자 놓는 자리(가운데 통로 바깥쪽)
const CHEST_SPOTS = [[-3.9,-5],[3.9,-1],[-3.9,4]];

function wallRun(g, th, wallMat, a0, a1, fixed, axis, ry){
  const w = a1-a0, c = (a0+a1)/2;
  const geo = new THREE.PlaneGeometry(w,4.4); scaleUV(geo, w/6, 1);
  const px = axis==="x" ? c : fixed, pz = axis==="x" ? fixed : c;
  const m = new THREE.Mesh(geo, wallMat); m.position.set(px,2.2,pz); m.rotation.y = ry; g.add(m);
  const nx = Math.sin(ry), nz = Math.cos(ry);
  [0.35,4.0].forEach(y=>{
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w,0.14), bas(th.acc));
    s.position.set(px+nx*0.03, y, pz+nz*0.03); s.rotation.y = ry; g.add(s);
  });
}
function wallWithGap(g, th, wallMat, z, ry){
  wallRun(g, th, wallMat, -12, -2.4, z, "x", ry);
  wallRun(g, th, wallMat, 2.4, 12, z, "x", ry);
  const geo = new THREE.PlaneGeometry(4.8,0.7); scaleUV(geo, 0.8, 1);
  const l = new THREE.Mesh(geo, wallMat); l.position.set(0,4.05,z); l.rotation.y = ry; g.add(l);
}

function buildZone(scene, k, cfg, nZones){
  const th = THEMES[cfg.theme];
  const cz = -ZP*k;
  const g = new THREE.Group(); g.position.set(0,0,cz); scene.add(g);
  const Z = { k, cz, th, terms:[], clues:[], boxes:[], obst:[], anim:[], door:null, n:cfg.n };
  const addObst = (x,z,hw,hd)=>Z.obst.push({x, z:cz+z, hw, hd});

  // 바닥 / 벽
  const floorTex = floorTexture(th.key);
  const fgeo = new THREE.PlaneGeometry(24,24); if(th.key!=="core") scaleUV(fgeo, 6, 6);
  const floor = new THREE.Mesh(fgeo, new THREE.MeshLambertMaterial({map:floorTex})); floor.rotation.x = -Math.PI/2; g.add(floor);
  const wallMat = new THREE.MeshLambertMaterial({map:wallTexture(th.key)});
  wallWithGap(g, th, wallMat, -12, 0);                       // 북쪽 (문)
  if(k>0) wallWithGap(g, th, wallMat, 12, Math.PI);          // 남쪽 (이전 구역으로 가는 문)
  else wallRun(g, th, wallMat, -12, 12, 12, "x", Math.PI);
  wallRun(g, th, wallMat, -12, 12, -12, "z", Math.PI/2);     // 서쪽
  wallRun(g, th, wallMat, -12, 12, 12, "z", -Math.PI/2);     // 동쪽

  // 조명
  const pl = new THREE.PointLight(th.acc, 0.85, 26); pl.position.set(0,5.5,0); g.add(pl);

  // 북쪽 문 (구역 k → k+1, 마지막 구역은 출구)
  const asm = new THREE.Group(); asm.position.set(0,0,-12); g.add(asm);
  const darkM = lam(th.dark);
  asm.add(mbox(0.3,3.7,0.5,darkM,-2.55,1.85,0)); asm.add(mbox(0.3,3.7,0.5,darkM,2.55,1.85,0)); asm.add(mbox(5.4,0.3,0.5,darkM,0,3.55,0));
  const leafM = lam(th.leaf);
  const dl = mbox(2.4,3.4,0.25,leafM,-1.2,1.7,0), dr = mbox(2.4,3.4,0.25,leafM,1.2,1.7,0);
  asm.add(dl); asm.add(dr);
  const isExit = k === nZones-1;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.6,3.5), bas(0x021008)); glow.position.set(0,1.75,-0.3); glow.rotation.y = 0; asm.add(glow);
  const light = mbox(0.9,0.2,0.1,bas(0xffc15a),0,3.55,0.3); asm.add(light);
  const signT = canvasTex(512,64,(x,w,hh)=>{
    x.fillStyle="#04100b"; x.fillRect(0,0,w,hh); x.strokeStyle=th.css; x.lineWidth=5; x.strokeRect(3,3,w-6,hh-6);
    x.fillStyle=th.css; x.textAlign="center"; x.font="bold 30px monospace";
    x.fillText(cfg.exitLabel || (isExit ? "EXIT — 탈출구" : `ZONE ${k+1} → ZONE ${k+2}`), w/2, 43);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.8,0.6), new THREE.MeshBasicMaterial({map:signT.tex}));
  sign.position.set(0,4.05,0.05); asm.add(sign);
  Z.door = { asm, l:dl, r:dr, light, glow, open:0, opening:false, wz:cz-12 };

  // 터미널
  const bodyM = lam(th.body);
  for(let i=0;i<cfg.n;i++){
    const [x,z,ry] = SLOTS[Math.floor(i*14/cfg.n)];
    const tg = new THREE.Group(); tg.position.set(x,0,z); tg.rotation.y = ry;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9,1.9,0.7), bodyM); body.position.y = 0.95; tg.add(body);
    const ct = canvasTex(256,192,()=>{});
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.2), new THREE.MeshBasicMaterial({map:ct.tex}));
    scr.position.set(0,1.15,0.36); scr.rotation.x = -0.12; tg.add(scr);
    tg.add(mbox(2.1,0.12,0.9,bas(th.acc),0,0.06,0));
    if(th.key==="lab") tg.add(mbox(1.9,0.06,0.72,bas(0xbfeaff),0,1.92,0));
    if(th.key==="console") tg.add(mbox(0.2,0.2,0.2,bas(0xffc15a),0.8,2.0,0));
    if(th.key==="core"){ tg.add(mbox(0.16,0.5,0.16,bas(0xff6aa8),-0.85,2.15,0)); tg.add(mbox(0.16,0.5,0.16,bas(0xff6aa8),0.85,2.15,0)); }
    g.add(tg);
    const holo = new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.125), new THREE.MeshBasicMaterial({map:ct.tex,transparent:true,opacity:0.96}));
    holo.position.set(x,2.75,z); holo.rotation.x = -0.95; g.add(holo);
    const t = { idx:i, x, z:cz+z, ct, th, state:"" };
    drawTerm(t,"pending"); Z.terms.push(t);
  }

  // 열린 단서 판 + 잠긴 상자
  let bi = 0, ci = 0;
  (cfg.clues||[]).forEach(c=>{
    if(c.lockedBy == null){
      const [x,z,ry] = BOARD_SPOTS[bi++ % BOARD_SPOTS.length];
      const bg = new THREE.Group(); bg.position.set(x,0,z); bg.rotation.y = ry;
      const ct = canvasTex(256,176,()=>{});
      bg.add(mbox(1.7,1.25,0.1,lam(0x1a1a10),0,1.75,0));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.03), new THREE.MeshBasicMaterial({map:ct.tex})); face.position.set(0,1.75,0.06); bg.add(face);
      bg.add(mbox(0.12,1.2,0.12,darkM,-0.6,0.6,0.0)); bg.add(mbox(0.12,1.2,0.12,darkM,0.6,0.6,0.0));
      g.add(bg);
      const mk = canvasTex(128,128,()=>{});
      const mkm = new THREE.Mesh(new THREE.PlaneGeometry(0.8,0.8), new THREE.MeshBasicMaterial({map:mk.tex,transparent:true,depthWrite:false}));
      mkm.position.set(x + (x<0?0.9:-0.9),3.0,z); mkm.rotation.x = -0.95; g.add(mkm);
      const cl = { cid:c.id, kind:c.kind, x:x + (x<0?0.9:-0.9), z:cz+z, ct, mk, got:false };
      drawBoard(cl,false);
      const ph = bi; Z.anim.push(tm=>{ mkm.position.y = 3.0 + Math.sin(tm*2.4+ph)*0.1; });
      Z.clues.push(cl);
    } else {
      const [x,z] = CHEST_SPOTS[ci++ % CHEST_SPOTS.length];
      const cg = new THREE.Group(); cg.position.set(x,0,z); g.add(cg);
      cg.add(mbox(1.5,0.7,1.0,lam(0x3b2f12),0,0.35,0));
      cg.add(mbox(1.56,0.12,1.06,bas(th.acc),0,0.6,0));
      const lid = new THREE.Group(); lid.position.set(0,0.72,-0.5); cg.add(lid);
      lid.add(mbox(1.5,0.22,1.0,lam(0x4a3a16),0,0.11,0.5));
      const ct = canvasTex(256,176,()=>{});
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.2,0.8), new THREE.MeshBasicMaterial({map:ct.tex})); lab.rotation.x = -Math.PI/2; lab.position.set(0,0.23,0.5); lid.add(lab);
      const lamp = mbox(0.2,0.14,0.06,bas(0xff5c7a),0,0.5,0.54); cg.add(lamp);
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(1.3,0.85), bas(0xffe27a)); inner.rotation.x = -Math.PI/2; inner.position.set(0,0.7,0); inner.visible = false; cg.add(inner);
      const b = { cid:c.id, kind:c.kind, lockedBy:c.lockedBy, x, z:cz+z, lid, ct, lamp, inner, open:0, target:0 };
      drawChest(b,false); Z.boxes.push(b);
      addObst(x,z,0.8,0.55);
    }
  });

  // 구역별 소품 (디자인)
  const props = {
    server(){
      [[-6.6,-5.2],[6.6,-5.2],[-6.6,4.2],[6.6,4.2]].forEach(([x,z],n)=>{
        const rg = new THREE.Group(); rg.position.set(x,0,z);
        rg.add(mbox(1.6,2.5,1.6,lam(0x0c1814),0,1.25,0));
        for(let q=0;q<5;q++){
          const col = [th.acc,0xffc15a,0x6cd2ff][(q+n)%3];
          [[0,0.81],[0,-0.81],[0.81,0],[-0.81,0]].forEach(([dx,dz])=>{ rg.add(mbox(dx?0.02:0.9,0.07,dx?0.9:0.02,bas(col),dx,0.5+q*0.42,dz)); });
        }
        g.add(rg); addObst(x,z,0.8,0.8);
      });
      // 깜빡이는 비상등
      [[-11.7,-10],[11.7,-10],[-11.7,10],[11.7,10]].forEach(([x,z],n)=>{
        const lm = mbox(0.2,0.2,0.2,bas(0xff5c7a),x,3.6,z); g.add(lm);
        Z.anim.push(tm=>{ lm.material.color.setHex(Math.sin(tm*3+n*1.7) > 0 ? 0xff5c7a : 0x3a1018); });
      });
      for(let i=-1;i<=1;i+=2){ const cb = mbox(0.12,0.04,10,bas(0x1f4a35),i*2.9,0.03,0); g.add(cb); }   // 바닥 케이블
    },
    lab(){
      // 화이트보드
      [[-6.6,-5.2],[6.6,4.2]].forEach(([x,z])=>{
        const wg = new THREE.Group(); wg.position.set(x,0,z);
        wg.add(mbox(2.6,1.5,0.1,lam(0xe9f6ff),0,1.7,0)); wg.add(mbox(2.7,0.08,0.14,bas(th.acc),0,0.93,0.02));
        wg.add(mbox(0.1,1.0,0.1,lam(0x20323c),-1.1,0.5,0)); wg.add(mbox(0.1,1.0,0.1,lam(0x20323c),1.1,0.5,0));
        const sc = canvasTex(256,128,(c,w,hh)=>{ c.fillStyle="#f4fbff"; c.fillRect(0,0,w,hh); c.strokeStyle="#3a86a8"; c.lineWidth=3; c.beginPath(); c.moveTo(20,100); c.lineTo(80,40); c.lineTo(130,80); c.lineTo(230,24); c.stroke(); c.strokeStyle="#d95a74"; c.strokeRect(24,24,60,30); });
        const sp = new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.3), new THREE.MeshBasicMaterial({map:sc.tex})); sp.position.set(0,1.7,0.06); wg.add(sp);
        g.add(wg); addObst(x,z,1.35,0.3);
      });
      // 홀로그램 테이블
      { const tg = new THREE.Group(); tg.position.set(6.6,0,-5.2);
        tg.add(mbox(1.8,0.8,1.8,lam(0x16323f),0,0.4,0));
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.7,0.7,0.06,24), new THREE.MeshBasicMaterial({color:0x6cd2ff,transparent:true,opacity:0.6})); top.position.y = 0.85; tg.add(top);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.5,1.0,4,1,true), new THREE.MeshBasicMaterial({color:0x6cd2ff,transparent:true,opacity:0.25,wireframe:true})); cone.position.y = 1.5; tg.add(cone);
        g.add(tg); addObst(6.6,-5.2,0.95,0.95);
        Z.anim.push(tm=>{ cone.rotation.y = tm*0.9; top.material.opacity = 0.45+Math.sin(tm*2)*0.15; }); }
      // 책상 + 모니터
      { const dg = new THREE.Group(); dg.position.set(-6.6,0,4.2);
        dg.add(mbox(2.4,0.9,1.0,lam(0x1c3441),0,0.45,0));
        const mc = canvasTex(256,160,(c,w,hh)=>{ c.fillStyle="#04141c"; c.fillRect(0,0,w,hh); c.fillStyle="#6cd2ff"; c.font="14px monospace"; ["SELECT *","FROM category","WHERE parent_id","  IS NULL;"].forEach((s,i)=>c.fillText(s,12,30+i*24)); });
        dg.add(mbox(1.1,0.7,0.08,darkM,0,1.35,-0.2));
        const ms = new THREE.Mesh(new THREE.PlaneGeometry(1.0,0.6), new THREE.MeshBasicMaterial({map:mc.tex})); ms.position.set(0,1.35,-0.15); dg.add(ms);
        g.add(dg); addObst(-6.6,4.2,1.25,0.55); }
    },
    console(){
      // 벽 위쪽 SQL 스크린
      [-7.5,7.5].forEach(x=>{
        const sc = canvasTex(512,128,(c,w,hh)=>{ c.fillStyle="#0e0a02"; c.fillRect(0,0,w,hh); c.strokeStyle="#ffc15a"; c.lineWidth=4; c.strokeRect(2,2,w-4,hh-4);
          c.fillStyle="#ffc15a"; c.font="bold 18px monospace"; ["WITH RECURSIVE tree AS (","  SELECT * FROM category WHERE …","  UNION ALL","  SELECT c.* FROM category c JOIN tree …",") SELECT * FROM tree;"].forEach((s,i)=>c.fillText(s,14,28+i*22)); });
        const sp = new THREE.Mesh(new THREE.PlaneGeometry(5,1.25), new THREE.MeshBasicMaterial({map:sc.tex})); sp.position.set(x,3.45,-11.9); g.add(sp);
      });
      // 콘솔 데스크
      [[-6.6,-5.2],[6.6,4.2]].forEach(([x,z],n)=>{
        const dg = new THREE.Group(); dg.position.set(x,0,z);
        dg.add(mbox(3.0,0.95,1.0,lam(0x3a2f12),0,0.47,0)); dg.add(mbox(3.0,0.08,0.7,lam(0x15110a),0,1.0,0.1));
        const cols = [0xffc15a,0x3dff8c,0xff5c7a,0x6cd2ff,0xffc15a,0x3dff8c];
        cols.forEach((c,q)=>dg.add(mbox(0.22,0.1,0.22,bas(c),-1.2+q*0.48,1.1,0.1)));
        g.add(dg); addObst(x,z,1.55,0.55);
      });
      // 프린터와 출력물
      [[6.6,-5.2],[-6.6,4.2]].forEach(([x,z])=>{
        const pg = new THREE.Group(); pg.position.set(x,0,z);
        pg.add(mbox(1.3,0.9,1.0,lam(0x2a2a2a),0,0.45,0)); pg.add(mbox(1.1,0.1,0.8,lam(0xf4f0e0),0,1.0,0));
        pg.add(mbox(0.9,0.35,0.6,lam(0xf4f0e0),0,1.2,-0.1));
        g.add(pg); addObst(x,z,0.7,0.55);
      });
    },
    core(){
      // 중앙 코어
      const cg = new THREE.Group(); cg.position.set(0,0,-1);
      cg.add(mbox(1.2,2.8,1.2,lam(0x2a0f1e),0,1.4,0)); cg.add(mbox(0.7,2.9,0.7,bas(0xff6aa8),0,1.45,0));
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.3,0.06,8,40), bas(0xff6aa8)); ringA.position.y = 1.2; ringA.rotation.x = Math.PI/2; cg.add(ringA);
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.0,0.05,8,40), bas(0xffc15a)); ringB.position.y = 1.9; ringB.rotation.x = Math.PI/2; cg.add(ringB);
      g.add(cg); addObst(0,-1,0.8,0.8);
      Z.anim.push(tm=>{ ringA.rotation.z = tm*1.1; ringB.rotation.z = -tm*1.6; ringA.position.y = 1.2+Math.sin(tm*1.5)*0.15; });
      // 레이저 게이트
      [-6.6,6.6].forEach((x,n)=>{
        [[-5.2],[4.2]].forEach(([z])=>{ const py = mbox(0.6,3.0,0.6,lam(0x2a0f1e),x,1.5,z); g.add(py); g.add(mbox(0.3,0.3,0.3,bas(0xff6aa8),x,3.15,z)); addObst(x,z,0.4,0.4); });
        const beam = mbox(0.06,0.06,9.4,new THREE.MeshBasicMaterial({color:0xff6aa8,transparent:true,opacity:0.55}),x,1.1,-0.5); g.add(beam);
        Z.anim.push(tm=>{ beam.material.opacity = 0.3+Math.abs(Math.sin(tm*2+n))*0.5; });
      });
    }
  };
  props[th.key]();
  return Z;
}

/* ---------- 월드 만들기 ---------- */
function build3D(stage, cfg){
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03070a);
  scene.fog = new THREE.Fog(0x03070a, 20, 46);
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 120);
  const renderer = new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 2));
  stage.insertBefore(renderer.domElement, stage.firstChild);

  scene.add(new THREE.HemisphereLight(0xcfffe6, 0x06100c, 0.95));
  const dlight = new THREE.DirectionalLight(0xffffff, 0.55); dlight.position.set(6,14,8); scene.add(dlight);

  const zones = cfg.zones.map((zc,k)=>buildZone(scene,k,zc,cfg.zones.length));
  zones.forEach((Z,k)=>{ if(cfg.doorsOpen && cfg.doorsOpen[k]){ Z.door.open = 1; Z.door.opening = true; } });

  const th0 = zones[cfg.start.zone].th;
  const char = makeChar(th0.acc); scene.add(char);
  const sx = cfg.start.x, sz = zones[cfg.start.zone].cz + cfg.start.z;
  char.position.set(sx,0,sz);

  const onResize = ()=>{
    const w = window.innerWidth, hh = window.innerHeight;
    renderer.setSize(w,hh); camera.aspect = w/hh;
    camera.fov = w/hh < 0.8 ? 66 : 52;
    camera.updateProjectionMatrix();
  };
  window.addEventListener("resize", onResize); onResize();

  W = { scene, camera, renderer, char, zones, keys:new Set(), joy:{x:0,y:0},
        pos:{x:sx,z:sz}, face:Math.PI, phase:0, near:null, zk:cfg.start.zone, raf:0, last:0, onResize };
  camera.position.set(sx*0.9,14,sz+7.5); camera.lookAt(sx*0.9,1.1,sz-1.2);
  W.raf = requestAnimationFrame(loop);
}

function blocked(x,z){
  const r = 0.45, n = W.zones.length;
  if(Math.abs(x) > 10.4) return true;
  const k = Math.round(-z/ZP);
  if(k < 0 || k >= n) return true;
  const dz = z - W.zones[k].cz;
  if(Math.abs(dz) > 10.4){
    const north = dz < 0, dk = north ? k : k-1;
    if(dk < 0 || dk >= n) return true;
    if(north && k === n-1) return true;                // 마지막 구역 북쪽 = 출구, 걸어 나갈 수 없음
    return Math.abs(x) > 1.9 || W.zones[dk].door.open < 0.6;
  }
  for(const o of W.zones[k].obst) if(Math.abs(x-o.x) < o.hw+r && Math.abs(z-o.z) < o.hd+r) return true;
  return false;
}

function loop(t){
  if(!W) return;
  W.raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - (W.last||t))/1000 || 0.016); W.last = t;
  update(dt, t/1000);
  W.renderer.render(W.scene, W.camera);
}

function termState(k,i){ const r = G.zones[k].res[i]; return r ? (r.ok ? "ok" : "bad") : "pending"; }
function doorPrompt(k){
  const d = W.zones[k].door, Zs = G.zones[k];
  const all = Zs.res.filter(Boolean).length === Zs.ids.length;
  return (d.open < 1 && !d.opening) || (all && !Zs.done);
}

function update(dt, tm){
  const lock = G.modal || G.busy || G.ov;
  let ix = 0, iz = 0;
  if(!lock){
    const k = W.keys;
    if(k.has("KeyW")||k.has("ArrowUp")) iz -= 1;
    if(k.has("KeyS")||k.has("ArrowDown")) iz += 1;
    if(k.has("KeyA")||k.has("ArrowLeft")) ix -= 1;
    if(k.has("KeyD")||k.has("ArrowRight")) ix += 1;
    ix += W.joy.x; iz += W.joy.y;
  }
  const m = Math.hypot(ix,iz);
  const moving = m > 0.12;
  if(moving){
    const s = Math.min(1,m); ix /= m; iz /= m;
    const sp = 5.6*s*dt;
    const nx = W.pos.x + ix*sp, nz = W.pos.z + iz*sp;
    if(!blocked(nx,W.pos.z)) W.pos.x = nx;
    if(!blocked(W.pos.x,nz)) W.pos.z = nz;
    W.face = Math.atan2(ix,iz);
    W.phase += dt*11*s;
  }
  const c = W.char;
  c.position.set(W.pos.x, Math.abs(Math.sin(W.phase))*(moving?0.07:0), W.pos.z);
  let d = W.face - c.rotation.y; d = Math.atan2(Math.sin(d),Math.cos(d));
  c.rotation.y += d*Math.min(1,dt*14);
  const u = c.userData, sw = moving ? Math.sin(W.phase)*0.85 : 0, idle = Math.sin(performance.now()/600)*0.03;
  u.legL.rotation.x = sw; u.legR.rotation.x = -sw; u.armL.rotation.x = -sw*0.8+idle; u.armR.rotation.x = sw*0.8-idle;

  // 카메라
  const cam = W.camera, kk = 1-Math.exp(-5*dt);
  const wide = cam.aspect < 0.8;
  const tx = W.pos.x*0.9, ty = wide ? 17 : 14, tz = W.pos.z + (wide ? 9 : 7.5);
  cam.position.x += (tx-cam.position.x)*kk; cam.position.y += (ty-cam.position.y)*kk; cam.position.z += (tz-cam.position.z)*kk;
  cam.lookAt(W.pos.x*0.9, 1.1, W.pos.z-1.2);

  // 현재 구역
  const zk = Math.max(0, Math.min(W.zones.length-1, Math.round(-W.pos.z/ZP)));
  if(zk !== W.zk){ W.zk = zk; onZone(zk); }

  // 문 · 장식 애니메이션
  W.zones.forEach(Z=>{
    const D = Z.door;
    if(D.opening && D.open < 1) D.open = Math.min(1, D.open + dt*1.1);
    D.l.position.x = -1.2 - D.open*2.3; D.r.position.x = 1.2 + D.open*2.3;
    D.glow.material.color.setHex(D.open > 0 ? 0x7dffb0 : 0x021008);
    // 문턱을 지나는 동안엔 카메라를 가리지 않도록 문 틀을 숨긴다
    const nearDoor = Math.abs(W.pos.x) < 3.4 && W.pos.z > D.wz-2.0 && W.pos.z < D.wz+0.8;
    D.asm.visible = !nearDoor;
    Z.anim.forEach(fn=>fn(tm));
    Z.boxes.forEach(b=>{ b.open += (b.target-b.open)*Math.min(1,dt*6); b.lid.rotation.x = -b.open*1.4; b.inner.visible = b.target===1 && b.open > 0.3; });
  });

  // 상호작용 대상
  const Zn = W.zones[zk];
  let best = null, bd = 2.9;
  const consider = (o,px,pz)=>{ const dd = Math.hypot(px-W.pos.x, pz-W.pos.z); if(dd < bd){ bd = dd; best = o; } };
  Zn.terms.forEach(tmn=>{ if(!G.zones[zk].res[tmn.idx]) consider({type:"lock",zk,idx:tmn.idx}, tmn.x, tmn.z); });
  Zn.clues.forEach(cl=>consider({type:"clue",zk,cid:cl.cid}, cl.x, cl.z));
  Zn.boxes.forEach(b=>consider({type:"box",zk,cid:b.cid}, b.x, b.z));
  if(W.pos.z - Zn.door.wz < 4.4 && Math.abs(W.pos.x) < 3.6 && doorPrompt(zk)) best = {type:"door",zk};
  if(lock) best = null;
  const same = (a,b)=> (!a&&!b) || (a&&b&&a.type===b.type&&a.idx===b.idx&&a.cid===b.cid&&a.zk===b.zk);
  if(!same(best, W.near)){
    const prev = W.near; W.near = best;
    if(prev && prev.type==="lock") drawTerm(W.zones[prev.zk].terms[prev.idx], termState(prev.zk,prev.idx));
    if(prev && prev.type==="clue"){ const cl = W.zones[prev.zk].clues.find(q=>q.cid===prev.cid); drawBoard(cl, G.clues.has(cl.cid)); }
    if(best && best.type==="lock") drawTerm(W.zones[best.zk].terms[best.idx], "near");
    if(best && best.type==="clue"){ const cl = W.zones[best.zk].clues.find(q=>q.cid===best.cid); drawBoard(cl, G.clues.has(cl.cid), true); }
    const act = document.getElementById("act");
    if(act){
      if(!best) act.style.display = "none";
      else {
        act.style.display = "block";
        const isOpen = best.type==="box" && G.boxOpen.has(best.cid);
        act.textContent =
          best.type==="lock" ? `🔑 LOCK ${String(best.idx+1).padStart(2,"0")} 조사 (E)` :
          best.type==="clue" ? (G.clues.has(best.cid) ? "🔎 단서 다시 보기 (E)" : "🔎 단서 조사 (E)") :
          best.type==="box" ? (isOpen ? "📦 열린 상자 보기 (E)" : "📦 잠긴 상자 조사 (E)") :
          (G.zones[zk].res.filter(Boolean).length===G.zones[zk].ids.length && Zn.door.open>=1 ? "📊 결과 보기 (E)" : (zk===W.zones.length-1 ? "🚪 출구 확인 (E)" : "🚪 문 확인 (E)"));
      }
    }
  }
}

/* ---------- 게임 쪽에서 부르는 월드 조작 ---------- */
function refreshDoorLight(k){
  if(!W) return;
  const Zs = G.zones[k], n = Zs.ids.length, att = Zs.res.filter(Boolean).length, ok = Zs.res.filter(r=>r&&r.ok).length;
  const col = att < n ? 0xffc15a : (ok >= need(n) ? 0x3dff8c : 0xff5c7a);
  W.zones[k].door.light.material.color.setHex(col);
}
function worldOpenBox(k, cid, instant){
  if(!W) return;
  const b = W.zones[k].boxes.find(q=>q.cid===cid); if(!b) return;
  b.target = 1; if(instant) b.open = 1;
  drawChest(b,true);
}
function worldMarkClue(k, cid){
  if(!W) return;
  const cl = W.zones[k].clues.find(q=>q.cid===cid); if(cl) drawBoard(cl, true);
}
