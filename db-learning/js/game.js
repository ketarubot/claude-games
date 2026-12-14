/* ============================================================
   게임 로직
   ============================================================ */
const KEY = "study-game:" + QUESTIONS.id;
let mem = null;
function load(){ try{ const r = localStorage.getItem(KEY); if(r) return JSON.parse(r); }catch(e){} return mem || {}; }
let S = load();
S.rooms = S.rooms || {}; S.wrong = S.wrong || []; S.stats = S.stats || {};
function save(){ mem = S; try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

const $app = document.getElementById("app");
function h(tag, props, ...kids){
  const e = document.createElement(tag);
  for(const k in (props||{})){
    const v = props[k];
    if(v == null || v === false) continue;
    if(k === "class") e.className = v;
    else if(k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for(const c of kids.flat()){ if(c == null || c === false) continue; e.append(c); }
  return e;
}
const R = QUESTIONS.rooms;
const getItem = id => { const [r,i] = id.split("-").map(Number); return R[r].items[i]; };
const roomOf = id => +id.split("-")[0];
const norm = s => String(s).toLowerCase().replace(/[\s._,;:'"`()\-]/g, "");
const fmtTime = ms => { const s = Math.floor(ms/1000); return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); };
const pct = (a,b) => b ? Math.round(100*a/b) : 0;
const unlocked = i => i === 0 || (S.rooms[i-1] && S.rooms[i-1].cleared);
const need = n => Math.ceil(n * QUESTIONS.passRate - 1e-9);
function shuffle(a){ a = a.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; }

/* confirm()은 일부 환경에서 막혀 있어서, 두 번 눌러 확인하는 방식을 쓴다 */
function twoStep(btn, label, action){
  if(btn.dataset.armed){ action(); return; }
  btn.dataset.armed = "1"; const old = btn.textContent; btn.textContent = label; btn.classList.add("warn");
  setTimeout(()=>{ if(btn.isConnected){ delete btn.dataset.armed; btn.textContent = old; btn.classList.remove("warn"); } }, 3000);
}
let G = null, timerId = null;
function stopTimer(){ if(timerId){ clearInterval(timerId); timerId = null; } stop3D(); }
function mount(...nodes){ $app.replaceChildren(...nodes); window.scrollTo(0,0); }

/* ---------- 홈 ---------- */
const LOGO =
"███╗   ██╗██╗   ██╗██╗     ██╗     \n████╗  ██║██║   ██║██║     ██║     \n██╔██╗ ██║██║   ██║██║     ██║     \n██║╚██╗██║██║   ██║██║     ██║     \n██║ ╚████║╚██████╔╝███████╗███████╗\n╚═╝  ╚═══╝ ╚═════╝ ╚══════╝╚══════╝";
function home(){
  stopTimer(); G = null;
  const tot = R.reduce((a,r)=>a+r.items.length,0);
  const roomBtns = R.map((r,i)=>{
    const st = S.rooms[i] || {}, ok = unlocked(i);
    const state = !ok ? "🔒 잠김 · 이전 방을 70% 이상 풀어야 열려요" : st.cleared ? `✅ 탈출 성공 · 최고 ${Math.round((st.best||0)*100)}%${st.bestTime?` · ${fmtTime(st.bestTime)}`:""}` : st.best!=null ? `🔓 도전 중 · 최고 ${Math.round(st.best*100)}%` : "🔓 입장 가능";
    return h("button",{class:"btn room-btn",disabled:ok?null:"disabled",onclick:()=>startRoom(i)},
      h("div",{class:"room-no glow"},"0"+(i+1)),
      h("div",{class:"grow"}, h("div",{},`ROOM ${i+1} 「${r.name}」 — ${r.sub}`), h("div",{class:"room-meta"},`${r.items.length}문제 · ${state}`)));
  });
  mount(
    h("pre",{class:"logo glow"},LOGO),
    h("h1",{class:"title glow"},"서버룸 탈출 ▌",h("span",{class:"blink"},"_")),
    h("div",{class:"dim"},"3D DB 방탈출 · 공통 코드 / 계층 구조 / 변경 이력 · 총 "+tot+"문제"),
    h("div",{class:"panel"},
      h("div",{class:"acc"},"> 상황"),
      h("div",{},"해킹당한 NULL 서버룸에 갇혔다. 방마다 자물쇠가 14개. 문제를 풀어 자물쇠를 해제하고, 문을 열어 다음 방으로 탈출하라."),
      h("div",{class:"acc",style:"margin-top:10px"},"> 방법"),
      h("div",{class:"dim",style:"white-space:pre-line"},"· 캐릭터를 움직여 방 안의 터미널(자물쇠)에 다가가 조사하면 문제가 열려요\n· 맞히면 🔓, 틀리면 🔒 잠금 유지 (터미널당 한 번만 시도, 순서는 자유)\n· 14개를 모두 시도하고 북쪽 문으로 가면 결과 확인 — 70% 이상이면 문이 열리고 다음 방 해금\n· 해설은 결과 화면에서 한꺼번에 · 틀린 문제는 오답노트에 모여요\n· 이동: WASD·방향키(PC) / 화면 조이스틱(휴대폰) · 조사: E·Enter / 조사 버튼 · 문제 보기: 1~4 키")),
    h("div",{class:"rooms"},roomBtns),
    h("div",{class:"row",style:"margin-top:14px"},
      h("button",{class:"btn ghost",onclick:notes},`📓 오답노트 (${S.wrong.length})`),
      h("button",{class:"btn ghost",onclick:stats},"📊 정답률 통계"),
      h("button",{class:"btn ghost sm",onclick:e=>twoStep(e.currentTarget,"한 번 더 누르면 기록 삭제",()=>{ S={rooms:{},wrong:[],stats:{}}; save(); home(); })},"기록 초기화")));
}

/* ---------- 게임 시작 ---------- */
function startRoom(i){ start(i, R[i].items.map((_,k)=>i+"-"+k), "room"); }
function start(room, ids, mode){
  stopTimer();
  ids = ids.slice(0,14);
  G = { room, ids, mode, pos:null, res:[], t0:Date.now(), perm:null, sel:[], fb:null, modal:false, busy:false };
  timerId = setInterval(()=>{ const el = document.getElementById("tm"); if(el) el.textContent = fmtTime(Date.now()-G.t0); }, 500);
  game();
}
function prepare(){
  const it = getItem(G.ids[G.pos]);
  G.sel = []; G.fb = null;
  if(it.type === "mcq") G.perm = shuffle(it.choices.map((_,i)=>i));
  else if(it.type === "order"){
    let p; do{ p = shuffle(it.steps.map((_,i)=>i)); }while(p.every((v,i)=>v===i) && p.length>1);
    G.perm = p;
  }
}
const attempted = () => G.res.filter(Boolean).length;

/* ---------- 3D 월드 ---------- */
const THEMES = [
  {floor:0x0e241d, wall:0x123629, acc:0x3dff8c},
  {floor:0x0c1f2b, wall:0x103246, acc:0x6cd2ff},
  {floor:0x241f0c, wall:0x38300f, acc:0xffc15a},
  {floor:0x260c1a, wall:0x3a1128, acc:0xff6aa8}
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
function colorCss(n){ return "#"+n.toString(16).padStart(6,"0"); }

function canvasTex(w, hgt, draw){
  const c = document.createElement("canvas"); c.width = w; c.height = hgt;
  const tex = new THREE.CanvasTexture(c);
  draw(c.getContext("2d"), w, hgt);
  tex.needsUpdate = true;
  return { c, tex, redraw:(fn)=>{ fn(c.getContext("2d"), w, hgt); tex.needsUpdate = true; } };
}

function drawTerm(t, state){
  t.state = state;
  t.ct.redraw((x,w,hh)=>{
    const col = state==="ok" ? "#3dff8c" : state==="bad" ? "#ff5c7a" : state==="near" ? "#ffc15a" : "#3aa56d";
    x.fillStyle = "#04100b"; x.fillRect(0,0,w,hh);
    x.strokeStyle = col; x.lineWidth = 8; x.strokeRect(4,4,w-8,hh-8);
    x.fillStyle = col; x.textAlign = "center";
    x.font = "bold 62px monospace"; x.fillText(String(t.idx+1).padStart(2,"0"), w/2, 74);
    x.font = "46px sans-serif"; x.fillText(state==="ok" ? "🔓" : "🔒", w/2, 134);
    x.font = "bold 17px monospace"; x.fillText(state==="ok" ? "UNLOCKED" : state==="bad" ? "FAILED" : state==="near" ? "[ E ] ACCESS" : "LOCKED", w/2, 172);
  });
}

function makeChar(acc){
  const g = new THREE.Group();
  const lam = c => new THREE.MeshLambertMaterial({color:c});
  const suit = lam(0x1d3d30), skin = lam(0xf0d2b0), dark = lam(0x0b1612);
  const bas = c => new THREE.MeshBasicMaterial({color:c});
  const box = (w,hh,d,m,x,y,z)=>{ const b = new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),m); b.position.set(x,y,z); return b; };
  g.add(box(0.74,0.95,0.42,suit,0,1.3,0));
  g.add(box(0.5,0.06,0.44,bas(acc),0,1.5,0));            // 가슴 라인
  g.add(box(0.18,0.18,0.02,bas(acc),0,1.28,0.22));      // 로고
  g.add(box(0.52,0.52,0.52,skin,0,2.0,0));
  g.add(box(0.58,0.3,0.58,dark,0,2.2,-0.02));           // 후드
  g.add(box(0.1,0.1,0.02,dark,-0.12,2.02,0.27));
  g.add(box(0.1,0.1,0.02,dark,0.12,2.02,0.27));
  const limb = (w,len,m,x,y)=>{ const p = new THREE.Group(); p.position.set(x,y,0); const b = box(w,len,w,m,0,-len/2,0); p.add(b); g.add(p); return p; };
  const armL = limb(0.22,0.85,suit,-0.5,1.72), armR = limb(0.22,0.85,suit,0.5,1.72);
  const legL = limb(0.3,0.9,dark,-0.2,0.9), legR = limb(0.3,0.9,dark,0.2,0.9);
  g.userData = { armL, armR, legL, legR };
  return g;
}

function build3D(stage){
  const th = THEMES[(G.room>=0 ? G.room : 3) % 4];
  const n = G.ids.length;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03070a);
  scene.fog = new THREE.Fog(0x03070a, 20, 46);
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 2));
  stage.insertBefore(renderer.domElement, stage.firstChild);

  scene.add(new THREE.HemisphereLight(0xcfffe6, 0x06100c, 0.95));
  const dl = new THREE.DirectionalLight(0xffffff, 0.55); dl.position.set(6,14,8); scene.add(dl);
  const pl = new THREE.PointLight(th.acc, 0.9, 34); pl.position.set(0,5,0); scene.add(pl);
  const lam = c => new THREE.MeshLambertMaterial({color:c});
  const bas = c => new THREE.MeshBasicMaterial({color:c});

  // 바닥 · 격자
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24,24), lam(th.floor));
  floor.rotation.x = -Math.PI/2; scene.add(floor);
  const grid = new THREE.GridHelper(24,24,th.acc,0x1c3b2d); grid.position.y = 0.02;
  grid.material.opacity = 0.35; grid.material.transparent = true; scene.add(grid);

  // 벽 (안쪽 면만 그려서 카메라가 방 밖에 있어도 벽이 가리지 않음)
  const wallMat = lam(th.wall);
  const addWall = (x,z,ry)=>{
    const w = new THREE.Mesh(new THREE.PlaneGeometry(24,4.4), wallMat);
    w.position.set(x,2.2,z); w.rotation.y = ry; scene.add(w);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(24,0.14), bas(th.acc));
    s.position.set(x + Math.sin(ry)*0.03, 0.35, z + Math.cos(ry)*0.03); s.rotation.y = ry; scene.add(s);
    const s2 = s.clone(); s2.position.y = 4.0; scene.add(s2);
  };
  addWall(0,-12,0); addWall(0,12,Math.PI); addWall(-12,0,Math.PI/2); addWall(12,0,-Math.PI/2);

  // 서버 랙(장애물)
  const obst = [];
  [[-5,-2],[5,-2],[-5,5],[5,5]].forEach(([x,z])=>{
    const g = new THREE.Group(); g.position.set(x,0,z);
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.6,2.5,1.6), lam(0x0c1814)); rack.position.set(0,1.25,0); g.add(rack);
    for(let k=0;k<5;k++){
      const col = [th.acc,0xffc15a,0x6cd2ff][(k+Math.abs(x+z))%3];
      [[0,0.81],[0,-0.81],[0.81,0],[-0.81,0]].forEach(([dx,dz],j)=>{
        const led = new THREE.Mesh(new THREE.BoxGeometry(dx?0.02:0.9,0.07,dx?0.9:0.02), bas(col));
        led.position.set(dx,0.5+k*0.42,dz); g.add(led);
      });
    }
    scene.add(g); obst.push({x,z,hw:0.8,hd:0.8});
  });

  // 문 (북쪽 벽 중앙)
  const doorG = new THREE.Group(); doorG.position.set(0,0,-11.85); scene.add(doorG);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(4.8,3.7,0.3), lam(0x0a1310)); frame.position.set(0,1.85,-0.1); doorG.add(frame);
  const exitGlow = new THREE.Mesh(new THREE.PlaneGeometry(4.2,3.4), bas(0x021008)); exitGlow.position.set(0,1.75,0.02); doorG.add(exitGlow);
  const doorMat = lam(0x24473a);
  const dl_ = new THREE.Mesh(new THREE.BoxGeometry(2.1,3.4,0.25), doorMat); dl_.position.set(-1.05,1.75,0.2); doorG.add(dl_);
  const dr_ = new THREE.Mesh(new THREE.BoxGeometry(2.1,3.4,0.25), doorMat); dr_.position.set(1.05,1.75,0.2); doorG.add(dr_);
  const light = new THREE.Mesh(new THREE.BoxGeometry(0.9,0.22,0.1), bas(0xffc15a)); light.position.set(0,3.65,0.3); doorG.add(light);
  const signT = canvasTex(512,64,(x,w,hh)=>{
    x.fillStyle="#04100b"; x.fillRect(0,0,w,hh); x.strokeStyle=colorCss(th.acc); x.lineWidth=5; x.strokeRect(3,3,w-6,hh-6);
    x.fillStyle=colorCss(th.acc); x.textAlign="center"; x.font="bold 34px monospace";
    x.fillText(G.room>=0 ? `ROOM ${G.room+1} 「${R[G.room].name}」 EXIT` : "RECOVERY EXIT", w/2, 44);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.8,0.6), new THREE.MeshBasicMaterial({map:signT.tex}));
  sign.position.set(0,4.05,0.2); doorG.add(sign);
  const door = { l:dl_, r:dr_, light, glow:exitGlow, open:0, opening:false };

  // 터미널 14개 (시계 방향: 북쪽 왼쪽 → 서 → 남 → 동 → 북쪽 오른쪽)
  const slots = [[-8,-11.6,0]];
  [-6,-2,2,6].forEach(z=>slots.push([-11.6,z,Math.PI/2]));
  [-7.5,-2.5,2.5,7.5].forEach(x=>slots.push([x,11.6,Math.PI]));
  [6,2,-2,-6].forEach(z=>slots.push([11.6,z,-Math.PI/2]));
  slots.push([8,-11.6,0]);
  const terms = [];
  for(let i=0;i<n;i++){
    const [x,z,ry] = slots[Math.floor(i*14/n)];
    const g = new THREE.Group(); g.position.set(x,0,z); g.rotation.y = ry;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9,1.9,0.7), lam(0x10211a)); body.position.y = 0.95; g.add(body);
    const ct = canvasTex(256,192,()=>{});
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.2), new THREE.MeshBasicMaterial({map:ct.tex}));
    scr.position.set(0,1.15,0.36); scr.rotation.x = -0.12; g.add(scr);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1,0.12,0.9), bas(th.acc)); base.position.y = 0.06; g.add(base);
    scene.add(g);
    // 위에서 내려다보는 카메라에서도 번호가 보이도록 떠 있는 홀로그램 라벨
    const holo = new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.125), new THREE.MeshBasicMaterial({map:ct.tex,transparent:true,opacity:0.96}));
    holo.position.set(x + Math.sin(ry)*0.0, 2.75, z); holo.rotation.x = -0.95; scene.add(holo);
    const t = { idx:i, x, z, ct, state:"" };
    drawTerm(t,"pending");
    terms.push(t);
  }

  // 캐릭터
  const char = makeChar(th.acc); char.position.set(0,0,8); scene.add(char);

  const onResize = ()=>{
    const w = window.innerWidth, hh = window.innerHeight;
    renderer.setSize(w,hh); camera.aspect = w/hh;
    camera.fov = w/hh < 0.8 ? 66 : 52;           // 세로 화면에서는 시야를 넓힘
    camera.updateProjectionMatrix();
  };
  window.addEventListener("resize", onResize); onResize();

  W = { scene, camera, renderer, char, terms, door, obst, keys:new Set(), joy:{x:0,y:0},
        pos:{x:0,z:8}, face:Math.PI, phase:0, near:null, raf:0, last:0, onResize };
  camera.position.set(0,14,15.5); camera.lookAt(0,1,8);
  W.raf = requestAnimationFrame(loop);
}

