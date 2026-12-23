/* 채찍 미리보기: 돌려 보고 시험 삼아 휘두른다. 별도의 작은 캔버스를 쓴다 */
import { THREE, disposeGroup, Builder, cyl } from './gfx.js';
import { Jeongwoo } from './jeongwoo.js';
import { Whip, hitAfro } from './whips.js';
import * as fx from './fx.js';
let R = null, scene, cam, spin, dummy, w = null, raf = 0, last = 0, rot = 0, dragX = null, swingT = -1, done = false, ID = '';
function make() {
  const cv = document.createElement('canvas'); R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); R.setPixelRatio(Math.min(2, devicePixelRatio));
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(32, 1.4, 0.1, 60); cam.position.set(0, 2.6, 10.5); cam.lookAt(0, 1.55, 0);
  scene.add(new THREE.HemisphereLight('#fff', '#b59a78', 1.8)); const s = new THREE.DirectionalLight('#fff1d6', 2); s.position.set(-4, 8, 7); scene.add(s);
  spin = new THREE.Group(); scene.add(spin); spin.add(new Builder().add(cyl(3.4, 3.4, 0.12, 40), '#e9d9b0', [0, -0.07, 0]).build());
  cv.addEventListener('pointerdown', e => { dragX = e.clientX; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (dragX != null) { rot += (e.clientX - dragX) * 0.012; dragX = e.clientX; } }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { dragX = null; });
}
export function show(box, id, lv, era) {
  if (!R) make(); hide(); ID = id; box.prepend(R.domElement); const W = box.clientWidth; R.setSize(W, Math.round(W / 1.4)); scene.add(fx.group);
  w = new Whip(id, lv); spin.add(w.g); dummy = new Jeongwoo({ sp: 'axe', gen: 0, grade: 0, color: 'none', size: 0 }, era); dummy.g.position.set(1.7, 0, 0); dummy.g.rotation.y = -0.5; spin.add(dummy.g);
  rot = 0.25; swingT = -1; last = performance.now(); raf = requestAnimationFrame(loop);
}
export function hide() { cancelAnimationFrame(raf); if (w) { w.dispose(); w = null; dummy.dispose(); R.domElement.remove(); } }
export function swing() { if (swingT < 0) { swingT = 0; done = false; } }
const ez = x => x * x * (3 - 2 * x);
function loop(now) {
  raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (dragX == null && swingT < 0) rot += (0.25 - rot) * 0 + dt * 0.25; else if (swingT >= 0) rot += (Math.round((rot - 0.1) / 6.283) * 6.283 + 0.1 - rot) * Math.min(1, dt * 12);
  spin.rotation.y = rot; w.h.set(-1.5, 0.95, 0.3);
  if (swingT >= 0) {
    swingT += dt; const a = Math.min(1, swingT / 0.35), b = Math.min(1, Math.max(0, swingT - 0.35) / 0.16), c = Math.min(1, Math.max(0, swingT - 0.6) / 0.5);
    if (b < 1) { w.e.set(0.2 - 2.9 * ez(a) + 4.3 * b * b, 1.6 + 1.7 * ez(a) - 1.8 * b * b, 0.3); w.c.set(-1.2 - 0.6 * ez(a) + 1.9 * b, 3.4 + 0.4 * a, 0.3); }
    else { w.e.set(1.6 - 1.4 * ez(c), 1.5 + 0.1 * c, 0.3); w.c.set(0.1 - 1.3 * ez(c), 3 + 0.4 * c, 0.3); }
    if (b >= 1 && !done) { done = true; const p = new THREE.Vector3(1.6, 1.6, 0.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot); w.strike(p.toArray()); dummy.setPose('hit'); if (hitAfro(ID)) dummy.afro(1.4); onHit?.(ID); }
    if (swingT > 1.15) { swingT = -1; dummy.setPose('idle'); w.hitT = -1; }
  } else { w.e.set(0.2, 1.6 + Math.sin(now / 500) * 0.08, 0.3); w.c.set(-1.2, 3.4, 0.3); }
  w.update(dt); w.shape(0.85, 0.85); dummy.update(dt); R.render(scene, cam);
}
export let onHit = null; export const setOnHit = f => { onHit = f; };
