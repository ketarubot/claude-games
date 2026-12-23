/* 이정우의 겉모습: 몸체 + 시대 옷차림 층 + 종류 소품 층.
   얼굴 규칙(필수): 반뿔테 안경(jeongwoo.js)과 살짝 튀어나온 광대는 어떤 조합에서도 유지하고, 모자는 y 0.62 위에만 그려 안경을 가리지 않는다. */
import { Builder, box, sph, dome, cyl, cone, capsule, torus, ico, disc } from './gfx.js';
import { galaxyHue, hsl } from './palette.js';
import { GALAXY_FROM, galaxyNo } from './data.js';
export const SKIN = '#f3c49b', CHEEK = '#f9cfa8', HAIR = '#2b211d', INK = '#1d1a1c';
const PI = Math.PI;

/* ── 얼굴 (모든 시대, 모든 종류 공통) ── */
function face(b) {
  b.add(sph(0.5, 16, 12), SKIN, [0, 0.42, 0], [0, 0, 0], [0.98, 0.98, 0.94]);
  b.add(sph(0.3, 12, 8), SKIN, [0, 0.16, 0.12], [0, 0, 0], [1.05, 0.72, 0.95]);            // 턱
  for (const s of [-1, 1]) {
    b.add(sph(0.14, 12, 8), CHEEK, [s * 0.335, 0.275, 0.262], [0, s * 0.75, s * 0.4], [1.15, 0.62, 0.8]);   // 광대
    b.add(sph(0.1, 8, 6), SKIN, [s * 0.5, 0.38, 0], [0, 0, 0], [0.6, 1, 0.8]);             // 귀
    b.add(sph(0.058, 8, 6), INK, [s * 0.18, 0.4, 0.437], [0, 0, 0], [0.8, 1.15, 0.5]);     // 눈
  }
  b.add(sph(0.06, 8, 6), '#eab288', [0, 0.32, 0.49], [0, 0, 0], [0.9, 0.9, 0.8]);          // 코
  b.add(torus(0.08, 0.018, 8, PI), '#a5503f', [0, 0.2, 0.44], [0.25, 0, PI]);              // 입
}
const HAIRS = {
  neat(b) {
    b.add(dome(0.535, 16, 7, PI * 0.47), HAIR, [0, 0.45, -0.045], [-0.3, 0, 0], [1, 1, 0.98]);
    b.add(sph(0.2, 8, 6), HAIR, [0.14, 0.83, 0.25], [0.3, 0, -0.35], [1.7, 0.55, 0.9]); b.add(sph(0.16, 8, 6), HAIR, [-0.24, 0.8, 0.22], [0.3, 0, 0.5], [1.2, 0.55, 0.9]);
  },
  messy(b) {                                                // 부스스한 머리
    b.add(dome(0.54, 14, 7, PI * 0.5), HAIR, [0, 0.45, -0.05], [-0.28, 0, 0]);
    for (let i = 0; i < 15; i++) { const a = i / 15 * PI * 2, u = 0.5 + (i % 3) * 0.32, f = Math.cos(a) > 0.5; b.add(cone(0.15, 0.42, 5), i % 4 ? HAIR : '#3a2c25', [Math.sin(a) * 0.45 * Math.sin(u + 0.4), 0.5 + (f ? 0.36 : 0.12) + Math.cos(u) * 0.28, Math.cos(a) * 0.4 * Math.sin(u + 0.4) - 0.06], [Math.cos(a) * (f ? 0.7 : 1.2), 0, -Math.sin(a) * 1.2]); }
  },
  band(b) { HAIRS.neat(b); },
  /* 모자 아래로 보이는 옆머리만 */
  under(b) { b.add(dome(0.515, 14, 6, PI * 0.5), HAIR, [0, 0.42, -0.05], [-0.34, 0, 0], [1.01, 0.96, 0.98]); },
};

/* ── 몸 ── */
const tube = (b, color, r = 0.33) => b.add(capsule(r, 0.3, 12), color, [0, 0.32, 0], [0, 0, 0], [1, 1, 0.82]);
const skirt = (b, color, h = 0.3, r = 0.42) => b.add(cyl(0.31, r, h, 12), color, [0, 0.1, 0], [0, 0, 0], [1, 1, 0.85]);
const belt = (b, color, y = 0.2, r = 0.335) => b.add(cyl(r, r, 0.09, 14), color, [0, y, 0], [0, 0, 0], [1.02, 1, 0.86]);
const arm = (b, sleeve, len = 0, hand = SKIN) => { b.add(capsule(0.1, 0.32), len > 1 ? sleeve : SKIN, [0, -0.24, 0]); b.add(capsule(0.12, len ? 0.26 : 0.08), sleeve, [0, len ? -0.18 : -0.08, 0]); b.add(sph(0.12, 8, 6), hand, [0, -0.5, 0]); };
const leg = (b, pants, shoe, len = 2) => { b.add(capsule(0.115, 0.28), len > 1 ? pants : SKIN, [0, -0.26, 0]); if (len === 1) b.add(capsule(0.125, 0.12), pants, [0, -0.12, 0]); b.add(box(0.2, 0.13, 0.32), shoe, [0, -0.53, 0.05]); };