function blocked(x,z){
  const r = 0.45;
  if(Math.abs(x) > 10.4 || Math.abs(z) > 10.4) return true;
  for(const o of W.obst) if(Math.abs(x-o.x) < o.hw+r && Math.abs(z-o.z) < o.hd+r) return true;
  return false;
}

function loop(t){
  if(!W) return;
  W.raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - (W.last||t))/1000 || 0.016); W.last = t;
  update(dt);
  W.renderer.render(W.scene, W.camera);
}

function update(dt){
  const lock = G.modal || G.busy;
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
  const cam = W.camera, k = 1-Math.exp(-5*dt);
  const wide = cam.aspect < 0.8;
  const tx = W.pos.x*0.9, ty = wide ? 17 : 14, tz = W.pos.z + (wide ? 9 : 7.5);
  cam.position.x += (tx-cam.position.x)*k; cam.position.y += (ty-cam.position.y)*k; cam.position.z += (tz-cam.position.z)*k;
  cam.lookAt(W.pos.x*0.9, 1.1, W.pos.z-1.2);

  // 문 애니메이션
  const D = W.door;
  if(D.opening && D.open < 1) D.open = Math.min(1, D.open + dt*1.1);
  D.l.position.x = -1.05 - D.open*1.9; D.r.position.x = 1.05 + D.open*1.9;
  D.glow.material.color.setHex(D.open > 0 ? 0x7dffb0 : 0x021008);

  // 상호작용 대상
  let best = null, bd = 3.0;
  W.terms.forEach(tm=>{
    const dd = Math.hypot(tm.x-W.pos.x, tm.z-W.pos.z);
    if(dd < bd && !G.res[tm.idx]){ bd = dd; best = {type:"lock", idx:tm.idx}; }
  });
  if(W.pos.z < -8.0 && Math.abs(W.pos.x) < 3.6) best = {type:"door"};
  if(lock) best = null;
  const same = (a,b)=> (!a&&!b) || (a&&b&&a.type===b.type&&a.idx===b.idx);
  if(!same(best, W.near)){
    const prev = W.near; W.near = best;
    if(prev && prev.type==="lock") drawTerm(W.terms[prev.idx], termState(prev.idx));
    if(best && best.type==="lock") drawTerm(W.terms[best.idx], "near");
    const act = document.getElementById("act");
    if(act){
      if(!best) act.style.display = "none";
      else { act.style.display = "block"; act.textContent = best.type==="lock" ? `🔑 LOCK ${String(best.idx+1).padStart(2,"0")} 조사 (E)` : "🚪 문 확인 (E)"; }
    }
  }
}
function termState(i){ const r = G.res[i]; return r ? (r.ok ? "ok" : "bad") : "pending"; }
function refreshDoorLight(){
  if(!W) return;
  const n = G.ids.length, att = attempted(), ok = G.res.filter(r=>r&&r.ok).length;
  const col = att < n ? 0xffc15a : (ok >= need(n) ? 0x3dff8c : 0xff5c7a);
  W.door.light.material.color.setHex(col);
}

