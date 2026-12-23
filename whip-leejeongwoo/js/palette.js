/* 시대별 도시 색과 배경 종류. 은하 단계는 번호로 자동 생성한다 */
import { GALAXY_FROM, galaxyNo } from './data.js';
const P = [
  { ground: '#a5bf5e', edge: '#7a6a45', path: '#cdb98a', sky: ['#8ccbe8', '#f6e8c4'], leaf: '#6f9a3c', trunk: '#7a5535', wall: '#b79a72', roof: '#8c6b45', trim: '#e9dcc0', deco: 'rock' },
  { ground: '#8fcf6a', edge: '#86613c', path: '#e0c48c', sky: ['#7cc7f0', '#fdf3cf'], leaf: '#4f9e46', trunk: '#8a5d38', wall: '#e3cfa0', roof: '#d9a941', trim: '#8a5d38', deco: 'tree' },
  { ground: '#b9c66b', edge: '#8d6a43', path: '#dcb27a', sky: ['#6fbbe0', '#ffe2b8'], leaf: '#7f9b3a', trunk: '#7d5230', wall: '#d9a873', roof: '#3f8f7d', trim: '#c9803f', deco: 'cypress' },
  { ground: '#7dbb5c', edge: '#6e6a62', path: '#b9b2a2', sky: ['#7fb2e6', '#e9eefc'], leaf: '#3f8745', trunk: '#6d4a30', wall: '#bdb8ac', roof: '#b0483a', trim: '#6d4a30', deco: 'pine' },
  { ground: '#93a868', edge: '#5d534c', path: '#8f8478', sky: ['#a9b7c6', '#f0dcc0'], leaf: '#5d7f42', trunk: '#5a4433', wall: '#a8553c', roof: '#4e4a4a', trim: '#d9c7a4', deco: 'chimney' },
  { ground: '#86c977', edge: '#7c8288', path: '#8d949c', sky: ['#5fb4f5', '#e4f6ff'], leaf: '#45a558', trunk: '#80603f', wall: '#e9eef3', roof: '#3d7bd9', trim: '#ffce3a', deco: 'lamp' },
  { ground: '#b9bfd0', edge: '#6b7190', path: '#7f88ab', sky: ['#0d1238', '#4a3f8a'], leaf: '#62e0c8', trunk: '#d6dcf2', wall: '#eef1fb', roof: '#6c7bf0', trim: '#59f0e0', deco: 'crater' },
];
const hsl = (h, s, l) => { h = ((h % 360) + 360) % 360; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; };
export { hsl };
/* 앞 단계와 색상이 크게 달라지도록 황금각에 가까운 간격으로 돌린다 */
export const galaxyHue = n => 265 + n * 137.5;
export function palette(era) {
  if (era < GALAXY_FROM) return P[era];
  const n = galaxyNo(era), h = galaxyHue(n);
  return { ground: hsl(h, 0.38, 0.62), edge: hsl(h, 0.4, 0.28), path: hsl(h + 30, 0.3, 0.45), sky: [hsl(h + 200, 0.6, 0.1), hsl(h + 160, 0.5, 0.34)], leaf: hsl(h + 150, 0.75, 0.6), trunk: hsl(h + 60, 0.4, 0.8),
    wall: hsl(h + 40, 0.35, 0.88), roof: hsl(h + 180, 0.65, 0.55), trim: hsl(h + 100, 0.9, 0.62), deco: 'crater', galaxy: true };
}
