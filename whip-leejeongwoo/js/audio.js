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
  home() { arp([784, 659, 523], 0.09, 0.18, { type: 'triangle', vol: 0.15 }); },
  welcome() { arp([523, 659, 784, 1047], 0.09, 0.25, { type: 'triangle', vol: 0.17 }); },
};
const GAP = { tap: 0.03, hit: 0.03, whistle: 0.35, fish: 0.5 };
export function sfx(k, ...a) { if (ready() && gate(k, GAP[k] || 0.05)) SFX[k](...a); }