function toast(msg, ms){
  const st = document.querySelector(".stage"); if(!st) return;
  st.querySelectorAll(".toast").forEach(e=>e.remove());
  const t = h("div",{class:"toast pop"},msg); st.append(t);
  setTimeout(()=>{ if(t.isConnected) t.remove(); }, ms||3200);
}
function updateHud(){
  const n = G.ids.length, ok = G.res.filter(r=>r&&r.ok).length;
  const a = document.getElementById("hk"); if(a) a.textContent = `${ok}/${n}`;
  const b = document.getElementById("ha"); if(b) b.textContent = `${attempted()}/${n}`;
}

/* ---------- 게임 화면 ---------- */
function game(){
  const n = G.ids.length;
  const title = G.mode==="room" ? `ROOM ${G.room+1} 「${R[G.room].name}」` : "오답 복구";
  const stage = h("div",{class:"stage"});
  const knob = h("i");
  const joy = h("div",{class:"joy",id:"joy"},knob);
  stage.append(
    h("div",{class:"hud-top"},
      h("button",{class:"btn ghost sm",onclick:e=>{ if(attempted()===0) home(); else twoStep(e.currentTarget,"한 번 더: 진행 중단",home); }},"◀ 나가기"),
      h("div",{class:"acc glow"},title),
      h("div",{class:"hud"},"⏱ ",h("b",{id:"tm"},fmtTime(Date.now()-G.t0))," · 해제 ",h("b",{id:"hk"},"0/"+n)," · 시도 ",h("b",{id:"ha"},"0/"+n))),
    h("div",{class:"hud-help"},"이동: WASD·방향키 / 조이스틱 · 조사: E·Enter / 버튼 · 터미널을 한 번씩 풀고 북쪽 문으로"),
    h("button",{class:"btn prompt",id:"act",style:"display:none",onclick:interact},""),
    joy);
  mount(stage);
  try{ build3D(stage); }
  catch(err){
    stage.append(h("div",{class:"panel",style:"margin:90px 14px"},
      h("div",{class:"bad"},"3D 화면(WebGL)을 시작할 수 없어요."),
      h("div",{class:"dim"},String(err && err.message || err)),
      h("button",{class:"btn",style:"margin-top:10px",onclick:home},"처음으로")));
    return;
  }
  // 조이스틱
  const moveStick = e=>{
    const r = joy.getBoundingClientRect(), max = r.width/2 - 12;
    let dx = e.clientX-(r.left+r.width/2), dy = e.clientY-(r.top+r.height/2);
    const mm = Math.hypot(dx,dy); if(mm > max){ dx *= max/mm; dy *= max/mm; }
    if(W) W.joy = {x:dx/max, y:dy/max};
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  };
  const endStick = ()=>{ if(W) W.joy = {x:0,y:0}; knob.style.transform = ""; };
  joy.addEventListener("pointerdown",e=>{ joy.setPointerCapture(e.pointerId); moveStick(e); });
  joy.addEventListener("pointermove",e=>{ if(joy.hasPointerCapture(e.pointerId)) moveStick(e); });
  joy.addEventListener("pointerup",endStick); joy.addEventListener("pointercancel",endStick);
  refreshDoorLight(); updateHud();
  toast(G.mode==="room" ? R[G.room].story : "이전에 틀린 자물쇠를 다시 해제하자. 터미널에 다가가 조사하라.", 6000);
}