/* ── 시대 옷차림. hat은 종류 소품이 모자를 쓰면 그리지 않는다 ── */
export const OUTFITS = [
  { /* 석기: 털가죽, 부스스한 머리, 뼈 장식 */
    hair: HAIRS.messy,
    hat: b => { b.add(cyl(0.035, 0.035, 0.5, 6), '#fff6e2', [0.06, 0.97, 0.1], [0, 0, 1.25]); for (const s of [-1, 1]) for (const k of [-1, 1]) b.add(sph(0.06, 6, 5), '#fff6e2', [0.06 + s * 0.25, 0.97 + s * 0.08 + k * 0.04, 0.1]); },
    torso(b) {
      b.add(capsule(0.32, 0.3, 12), SKIN, [0, 0.32, 0], [0, 0, 0], [1, 1, 0.82]); b.add(cyl(0.345, 0.43, 0.42, 12), '#a8723c', [0, 0.14, 0], [0, 0, 0], [1, 1, 0.86]); b.add(box(0.26, 0.62, 0.62), '#a8723c', [-0.16, 0.36, 0], [0, 0, -0.45], [1, 1, 0.95]);
      for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; b.add(cone(0.12, 0.2, 4), '#8d5b2c', [Math.sin(a) * 0.36, -0.1, Math.cos(a) * 0.3], [PI, 0, 0]); } for (const [x, y] of [[0.16, 0.2], [-0.12, 0.1], [0.05, 0.02], [-0.2, 0.36]]) b.add(sph(0.055, 7, 5), '#5e3a1a', [x, y, 0.32], [0, 0, 0], [1.2, 1, 0.5]);
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3; b.add(i === 3 ? cone(0.05, 0.2, 5) : sph(0.045, 6, 5), '#fff6e2', [Math.sin(a) * 0.3, 0.55 - Math.cos(a) * 0.09, Math.cos(a) * 0.27], [i === 3 ? PI : 0, 0, 0]); }
    },
    arm: b => { b.add(capsule(0.1, 0.32), SKIN, [0, -0.24, 0]).add(sph(0.12, 8, 6), SKIN, [0, -0.5, 0]).add(cyl(0.13, 0.13, 0.1, 9), '#a8723c', [0, -0.36, 0]); },
    leg: b => { b.add(capsule(0.115, 0.28), SKIN, [0, -0.26, 0]).add(cyl(0.15, 0.17, 0.16, 9), '#a8723c', [0, -0.42, 0]).add(sph(0.14, 8, 6), SKIN, [0, -0.54, 0.07], [0, 0, 0], [0.8, 0.5, 1.4]); },
  },
  { /* 농경: 삼베옷, 머리띠, 밀짚모자 */
    hair: HAIRS.neat,
    hat: b => { b.add(cone(0.7, 0.4, 18), '#e6c566', [0, 0.95, -0.2], [-0.42, 0, 0]).add(torus(0.66, 0.035, 22), '#b98f35', [0, 0.78, -0.12], [PI / 2 - 0.42, 0, 0]).add(cyl(0.29, 0.38, 0.07, 14), '#d8432f', [0, 0.99, -0.21], [-0.42, 0, 0]); },
    noHat: b => b.add(cyl(0.53, 0.53, 0.1, 16), '#fffaf0', [0, 0.72, -0.03], [-0.16, 0, 0], [0.96, 1, 0.94]),
    torso(b) { tube(b, '#e3d3ae'); skirt(b, '#e3d3ae', 0.32, 0.41); for (const s of [-1, 1]) b.add(box(0.09, 0.46, 0.05), '#fffaf0', [s * 0.09, 0.44, 0.27], [-0.1, 0, s * -0.42]); belt(b, '#9a6b38', 0.2, 0.36); b.add(cyl(0.02, 0.03, 0.26, 5), '#9a6b38', [0.12, 0.07, 0.33]); },
    arm: b => { arm(b, '#e3d3ae', 1); b.add(cyl(0.15, 0.15, 0.08, 9), '#cbb88d', [0, -0.34, 0]); }, leg: b => { leg(b, '#cdbb92', '#c79a3c', 1); b.add(cyl(0.14, 0.14, 0.07, 9), '#b7a478', [0, -0.27, 0]); },
  },
  { /* 청동기: 천을 두른 옷, 청동 허리띠, 청동 머리띠 */
    hair: HAIRS.neat,
    hat: b => { b.add(torus(0.525, 0.045, 22), '#d08a3e', [0, 0.7, -0.03], [PI / 2 - 0.16, 0, 0], [0.97, 0.95, 1]).add(cyl(0.11, 0.11, 0.05, 12), '#4fae95', [0, 0.79, 0.5], [PI / 2 - 0.2, 0, 0]); for (const s of [-1, 1]) b.add(cone(0.06, 0.24, 5), '#d08a3e', [s * 0.17, 0.86, 0.43], [0.1, 0, s * -0.25]); },
    torso(b) {
      tube(b, '#fbf3e2'); skirt(b, '#fbf3e2', 0.46, 0.46); b.add(torus(0.34, 0.1, 18), '#c9472f', [0, 0.36, 0], [PI / 2, 0.85, 0], [1.08, 0.9, 0.9]); for (let i = 0; i < 4; i++) b.add(box(0.05, 0.42, 0.05), '#e4d6b8', [-0.24 + i * 0.16, 0.02, 0.335 - Math.abs(i - 1.5) * 0.035], [-0.3, 0, 0]);
      belt(b, '#d08a3e', 0.19, 0.38); b.add(cyl(0.11, 0.11, 0.06, 12), '#4fae95', [0, 0.19, 0.35], [PI / 2, 0, 0]);
    },
    arm: b => { arm(b, '#fbf3e2'); b.add(cyl(0.13, 0.12, 0.13, 10), '#d08a3e', [0, -0.37, 0]); }, leg: b => { leg(b, SKIN, '#8d5a30', 0); for (let i = 0; i < 2; i++) b.add(torus(0.12, 0.022, 9), '#8d5a30', [0, -0.3 - i * 0.11, 0], [PI / 2, 0, 0]); },
  },
  { /* 중세: 튜닉과 망토, 두건 */
    hair: HAIRS.neat,
    hat: b => { b.add(sph(0.59, 16, 9), '#7a3550', [0, 0.45, -0.13], [0, 0, 0], [1, 1.02, 0.93]).add(torus(0.5, 0.075, 18, PI * 1.12), '#94476a', [0, 0.42, 0.1], [-0.12, 0, -0.19], [1.02, 1.02, 1]).add(cone(0.2, 0.5, 7), '#7a3550', [0, 0.95, -0.42], [-1.1, 0, 0]); },
    torso(b) {
      tube(b, '#4f8a4b'); skirt(b, '#4f8a4b', 0.4, 0.43); b.add(box(0.2, 0.52, 0.03), '#e8c95a', [0, 0.27, 0.29]); belt(b, '#5a3a22', 0.18, 0.375); b.add(box(0.13, 0.12, 0.05), '#f2c94c', [0, 0.18, 0.33]);
      b.add(cyl(0.36, 0.56, 1, 12, false), '#7a3550', [0, 0.1, -0.2], [0.12, 0, 0], [1, 1, 0.36]); b.add(torus(0.24, 0.08, 12), '#94476a', [0, 0.62, 0], [PI / 2, 0, 0]).add(sph(0.06, 7, 5), '#f2c94c', [0, 0.57, 0.27]);
    },
    arm: b => { arm(b, '#e9dcc0', 2); b.add(capsule(0.13, 0.08), '#4f8a4b', [0, -0.08, 0]).add(cyl(0.13, 0.12, 0.12, 9), '#5a3a22', [0, -0.38, 0]); }, leg: b => { leg(b, '#8b7a66', '#5a3a22'); b.add(cyl(0.15, 0.14, 0.2, 9), '#5a3a22', [0, -0.42, 0]); },
  },
];
export const outfitOf = gen => OUTFITS[Math.min(gen, OUTFITS.length - 1)];

/* 부위별 Builder에 겉모습을 그린다. B: { torso, head, armL, armR, legL, legR } */
export function drawLook(B, sp, era) {
  const o = outfitOf(era), p = PROPS[sp] || {};
  face(B.head); o.face?.(B.head, era);
  o.hair(B.head); if (!p.hat) o.hat?.(B.head, era); else o.noHat?.(B.head, era); p.hat?.(B.head, era);
  o.torso(B.torso, era); p.torso?.(B.torso, era);
  for (const [k, s] of [['L', -1], ['R', 1]]) { o.arm(B['arm' + k], s, era); p['arm' + k]?.(B['arm' + k], era); o.leg(B['leg' + k], s, era); }
}
/* 투명 헬멧을 쓰는지 */
export const hasHelmet = (sp, era) => !!outfitOf(era).helmet && !PROPS[sp]?.hat;

/* ── 종류 소품 ── */
export const PROPS = {};
