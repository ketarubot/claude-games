'use strict';
/* ---------------- audio ---------------- */
let AC = null, muted = false, noiseBuf = null;
try { muted = localStorage.getItem('gyumin-muted') === '1'; } catch (e) {}
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(freq, dur, o = {}) {
  if (muted || !AC) return;
  const { type = 'square', vol = 0.12, slide = 0, delay = 0 } = o;
  const t0 = AC.currentTime + delay;
  const osc = AC.createOscillator(), g = AC.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(AC.destination); osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noise(dur, vol = 0.2, delay = 0, hp = 800) {
  if (muted || !AC) return;
  if (!noiseBuf) {
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = AC.currentTime + delay;
  const s = AC.createBufferSource(); s.buffer = noiseBuf;
  const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  s.connect(f).connect(g).connect(AC.destination); s.start(t0); s.stop(t0 + dur);
}
const SFX = {
  swing() { noise(0.05, 0.05, 0, 2500); },
  punch() { noise(0.06, 0.22, 0, 1200); tone(200, 0.09, { slide: -90, vol: 0.13 }); },
  kick() { noise(0.09, 0.26, 0, 600); tone(130, 0.13, { slide: -60, vol: 0.16 }); },
  block() { tone(900, 0.06, { type: 'triangle', vol: 0.12 }); noise(0.04, 0.1, 0, 3000); },
  charge() { tone(180, 0.38, { type: 'sawtooth', slide: 700, vol: 0.05 }); },
  smash() { noise(0.25, 0.3, 0, 200); tone(90, 0.3, { slide: -50, vol: 0.22 });
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.08, { delay: 0.05 + i * 0.05, vol: 0.08 })); },
  beam() { tone(1500, 0.4, { type: 'sawtooth', slide: -1150, vol: 0.06 }); },
  rush() { tone(90, 0.35, { type: 'sawtooth', slide: 120, vol: 0.08 }); },
  glint() { tone(2093, 0.08, { type: 'triangle', vol: 0.08 }); tone(2637, 0.1, { type: 'triangle', vol: 0.06, delay: 0.06 }); },
  jump() { tone(300, 0.08, { type: 'triangle', slide: 300, vol: 0.06 }); },
  ko() { [523, 392, 262, 131].forEach((f, i) => tone(f, 0.22, { type: 'sawtooth', delay: i * 0.16, vol: 0.08 })); },
  bell() { tone(1568, 0.6, { type: 'triangle', vol: 0.12 }); tone(2093, 0.5, { type: 'triangle', vol: 0.06, delay: 0.02 }); },
  go() { tone(1047, 0.25, { vol: 0.1 }); tone(1319, 0.3, { vol: 0.08, delay: 0.1 }); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.14, { delay: i * 0.11, vol: 0.09 })); },
  lose() { [392, 370, 349, 330].forEach((f, i) => tone(f, 0.25, { type: 'triangle', delay: i * 0.22, vol: 0.12 })); },
  rage() { [220, 277, 330, 440].forEach((f, i) => tone(f, 0.12, { type: 'sawtooth', delay: i * 0.06, vol: 0.07 })); },
  nope() { tone(160, 0.1, { vol: 0.06 }); },
  dash() { noise(0.08, 0.08, 0, 1800); tone(220, 0.08, { type: 'triangle', slide: 220, vol: 0.04 }); },
  perfect() { tone(1568, 0.12, { type: 'triangle', vol: 0.12 }); tone(2349, 0.2, { type: 'triangle', vol: 0.09, delay: 0.05 }); noise(0.04, 0.08, 0, 4000); },
  pop() { tone(420, 0.05, { type: 'triangle', slide: 260, vol: 0.05 }); },
  blip() { tone(660 + Math.random() * 120, 0.025, { type: 'square', vol: 0.025 }); },
  shout() { tone(880, 0.4, { type: 'square', slide: 900, vol: 0.06 }); tone(1320, 0.35, { type: 'triangle', slide: 600, vol: 0.05, delay: 0.05 }); noise(0.2, 0.05, 0.1, 3000); },
  tag() { tone(523, 0.06, { type: 'triangle', vol: 0.08 }); tone(784, 0.06, { type: 'triangle', vol: 0.08, delay: 0.05 }); tone(1047, 0.08, { type: 'triangle', vol: 0.07, delay: 0.1 }); },
  select() { tone(880, 0.06, { type: 'triangle', vol: 0.08 }); tone(1320, 0.08, { type: 'triangle', vol: 0.06, delay: 0.05 }); },
};