function interact(){
  if(!W || !G || G.modal || G.busy || !W.near) return;
  if(W.near.type==="lock") openLock(W.near.idx);
  else useDoor();
}
function useDoor(){
  const n = G.ids.length, att = attempted();
  if(att < n){ toast(`🔒 문이 잠겨 있다. 아직 시도하지 않은 자물쇠가 ${n-att}개 남았다.`); return; }
  const pass = G.res.filter(r=>r.ok).length >= need(n);
  G.busy = true;
  if(pass){ W.door.opening = true; toast("🚪 문이 열린다…", 1200); setTimeout(finish, 1300); }
  else { toast("⛔ 문이 열리지 않는다…", 1200); setTimeout(finish, 1000); }
}
function openLock(idx){
  G.pos = idx; prepare(); G.modal = true; W.keys.clear(); W.joy = {x:0,y:0};
  renderModal();
}
function renderModal(){
  const st = document.querySelector(".stage"); if(!st) return;
  st.querySelectorAll(".modal").forEach(e=>e.remove());
  const it = getItem(G.ids[G.pos]);
  const m = h("div",{class:"modal"},
    h("div",{class:"mbox"},
      h("div",{class:"row",style:"justify-content:space-between;margin-bottom:4px"},
        h("div",{class:"acc glow"},`> TERMINAL ${String(G.pos+1).padStart(2,"0")} 접속됨`),
        G.fb ? null : h("button",{class:"btn ghost sm",onclick:closeModal},"✕ 닫기 (Esc)")),
      questionPanel(it, G.ids[G.pos])));
  st.append(m);
  const inp = document.getElementById("ans"); if(inp && !G.fb) inp.focus({preventScroll:true});
}
function closeModal(){
  if(!G || !G.modal) return;
  document.querySelectorAll(".modal").forEach(e=>e.remove());
  G.modal = false; G.pos = null; G.fb = null;
  if(W){ W.keys.clear(); W.near = undefined; }
  if(attempted() === G.ids.length) toast("✅ 모든 자물쇠를 시도했다. 북쪽 문으로 가서 확인하자!", 4500);
}

