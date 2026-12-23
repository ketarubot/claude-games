/* 이정우 모델: 몸체 + 시대 옷차림 층 + 종류 소품 층 + 변이 색. 부위별로 하나의 지오메트리로 합쳐 캐시한다.
   얼굴 규칙(필수): 반뿔테 안경과 살짝 튀어나온 광대는 어떤 조합에서도 유지한다. */
import { THREE, MAT, Builder, box, sph, dome, cyl, capsule, torus, disc, ico } from './gfx.js';
import { SIZE_SCALE, GRADE_COLORS, GIANT } from './data.js';

export const SKIN = '#f3c49b', CHEEK = '#f9cfa8', HAIR = '#2b211d', INK = '#1d1a1c';

/* ── 부위: 원점은 관절 위치 ── */
export const PIVOT = { torso: [0, 0.62, 0], head: [0, 1.34, 0], armL: [-0.4, 1.22, 0], armR: [0.4, 1.22, 0], legL: [-0.17, 0.6, 0], legR: [0.17, 0.6, 0] };
const PARTS = Object.keys(PIVOT);

function baseHead(b, hair) {
  b.add(sph(0.5, 16, 12), SKIN, [0, 0.42, 0], [0, 0, 0], [0.98, 0.98, 0.94]);
  b.add(sph(0.3, 12, 8), SKIN, [0, 0.16, 0.12], [0, 0, 0], [1.05, 0.72, 0.95]);            // 턱
  for (const s of [-1, 1]) {
    b.add(sph(0.14, 12, 8), CHEEK, [s * 0.335, 0.275, 0.262], [0, s * 0.75, s * 0.4], [1.15, 0.62, 0.8]);   // 광대
    b.add(sph(0.1, 8, 6), SKIN, [s * 0.5, 0.38, 0], [0, 0, 0], [0.6, 1, 0.8]);             // 귀
    b.add(sph(0.058, 8, 6), INK, [s * 0.18, 0.4, 0.437], [0, 0, 0], [0.8, 1.15, 0.5]);     // 눈
  }
  b.add(sph(0.06, 8, 6), '#eab288', [0, 0.32, 0.49], [0, 0, 0], [0.9, 0.9, 0.8]);          // 코
  b.add(torus(0.08, 0.018, 8, Math.PI), '#a5503f', [0, 0.2, 0.44], [0.25, 0, Math.PI]);    // 입
  hair(b);
}
export const HAIRS = {
  neat(b) {
    b.add(dome(0.535, 16, 7, Math.PI * 0.47), HAIR, [0, 0.45, -0.045], [-0.3, 0, 0], [1, 1, 0.98]);
    b.add(sph(0.2, 8, 6), HAIR, [0.14, 0.83, 0.25], [0.3, 0, -0.35], [1.7, 0.55, 0.9]); b.add(sph(0.16, 8, 6), HAIR, [-0.24, 0.8, 0.22], [0.3, 0, 0.5], [1.2, 0.55, 0.9]);
  },
};

/* 반뿔테: 위는 굵은 검은 테, 아래는 가는 금속 테 */
function glassesGeo() {
  const b = new Builder();
  for (const s of [-1, 1]) {
    b.add(torus(0.145, 0.034, 10, Math.PI), INK, [s * 0.18, 0, 0], [0, s * 0.12, 0], [1.08, 0.92, 1]);
    b.add(box(0.085, 0.075, 0.06), INK, [s * 0.335, 0.055, -0.025], [0, s * 0.3, 0]);
    b.add(torus(0.145, 0.012, 10, Math.PI), '#c9d0d8', [s * 0.18, 0, 0], [0, s * 0.12, Math.PI], [1.08, 0.92, 1]);
    b.add(box(0.03, 0.045, 0.46), INK, [s * 0.44, 0.05, -0.25], [0, s * -0.16, 0]);
  }
  b.add(box(0.1, 0.03, 0.03), '#c9d0d8', [0, 0.02, 0.01]);
  return b.geometry();
}
const lensGeo = () => { const b = new Builder(); for (const s of [-1, 1]) b.add(disc(0.14, 14), '#dff3ff', [s * 0.18, 0, 0.005], [0, s * 0.12, 0], [1.08, 0.92, 1]); return b.geometry(); };
const lensMat = new THREE.MeshBasicMaterial({ color: '#e6f6ff', transparent: true, opacity: 0.28, depthWrite: false });
const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false });
let GL = null;

