/* 루프, 입력, 장면 전환 */
import { initRenderer, THREE } from './gfx.js';

let renderer;
try { renderer = initRenderer(document.getElementById('c')); }
catch (e) { clearTimeout(window.bootTimer); window.showFail('이 브라우저에서 3D 화면을 켤 수 없어요. WebGL을 켜거나 다른 브라우저로 열어 주세요.'); throw e; }

const scene = new THREE.Scene(); scene.background = new THREE.Color('#9fd6ef');
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
renderer.setAnimationLoop(() => renderer.render(scene, camera));
clearTimeout(window.bootTimer);
