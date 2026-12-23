/* 효과음. 모두 코드로 만든다. 브라우저 규칙에 따라 첫 터치나 키 입력 뒤에 소리가 켜진다 */
let ac = null, out = null, noiseBuf = null, muted = () => false;
const last = {};
/* 소리를 만들 곳을 정한다. 확인용으로 OfflineAudioContext도 받는다 */
export function useContext(c) {
  ac = c; for (const k in last) delete last[k]; noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noiseBuf.getChannelData(0); let s = 1234567; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
  out = c.createGain(); out.gain.value = 1.3; const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 8; out.connect(lim).connect(c.destination);
}
export function initAudio(isMuted) {
  muted = isMuted; const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const wake = () => { try { if (!ac) useContext(new C()); if (ac.state !== 'running') ac.resume()?.catch?.(() => {}); } catch (_) { /* 소리 없이 계속한다 */ } };
  for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (ac && document.hidden) ac.suspend()?.catch?.(() => {}); });
}
const ready = () => ac && !muted() && (ac.state === 'running' || !ac.resume || ac.startRendering);
/* 같은 소리가 한꺼번에 겹치지 않게 한다 */
const gate = (k, gap) => { const t = ac.currentTime; if (last[k] !== undefined && t - last[k] < gap && t >= last[k]) return false; last[k] = t; return true; };
const env = (g, t, a, dur, vol) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.01, dur)); };
/* 음: f 시작 음높이, to 끝 음높이, a 커지는 시간, vib [빠르기, 폭] */
export function tone(f, dur, { type = 'sine', vol = 0.2, to = f, at = 0, a = 0.004, vib = null } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + 0.02); }
  env(g, t, a, dur, vol); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