/* ---------------- helpers ---------------- */
const pick = a => a[Math.random() * a.length | 0];
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const approach = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);
function loadJSON(k, def) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? def; } catch (e) { return def; } }
function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

function text(str, x, y, size = 12, color = P.white, align = 'center', outline = P.ink) {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (outline) {
    ctx.fillStyle = outline;
    for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1],[1,1],[-1,1],[1,-1],[-1,-1]]) ctx.fillText(str, x + dx, y + dy);
  }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function textW(str, size = 12) { ctx.font = `${size}px ${FONT}`; return ctx.measureText(str).width; }
function box(x, y, w, h, fill, line = P.ink) {
  ctx.fillStyle = line; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = fill; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
}
function star(x, y, c) { ctx.fillStyle = c; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
function thick(x0, y0, x1, y1, t, color) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  ctx.fillStyle = color;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy; const o = t >> 1;
  for (;;) {
    ctx.fillRect(x0 - o, y0 - o, t, t);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function wrapText(str, maxW, size) {
  const out = []; let line = '';
  for (const ch of str) {
    const t = line + ch;
    if (textW(t, size) > maxW && line) {
      const sp = line.lastIndexOf(' ');
      if (sp > 0) { out.push(line.slice(0, sp)); line = line.slice(sp + 1) + ch; }
      else { out.push(line); line = ch; }
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}

/* ---------------- poses (facing right, feet at 0,0) ---------------- */
const BASE_LEGS = { kF: [5, -9], fF: [7, 0], kB: [-4, -9], fB: [-6, 0] };
const POSES = {
  idle0:   { hip: [0, -17], neck: [1, -31], eF: [6, -25], hF: [10, -30], eB: [-2, -24], hB: [5, -28], ...BASE_LEGS },
  idle1:   { hip: [0, -16], neck: [1, -30], eF: [6, -24], hF: [10, -29], eB: [-2, -23], hB: [5, -27], ...BASE_LEGS },
  walk0:   { hip: [0, -17], neck: [2, -31], eF: [6, -25], hF: [10, -30], eB: [-2, -24], hB: [5, -28], kF: [6, -9], fF: [9, 0], kB: [-4, -9], fB: [-8, 0] },
  walk1:   { hip: [0, -16], neck: [2, -30], eF: [6, -24], hF: [10, -29], eB: [-2, -23], hB: [5, -27], kF: [2, -8], fF: [1, 0], kB: [1, -8], fB: [-1, 0] },
  punchW:  { hip: [0, -17], neck: [0, -31], eF: [3, -24], hF: [6, -28], eB: [-2, -24], hB: [5, -28], ...BASE_LEGS },
  punch:   { hip: [1, -17], neck: [4, -31], eF: [11, -29], hF: [19, -29], eB: [0, -24], hB: [4, -27], kF: [6, -9], fF: [9, 0], kB: [-4, -9], fB: [-7, 0] },
  kickW:   { hip: [0, -18], neck: [-2, -31], eF: [4, -25], hF: [8, -29], eB: [-5, -24], hB: [-7, -21], kF: [7, -16], fF: [6, -8], kB: [-1, -9], fB: [-2, 0] },
  kick:    { hip: [0, -18], neck: [-4, -31], eF: [3, -25], hF: [7, -29], eB: [-6, -24], hB: [-9, -20], kF: [9, -20], fF: [19, -21], kB: [-1, -9], fB: [-2, 0] },
  block:   { hip: [-1, -16], neck: [-2, -30], eF: [6, -26], hF: [7, -34], eB: [4, -25], hB: [5, -33], kF: [4, -9], fF: [6, 0], kB: [-5, -8], fB: [-7, 0] },
  hit:     { hip: [-1, -16], neck: [-6, -29], eF: [2, -33], hF: [5, -39], eB: [-10, -27], hB: [-13, -32], kF: [3, -8], fF: [6, 0], kB: [-5, -8], fB: [-7, 0] },
  jump:    { hip: [0, -18], neck: [1, -32], eF: [6, -28], hF: [9, -34], eB: [-4, -28], hB: [-7, -33], kF: [6, -14], fF: [3, -7], kB: [-3, -12], fB: [-6, -5] },
  airkick: { hip: [0, -18], neck: [-3, -31], eF: [5, -28], hF: [8, -33], eB: [-5, -27], hB: [-8, -31], kF: [9, -16], fF: [18, -12], kB: [-3, -12], fB: [-6, -6] },
  specialW:{ hip: [0, -17], neck: [-2, -31], eF: [-2, -36], hF: [-4, -42], eB: [-3, -34], hB: [-4, -40], kF: [6, -9], fF: [9, 0], kB: [-4, -9], fB: [-8, 0] },
  special: { hip: [2, -15], neck: [6, -28], eF: [11, -26], hF: [15, -23], eB: [9, -25], hB: [14, -22], kF: [8, -8], fF: [12, 0], kB: [-4, -8], fB: [-9, 0] },
  beamW:   { hip: [0, -17], neck: [0, -31], eF: [7, -32], hF: [5, -39], eB: [-2, -24], hB: [-5, -19], ...BASE_LEGS },
  beam:    { hip: [0, -17], neck: [2, -31], eF: [9, -31], hF: [16, -33], eB: [-2, -24], hB: [-5, -19], ...BASE_LEGS },
  rushW:   { hip: [-1, -15], neck: [-4, -28], eF: [0, -22], hF: [4, -24], eB: [-6, -22], hB: [-2, -20], kF: [6, -8], fF: [9, 0], kB: [-6, -8], fB: [-10, 0] },
  rush:    { hip: [1, -15], neck: [9, -26], eF: [10, -20], hF: [13, -24], eB: [5, -20], hB: [9, -18], kF: [6, -8], fF: [10, 0], kB: [-5, -7], fB: [-11, 0] },
  dash:    { hip: [2, -15], neck: [8, -28], eF: [10, -22], hF: [13, -26], eB: [2, -21], hB: [-4, -18], kF: [8, -8], fF: [12, 0], kB: [-6, -8], fB: [-11, -1] },
  backstep:{ hip: [-2, -16], neck: [-6, -29], eF: [3, -26], hF: [6, -31], eB: [-8, -25], hB: [-11, -21], kF: [2, -9], fF: [4, 0], kB: [-7, -6], fB: [-12, 0] },
  shoutW:  { hip: [-1, -16], neck: [-2, -30], eF: [5, -35], hF: [3, -39], eB: [-3, -33], hB: [1, -38], kF: [5, -9], fF: [8, 0], kB: [-5, -8], fB: [-8, 0] },
  shout:   { hip: [1, -17], neck: [3, -31], eF: [9, -34], hF: [14, -38], eB: [-6, -33], hB: [-11, -38], kF: [6, -9], fF: [10, 0], kB: [-5, -9], fB: [-9, 0] },
  airdash: { hip: [0, -18], neck: [6, -30], eF: [9, -26], hF: [13, -29], eB: [-2, -26], hB: [-7, -24], kF: [4, -12], fF: [0, -6], kB: [-5, -11], fB: [-10, -7] },
  airback: { hip: [0, -18], neck: [-5, -30], eF: [4, -27], hF: [8, -31], eB: [-7, -26], hB: [-10, -22], kF: [5, -12], fF: [8, -6], kB: [-2, -11], fB: [1, -5] },
  taunt:   { hip: [0, -17], neck: [0, -31], eF: [6, -22], hF: [3, -18], eB: [-6, -22], hB: [-3, -18], kF: [4, -9], fF: [6, 0], kB: [-4, -9], fB: [-6, 0] },
  win:     { hip: [0, -17], neck: [0, -31], eF: [5, -36], hF: [7, -43], eB: [-5, -36], hB: [-7, -43], kF: [4, -9], fF: [6, 0], kB: [-4, -9], fB: [-6, 0] },
  ko:      { hip: [0, -4], neck: [-14, -5], eF: [-10, -9], hF: [-6, -13], eB: [-12, -1], hB: [-6, 0], kF: [7, -6], fF: [14, -2], kB: [7, -3], fB: [14, -1], headRot: true },
};

const LOOK = {
  me:        { shirt: P.red, shirtB: '#7a2a3c', pants: P.navy, pantsB: '#1f2a57', shoe: P.white, deco: 'belt' },
  gyumin:    { shirt: P.blue, shirtB: P.navy, pants: P.dgray, pantsB: '#262d42', shoe: P.ink, deco: 'tie' },
  chulsoo:   { shirt: P.gray, shirtB: P.dgray, pants: P.ink, pantsB: '#0f1019', shoe: P.white, deco: 'stripe' },
  mansu:     { shirt: P.white, shirtB: '#c2c8d0', pants: '#5d3a26', pantsB: '#43291b', shoe: P.ink, deco: null },
  youngchul: { shirt: P.green, shirtB: P.teal, pants: P.navy, pantsB: '#1f2a57', shoe: P.orange, deco: 'hood' },
  park:      { shirt: P.purple, shirtB: '#3b1a3b', pants: '#3b1a3b', pantsB: '#2a122a', shoe: P.ink, deco: 'goldtie' },
  doyun:     { shirt: P.teal, shirtB: '#1d5a60', pants: P.ink, pantsB: '#0f1019', shoe: P.white, deco: 'stripe' },
  taeho:     { shirt: P.orange, shirtB: '#b8583c', pants: P.navy, pantsB: '#1f2a57', shoe: P.ink, deco: null },
  harin:     { shirt: P.white, shirtB: '#c2c8d0', pants: P.purple, pantsB: '#3b1a3b', shoe: P.pink, deco: 'paint' },
  gangcheol: { shirt: P.dgray, shirtB: '#262d42', pants: P.ink, pantsB: '#0f1019', shoe: P.ink, deco: 'ruler' },
  jiwoon:    { shirt: P.pink, shirtB: '#d46a82', pants: P.white, pantsB: '#c2c8d0', shoe: P.ink, deco: 'goldtie' },
  gyuminEvil:{ shirt: P.dgray, shirtB: P.ink, pants: P.ink, pantsB: '#0f1019', shoe: P.ink, deco: 'tie' },
  // ---- 외전 ----
  sori:      { shirt: '#7b5cc4', shirtB: '#4f3a8a', pants: P.navy, pantsB: '#1f2a57', shoe: P.white, deco: 'hood' },
  minji:     { shirt: P.pink, shirtB: '#d46a82', pants: P.blue, pantsB: P.navy, shoe: P.white, deco: 'stripe' },
  misu:      { shirt: '#2c3a6b', shirtB: '#1f2a57', pants: '#4a3d5c', pantsB: '#2b2238', shoe: P.ink, deco: 'tie' },
  hyungno:   { shirt: P.green, shirtB: P.teal, pants: P.navy, pantsB: '#1f2a57', shoe: P.white, deco: 'stripe' },
  jaehyun:   { shirt: P.gray, shirtB: P.dgray, pants: P.ink, pantsB: '#0f1019', shoe: P.orange, deco: 'hood' },
  hangyeol:  { shirt: '#2b2238', shirtB: '#16121f', pants: '#2b2238', pantsB: '#16121f', shoe: P.ink, deco: 'tie' },
  gyuminStream: { shirt: '#262d42', shirtB: '#14182a', pants: P.dgray, pantsB: '#262d42', shoe: P.white, deco: 'hood' },
};

/* ---------------- attacks ---------------- */
const ATK = {
  punch:   { start: .06, active: .08, rec: .14, dmg: 5,  range: 20, h: [-34, -20], kb: 45,  stun: .34, lag: .06, cancel: true, sfx: 'punch' },
  kick:    { start: .12, active: .10, rec: .24, dmg: 9,  range: 24, h: [-26, -10], kb: 80,  stun: .48, lag: .08, cancel: true, sfx: 'kick' },
  airkick: { start: .05, active: .30, rec: .05, dmg: 7,  range: 20, h: [-22, -2],  kb: 60,  stun: .45, lag: .08, air: true, sfx: 'kick' },
  // debuff: [종류, 초] 막지 못하고 맞으면 걸려요. dizzy 좌우 반대 / sticky 점프·대시 불가 / silence 필살 봉인 / noguard 막기 불가
  special: { start: .38, active: .12, rec: .40, dmg: 20, range: 34, h: [-56, 0],   kb: 170, stun: 1.5, lag: .14, chip: .35, cost: 100, sfx: 'smash', stars: true },
  beam:    { start: .42, active: .05, rec: .35, dmg: 6,  proj: true,               kb: 70,  stun: .45, lag: .07, chip: .15, cost: 50, debuff: ['dizzy', 2.5] },
  shout:   { start: .30, active: .05, rec: .35, dmg: 14, proj: true,               kb: 120, stun: .60, lag: .10, chip: .3, cost: 100, sfx: 'kick', debuff: ['noguard', 2.5] },
  // ---- 적 필살기 (fire: 발동 순간 SPECIAL_FIRE 호출) ----
  sunspot:    { start: .35, active: .05, rec: .35, dmg: 14, fire: true, kb: 60,  stun: .50, lag: .08, cost: 50, unblockable: true, sfx: 'kick' },
  staple:     { start: .18, active: .45, rec: .30, dmg: 4,  range: 22, h: [-34, -14], kb: 20, stun: .30, lag: .04, cost: 50, multi: 3, multiGap: .14, lastKb: 150, chip: .3, sfx: 'punch' },
  paintbomb:  { start: .30, active: .05, rec: .35, dmg: 8,  fire: true, kb: 40,  stun: .35, lag: .06, cost: 50, sfx: 'punch' },
  pudding:    { start: .30, active: .05, rec: .40, dmg: 5,  fire: true, kb: 50,  stun: .35, lag: .06, cost: 50, sfx: 'punch', debuff: ['sticky', 3] },
  ruler:      { start: .22, active: .12, rec: .32, dmg: 11, range: 48, h: [-32, -22], kb: 90, stun: .45, lag: .08, cost: 50, sfx: 'kick' },
  eraserdrop: { start: .30, active: .05, rec: .40, dmg: 8,  fire: true, kb: 50,  stun: .40, lag: .07, cost: 50, sfx: 'kick', debuff: ['silence', 4] },
  sweep:      { start: .40, active: .05, rec: .40, dmg: 16, fire: true, kb: 80,  stun: 1.0, lag: .08, cost: 50, unblockable: true, sfx: 'kick', gaugeWipe: true },
  jumpcut:    { start: .25, active: .14, rec: .30, dmg: 9,  range: 22, h: [-26, -10], kb: 90, stun: .45, lag: .08, cost: 50, sfx: 'kick' },
  grab:       { start: .28, active: .08, rec: .45, dmg: 12, range: 18, h: [-40, -4],  kb: 150, stun: .60, lag: .12, cost: 50, unblockable: true, groundOnly: true, sfx: 'smash' },
  counter:    { start: .05, active: .80, rec: .20, dmg: 0,  range: 0,  h: [0, 0],    kb: 0,   stun: 0,   cost: 50 },
  counterhit: { dmg: 14, kb: 140, stun: .60, lag: .12, unblockable: true, sfx: 'smash', heal: true },
  donation:   { start: .30, active: .05, rec: .30, dmg: 4,  fire: true, kb: 40,  stun: .30, lag: .05, cost: 50, sfx: 'punch', gaugeSteal: 15 },
  // 윤미수: 동생 윤형노를 불러 몸통박치기. 맞으면 날아가 벽에 튕겨요
  hyungno: { start: .30, active: .05, rec: .45, dmg: 22, fire: true, kb: 220, stun: 1.0, lag: .14, chip: .4, cost: 100, sfx: 'smash', wallBounce: true },
  rush:    { start: .32, active: .32, rec: .35, dmg: 12, range: 14, h: [-40, -2],  kb: 130, stun: .77, lag: .09, chip: .25, cost: 50, sfx: 'kick' },
};

/* ---------------- 플레이어 캐릭터 스타일 ---------------- */
// scale: 몸 크기, height: 맞는 판정 높이, atkRate: 공격 속도 배율, dmg: 데미지 배율
const HERO_STYLE = {
  me:     { name: HERO,     hp: 100, speed: 62, atkRate: 1,    dmg: 1,   jump: 215, dash: 170, scale: 1,    height: 44, special: 'special', cost: 100, label: '필살' },
  gyumin: { name: '이규민', hp: 90,  speed: 60, atkRate: 1,    dmg: 1,   jump: 215, dash: 170, scale: 1,    height: 44, special: 'beam',    cost: 50,  label: '안경빔' },
  sori:   { name: '임소리', hp: 85,  speed: 76, atkRate: 1.25, dmg: 0.8, jump: 235, dash: 195, scale: 0.85, height: 38, special: 'shout',   cost: 100, label: '샤우팅' },
  misu:   { name: '윤미수', hp: 95,  speed: 60, atkRate: 1,    dmg: 1,   jump: 215, dash: 170, scale: 1,    height: 44, special: 'hyungno', cost: 100, label: '형노 소환' },
  hyungno:{ name: '윤형노', hp: 60,  speed: 60, atkRate: 1,    dmg: 1,   jump: 215, dash: 170, scale: 0.74, height: 33, special: 'special', cost: 100, label: '필살' }, // 형노 135cm < 소리 156cm(0.85)
};
const heroStyle = f => (f && f.side === 'me' && HERO_STYLE[f.id]) || HERO_STYLE.me;

/* ---------------- enemies & difficulty ---------------- */
const OUCH = ['아야!', '왜 때려!', '으악!', '살려줘~', '그만해!', '안경 깨져!', '억!', 'ㅠㅠ'];
const TAUNTS = ['메롱~', '그게 다야?', '느려~', 'ㅋㅋㅋ', '안 아프지롱'];
const HIT_WORDS = ['퍽!', '빡!', '쾅!', '콩!', '딱!'];
const ENEMIES = {
  chulsoo:   { skill: 0.05, name: '똘마니 철수', short: '철수', hp: 70, speed: 38, aggr: 0.55, block: 0.1, dmg: 0.55, special: 'none', bodyW: 9,
               hit: ['아야!', '형님~!', '반칙이야!', '선글라스 조심해!'], taunt: ['덤벼!', '쫄았냐?', '선글라스 멋지지?'], ko: '형니이임~!' },
  mansu:     { skill: 0.2, name: '덩치 만수', short: '만수', hp: 140, speed: 32, aggr: 0.85, block: 0.15, dmg: 1.1, special: 'rush', specialName: '몸통박치기', bodyW: 13,
               hit: ['끄떡없다!', '좀 아프군', '으윽!'], taunt: ['간지럽다!', '그게 다냐?'], ko: '쿠웅...' },
  youngchul: { skill: 0.35, name: '날쌘돌이 영철', short: '영철', hp: 80, speed: 74, aggr: 1.2, block: 0.2, dmg: 0.85, special: 'none', jumpy: true, dashy: true, bodyW: 8,
               hit: ['헉!', '빠른데?', '아얏!'], taunt: ['느려 터졌네~', '여기야 여기~', '잡아보시지~'], ko: '헥헥... 졌다...' },
  park:      { skill: 0.5, name: "부두목 '돋보기' 박사장", short: '박사장', hp: 110, speed: 48, aggr: 1.0, block: 0.45, dmg: 1.0, special: 'beam',
               specialName: '돋보기 광선', beamColor: 'sun', beamDmg: 0.8, bodyW: 10,
               hit: ['허허, 제법이군', '으음!', '내 돋보기가!'], taunt: ['젊은이, 아직 멀었네', '허허허'], ko: '허허... 늙었구먼...' },
  gyumin:    { skill: 0.55, name: '보스 규민', short: '규민', hp: 100, speed: 50, aggr: 1.05, block: 0.35, dmg: 1.0, special: 'beam',
               specialName: '안경빔', beamDmg: 1, boss: true, bodyW: 9, hit: OUCH, taunt: TAUNTS, ko: '으앙~' },
  // ---- 2편 ----
  doyun:     { skill: 0.3, name: '샤프 도윤', short: '도윤', hp: 80, speed: 60, aggr: 0.8, block: 0.15, dmg: 0.65, special: 'none', dashy: true, bodyW: 8,
               hit: ['내 샤프심!', '아얏!', '부러졌다!'], taunt: ['샤프하게 간다!', '찌릿찌릿~'], ko: '샤프심이... 다 떨어졌어...' },
  taeho:     { skill: 0.4, name: '스테이플러 태호', short: '태호', hp: 150, speed: 32, aggr: 0.85, block: 0.2, dmg: 1.05, special: 'rush', specialName: '스테이플러 찍기', bodyW: 13,
               hit: ['쉿! 여긴 도서관이야!', '끄응', '책 떨어진다!'], taunt: ['찍어주마!', '조용히 맞아라!'], ko: '...쉿...' },
  harin:     { skill: 0.5, name: '물감 하린', short: '하린', hp: 90, speed: 54, aggr: 1.05, block: 0.3, dmg: 0.9, special: 'beam', specialName: '물감 발사',
               beamColor: 'paint', beamDmg: 0.85, bodyW: 8, hit: ['내 그림!', '물감 튀었잖아!', '앗!'], taunt: ['예술은 폭발이야~', '알록달록하게 해줄게'], ko: '내 걸작이...' },
  gyuminEvil:{ skill: 0.62, name: '배신자 이규민', short: '이규민', hp: 110, speed: 56, aggr: 1.2, block: 0.45, dmg: 1.1, special: 'beam', specialName: '안경빔',
               beamDmg: 1.1, boss: true, bodyW: 9, hit: ['미안하다 정우야!', '아야!', '푸딩을 위해서야!'], taunt: ['푸딩 평생 무료~', '메롱~ 배신 성공!'], ko: '으앙~ 내 푸딩...' },
  gangcheol: { skill: 0.68, name: '자 선배 강철', short: '강철', hp: 120, speed: 46, aggr: 1.1, block: 0.5, dmg: 1.05, special: 'rush', specialName: '30cm 자 찌르기', bodyW: 9,
               hit: ['정확히 3cm 밀렸군', '흠!', '눈금이 흔들린다!'], taunt: ['넌 1mm도 안 돼', '자로 잰 듯이!'], ko: '측정... 불가...' },
  jiwoon:    { skill: 0.78, name: '보스 김지운', short: '김지운', hp: 130, speed: 54, aggr: 1.15, block: 0.45, dmg: 1.1, special: 'beam', specialName: '지우개 가루 폭풍',
               beamColor: 'eraser', beamDmg: 1.1, boss: true, bodyW: 10, hit: ['내 정장!', '감히!', '지워버리겠다!'], taunt: ['네 존재를 지워주마', '지우개는 내 거야~'], ko: '내... 지우개...' },
};
// ---- 외전 적 ----
Object.assign(ENEMIES, {
  minji:     { skill: 0.2, name: '열혈팬 민지', short: '민지', hp: 80, speed: 62, aggr: 0.9, block: 0.15, dmg: 0.6, special: 'none', dashy: true, bodyW: 8,
               hit: ['오빠한테 이를 거야!', '아얏!', '응원봉 부러져!'], taunt: ['규민 오빠 최고~!', '줄 서세요~'], ko: '오빠... 미안...' },
  jaehyun:   { skill: 0.4, name: '편집자 컷맨 재현', short: '재현', hp: 110, speed: 48, aggr: 1.0, block: 0.3, dmg: 0.9, special: 'rush', specialName: '점프컷 돌진', bodyW: 9,
               hit: ['이 장면 통편집!', '렌더링 중이야!', '억!'], taunt: ['NG! 다시!', '컷! 컷!'], ko: '...저장 안 했는데...' },
  hangyeol:  { skill: 0.55, name: '매니저 한결', short: '한결', hp: 120, speed: 50, aggr: 1.0, block: 0.5, dmg: 1.0, special: 'beam', specialName: '계약서 날리기',
               beamColor: 'paper', beamDmg: 0.8, bodyW: 10, hit: ['광고 문의는 메일로!', '일정에 없던 일인데!', '크윽'], taunt: ['스케줄이 꽉 찼어요', '사인은 줄 서서'], ko: '...휴가 쓸게요...' },
  gyuminStream: { skill: 0.72, name: '스트리머 이규민', short: '이규민', hp: 120, speed: 54, aggr: 1.15, block: 0.45, dmg: 1.05, special: 'beam', specialName: '안경빔',
               beamDmg: 1.05, boss: true, bodyW: 9, hit: ['방송 사고야!', '채팅창 진정해!', '아야!'], taunt: ['구독 좋아요~', '확성기 등장~'], ko: '...방송 종료합니다...' },
  hyungno:   { skill: 0.3, name: '윤형노', short: '윤형노', hp: 60, speed: 60, aggr: 1, block: 0.2, dmg: 0.6, special: 'none', bodyW: 8, scale: 0.74, height: 33,
               hit: ['아야!'], taunt: ['누나!'], ko: '누나...' },
  // ---- 대전 모드 캐릭터 선택용: 주인공들의 AI 버전 ----
  me:        { skill: 0.55, name: HERO, short: HERO, hp: 100, speed: 58, aggr: 1.05, block: 0.35, dmg: 1.0, special: 'special', specialName: '뿅망치', bodyW: 9,
               hit: ['아야!', '반칙이야!', '내 뿅망치!'], taunt: ['덤벼!', '그게 다야?', '아직 멀었어!'], ko: '...다음엔 안 져...' },
  sori:      { skill: 0.55, name: '임소리', short: '임소리', hp: 85, speed: 72, aggr: 1.15, block: 0.3, dmg: 0.85, special: 'shout', specialName: '고음 샤우팅', bodyW: 8,
               jumpy: true, dashy: true, scale: 0.85, height: 38, jumpV: 235, dashV: 195, atkRate: 1.25,
               hit: ['아야!', '안경 조심해!', '이게 진짜!'], taunt: ['느려~', '키 작다고 무시하지 마!', '10년을 기다렸어!'], ko: '...이번엔 봐준다...' },
});
// ---- 적 필살기 배정: 캐릭터마다 다른 기술 (1편 규민·대전 규민은 원조 안경빔 유지) ----
const SET_SPECIAL = {
  park:         { special: 'sunspot',    specialName: '돋보기 집광' },
  taeho:        { special: 'staple',     specialName: '스테이플러 연사' },
  harin:        { special: 'paintbomb',  specialName: '물감 폭탄' },
  gyuminEvil:   { special: 'pudding',    specialName: '푸딩 폭탄' },
  gangcheol:    { special: 'ruler',      specialName: '30cm 자 찌르기' },
  jiwoon:       { special: 'eraserdrop', specialName: '지우개 낙하', special2: 'sweep', special2Name: '다 지워버려' },
  jaehyun:      { special: 'jumpcut',    specialName: '점프컷' },
  hangyeol:     { special: 'grab',       specialName: '계약서 서명' },
  gyuminStream: { special: 'counter',    specialName: '좋아요 반사', special2: 'donation', special2Name: '후원 폭탄' },
};
for (const id in SET_SPECIAL) Object.assign(ENEMIES[id], SET_SPECIAL[id]);
// AI가 언제 쓰는지 (p: 판단할 때 쓸 확률, ai: 거리·상황 조건)
const SPECIALS = {
  beam:       { p: 0.40, ai: (g, p, d) => d > 48 },
  rush:       { p: 0.45, ai: (g, p, d) => d > 28 && d < 110 },
  sunspot:    { p: 0.45, ai: (g, p, d) => d > 36, sfx: 'glint' },
  staple:     { p: 0.50, ai: (g, p, d) => d < 26, sfx: 'swing' },
  paintbomb:  { p: 0.40, ai: (g, p, d) => d > 40, sfx: 'swing' },
  pudding:    { p: 0.40, ai: (g, p, d) => d > 36, sfx: 'swing' },
  ruler:      { p: 0.55, ai: (g, p, d) => d > 28 && d < 50, sfx: 'swing' },
  eraserdrop: { p: 0.45, ai: (g, p, d) => d > 30, sfx: 'glint' },
  sweep:      { p: 0.35, ai: () => true, sfx: 'rush' },
  jumpcut:    { p: 0.45, ai: (g, p, d) => d > 22 && d < 80, sfx: 'glint' },
  grab:       { p: 0.60, ai: (g, p, d) => d < 24 && (p.state === 'block' || Math.random() < 0.5), sfx: 'swing' },
  counter:    { p: 0.35, ai: (g, p, d) => d < 34, sfx: 'glint' },
  donation:   { p: 0.35, ai: () => true, sfx: 'select' },
  special:    { p: 0.50, ai: (g, p, d) => d < 32 },   // 양정우 뿅망치
  shout:      { p: 0.40, ai: (g, p, d) => d > 30 },   // 임소리 고음 샤우팅
  hyungno:    { p: 0.40, ai: (g, p, d) => d > 30 },   // 윤미수 형노 소환
};
const DIFF = [
  // skill: AI 실력(0~1). 반응 속도, 방어, 반격, 대공, 콤보 확률이 여기서 정해져요.
  { name: '순한 맛',     skill: 0,    aggr: 0.6,  block: 0.3, dmg: 0.7,  speed: 0.8,  hp: 0.8 },
  { name: '보통 맛',     skill: 0.3,  aggr: 0.8,  block: 0.6, dmg: 0.85, speed: 0.9,  hp: 0.9 },
  { name: '매운 맛',     skill: 0.6,  aggr: 1.0,  block: 1.0, dmg: 1.0,  speed: 1.0,  hp: 1.0 },
  { name: '아주 매운 맛', skill: 0.82, aggr: 1.2,  block: 1.4, dmg: 1.15, speed: 1.1,  hp: 1.15 },
  { name: '지옥의 맛',   skill: 1,    aggr: 1.45, block: 1.8, dmg: 1.3,  speed: 1.2,  hp: 1.3 },
];