/* ── 옷차림 ── */
const tube = (b, color, r = 0.33) => b.add(capsule(r, 0.3, 12), color, [0, 0.32, 0], [0, 0, 0], [1, 1, 0.82]);
const arm = (b, sleeve, long = false) => { b.add(capsule(0.1, 0.32), long ? sleeve : SKIN, [0, -0.24, 0]); b.add(capsule(0.12, long ? 0.26 : 0.08), sleeve, [0, long ? -0.18 : -0.08, 0]); b.add(sph(0.12, 8, 6), SKIN, [0, -0.5, 0]); };
const leg = (b, pants, shoe, long = true) => { b.add(capsule(0.115, 0.28), long ? pants : SKIN, [0, -0.26, 0]); b.add(box(0.2, 0.13, 0.32), shoe, [0, -0.53, 0.05]); };
export const OUTFITS = [];
const plain = {
  torso: b => tube(b, '#6fa8dc'), head: b => baseHead(b, HAIRS.neat), arm: b => arm(b, '#6fa8dc'), leg: b => leg(b, '#4a5568', '#3a2f2a'),
};
const outfitOf = gen => OUTFITS[Math.min(gen, OUTFITS.length - 1)] || plain;

/* ── 동작. p=부위, r=전체, t=시간. 매 프레임 자세를 처음부터 다시 잡는다 ── */
const sin = Math.sin, abs = Math.abs, ease = x => x * x * (3 - 2 * x);
/* 내려찍기: 0→1 천천히 들고 빠르게 내린다 */
const chop = (t, sp) => { const k = (t * sp) % 1; return k < 0.62 ? ease(k / 0.62) : 1 - ease((k - 0.62) / 0.38); };
export const POSES = {
  idle(p, r, t) { r.scale.y = 1 + sin(t * 2.4) * 0.012; p.armL.rotation.z = -0.1; p.armR.rotation.z = 0.1; p.head.rotation.y = sin(t * 0.7) * 0.25; },
  walk(p, r, t) {
    const a = sin(t * 9); p.legL.rotation.x = a * 0.75; p.legR.rotation.x = -a * 0.75; p.armL.rotation.x = -a * 0.7; p.armR.rotation.x = a * 0.7;
    r.position.y = abs(sin(t * 9)) * 0.07; r.rotation.z = sin(t * 9) * 0.04;
  },
  farm(p, r, t) { const k = chop(t, 0.75); p.armL.rotation.x = p.armR.rotation.x = -0.5 - k * 1.7; p.armL.rotation.z = 0.25; p.armR.rotation.z = -0.25; lean(p, 0.35 - k * 0.3); },
  workshop(p, r, t) { const k = chop(t, 1.6); p.armR.rotation.x = -0.7 - k * 1.6; p.armL.rotation.x = -0.9; p.armL.rotation.z = 0.3; lean(p, 0.16); p.head.rotation.x += 0.15; },
  fishing(p, r, t) { const y = sin(t * 1.6) * 0.07, tug = sin(t * 0.9) > 0.93 ? sin(t * 40) * 0.08 : 0; p.armL.rotation.x = p.armR.rotation.x = -1.25 + y + tug; p.armL.rotation.z = 0.35; p.armR.rotation.z = -0.35; p.head.rotation.x = 0.1; },
  plaza(p, r, t) { p.armR.rotation.x = -2.3 + sin(t * 5) * 0.4; p.armR.rotation.z = 0.35; p.armL.rotation.x = -0.6 + sin(t * 3.1) * 0.5; p.armL.rotation.z = -0.35; p.head.rotation.y = sin(t * 1.7) * 0.5; r.position.y = abs(sin(t * 5)) * 0.03; },
  mine(p, r, t) { const k = chop(t, 0.95); p.armL.rotation.x = p.armR.rotation.x = -0.6 - k * 2.4; p.armL.rotation.z = 0.2; p.armR.rotation.z = -0.2; lean(p, 0.42 - k * 0.55); p.legL.rotation.x = -0.25; p.legR.rotation.x = 0.25; },
  lab(p, r, t) { p.armR.rotation.x = -1.9; p.armR.rotation.z = -0.55; p.armL.rotation.x = -1; p.armL.rotation.z = 0.15 + sin(t * 11) * 0.09; p.head.rotation.x = 0.18; p.head.rotation.z = sin(t * 0.9) * 0.14; },
  stage(p, r, t) { const k = sin(t * 2.6); p.armL.rotation.z = -1.5 - k * 0.5; p.armR.rotation.z = 1.5 - k * 0.5; p.legR.rotation.x = -0.35 * abs(k); r.rotation.y = k * 0.45; p.head.rotation.x = -0.15; },
  observatory(p, r, t) { p.armL.rotation.x = p.armR.rotation.x = -1.75; p.armL.rotation.z = 0.42; p.armR.rotation.z = -0.42; p.head.rotation.x = -0.32; lean(p, -0.1); r.rotation.y = sin(t * 0.5) * 0.18; },
};
/* 딴짓 5종 */
Object.assign(POSES, {
  nap(p, r, t, j) {                                         // 주저앉아 꾸벅꾸벅. 안경이 코끝으로 내려간다
    const k = sin(t * 1.5); sit(p, r); p.head.rotation.x = 0.42 + k * 0.13; p.head.rotation.z = 0.24; p.armL.rotation.x = p.armR.rotation.x = -0.35; r.scale.y = 1 + k * 0.02;
    j.glasses.position.y -= 0.1; j.glasses.position.z += 0.045; j.glasses.rotation.x = 0.28;
  },
  phone(p, r, t, j) { p.armR.rotation.x = -1.35; p.armR.rotation.z = -0.45; p.armL.rotation.x = -1.2; p.armL.rotation.z = 0.5 + abs(sin(t * 6)) * 0.12; p.head.rotation.x = 0.36; p.legL.rotation.z = -0.16; p.legR.rotation.z = 0.16; j.hold('phone'); },
  dance(p, r, t) { const b = sin(t * 7), s = sin(t * 3.5); r.position.y = abs(b) * 0.17; r.rotation.z = s * 0.17; r.position.x = s * 0.15; p.armL.rotation.z = s > 0 ? -2.7 : -0.6; p.armR.rotation.z = s > 0 ? 0.6 : 2.7; p.legL.rotation.z = -0.22; p.legR.rotation.z = 0.22; p.head.rotation.z = -s * 0.25; },
  chat(p, r, t) { r.rotation.y = -0.85; p.armR.rotation.x = -1.3 + sin(t * 8) * 0.35; p.armR.rotation.z = 0.3; p.armL.rotation.x = -0.9 + sin(t * 6 + 1) * 0.3; p.head.rotation.x = sin(t * 9) * 0.09; p.head.rotation.z = sin(t * 2.2) * 0.16; },
  snack(p, r, t, j) { sit(p, r); const k = max0(sin(t * 3.2)); p.armR.rotation.x = -1.3 - k * 0.85; p.armR.rotation.z = -0.5; p.armL.rotation.x = -0.6; p.head.rotation.x = 0.05 + sin(t * 14) * 0.05 * (1 - k); j.hold('snack'); },
  /* 화들짝: pt는 자세를 시작한 뒤 지난 시간 */
  hit(p, r, t, j) {
    const k = Math.min(1, j.pt / 0.75), y = sin(k * Math.PI); r.position.y = y * 1.15; r.scale.set(1 - y * 0.12, 1 + y * 0.2, 1 - y * 0.12); r.rotation.z = sin(j.pt * 38) * 0.12 * (1 - k);
    p.armL.rotation.z = -2.5; p.armR.rotation.z = 2.5; p.legL.rotation.z = -0.5 * y; p.legR.rotation.z = 0.5 * y; j.glasses.rotation.z = 0.42; j.glasses.position.y += 0.05 + y * 0.12; j.glasses.position.z += 0.04;
  },
  sulk(p, r, t) { r.rotation.y = 2.5 + sin(t * 1.4) * 0.05; p.armL.rotation.x = p.armR.rotation.x = -1.15; p.armL.rotation.z = 0.75; p.armR.rotation.z = -0.75; p.head.rotation.x = 0.12; p.head.rotation.z = 0.1; r.scale.y = 1 + abs(sin(t * 2.6)) * 0.03; },
});
const max0 = v => Math.max(0, v);
function sit(p, r) { r.position.y = -0.42; p.legL.rotation.x = p.legR.rotation.x = -1.42; p.legL.rotation.z = -0.22; p.legR.rotation.z = 0.22; }
/* 딴짓할 때 손에 드는 물건 */
const HELD = {
  phone: b => { b.add(box(0.26, 0.42, 0.05), '#22262e').glow(box(0.21, 0.34, 0.02), '#8fd8ff', [0, 0, 0.026]); },
  slate: b => b.add(box(0.32, 0.44, 0.09), '#8f8a82').add(box(0.2, 0.03, 0.02), '#5e5953', [0, 0.1, 0.05]).add(box(0.14, 0.03, 0.02), '#5e5953', [-0.03, 0, 0.05]).add(box(0.18, 0.03, 0.02), '#5e5953', [0, -0.1, 0.05]),
  snack: b => b.add(capsule(0.1, 0.16), '#a4456b', [0, 0, 0], [0.4, 0, 0.5]).add(sph(0.1, 8, 6), '#ffd66b', [0.07, 0.12, 0.04]),
};
const heldCache = {};

