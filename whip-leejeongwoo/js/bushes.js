/* 이정우가 숨어 있는 수풀. 구역마다 모양이 다르고 늘 부스럭거린다.
   누가 숨어 있는지는 던져야 정해지므로 흔들림에는 아무 단서도 없다. */
import { THREE, Builder, sph, cyl, cone, ico, disposeGroup } from './gfx.js';
import { hsl } from './palette.js';

const PI = Math.PI, shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
/* 너비 약 2.4, 높이 약 1.8. 앞쪽은 +z */
const DRAW = [
  (b, c) => {                                                // 풀밭: 꽃 핀 덤불
    for (const [x, y, z, r, k] of [[0, 0.75, -0.1, 0.95, 1], [-0.75, 0.5, 0.1, 0.65, 0.88], [0.75, 0.5, 0.1, 0.65, 1.1], [0, 0.42, 0.6, 0.55, 1.05], [-0.35, 1.25, -0.1, 0.5, 1.12], [0.42, 1.2, -0.1, 0.45, 0.95]]) b.add(ico(r, 1), shade(c.leaf, k), [x, y, z], [r * 3, r * 7, 0]);
    for (const [i, [x, y, z]] of [[-0.8, 0.85, 0.65], [0.65, 1, 0.65], [0.1, 0.95, 0.98], [-0.35, 1.5, 0.35], [0.95, 0.45, 0.65]].entries()) b.add(sph(0.12, 7, 5), ['#ffd84d', '#ff8fb3', '#ffffff'][i % 3], [x, y, z]);
  },
  (b, c) => {                                                // 숲: 낮고 우거진 나무
    for (const [x, z, h, k] of [[-0.6, 0, 1, 0.8], [0.65, -0.1, 1.15, 0.92], [0.05, 0.4, 0.8, 0.72]]) { b.add(cyl(0.13, 0.2, h, 6), c.trunk, [x, h / 2, z]); for (let i = 0; i < 3; i++) b.add(cone(0.85 - i * 0.2, 0.75, 7), shade(c.leaf, k + i * 0.1), [x, h * 0.6 + i * 0.42, z], [0, i + x, 0]); }
    b.add(ico(0.42, 1), shade(c.leaf, 0.7), [-0.95, 0.25, 0.55]).add(ico(0.36, 1), shade(c.leaf, 0.85), [0.95, 0.25, 0.6]).add(cyl(0.07, 0.07, 0.2, 6), '#fff3dc', [0.55, 0.12, 0.95]).add(sph(0.17, 8, 5), '#e2503a', [0.55, 0.25, 0.95], [0, 0, 0], [1, 0.7, 1]);
  },
  (b, c) => {                                                // 언덕: 키 큰 억새
    for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i / 34) * 1.05, h = 1.15 + (i * 37 % 10) / 14, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.7, t = [z * 0.25, 0, -x * 0.3]; b.add(cone(0.1, h, 4), i % 3 ? '#d8b95a' : '#b9a548', [x, h / 2, z], t); if (i % 2) b.add(sph(0.11, 6, 5), '#fff0c8', [x * 1.22, h + 0.02, z * 1.2], t, [0.8, 2, 0.8]); }
    b.add(ico(0.45, 1), c.leaf, [-0.7, 0.2, 0.6], [0, 0, 0], [1.3, 0.8, 1]).add(ico(0.4, 1), c.leaf, [0.7, 0.18, 0.65], [0, 0, 0], [1.3, 0.8, 1]);
  },
  (b, c) => {                                                // 협곡: 마른 덤불이 낀 바위
    for (const [x, y, z, r, k] of [[-0.75, 0.6, -0.1, 0.8, 0.9], [0.75, 0.75, -0.2, 0.95, 1.05], [0.05, 0.45, -0.6, 0.8, 0.8], [-0.95, 0.25, 0.6, 0.38, 1.1], [1, 0.2, 0.65, 0.32, 0.9]]) b.add(ico(r), shade('#a5867a', k), [x, y, z], [r * 5, r * 2, r], [1, 1.15, 0.9]);
    for (let i = 0; i < 13; i++) { const a = PI * i / 12; b.add(cone(0.07, 1.25, 4), i % 2 ? '#c98d4a' : '#a86a3a', [Math.cos(a) * 0.5, 0.62 + Math.sin(a) * 0.35, 0.45], [0.2, 0, -Math.cos(a) * 0.85]); } b.add(ico(0.34, 1), shade(c.leaf, 0.8), [0, 0.28, 0.75]);
  },
  (b) => {                                                   // 신비의 땅: 빛나는 수정 덤불
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, r = i % 2 ? 0.85 : 0.5, h = i % 2 ? 1.1 : 1.8, m = hsl(255 + i * 13, 0.75, 0.66); b.add(cone(0.3, h, 5), m, [Math.cos(a) * r, h * 0.42, Math.sin(a) * r * 0.7], [Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35]); }
    b.add(ico(0.55, 1), '#7a58c9', [-0.55, 0.3, 0.5]).add(ico(0.5, 1), '#9b6fe0', [0.55, 0.28, 0.55]); for (const [x, y, z] of [[-0.9, 1.1, 0.5], [0.8, 1.35, 0.45], [0, 0.75, 1], [0.2, 2, 0]]) b.glow(ico(0.1), '#fff3ff', [x, y, z]);
  },
];
/* 잎이 터질 때의 색 */
export const LEAVES = [c => [c.leaf, shade(c.leaf, 1.2), '#ff8fb3'], c => [shade(c.leaf, 0.75), c.leaf, c.trunk], c => ['#d8b95a', '#fff0c8', c.leaf], () => ['#c98d4a', '#a5867a', '#e0c9b5'], () => ['#c9a7ff', '#ffffff', '#8a5cf0']];

export class Bush {
  constructor(c, zone, size = 1) {
    const b = new Builder(); DRAW[zone](b, c); this.zone = zone; this.size = size; this.g = b.build();
    this.wait = Math.random() * 3; this.shake = 0; this.grow = 1; this.t = Math.random() * 9; this.g.rotation.y = (Math.random() - 0.5) * 0.5;
  }
  put(x, z) { this.x = x; this.z = z; this.g.position.set(x, 0, z); return this; }
  /* 채찍에 맞아 납작해졌다가 다시 자란다 */
  pop() { this.grow = -0.9; }
  update(dt) {
    this.t += dt; if ((this.wait -= dt) <= 0) { this.shake = 0.7; this.wait = 1.4 + Math.random() * 3; } this.shake = Math.max(0, this.shake - dt); this.grow = Math.min(1, this.grow + dt * 1.6);
    const a = this.shake * 0.16, k = this.size * Math.max(0.12, this.grow); this.g.rotation.z = Math.sin(this.t * 34) * a; this.g.rotation.x = Math.cos(this.t * 27) * a * 0.5;
    this.g.scale.set(this.size * (this.grow < 1 ? 1.15 : 1) * (1 + a * 0.5), k * (1 + Math.sin(this.t * 40) * a * 0.5), this.size);
  }
  dispose() { disposeGroup(this.g); }
}