function questionPanel(it, id){
  const n = G.ids.length, panel = h("div",{class:"panel pop"});
  panel.append(h("div",{class:"qhead"},
    h("span",{},h("span",{class:"tag "+it.unit},QUESTIONS.units[it.unit]),`LOCK ${String(G.pos+1).padStart(2,"0")} / ${n}`),
    h("span",{},{mcq:"4지선다",ox:"OX",blank:"빈칸 입력",kw:"키워드 입력",order:"순서 맞추기"}[it.type])));
  panel.append(h("div",{class:"qtext"},it.q));
  if(it.code) panel.append(h("pre",{},it.code));
  if(it.ctx) panel.append(h("details",{},h("summary",{},"📎 참고: 테이블·데이터 보기"),h("pre",{},it.ctx)));
  const done = !!G.fb;
  if(it.type === "mcq" || it.type === "ox"){
    const labels = it.type==="mcq" ? G.perm.map(k=>it.choices[k]) : ["O  (참)","X  (거짓)"];
    const box = h("div",{class:"choices"});
    labels.forEach((t,i)=>{
      const orig = it.type==="mcq" ? G.perm[i] : i;
      let cls = "btn ch";
      if(done){
        const isRight = it.type==="mcq" ? orig===it.answer : ((i===0)===it.answer);
        if(isRight) cls += " right"; else if(G.fb.pick===i) cls += " wrong";
      }
      box.append(h("button",{class:cls,disabled:done?"disabled":null,onclick:()=>answerChoice(it,i)},h("span",{class:"n"},String(i+1)),h("span",{},t)));
    });
    panel.append(box);
  } else if(it.type === "blank" || it.type === "kw"){
    const inp = it.type==="kw" ? h("textarea",{id:"ans",rows:"2",placeholder:"키워드를 입력하세요 (쉼표로 구분 가능)"}) : h("input",{id:"ans",type:"text",autocomplete:"off",autocapitalize:"off",spellcheck:"false",placeholder:"비밀번호 입력 ▌"});
    if(done){ inp.value = G.fb.given; inp.disabled = true; }
    inp.addEventListener("keydown",e=>{ if(e.key==="Enter" && !e.shiftKey){ e.preventDefault(); submitText(it); } });
    panel.append(inp);
    if(!done) panel.append(h("div",{class:"row",style:"margin-top:10px"},h("button",{class:"btn center",onclick:()=>submitText(it)},"🔑 해제 시도 (Enter)")));
  } else if(it.type === "order"){
    const chosen = G.sel.map(k=>it.steps[k]);
    panel.append(h("div",{class:"dim",style:"font-size:13px"},"아래 조각을 눌러 순서대로 배치하세요."));
    panel.append(h("div",{class:"seq"},chosen.length?chosen.map((t,i)=>h("div",{},`${i+1}. ${t}`)):h("span",{class:"dim"},"(비어 있음)")));
    const chips = h("div",{class:"chips"});
    G.perm.forEach(k=>{ if(!G.sel.includes(k)) chips.append(h("button",{class:"btn ghost",disabled:done?"disabled":null,onclick:()=>{ G.sel.push(k); renderModal(); }},it.steps[k])); });
    panel.append(chips);
    if(!done) panel.append(h("div",{class:"row"},
      h("button",{class:"btn ghost sm",onclick:()=>{ G.sel.pop(); renderModal(); }},"↩ 되돌리기"),
      h("button",{class:"btn ghost sm",onclick:()=>{ G.sel=[]; renderModal(); }},"초기화"),
      h("button",{class:"btn center",disabled:G.sel.length===it.steps.length?null:"disabled",onclick:()=>submitOrder(it)},"🔑 해제 시도")));
  }
  if(done){
    panel.append(h("div",{class:"fb "+(G.fb.ok?"ok":"bad")}, G.fb.ok ? "🔓 자물쇠 해제! 코드 일치." : "🔒 비밀번호 불일치. 잠금이 유지된다. (해설은 방 결과에서 확인)"));
    panel.append(h("div",{class:"row",style:"margin-top:10px"},h("button",{class:"btn center grow",id:"next",onclick:closeModal},"▶ 터미널에서 나가기 (Enter)")));
  }
  return panel;
}