/* 허리를 숙이면 머리와 팔도 함께 움직인다 */
function lean(p, a) {
  p.torso.rotation.x = a; const dy = 0.72 * (1 - Math.cos(a)), dz = 0.72 * sin(a);
  p.head.position.y -= dy; p.head.position.z += dz; p.head.rotation.x = a * 0.5;
  for (const k of ['armL', 'armR']) { p[k].position.y -= dy * 0.8; p[k].position.z += dz * 0.8; }
}

/* ── 색 변이: 몸과 옷의 색·재질을 바꾼다. 안경은 따로 그려서 검은 테가 그대로 남는다 ── */
const lum = c => c.r * 0.3 + c.g * 0.59 + c.b * 0.11, ca = new THREE.Color(), cb = new THREE.Color();
const ramp = (dark, light) => c => { const l = lum(c); if (l < 0.02) return; c.copy(ca.set(dark)).lerp(cb.set(light), Math.min(1, Math.sqrt(l) * 1.1)); };
const TINT = { gold: ramp('#7a4300', '#ffd33d'), diamond: ramp('#2b6fa8', '#d8fbff'), rainbow: c => { const l = lum(c); if (l >= 0.02) c.setScalar(0.35 + Math.sqrt(l) * 0.65); } };
const rainbowT = { value: 0 };
const rainbow = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: '#666' });
rainbow.onBeforeCompile = sh => {
  sh.uniforms.uT = rainbowT;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHue;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wj = modelMatrix * vec4(position, 1.0); vHue = wj.y * 0.42 + wj.x * 0.12;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHue; uniform float uT;')
    .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 rb = clamp(abs(fract(vHue - uT * 0.35 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); if (vColor.r > 0.3 || vColor.g > 0.3) diffuseColor.rgb *= mix(vec3(1.0), rb * 0.95 + 0.08, 0.78);');
};
const SKINMAT = {
  none: MAT.solid, rainbow, gold: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#fff0a8', emissive: '#3a2200' }),
  diamond: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 140, specular: '#ffffff', emissive: '#0f3550', flatShading: true }),
};
export const tickMaterials = dt => { rainbowT.value += dt; };
export const SPARK = { gold: ['#ffe27a', '#fff8d0'], diamond: ['#bff3ff', '#ffffff'], rainbow: ['#ff6b8b', '#ffe27a', '#7be0b5', '#7cb8ff'] };

