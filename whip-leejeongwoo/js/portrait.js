/* 이정우 초상화: 작은 렌더 타깃에 그려 이미지 주소로 바꾸고 캐시한다 */
import { THREE, getRenderer } from './gfx.js';
import { Jeongwoo } from './jeongwoo.js';
const N = 112, cache = new Map(); let rt, scene, cam, cv, buf;
const LUT = new Uint8ClampedArray(256).map((_, i) => { const x = i / 255; return 255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055); });
export function portrait(w, era) {
  const key = `${w.sp}|${era}|${w.color}|${w.grade >= 2}`; if (cache.has(key)) return cache.get(key);
  if (!rt) {
    rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }); scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, 0.1, 30); cam.position.set(1.4, 2.35, 5.1); cam.lookAt(0, 1.45, 0);
    scene.add(new THREE.HemisphereLight('#fff', '#b59a78', 1.9)); const s = new THREE.DirectionalLight('#fff1d6', 2); s.position.set(-3, 6, 6); scene.add(s);
    cv = document.createElement('canvas'); cv.width = cv.height = N; buf = new Uint8Array(N * N * 4);
  }
  const j = new Jeongwoo({ ...w, size: 0 }, era); j.shadow.visible = false; scene.add(j.g);
  const r = getRenderer(), old = r.getRenderTarget(), a = r.getClearAlpha(), dirty = r.shadowMap.needsUpdate;
  r.setRenderTarget(rt); r.setClearAlpha(0); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, buf); r.setRenderTarget(old); r.setClearAlpha(a); r.shadowMap.needsUpdate = dirty;
  j.dispose();
  const g = cv.getContext('2d'), im = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const s = ((N - 1 - y) * N + x) * 4, d = (y * N + x) * 4; for (let k = 0; k < 3; k++) im.data[d + k] = LUT[buf[s + k]]; im.data[d + 3] = buf[s + 3]; }
  g.putImageData(im, 0, 0); const url = cv.toDataURL(); if (cache.size > 400) cache.clear(); cache.set(key, url); return url;
}