/* 잡음: 필터 종류와 주파수로 바람, 타격, 증기를 만든다 */
export function noise(dur, { type = 'bandpass', f = 1500, to = f, q = 1, vol = 0.3, at = 0, a = 0.002 } = {}) {
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to !== f) b.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, a, dur, vol); s.connect(b).connect(g).connect(out); s.start(t, (at * 7.3) % 0.9); s.stop(t + dur + 0.02);
}
const arp = (fs, step, dur, o = {}) => fs.forEach((f, i) => tone(f, dur, { ...o, at: (o.at || 0) + i * step }));
const NOTE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
const SFX = {
  tap() { tone(620, 0.05, { type: 'triangle', vol: 0.12, to: 480 }); },
  buy() { tone(784, 0.08, { type: 'triangle', vol: 0.2 }); tone(1175, 0.16, { type: 'triangle', vol: 0.2, at: 0.07 }); noise(0.05, { type: 'highpass', f: 6000, vol: 0.06, at: 0.07 }); },
  put() { tone(330, 0.09, { type: 'triangle', vol: 0.26, to: 440 }); noise(0.05, { f: 900, vol: 0.2 }); },
  swoosh() { noise(0.26, { f: 500, to: 2600, q: 1.6, vol: 0.45, a: 0.12 }); },
  rustle() { for (let i = 0; i < 4; i++) noise(0.1, { type: 'highpass', f: 2400 + i * 500, vol: 0.22, at: i * 0.055 }); tone(420, 0.18, { type: 'triangle', vol: 0.18, to: 900, at: 0.08 }); },
  meal() { arp([659, 784, 988, 1319], 0.08, 0.22, { type: 'triangle', vol: 0.18 }); },
  miss() { tone(392, 0.14, { type: 'triangle', vol: 0.18, to: 330 }); tone(294, 0.24, { type: 'triangle', vol: 0.18, to: 196, at: 0.14 }); },
  /* 등급이 높을수록 음이 많고 높다 */
  caught(grade, special) { arp(NOTE.filter((_, i) => i % 2 === 0).slice(0, 2 + grade), 0.075, 0.2, { type: 'triangle', vol: 0.2 }); if (grade >= 3 || special) arp([1568, 2093, 2637, 3136], 0.06, 0.3, { vol: 0.08, at: 0.2 + grade * 0.05 }); },
  /* 자이언트와 타이탄: 쿵쿵 걸어오는 발소리 뒤에 팡파르 */
  giant(titan) { const n = titan ? 3 : 2; for (let i = 0; i < n; i++) { tone(95, 0.3, { vol: 0.6, to: 38, at: i * 0.2 }); noise(0.12, { type: 'lowpass', f: 420, vol: 0.45, at: i * 0.2 }); } const at = n * 0.2; for (const [i, f] of (titan ? [523, 659, 784, 1047, 1319] : [523, 659, 784, 1047]).entries()) { tone(f, i > 2 ? 0.55 : 0.16, { type: 'sawtooth', vol: 0.09, at: at + i * 0.11 }); tone(f / 2, i > 2 ? 0.55 : 0.16, { type: 'square', vol: 0.06, at: at + i * 0.11 }); } },
  /* 콤보가 오를수록 음이 올라간다 */
  hit(combo) { tone(NOTE[Math.min(NOTE.length, Math.max(1, combo)) - 1], 0.14, { type: 'triangle', vol: 0.16, at: 0.05 }); },
  wrong() { tone(300, 0.1, { type: 'square', vol: 0.13, to: 240 }); tone(210, 0.22, { type: 'square', vol: 0.13, to: 150, at: 0.11 }); },
  whistle() { tone(2300, 0.24, { type: 'square', vol: 0.06, vib: [38, 190] }); },
  fish() { noise(0.28, { f: 700, to: 2400, q: 0.8, vol: 0.24, a: 0.03 }); arp([659, 880, 1175], 0.07, 0.16, { type: 'triangle', vol: 0.14, at: 0.12 }); },
  era() { arp([392, 523, 659, 784, 1047], 0.12, 0.5, { type: 'triangle', vol: 0.2 }); for (const f of [523, 659, 784]) tone(f, 1.1, { type: 'sawtooth', vol: 0.05, at: 0.6, a: 0.05 }); noise(0.9, { type: 'highpass', f: 5000, vol: 0.07, at: 0.6 }); },
  /* 뚝딱뚝딱 짓고 종이 울린다 */
  build() { for (const t of [0, 0.11, 0.26]) { noise(0.045, { f: 1500, q: 1.5, vol: 0.4, at: t }); tone(230, 0.06, { type: 'triangle', to: 150, vol: 0.3, at: t }); } arp([659, 988], 0.09, 0.3, { type: 'triangle', vol: 0.18, at: 0.4 }); },
  /* 건물이 한 단계 커진다 */
  grow() { tone(140, 0.4, { type: 'triangle', to: 420, vol: 0.3 }); noise(0.35, { type: 'lowpass', f: 500, vol: 0.3, a: 0.1 }); arp([523, 659, 784, 1047], 0.07, 0.28, { type: 'triangle', vol: 0.17, at: 0.28 }); },
  /* 땅이 우르릉 솟아오른다 */
  expand() { noise(0.7, { type: 'lowpass', f: 180, to: 520, vol: 0.55, a: 0.25 }); tone(55, 0.7, { to: 110, vol: 0.4, a: 0.2 }); arp([392, 523, 659, 784], 0.1, 0.4, { type: 'triangle', vol: 0.18, at: 0.5 }); },
  home() { arp([784, 659, 523], 0.09, 0.18, { type: 'triangle', vol: 0.15 }); },
  welcome() { arp([523, 659, 784, 1047], 0.09, 0.25, { type: 'triangle', vol: 0.17 }); },
};
const GAP = { tap: 0.03, hit: 0.03, whistle: 0.35, fish: 0.5 };
export function sfx(k, ...a) { if (ready() && gate(k, GAP[k] || 0.05)) SFX[k](...a); }

