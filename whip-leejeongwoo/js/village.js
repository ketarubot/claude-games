/* 마을 장면 */
import { THREE } from './gfx.js';

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 220);
scene.background = new THREE.Color('#9fd6ef');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ── 카메라 ── */
const cam = { x: 0, z: 0, dist: 40, min: 14, max: 70, pitch: 0.92 };
export let portrait = false;
export function resize(w, h) {
  const was = portrait; portrait = w / h < 0.9;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  cam.vh = h; fit(); return was !== portrait;
}
/* 여덟 일터가 모두 보이는 거리 */
function fit() {
  const t = Math.tan(camera.fov * Math.PI / 360), halfW = portrait ? 11.5 : 22, halfZ = portrait ? 22 : 11.5;
  cam.full = Math.max(halfW / (t * camera.aspect), halfZ * Math.sin(cam.pitch) / t) + 4;
  cam.max = cam.full * 1.15; cam.dist = cam.full; cam.x = 0; cam.z = portrait ? 1.5 : 1;
}
export function drag(dx, dy) {
  const k = 2 * cam.dist * Math.tan(camera.fov * Math.PI / 360) / cam.vh, lx = portrait ? 11 : 21, lz = portrait ? 21 : 11;
  cam.x = clamp(cam.x - dx * k, -lx, lx); cam.z = clamp(cam.z - dy * k / Math.sin(cam.pitch), -lz, lz);
}
export function zoom(f) { cam.dist = clamp(cam.dist * f, cam.min, cam.max); }
const shakeV = { t: 0, p: 0 };
export function shake(p) { shakeV.t = 0.35; shakeV.p = p; }
export const view = cam;

export function update(dt) {
  shakeV.t = Math.max(0, shakeV.t - dt); const s = shakeV.t > 0 ? shakeV.p * shakeV.t / 0.35 : 0;
  camera.position.set(cam.x + (Math.random() - 0.5) * s, Math.sin(cam.pitch) * cam.dist, cam.z + Math.cos(cam.pitch) * cam.dist + (Math.random() - 0.5) * s);
  camera.lookAt(cam.x, 0, cam.z);
}
const box1 = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fcf6a' })); scene.add(box1);