function answerChoice(it, i){
  if(G.fb) return;
  let ok, given;
  if(it.type==="mcq"){ ok = G.perm[i]===it.answer; given = it.choices[G.perm[i]]; }
  else { ok = (i===0)===it.answer; given = i===0 ? "O (참)" : "X (거짓)"; }
  record(it, ok, given, i);
}
function submitText(it){
  if(G.fb) return;
  const el = document.getElementById("ans"), v = el ? el.value : "";
  if(!v.trim()){ if(el) el.focus(); return; }
  const nv = norm(v); let ok;
  if(it.type==="blank") ok = it.answers.some(a=>norm(a)===nv);
  else ok = it.groups.every(g=>g.some(k=>nv.includes(norm(k))));
  record(it, ok, v.trim());
}
function submitOrder(it){
  if(G.fb) return;
  const ok = G.sel.every((k,i)=>k===i);
  record(it, ok, G.sel.map(k=>it.steps[k]).join(" → "));
}
function record(it, ok, given, pick){
  const id = G.ids[G.pos], u = it.unit;
  G.res[G.pos] = { id, ok, given };
  G.fb = { ok, given, pick };
  const st = S.stats[u] = S.stats[u] || {ok:0,total:0};
  st.total++; if(ok) st.ok++;
  const wi = S.wrong.indexOf(id);
  if(ok && wi>=0) S.wrong.splice(wi,1);
  if(!ok && wi<0) S.wrong.push(id);
  save();
  if(W){ drawTerm(W.terms[G.pos], ok ? "ok" : "bad"); refreshDoorLight(); }
  updateHud(); renderModal();
  const nx = document.getElementById("next"); if(nx) nx.focus({preventScroll:true});
}

