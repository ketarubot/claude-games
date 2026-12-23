/* 블랙홀 채찍을 쓰는 동안 하늘을 우주로 바꾸고 장면을 어둡게 한다 */
import { THREE } from './gfx.js';
let dome = null, k = 0, hold = 0;
function make() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#0b0620'; g.fillRect(0, 0, 1024, 512);
  for (const [x, y, r, col] of [[220, 210, 190, '#5b2ab8'], [430, 300, 170, '#b02a8a'], [760, 200, 210, '#2447b8'], [930, 330, 150, '#7a2ad0'], [600, 120, 120, '#c4508a']]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col + 'aa'); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(0, 0, 1024, 512); }
  for (let i = 0; i < 900; i++) { const s = Math.random() ** 5 * 3.4 + 0.9; g.fillStyle = ['#ffffff', '#ffe9c4', '#cfe0ff'][i % 3]; g.globalAlpha = 0.4 + Math.random() * 0.6; g.fillRect(Math.random() * 1024, Math.random() * 512, s, s); } g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2);
  dome = new THREE.Mesh(new THREE.SphereGeometry(120, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false })); dome.renderOrder = -5; dome.frustumCulled = false; dome.userData.shared = true;
}
/* sec초 동안 우주로 */
export function openSpace(sec) { hold = Math.max(hold, sec); }
export function updateSpace(dt, scene, camera) {
  hold = Math.max(0, hold - dt); const to = hold > 0 ? 1 : 0; if (!to && k <= 0) { if (dome?.parent) { dim(dome.parent, 0); dome.removeFromParent(); } return; }
  if (!dome) make(); if (dome.parent !== scene) { if (dome.parent) dim(dome.parent, 0); scene.add(dome); }
  k = Math.max(0, Math.min(1, k + (to ? dt * 5 : -dt * 2.6))); dome.position.copy(camera.position); dome.rotation.y += dt * 0.25; dome.material.opacity = k; dim(scene, k);
}
function dim(scene, k) {
  for (const o of scene.children) if (o.isLight) { o.userData.base ??= o.intensity; o.intensity = o.userData.base * (1 - 0.62 * k); }
  if (scene.fog) { scene.userData.fog ??= scene.fog.color.clone(); if (scene.userData.fogOf !== scene.fog) { scene.userData.fogOf = scene.fog; scene.userData.fog = scene.fog.color.clone(); } scene.fog.color.copy(scene.userData.fog).lerp(new THREE.Color('#1a0f3a'), k); }
}