/* ── 채찍 10종의 타격음. 재질이 들리도록 저마다 다른 재료로 만든다. n은 강화 외형 단계(0~2) ── */
const WHIP_SFX = {
  /* 잎이 스치고 꽃이 톡 핀다 */
  vine(n) { noise(0.13, { type: 'highpass', f: 3200, vol: 0.2, a: 0.02 }); noise(0.05, { f: 1300, q: 2, vol: 0.4, at: 0.02 }); tone(520, 0.12, { type: 'triangle', to: 1250, vol: 0.2, at: 0.06 }); for (let i = 0; i < n; i++) tone(1400 + i * 350, 0.09, { type: 'triangle', to: 2000 + i * 400, vol: 0.12, at: 0.14 + i * 0.07 }); },
  /* 짧고 날카로운 찰싹 */
  leather(n) { noise(0.035, { type: 'highpass', f: 1800, vol: 0.55, a: 0.001 }); noise(0.11, { f: 950, q: 0.9, vol: 0.55 }); tone(190, 0.1, { to: 75, vol: 0.45 }); if (n) noise(0.03, { type: 'highpass', f: 2300, vol: 0.6, at: 0.075 }); if (n > 1) noise(0.03, { type: 'highpass', f: 2800, vol: 0.45, at: 0.13 }); },
  /* 볏짚이 바스락거리고 참새가 짹짹 */
  straw(n) { for (let i = 0; i < 7; i++) noise(0.028, { f: 2400 + (i * 977) % 2600, q: 1.4, vol: 0.34, at: i * 0.019 }); tone(150, 0.08, { type: 'triangle', to: 90, vol: 0.35 }); for (let i = 0; i < 2 + n; i++) tone(3300 + (i % 2) * 500, 0.06, { to: 4500 - (i % 2) * 700, vol: 0.12, at: 0.17 + i * 0.085 }); },
  /* 청동 종이 울리고 용이 으르렁 */
  bronze(n) { for (const [k, v, d] of [[1, 0.3, 0.9], [2.01, 0.2, 0.7], [2.74, 0.16, 0.55], [4.07, 0.1, 0.35], [5.4, 0.06, 0.22]]) tone(262 * k, d + n * 0.15, { vol: v }); noise(0.03, { f: 3000, vol: 0.35 }); tone(92, 0.36, { type: 'sawtooth', to: 62, vol: 0.12 + n * 0.03, vib: [27, 24], at: 0.03 }); },
  /* 비단이 사르르, 하프 소리 */
  silk(n) { noise(0.3, { type: 'highpass', f: 5200, vol: 0.13, a: 0.09 }); arp([784, 988, 1175, 1568, 1976, 2349].slice(0, 4 + n), 0.045, 0.42, { vol: 0.13, a: 0.008 }); for (let i = 0; i < 3; i++) noise(0.06, { type: 'lowpass', f: 480, vol: 0.32, at: 0.05 + i * 0.09, a: 0.02 }); },
  /* 쇠사슬이 철컹거리고 증기가 치익 */
  chain(n) { for (let i = 0; i < 5 + n; i++) { const f = 1900 + (i * 733) % 1700; tone(f, 0.07, { type: 'square', vol: 0.07, at: i * 0.033 }); tone(f * 1.51, 0.09, { type: 'square', vol: 0.045, at: i * 0.033 }); } tone(130, 0.1, { type: 'square', to: 70, vol: 0.2 }); noise(0.34 + n * 0.08, { type: 'highpass', f: 4200, vol: 0.17, at: 0.17, a: 0.04 }); },
  /* 늘어났다 튕기는 뽀용 */
  rubber(n) { noise(0.03, { f: 700, vol: 0.55 }); tone(170, 0.42 + n * 0.08, { type: 'triangle', to: 430, vol: 0.42, vib: [15 - n * 2, 75] }); tone(900, 0.05, { to: 300, vol: 0.3 }); if (n > 1) tone(230, 0.3, { type: 'triangle', to: 560, vol: 0.22, vib: [19, 90], at: 0.16 }); },
  /* 지지직 감전 */
  neon(n) { for (let i = 0; i < 6 + n * 2; i++) { tone(105 + (i * 61) % 90, 0.032, { type: 'sawtooth', vol: 0.32, at: i * 0.036, vib: [90, 60] }); noise(0.02, { type: 'highpass', f: 5000 + (i * 811) % 2500, vol: 0.3, at: i * 0.036 + 0.008 }); } tone(120, 0.3, { type: 'square', vol: 0.05 }); },
  /* 피융 */
  laser(n) { for (let i = 0; i <= n; i++) { tone(2900, 0.2, { type: 'sawtooth', to: 170, vol: 0.17, at: i * 0.085 }); tone(1450, 0.22, { type: 'square', to: 110, vol: 0.08, at: i * 0.085 }); } tone(5200, 0.06, { to: 2400, vol: 0.08 }); },
  /* 빨려 들어갔다가 아주 낮게 쿵, 별빛이 남는다 */
  blackhole(n) { noise(0.3, { f: 240, to: 2600, q: 3, vol: 0.45, a: 0.26 }); tone(70, 0.3, { to: 210, vol: 0.28, a: 0.26 }); tone(88, 0.75 + n * 0.12, { to: 27, vol: 0.62, at: 0.29 }); noise(0.35, { type: 'lowpass', f: 260, vol: 0.4, at: 0.29 }); arp([2637, 3136, 2093, 3951].slice(0, 2 + n), 0.08, 0.35, { vol: 0.05, at: 0.42, vib: [6, 30] }); },
};
export function whipSfx(id, tier = 0) { if (ready() && gate('w', 0.05)) WHIP_SFX[id](tier); }
