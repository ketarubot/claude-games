/* 외곽 장식: 내가 짓지 않은 집, 나무, 소품. 자리와 모양을 미리 정해 두고 터와 길에 겹치는 것만 뺀다.
   그래서 도시를 넓혀도 남은 집은 그대로 있다. 누를 수 없고 생산량에 영향이 없다 */
import { box, sph, cyl, cone, ico, torus } from './gfx.js';
import { hall } from './buildings.js';
const PI = Math.PI;
export const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/* 자리: 집은 줄을 맞춰 드문드문, 나무는 촘촘히. q는 자리마다 고정된 난수 */
const sites = (dx, dz, jit, seed) => {
  const l = [], R = seeded(seed), M = 46;
  for (let z = -M, r = 0; z <= M; z += dz, r++) for (let x = -M + (r % 2) * dx / 2; x <= M; x += dx) { const s = { x: x + (R() - 0.5) * jit, z: z + (R() - 0.5) * jit, q: [R(), R(), R(), R()], id: l.length }; s.d = Math.hypot(s.x, s.z); l.push(s); }
  return l;
};
const HOUSES = sites(3.5, 3.5, 0.7, 4243), TREES = sites(2.5, 2.3, 1.3, 977);
/* L: { R 섬 반지름, ring 둥근 길, free(x, z, r) 비어 있는지, room(x, z, w) 뒤의 터를 가리지 않는 최대 높이 } */
export function drawScenery(b, c, era, grow, L) {
  const used = [], town = Math.min(0.85, 0.12 + era * 0.07 + grow * 0.025);
  for (const s of HOUSES) {
    const near = 1 - Math.max(0, s.d - L.ring) / (L.R - L.ring) * 0.75;   // 둥근 길에 가까울수록 집이 많다
    if (s.q[0] > town * near || s.d > L.R - 2.2 || !L.free(s.x, s.z, 1.15)) continue;
    const top = L.room(s.x, s.z, 1); if (top < 1.6) continue;
    hall(b, c, era, s.x, s.z, 1.9, 1.5, Math.min(1.1, top * 0.5)); used.push(s);
  }
  for (const s of TREES) {
    if (s.d > L.R - 0.9 || !L.free(s.x, s.z, 0.55) || used.some(u => Math.abs(u.x - s.x) < 1.9 && Math.abs(u.z - s.z) < 1.7)) continue;
    const top = L.room(s.x, s.z, 0.6), edge = s.d > L.ring + 1; if (s.q[0] > (edge ? 0.8 : 0.5)) continue;
    deco(b, c, seeded(s.id * 71 + 13), s.id, s.x, s.z, Math.min(0.75 + s.q[1] * 0.55, top / 2.6));
  }
}
function deco(b, c, R, i, x, z, h) {
  const kind = c.deco;
  if (i % 5 === 4) b.add(ico(0.55), c.edge, [x, 0.25, z], [R() * 3, R() * 3, 0], [h * 1.2, h * 0.8, h]);
  else if (kind === 'cypress' || kind === 'pine') {
    b.add(cyl(0.12, 0.16, 0.8, 6), c.trunk, [x, 0.4 * h, z], [0, 0, 0], h);
    if (kind === 'pine') for (let j = 0; j < 3; j++) b.add(cone(0.95 - j * 0.24, 1.1, 7), c.leaf, [x, (1.1 + j * 0.62) * h, z], [0, j, 0], h);
    else b.add(sph(0.5, 7, 6), c.leaf, [x, 1.8 * h, z], [0, 0, 0], [h * 0.9, h * 2.6, h * 0.9]);
  } else if (kind === 'crater') {
    if (i % 3) { b.add(cone(0.35, 1.7, 5), i % 2 ? c.leaf : c.trim, [x, 0.7 * h, z], [0.2 * (R() - 0.5), R() * 3, 0.3 * (R() - 0.5)], h); b.add(cone(0.22, 1, 5), c.roof, [x + 0.35 * h, 0.4 * h, z + 0.1], [0, 0, -0.35], h); }
    else b.add(torus(0.7, 0.22, 10), c.edge, [x, 0, z], [PI / 2, 0, 0], h);
  } else if (kind === 'rock' && i % 3 === 0) b.add(cone(0.5, 1.9, 5), '#a59c8a', [x, 0.8 * h, z], [0, R() * 3, 0.12], h);
  else if (kind === 'chimney' && i % 4 === 0) { b.add(cyl(0.28, 0.42, 2.8, 8), c.wall, [x, 1.4 * h, z], [0, 0, 0], h); b.add(cyl(0.34, 0.34, 0.25, 8), c.roof, [x, 2.7 * h, z], [0, 0, 0], h); }
  else if (kind === 'lamp' && i % 4 === 0) { b.add(cyl(0.06, 0.09, 2.6, 6), '#59636e', [x, 1.3, z]); b.glow(sph(0.24, 8, 6), '#fff3b0', [x, 2.65, z]); }
  else {
    b.add(cyl(0.13, 0.2, 1, 6), c.trunk, [x, 0.5 * h, z], [0, 0, 0], h);
    b.add(ico(0.95), c.leaf, [x, 1.6 * h, z], [R() * 3, R() * 3, 0], h); b.add(ico(0.6), c.leaf, [x + 0.5 * h, 1.25 * h, z + 0.3 * h], [R() * 3, 0, 0], h);
  }
}
