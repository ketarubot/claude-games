/* 렌더러, 공유 도형, 정점 색으로 합치는 Builder, 파티클 */
import * as THREE from 'three';
export { THREE };

let renderer = null;
export function initRenderer(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;                    // 움직이지 않는 건물만 그림자를 만든다
  return renderer;
}
export const getRenderer = () => renderer;
export const shadowsDirty = () => { if (renderer) renderer.shadowMap.needsUpdate = true; };

/* ── 도형 (캐시해서 공유) ── */
const geoCache = new Map();
const G = (k, f) => { if (!geoCache.has(k)) { const g = f(); geoCache.set(k, g.index ? g.toNonIndexed() : g); } return geoCache.get(k); };
export const box = (w, h, d) => G(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
export const sph = (r, a = 12, b = 8) => G(`s${r},${a},${b}`, () => new THREE.SphereGeometry(r, a, b));
export const dome = (r, a = 12, b = 6, t = Math.PI / 2) => G(`d${r},${a},${b},${t}`, () => new THREE.SphereGeometry(r, a, b, 0, Math.PI * 2, 0, t));
export const cyl = (rt, rb, h, n = 10, open = false) => G(`c${rt},${rb},${h},${n},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, n, 1, open));
export const cone = (r, h, n = 8) => G(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n));
/* 바닥 1×1, 높이 1인 네모 지붕 / 삼각 지붕 */
export const pyr = () => G('pyr', () => new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4));
export const gable = () => G('gab', () => { const s = new THREE.Shape(); s.moveTo(-0.5, -0.5); s.lineTo(0.5, -0.5); s.lineTo(0, 0.5); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); });
export const capsule = (r, l, a = 8) => G(`p${r},${l},${a}`, () => new THREE.CapsuleGeometry(r, l, 3, a));
export const torus = (R, r, a = 12, arc = Math.PI * 2, b = 6) => G(`t${R},${r},${a},${arc},${b}`, () => new THREE.TorusGeometry(R, r, b, a, arc));
export const ico = (r, d = 0) => G(`i${r},${d}`, () => new THREE.IcosahedronGeometry(r, d));
export const disc = (r, n = 20) => G(`o${r},${n}`, () => new THREE.CircleGeometry(r, n));
/* 모서리가 둥근 섬. 윗면이 y=0, 두께 h */
export const superPt = (a, rx, rz) => [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * rx, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5 * rz];
export const slab = (rx, rz, h) => G(`l${rx},${rz},${h}`, () => {
  const s = new THREE.Shape(); for (let i = 0; i < 72; i++) { const [x, z] = superPt(i / 72 * Math.PI * 2, rx, rz); i ? s.lineTo(x, z) : s.moveTo(x, z); }
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(Math.PI / 2);
});

/* ── 재질 ── */
export const MAT = {
  solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};

/* 여러 도형을 정점 색 하나의 지오메트리로 합친다. 그리기 호출이 크게 줄어든다 */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _c = new THREE.Color(), _t = new THREE.Color(), _n = new THREE.Matrix3();
export class Builder {
  constructor(tint) { this.items = []; this.glows = []; this.tint = tint; this.base = null; }
  /* 이후에 그리는 것을 (x, y, z)로 옮기고 y축으로 돌리고 키운다. 인자 없이 부르면 원래대로 */
  at(x, y, z, ry = 0, k = 1) { this.base = x === undefined ? null : new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(k, k, k)); return this; }
  /* p 위치, r 회전(라디안), s 크기(숫자 또는 배열). color가 null이면 도형에 칠해진 색을 그대로 쓴다 */
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = 1, raw = false) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    if (this.base) m.premultiply(this.base);
    this.items.push({ geo, color, m, raw }); return this;
  }
  glow(geo, color, p, r, s) { this.add(geo, color, p, r, s, true); this.glows.push(this.items.pop()); return this; }
  static merge(items, tint) {
    let n = 0; for (const it of items) n += it.geo.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
    for (const { geo, color, m, raw } of items) {
      const p = geo.attributes.position, q = geo.attributes.normal; _n.getNormalMatrix(m); const own = color === null && geo.attributes.color; if (!own) _t.set(color); const flip = m.determinant() < 0;
      for (let i = 0; i < p.count; i++) {
        const j = flip ? i - i % 3 + (2 - i % 3) : i, k = (o + i) * 3;
        _v.fromBufferAttribute(p, j).applyMatrix4(m); P[k] = _v.x; P[k + 1] = _v.y; P[k + 2] = _v.z;
        if (own) _c.fromBufferAttribute(own, j); else _c.copy(_t); if (tint && !raw) tint(_c, _v);
        C[k] = _c.r; C[k + 1] = _c.g; C[k + 2] = _c.b;
        _v.fromBufferAttribute(q, j).applyMatrix3(_n).normalize(); N[k] = _v.x; N[k + 1] = _v.y; N[k + 2] = _v.z;
      }
      o += p.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return g;
  }
  geometry() { return Builder.merge(this.items, this.tint); }
  /* 일반 부분과 빛나는 부분을 최대 두 개의 메시로 만든다 */
  build({ shadow = false, mat = MAT.solid } = {}) {
    const g = new THREE.Group();
    if (this.items.length) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = shadow; g.add(m); }
    if (this.glows.length) g.add(new THREE.Mesh(Builder.merge(this.glows), MAT.glow));
    return g;
  }
}
/* Builder로 만든 그룹을 지운다(공유 도형은 건드리지 않는다) */
export function disposeGroup(g) { g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.shared) o.geometry.dispose(); }); g.removeFromParent(); }

/* 하늘을 바꾸고 전에 쓰던 하늘은 정리한다 */
export function setSky(scene, top, bottom) { scene.userData.sky?.dispose(); scene.background = scene.userData.sky = skyTexture(top, bottom); }
function skyTexture(top, bottom) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 2, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