document.addEventListener("keydown", e=>{
  if(!G || !W) return;
  const tag = e.target && e.target.tagName, typing = tag==="INPUT" || tag==="TEXTAREA";
  if(G.modal){
    if(e.key==="Escape" && !G.fb){ closeModal(); return; }
    if(typing) return;
    if(G.fb){ if(e.key==="Enter" || e.key===" "){ e.preventDefault(); closeModal(); } return; }
    const it = getItem(G.ids[G.pos]);
    if((it.type==="mcq"||it.type==="ox") && /^[1-4]$/.test(e.key)){
      const i = +e.key-1, max = it.type==="mcq" ? it.choices.length : 2;
      if(i<max) answerChoice(it,i);
    }
    return;
  }
  if(typing) return;
  if(e.code==="KeyE" || e.code==="Enter" || e.code==="Space"){ e.preventDefault(); if(!e.repeat) interact(); return; }
  if(MOVE_KEYS.includes(e.code)){ e.preventDefault(); W.keys.add(e.code); }
});
document.addEventListener("keyup", e=>{ if(W) W.keys.delete(e.code); });
window.addEventListener("blur", ()=>{ if(W) W.keys.clear(); });

/* ---------- 결과 ---------- */
function describeAnswer(it){
  if(it.type==="mcq") return it.choices[it.answer];
  if(it.type==="ox") return it.answer ? "O (참)" : "X (거짓)";
  if(it.type==="blank") return it.answers[0];
  if(it.type==="kw") return it.model;
  return it.steps.map((s,i)=>`${i+1}. ${s}`).join("\n");
}
function finish(){
  stopTimer();
  const n = G.ids.length, ok = G.res.filter(r=>r.ok).length, bad = n-ok;
  const rate = ok/n, pass = ok >= need(n), score = Math.max(0, ok*100-bad*20), time = Date.now()-G.t0;
  let firstClear = false;
  if(G.mode==="room"){
    const st = S.rooms[G.room] = S.rooms[G.room] || {};
    if(st.best==null || rate>st.best) st.best = rate;
    if(st.bestScore==null || score>st.bestScore) st.bestScore = score;
    if(pass){ firstClear = !st.cleared; st.cleared = true; if(!st.bestTime || time<st.bestTime) st.bestTime = time; }
    save();
  }
  const wrongList = G.res.filter(r=>!r.ok);
  const card = (r,i)=>{
    const it = getItem(r.id);
    const body = [
      h("div",{},h("span",{class:"tag "+it.unit},QUESTIONS.units[it.unit]),`LOCK ${i+1}`),
      h("div",{class:"qtext",style:"font-size:15px"},it.q),
      it.code ? h("pre",{},it.code) : null,
      r.ok ? null : h("div",{class:"ans bad"},"내 답: "+r.given),
      h("div",{class:"ans acc"},"정답: "+describeAnswer(it)),
      h("div",{class:"exp"},"💡 "+it.explain)
    ];
    if(r.ok) return h("details",{class:"rq ok"},h("summary",{},`🔓 LOCK ${i+1} 맞힘 — 해설 보기`),...body);
    return h("div",{class:"rq bad"},...body);
  };
  const nextOk = G.mode==="room" && pass && G.room < R.length-1;
  const allDone = G.mode==="room" && pass && G.room === R.length-1;
  const prevRoom = G.room, prevMode = G.mode;
  mount(
    h("div",{class:"panel pop"},
      h("div",{class:"verdict "+(pass?"acc glow":"bad")}, pass ? (allDone ? "🏁 ACCESS GRANTED — 완전 탈출!" : "🚪 ACCESS GRANTED — 문이 열렸다!") : "⛔ ACCESS DENIED — 문이 잠겨 있다"),
      h("div",{class:"dim",style:"text-align:center"}, G.mode==="room" ? `ROOM ${G.room+1} 「${R[G.room].name}」` : "오답 복구 결과"),
      h("div",{style:"margin:12px 0"},h("div",{class:"bar"},h("i",{style:`width:${pct(ok,n)}%`})),
        h("div",{class:"row",style:"justify-content:space-between;margin-top:6px"},h("span",{},`정답 ${ok}/${n} (${pct(ok,n)}%)`),h("span",{class:"dim"},`필요 ${need(n)}개 · 점수 ${score} · ⏱ ${fmtTime(time)}`))),
      G.mode==="room" ? h("div",{class:pass?"acc":"warn"}, pass ? (firstClear && nextOk ? "> 다음 방이 해금되었습니다." : "> 통과 기준을 충족했습니다.") : "> 70% 미만이라 문이 열리지 않았어요. 해설을 읽고 다시 도전하세요.") : null),
    h("div",{class:"row"},
      wrongList.length ? h("button",{class:"btn",onclick:()=>start(prevRoom, wrongList.map(r=>r.id), "review")},`🔁 틀린 문제만 다시 (${wrongList.length})`) : null,
      nextOk ? h("button",{class:"btn",onclick:()=>startRoom(prevRoom+1)},"▶ 다음 방") : null,
      prevMode==="room" ? h("button",{class:"btn ghost",onclick:()=>startRoom(prevRoom)},"↻ 이 방 다시") : null,
      h("button",{class:"btn ghost",onclick:home},"🏠 처음으로")),
    h("h3",{style:"margin:18px 0 4px"},"📖 해설 ("+wrongList.length+"문제 오답)"),
    ...G.res.map((r,i)=>card(r,i)));
  G = { ...G, done:true };
}