/* 발밑 고리: 등급 색. 자이언트부터는 굵고 두 겹이다 */
const ringGeo = new THREE.RingGeometry(0.6, 0.74, 32).rotateX(-Math.PI / 2), bigGeo = new THREE.RingGeometry(0.8, 0.87, 32).rotateX(-Math.PI / 2), ringMats = GRADE_COLORS.map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, depthWrite: false }));

const cache = new Map();
function lookGeo(sp, era, color) {
  const key = `${sp}|${era}|${color}`; if (cache.has(key)) return cache.get(key);
  const o = outfitOf(era), B = {}; for (const p of PARTS) B[p] = new Builder(TINT[color]);
  o.torso(B.torso, era); o.head(B.head, era);
  for (const [k, s] of [['L', -1], ['R', 1]]) { o.arm(B['arm' + k], s, era); o.leg(B['leg' + k], s, era); }
  const g = {}; for (const p of PARTS) g[p] = B[p].geometry();
  cache.set(key, g); return g;
}

const shadowGeo = new THREE.CircleGeometry(0.55, 20).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false });

const icons = {};
function iconMat(ch) {
  return icons[ch] ||= (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.strokeStyle = '#2a1f1a'; g.lineWidth = 7; g.beginPath(); g.moveTo(50, 98); g.lineTo(64, 122); g.lineTo(78, 98); g.arc(64, 56, 48, 1.2, 1.94 + Math.PI * 2 - 0, false); g.closePath(); g.stroke(); g.fill();
    g.beginPath(); g.arc(64, 56, 48, 0, 7); g.fill(); g.font = '58px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a1f1a'; g.fillText(ch, 64, 61);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true });
  })();
}

