/* 파티클, 떠오르는 글자, 알림 */
import { THREE } from './gfx.js';
import { html } from './ui.js';
const N = 260, geos = { dot: new THREE.IcosahedronGeometry(0.12, 0), leaf: new THREE.CircleGeometry(0.17, 4).scale(0.6, 1.3, 1), star: starGeo() };
function starGeo() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.08 : 0.2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); }
export const group = new THREE.Group();
const pools = {}, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();
for (const k in geos) {
  const m = new THREE.InstancedMesh(geos[k], new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N); m.count = 0; m.frustumCulled = false;
  m.setColorAt(0, col.set('#fff')); pools[k] = { m, list: [] }; group.add(m);
}
/* at: [x,y,z], o: { kind, color(하나 또는 배열), n, speed, up, g(중력), life, size, spread } */
export function burst(at, o = {}) {
  const { kind = 'dot', color = '#fff', n = 10, speed = 3, up = 3, g = 9, life = 0.7, size = 1, spread = 0.2 } = o, l = pools[kind].list;
  for (let i = 0; i < n && l.length < N; i++) {
    const a = Math.random() * 6.283, v = speed * (0.4 + Math.random() * 0.6);
    l.push({ x: at[0] + (Math.random() - 0.5) * spread, y: at[1] + (Math.random() - 0.5) * spread, z: at[2] + (Math.random() - 0.5) * spread, vx: Math.cos(a) * v, vy: up * (0.5 + Math.random()), vz: Math.sin(a) * v, g, t: 0, life: life * (0.7 + Math.random() * 0.6), s: size * (0.7 + Math.random() * 0.6), r: Math.random() * 6, c: Array.isArray(color) ? color[i % color.length] : color });
  }
}
export function update(dt) {
  for (const k in pools) {
    const { m, list } = pools[k]; let n = 0;
    for (const p of list) {
      p.t += dt; if (p.t >= p.life) continue;
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const f = p.t / p.life, s = p.s * (f < 0.7 ? 1 : (1 - f) / 0.3);
      m4.compose(p3.set(p.x, p.y, p.z), q.setFromEuler(k === 'star' ? e.set(-0.8, 0, p.r + p.t * 5) : e.set(p.r + p.t * 5, p.r, p.t * 3)), s3.setScalar(s));
      m.setMatrixAt(n, m4); m.setColorAt(n, col.set(p.c)); list[n++] = p;
    }
    list.length = n; m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
  }
}
/* 화면 좌표에 떠오르는 글자 */
export function floatText(text, at, cls = '') {
  if (!at || !at.ok) return; const el = html(`<div class="ft ${cls}"></div>`); el.textContent = text;
  el.style.left = Math.max(95, Math.min(innerWidth - 95, at.x)) + 'px'; el.style.top = Math.max(110, at.y) + 'px';
  document.getElementById('ui').append(el); setTimeout(() => el.remove(), cls.includes('say') ? 1500 : 1000);
}
export function toast(text, cls = '') {
  let box = document.getElementById('toasts'); if (!box) { box = html('<div id="toasts" role="status"></div>'); document.getElementById('ui').append(box); }
  const el = html(`<div class="card ${cls}"></div>`); el.textContent = text; box.append(el); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => el.remove(), 3200);
}