/* ---------- 오답노트 ---------- */
function notes(){
  stopTimer(); G = null;
  const ids = S.wrong.filter(id=>{ try{ return !!getItem(id); }catch(e){ return false; } });
  mount(
    h("div",{class:"topbar"},h("button",{class:"btn ghost sm",onclick:home},"◀ 처음으로"),h("div",{class:"acc glow"},"📓 오답노트"),h("div",{class:"hud"},ids.length+"문제")),
    ids.length ? h("div",{class:"row",style:"margin:12px 0"},h("button",{class:"btn",onclick:()=>start(-1, ids, "notes")},"🔁 오답만 풀기 (14문제씩)")) : h("div",{class:"panel dim"},"틀린 문제가 없어요. 깔끔하게 탈출 중! 🎉"),
    ...ids.map(id=>{ const it = getItem(id);
      return h("div",{class:"rq bad"},
        h("div",{},h("span",{class:"tag "+it.unit},QUESTIONS.units[it.unit]),`ROOM ${roomOf(id)+1}`),
        h("div",{class:"qtext",style:"font-size:15px"},it.q),
        it.code?h("pre",{},it.code):null,
        h("div",{class:"ans acc"},"정답: "+describeAnswer(it)),
        h("div",{class:"exp"},"💡 "+it.explain)); }));
}

/* ---------- 통계 ---------- */
function stats(){
  stopTimer(); G = null;
  const unitRows = Object.keys(QUESTIONS.units).map(u=>{
    const s = S.stats[u] || {ok:0,total:0};
    return h("div",{style:"margin:10px 0"},
      h("div",{class:"row",style:"justify-content:space-between"},h("span",{},QUESTIONS.units[u]),h("span",{class:"dim"},s.total?`${s.ok}/${s.total} (${pct(s.ok,s.total)}%)`:"기록 없음")),
      h("div",{class:"bar"},h("i",{style:`width:${pct(s.ok,s.total)}%`})));
  });
  const roomRows = R.map((r,i)=>{ const st = S.rooms[i]||{};
    return h("div",{class:"row",style:"justify-content:space-between;margin:6px 0"},
      h("span",{},`ROOM ${i+1} 「${r.name}」`),
      h("span",{class:"dim"}, st.best!=null ? `${st.cleared?"✅":"🔓"} 최고 ${Math.round(st.best*100)}% · 점수 ${st.bestScore||0}${st.bestTime?" · "+fmtTime(st.bestTime):""}` : "미도전")); });
  mount(
    h("div",{class:"topbar"},h("button",{class:"btn ghost sm",onclick:home},"◀ 처음으로"),h("div",{class:"acc glow"},"📊 정답률 통계"),h("div",{})),
    h("div",{class:"panel"},h("h3",{class:"acc"},"단원별 누적 정답률"),unitRows,h("div",{class:"dim",style:"font-size:12.5px"},"누적 기준(여러 번 풀면 모두 합산). 낮은 단원을 오답노트로 보강하세요.")),
    h("div",{class:"panel"},h("h3",{class:"acc"},"방별 최고 기록"),roomRows));
}

home();
