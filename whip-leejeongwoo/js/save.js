/* 저장과 불러오기. 저장 키는 바꾸지 않는다(바꾸면 진행이 사라진다) */
import * as M from './sim.js';
import { SP, COLORS, GRADES, SIZES, WORKPLACES, WP, WHIP } from './data.js';
import { BAL as B } from './balance.js';
export const KEY = 'whip-jeongwoo-v1';
const num = (v, d = 0, max = B.max) => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(v, max) : d;
const int = (v, d = 0, max = 1e9) => Math.floor(num(v, d, max));

export function pack(S, now = Date.now()) { const { rt, ...o } = S; return JSON.stringify({ ...o, savedAt: now }); }
/* 옛 저장이나 일부가 빠진 저장도 새 상태 위에 안전하게 얹는다 */
export function unpack(text) {
  const o = JSON.parse(text); if (!o || typeof o !== 'object' || !(o.v >= 1)) throw new Error('저장 형식이 아니에요');
  if (o.v > 2) throw new Error('더 새로운 버전의 저장이에요');
  const S = M.newState(); S.power = num(o.power); S.total = Math.max(num(o.total), 0); S.era = int(o.era, 0, 1e5); S.overseer = int(o.overseer, 0, B.overseer.max);
  const ids = new Set();
  for (const w of Array.isArray(o.workers) ? o.workers : []) {
    if (!w || !SP[w.sp] || ids.has(w.id) || !Number.isInteger(w.id)) continue; ids.add(w.id);
    S.workers.push({ id: w.id, sp: w.sp, gen: int(w.gen, 0, S.era), grade: int(w.grade, 0, GRADES.length - 1), color: w.color in COLORS ? w.color : 'none', size: int(w.size, 0, SIZES.length - 1), lv: int(w.lv, 0, 1e4), lock: !!w.lock });
  }
  S.nextId = Math.max(int(o.nextId, 1, 1e15), 1, ...S.workers.map(w => w.id + 1));
  const used = new Set(), building = (type, p) => {
    const seats = (Array.isArray(p.seats) ? p.seats : [null]).slice(0, B.wp.seats).map(id => ids.has(id) && !used.has(id) ? (used.add(id), id) : null);
    return { type, lv: int(p.lv, 0, 1e4), seats: seats.length ? seats : [null], spent: num(p.spent) };
  };
  const C = S.city, from = B.city.start + Math.min(S.era, B.city.maxExt), maxExt = Math.min(B.city.maxExt, S.era + 1);
  if (o.v === 1) {                                           // 종류마다 하나씩 있던 때의 저장: 열려 있던 일터를 터로 옮기고 그만큼 터를 열어 준다
    const open = WORKPLACES.filter(d => d.era <= S.era); C.ext = Math.max(0, Math.min(maxExt, open.length - from));
    open.forEach((d, i) => { const l = C.lots[i] = building(d.id, o.wp?.[d.id] || {}); l.spent = M.worthOf(i, l.lv, l.seats.length); });
  } else if (Array.isArray(o.city?.lots)) {
    C.ext = int(o.city.ext, 0, maxExt); C.outer = int(o.city.outer, 0, Math.max(0, S.era - B.city.maxExt + 1));
    C.lots = C.lots.map((_, i) => { const p = o.city.lots[i]; return i < M.lotCount(S) && p && WP[p.type] ? building(p.type, p) : null; });
  }
  S.lunch = 'lunch' in o ? num(o.lunch, 0, 1e4) : M.lunchCap(S);   // 도시락이 없던 때의 저장은 가득 채워 준다
  S.might = 'might' in o ? int(o.might, 0, B.might.max) : Math.min(B.might.max, S.era * 2);   // 힘이 없던 때의 저장은 시대에 맞춰 준다
  S.meal = num(o.meal, 0, B.meal.max);
  for (const id in o.whips || {}) if (WHIP[id]) S.whips[id] = int(o.whips[id], 0, id === 'blackhole' ? 1e4 : B.whip.max);
  if (S.whips[o.whip] !== undefined) S.whip = o.whip;
  for (const k in o.dex || {}) { const [a, b] = k.split(':'); if (a === 'size' ? SIZES[b] : SP[a] && b in COLORS) S.dex[k] = 1; }
  for (const k in S.stats) S.stats[k] = num(o.stats?.[k]); for (const k in S.settings) if (typeof o.settings?.[k] === 'boolean') S.settings[k] = o.settings[k];
  return { S, savedAt: num(o.savedAt, Date.now(), 1e15) };
}
/* 저장 형식이 바뀌기 전의 원본을 한 번만 남긴다 */
function keepOld(t) { try { if (!localStorage.getItem(KEY + '-backup-v1')) localStorage.setItem(KEY + '-backup-v1', t); } catch (_) { /* 용량 부족 */ } }
/* 반환: { S, savedAt, broken } — 저장이 없으면 S는 새 게임이고 savedAt은 null */
export function load() {
  let t = null; try { t = localStorage.getItem(KEY); } catch (_) { /* 저장소를 쓸 수 없는 환경 */ }
  if (!t) return { S: M.newState(), savedAt: null };
  try { const r = unpack(t); if (JSON.parse(t).v === 1) keepOld(t); return r; } catch (e) { try { localStorage.setItem(KEY + '-backup', t); } catch (_) { /* 용량 부족 */ } return { S: M.newState(), savedAt: null, broken: true }; }
}
let off = false;
/* at: 생산을 마지막으로 계산한 시각. 숨겨진 탭이 저장해도 그동안의 보상이 사라지지 않는다 */
export function save(S, at) { if (off) return true; try { localStorage.setItem(KEY, pack(S, at)); return true; } catch (_) { return false; } }
/* 서버에서 받은 진행으로 바꾼다. 있던 진행은 한 벌 남기고, 다시 열 때까지 이 기기의 저장을 멈춘다 */
export function replace(o) {
  try { const t = JSON.stringify(o), old = localStorage.getItem(KEY); if (old) localStorage.setItem(KEY + '-backup-cloud', old); localStorage.setItem(KEY, t); if (localStorage.getItem(KEY) !== t) return false; off = true; return true; } catch (_) { return false; }
}
export function wipe() { off = true; try { localStorage.removeItem(KEY); } catch (_) { /* 무시 */ } }