let afroGeo = null;
export class Jeongwoo {
  static iconSize = 1.35;                                   // 멀리서 봐도 읽히도록 마을이 카메라 거리에 맞춘다
  /* w: { sp, gen, grade, color, size }, era: 지금 마을의 시대(옷차림) */
  constructor(w, era) {
    this.w = w; this.g = new THREE.Group(); this.rig = new THREE.Group(); this.g.add(this.rig);
    this.scale = SIZE_SCALE[w.size]; this.g.scale.setScalar(this.scale);
    const sh = new THREE.Mesh(shadowGeo, shadowMat); sh.position.y = 0.05; sh.userData.shared = true; this.shadow = sh; this.g.add(sh);
    this.p = {};
    for (const p of PARTS) { const m = new THREE.Mesh(undefined, SKINMAT[w.color]); m.position.set(...PIVOT[p]); m.userData.shared = true; this.p[p] = m; }
    this.rig.add(...Object.values(this.p));
    GL ||= { frame: glassesGeo(), lens: lensGeo() };
    this.glasses = new THREE.Group();
    const f = new THREE.Mesh(GL.frame, MAT.solid), l = new THREE.Mesh(GL.lens, w.grade >= 2 ? glintMat.clone() : lensMat); f.userData.shared = l.userData.shared = true; this.lens = l;
    this.glasses.add(f, l); this.p.head.add(this.glasses);
    this.t = Math.random() * 10; this.pose = 'idle'; this.setEra(era); this.resetPose();
  }
  setEra(era) { this.era = era; const g = lookGeo(this.w.sp, era, this.w.color); for (const p of PARTS) this.p[p].geometry = g[p]; }
  resetPose() {
    for (const p of PARTS) { this.p[p].rotation.set(0, 0, 0); this.p[p].position.set(...PIVOT[p]); }
    this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.rig.scale.set(1, 1, 1);
    if (this.item) this.item.visible = false;
    this.glasses.position.set(0, 0.41, 0.475); this.glasses.rotation.set(0, 0, 0);
  }
  setPose(n) { if (this.pose !== n) { this.pose = n; this.pt = 0; } }
  /* 감전: 잠깐 폭탄 머리가 된다. 안경은 그대로 보인다 */
  afro(sec = 2) {
    if (!this.af) { afroGeo ||= (() => { const b = new Builder(), h = '#2b211d'; b.add(ico(0.62, 1), h, [0, 0.86, -0.14]); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; b.add(ico(0.27, 1), h, [Math.cos(a) * 0.52, 0.86 + sin(a) * 0.42, -0.16]); } return b.geometry(); })(); this.af = new THREE.Mesh(afroGeo, MAT.solid); this.af.userData.shared = true; this.p.head.add(this.af); }
    this.afT = sec; this.af.visible = true;
  }
  ring() {
    const mk = g => { const m = new THREE.Mesh(g, ringMats[this.w.grade]); m.position.y = 0.055; m.userData.shared = true; this.g.add(m); };
    if (this.w.grade || this.w.size >= GIANT) mk(ringGeo); if (this.w.size >= GIANT) mk(bigGeo);
  }
  /* 머리 위 말풍선 아이콘. 없애려면 null */
  icon(ch) {
    if (this.ic === ch) return; this.ic = ch; this.sp?.removeFromParent(); this.sp = null;
    if (ch) { this.sp = new THREE.Sprite(iconMat(ch)); this.g.add(this.sp); }
  }
  update(dt, speed = 1) {
    if (this.sp) { const z = Jeongwoo.iconSize; this.sp.scale.setScalar(z / this.scale); this.sp.position.y = 2.35 + (z * 0.6 + sin(this.t * 4) * 0.08) / this.scale; }
    if (this.afT > 0) { this.afT -= dt; const k = Math.min(1, this.afT * 4); this.af.scale.setScalar(Math.max(0.01, k * (1 + sin(this.t * 40) * 0.03))); if (this.afT <= 0) this.af.visible = false; }
    this.t += dt * speed; this.pt = (this.pt || 0) + dt;
    this.resetPose(); (POSES[this.pose] || POSES.idle)(this.p, this.rig, this.t, this);
  }
  hold(k) {
    if (k === 'phone' && this.era < 4) k = 'slate';         // 산업시대 전에는 돌판
    if (this.itemK !== k) { this.item?.removeFromParent(); this.item = (heldCache[k] ||= (() => { const b = new Builder(); HELD[k](b); return b.build(); })()).clone(); this.item.traverse(o => { o.userData.shared = true; }); this.itemK = k; this.item.position.set(0, -0.58, 0.1); this.item.rotation.x = k === 'snack' ? 1.2 : 0.9; this.p.armR.add(this.item); }
    this.item.visible = true;
  }
  /* 머리 위 높이(월드) */
  get top() { return 2.35 * this.scale; }
  dispose() { this.g.removeFromParent(); }
}
