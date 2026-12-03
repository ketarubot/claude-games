'use strict';
/* ---------------- AI ---------------- */
// 반응 속도 모델: 적은 플레이어의 '조금 전 모습'(반응 지연만큼 늦은 기록)을 보고
// 상황(공격이 날아옴, 헛친 뒤 경직, 점프로 들어옴, 광선)에 맞게 대응해요.
// 실력(skill 0~1)이 높을수록 반응이 빠르고, 실수가 적고, 반격·대공·콤보를 자주 해요.
const AI = { t: 0, plan: 'wait', hist: [], jumpId: 0, seenAtk: null, answer: null, punishFor: null, punishing: null,
  aaJump: -1, aaGo: false, comboFor: null, comboGo: false, combo: 0 };
function aiReset() {
  Object.assign(AI, { t: 0.6, plan: 'wait', hist: [], jumpId: 0, seenAtk: null, answer: null, punishFor: null, punishing: null,
    aaJump: -1, aaGo: false, comboFor: null, comboGo: false, combo: 0 });
}
const mix = (a, b, t) => a + (b - a) * t;
function aiSkill(R) {
  const s = clamp(R.skill ?? 0.5, 0, 1);
  return {
    s,
    react: mix(0.45, 0.12, s),     // 반응 지연(초)
    err: mix(0.4, 0.05, s),        // 판단 실수 확률
    guard: mix(0.3, 0.95, s),      // 보이는 공격을 막을 확률
    stance: mix(0.04, 0.4, s),     // 가까이서 미리 막고 기다릴 확률
    punish: mix(0.15, 0.95, s),    // 헛친 공격에 반격할 확률
    antiAir: mix(0.05, 0.85, s),   // 점프 공격을 떨어뜨릴 확률
    combo: s < 0.4 ? 0 : mix(0.25, 0.9, (s - 0.4) / 0.6), // 맞힌 뒤 이어치기 확률
    interrupt: mix(0, 0.8, s),     // 필살기 준비 동작을 끊을 확률
    taunt: mix(0.1, 0, s), wait: mix(0.2, 0.03, s),
    footsies: s >= 0.4,            // 거리 싸움(사거리 끝에서 찌르기) 사용
  };
}
// 매 프레임 플레이어 모습을 기록해 둬요(최근 0.8초).
function aiRecord(p = me) { // p: 적이 지금 노리는 대상(보통 플레이어, 최종전 2:1에서는 동료일 수도)
  if (AI.watch !== p) { AI.watch = p; AI.hist.length = 0; }
  const prev = AI.hist[AI.hist.length - 1];
  if (prev && prev.onGround && !p.onGround) AI.jumpId++;
  AI.hist.push({ t: T, x: p.x, y: p.y, vy: p.vy, onGround: p.onGround, state: p.state,
    atk: p.atk, atkT: p.atk ? p.t : 0, hasHit: !!(p.atk && p.atk.hasHit), jumpId: AI.jumpId });
  while (AI.hist.length > 2 && AI.hist[1].t < T - 0.8) AI.hist.shift();
}
function aiSee(delay) {
  const h = AI.hist;
  for (let i = h.length - 1; i >= 0; i--) if (h[i].t <= T - delay) return h[i];
  return h[0];
}
function aiIntent(g, p, dt) {
  const it = { move: 0, jump: false, block: false, attack: null, dash: null };
  const R = g.cfg, K = aiSkill(R);
  const ok = pr => Math.random() < pr * (1 - K.err);
  const seen = aiSee(K.react) || { x: p.x, y: p.y, vy: 0, onGround: true, state: 'idle', atk: null, atkT: 0, hasHit: false, jumpId: 0 };
  const dist = Math.abs(seen.x - g.x), dir = Math.sign(p.x - g.x) || 1;
  AI.t -= dt;
  if (g.state !== 'attack') AI.combo = 0;

  // 0) 콤보: 내 펀치/킥이 맞았으면 이어치기 (펀치 → 펀치 → 킥)
  if (g.state === 'attack' && g.atk.hasHit && (g.atk.name === 'punch' || g.atk.name === 'kick')) {
    if (AI.comboFor !== g.atk) { AI.comboFor = g.atk; AI.comboGo = AI.combo < 2 && ok(K.combo); if (AI.comboGo) AI.combo++; }
    if (AI.comboGo) it.attack = AI.combo >= 2 ? 'kick' : 'punch';
    return it;
  }

  // 1) 보이는 플레이어 공격에 대응: 막기 / 필살기 끊기 / 백스텝 / 헛친 뒤 반격
  const pa = seen.state === 'attack' ? seen.atk : null;
  if (pa) {
    const d = pa.d, activeEnd = d.start + d.active, total = activeEnd + d.rec;
    if (AI.seenAtk !== pa) {
      AI.seenAtk = pa; AI.answer = null;
      const threat = !d.proj && dist < (d.range || 20) + 14;
      if (threat && seen.atkT < activeEnd) {
        if (pa.name === 'special' && seen.atkT < d.start - 0.15 && dist < 24 && ok(K.interrupt)) AI.answer = 'interrupt';
        else if (pa.name === 'special' && g.dashCd <= 0 && ok(K.s)) AI.answer = 'backstep';
        else if (ok(K.guard)) AI.answer = 'guard';
      }
    }
    if (AI.answer === 'interrupt') { it.attack = 'punch'; AI.answer = null; return it; }
    if (AI.answer === 'backstep') { it.dash = 'back'; AI.answer = 'guard'; return it; }
    if (AI.answer === 'guard' && seen.atkT < activeEnd + 0.05) { it.block = true; return it; }
    // 헛친 뒤 경직: 한 번 판단해서 반격
    if (!seen.hasHit && seen.atkT >= activeEnd && total - seen.atkT > 0.04 && AI.punishFor !== pa) {
      AI.punishFor = pa; AI.punishing = ok(K.punish) ? pa : null;
    }
  }
  if (AI.punishing) {
    if (!pa || pa !== AI.punishing || p.state !== 'attack') AI.punishing = null;
    else {
      const real = Math.abs(p.x - g.x);
      if (real <= 24) it.attack = 'punch';
      else if (real <= 29) it.attack = 'kick';
      else if (real < 70 && K.s >= 0.5 && g.dashCd <= 0) it.dash = 'fwd';
      else it.move = dir;
      return it;
    }
  }

  // 2) 대공: 점프로 들어오는 상대를 내려올 때 펀치로 떨어뜨리기
  if (!seen.onGround && dist < 60) {
    if (AI.aaJump !== seen.jumpId) { AI.aaJump = seen.jumpId; AI.aaGo = ok(K.antiAir); }
    if (AI.aaGo) {
      const real = Math.abs(p.x - g.x);
      if (g.onGround) {
        if (real < 24 && p.y > -34) it.attack = 'punch';                 // 낮게 내려왔으면 지상 펀치
        else if (real < 46 && g.state !== 'attack') { it.jump = true; AI.plan = 'aaKick'; } // 마주 뛰어올라 공중 킥
      } else if (real < 26 && g.state !== 'attack') it.attack = 'kick';
      return it;
    }
    if (dist < 34 && ok(K.guard * 0.6)) { it.block = true; return it; }
  }

  // 3) 날아오는 광선: 점프로 넘거나 막기
  for (const pr of projs) {
    if (pr.owner.side !== 'me' || Math.sign(g.x - pr.x) !== Math.sign(pr.vx)) continue;
    const pd = Math.abs(pr.x - g.x);
    if (pd < 70) {
      if (pd < 46 && g.onGround && ok(K.s * 0.8)) it.jump = true; else if (ok(K.guard)) it.block = true;
      return it;
    }
  }

  // 4) 중립: 일정 간격으로 행동을 정해요
  if (AI.t <= 0) {
    const r = Math.random(), jumpy = R.jumpy ? 0.2 : 0;
    const sp = SPECIALS[R.special], sp2 = g.raged && R.special2 && SPECIALS[R.special2];
    if (sp2 && Math.random() < 0.5 && g.gauge >= ATK[R.special2].cost && sp2.ai(g, p, dist) && r < sp2.p) AI.plan = R.special2; // 진심 모드: 두 기술을 섞어 써요
    else if (sp && g.gauge >= ATK[R.special].cost && sp.ai(g, p, dist) && r < sp.p) AI.plan = R.special;
    else if (K.footsies) { // 거리 싸움: 상대 펀치 사거리 바로 밖에서 기회를 봐요
      if (dist > 44) AI.plan = r < 0.85 - jumpy ? 'approach' : 'jumpin';
      else if (dist > 31) AI.plan = r < 0.35 ? 'poke' : r < 0.65 ? 'hover' : r < 0.85 - jumpy ? 'approach' : 'jumpin';
      else AI.plan = r < 0.3 ? 'punch' : r < 0.5 ? 'kick' : r < 0.5 + K.stance ? 'guard' : r < 0.9 ? 'hover' : r < 0.9 + K.taunt ? 'taunt' : 'punch';
    } else {
      if (dist > 30) AI.plan = r < 0.72 - jumpy ? 'approach' : r < 0.84 ? 'jumpin' : r < 0.84 + K.wait ? 'wait' : 'approach';
      else AI.plan = r < 0.34 ? 'punch' : r < 0.56 ? 'kick' : r < 0.56 + K.stance ? 'guard' : r < 0.76 ? 'retreat'
        : r < 0.76 + jumpy ? 'jumpin' : r < 0.76 + jumpy + K.taunt ? 'taunt' : 'wait';
    }
    AI.t = rand(0.2, 0.5) / R.aggr;
    const dashP = 0.25 * R.aggr * (R.dashy ? 1.8 : 1);
    if (AI.plan === 'approach' && dist > 70 && Math.random() < dashP) it.dash = 'fwd';
    else if (AI.plan === 'retreat' && Math.random() < 0.3) it.dash = 'back';
  }
  switch (AI.plan) {
    case 'approach': it.move = dir; if (dist < 22) AI.t = 0; break;
    case 'retreat': it.move = -dir; break;
    case 'guard': it.block = true; break;
    case 'hover': if (dist > 36) it.move = dir; else if (dist < 30) it.move = -dir; break;
    case 'poke': if (dist <= 30) { it.attack = 'kick'; AI.plan = 'hover'; } else it.move = dir; break;
    case 'punch': case 'kick':
      if (dist < (AI.plan === 'kick' ? 29 : 25)) { it.attack = AI.plan; AI.plan = K.footsies ? 'hover' : 'wait'; } else it.move = dir; break;
    default: if (SPECIALS[AI.plan]) { it.attack = AI.plan; AI.plan = 'wait'; } break;
    case 'jumpin': it.jump = true; it.move = dir; AI.plan = 'airatk'; break;
    case 'airatk':
      if (!g.onGround && dist < 24 && g.vy > -60) { it.attack = 'kick'; AI.plan = 'wait'; }
      else if (!g.onGround && !g.airDashed && K.s >= 0.5 && dist > 40 && g.vy > -120 && Math.random() < 0.12) it.dash = 'fwd'; // 공중 대시로 거리 좁히기
      break;
    case 'aaKick': if (!g.onGround && Math.abs(p.x - g.x) < 26) { it.attack = 'kick'; AI.plan = 'wait'; } else if (g.onGround && g.t > 0.1) AI.plan = 'wait'; break;
    case 'taunt':
      if (g.state === 'idle') { g.state = 'taunt'; g.t = 0; g.bubble = { text: pick(R.taunt), t: 0.9 }; }
      AI.plan = 'wait'; break;
  }
  return it;
}

/* ---------------- fighting ---------------- */
function startAttack(f, name) {
  const d = ATK[name];
  f.state = 'attack'; f.t = 0; f.atk = { name, d, hasHit: false, fired: false, lunged: false };
  f.justAtk = name;
  if (d.cost) f.gauge -= d.cost;
  if (f.onGround) f.vx = (name === 'punch' ? f.face * 25 : 0) + f.dashCarry * 0.6;
  f.dashCarry = 0;
  if (name === 'special') SFX.charge();
  else if (name === 'beam') { SFX.glint(); f.bubble = { text: (f.cfg || ENEMIES[f.id]).specialName + '!', t: 0.8 }; }
  else if (name === 'shout') { SFX.shout(); f.bubble = { text: '아아아아아~!!', t: 0.9 }; }
  else if (name === 'hyungno') { SFX.charge(); f.bubble = { text: '윤형노!!', t: 0.4 }; }
  else if (name === 'rush') { SFX.rush(); f.bubble = { text: (f.cfg || ENEMIES[f.id]).specialName + '!', t: 0.8 }; }
  else if (SPECIALS[name] && f.cfg) {
    const second = name === f.cfg.special2;
    (SFX[SPECIALS[name].sfx] || SFX.swing)();
    f.bubble = { text: (second ? f.cfg.special2Name : f.cfg.specialName) + '!', t: 0.8 };
    if (name === 'jumpcut') { f.invuln = d.start; f.bubble.text = '컷!'; }  // 사라지는 동안은 무적
    if (name === 'staple') f.vx = f.face * 30;
  }
  else SFX.swing();
}

function stepFighter(f, opp, it, dt) {
  f.t += f.state === 'attack' ? dt * (f.atkRate || 1) : dt; f.flash -= dt; f.invuln -= dt; // 공격 속도 배율
  if (f.bubble) f.bubble.t -= dt;
  f.dashCd -= dt; f.slowT = (f.slowT || 0) - dt; f.starsT -= dt;
  for (const k in f.debuffs) if ((f.debuffs[k] -= dt) <= 0) delete f.debuffs[k];
  if (it && it !== NO_INPUT && f.hp > 0) { // 디버프가 입력을 바꿔요 (플레이어·AI 공통)
    if (hasDebuff(f, 'dizzy')) { it.move = -it.move; if (it.dash) it.dash = it.dash === 'fwd' ? 'back' : 'fwd'; }
    if (hasDebuff(f, 'sticky')) { it.jump = false; it.dash = null; }
    if (hasDebuff(f, 'noguard')) it.block = false;
  }
  if (f.ghosts.length) f.ghosts = f.ghosts.filter(g => (g.t -= dt) > 0);
  if (!f.onGround && f.state !== 'airdash') f.vy += GRAV * dt; // 공중 대시 중에는 높이 유지
  f.x += f.vx * dt; f.y += f.vy * dt;
  if (f.y >= 0) {
    if (!f.onGround) {
      f.onGround = true;
      if (f.vy > 60) dust(f.x);
      f.airDashed = false;
      if (f.state === 'jump' || f.state === 'airdash') f.state = 'idle';
      if (f.state === 'attack' && f.atk.d.air) { f.state = 'idle'; f.atk = null; }
    }
    f.y = 0; f.vy = 0;
  }
  if (f.wallBounce && f.state !== 'hit') f.wallBounce = false;
  if (f.wallBounce && (f.x < 10 || f.x > W - 10)) { // 벽 쿵!
    f.wallBounce = false; f.vx = -f.vx * 0.35; f.vy = Math.min(f.vy, -90); f.onGround = false;
    shake(3, 0.2); SFX.kick(); dust(clamp(f.x, 10, W - 10)); popup('벽 쿵!', clamp(f.x, 24, W - 24), GROUND - 50, P.orange, 10, 0.6);
  }
  f.x = clamp(f.x, 10, W - 10);
  if (f.onGround && f.state !== 'walk' && f.state !== 'idle') f.vx = approach(f.vx, 0, 420 * dt);
  if (f.state === 'ko' || f.state === 'win') return;
  if (f.blockstun > 0) { f.blockstun -= dt; return; }
  if (f.state === 'hit') { if (f.t >= f.stun && f.onGround) { f.state = 'idle'; f.chain = 0; } else return; }
  if (f.state === 'taunt') { if (f.t >= 0.85) f.state = 'idle'; else return; }
  if (f.state === 'airdash') {
    const fwd = f.dash === 'fwd';
    f.vx = (fwd ? 175 : -150) * (f.dashV || 170) / 170 * f.face; f.vy = 0;
    f.ghostT -= dt;
    if (f.ghostT <= 0) { f.ghostT = 0.05; f.ghosts.push({ x: f.x, y: f.y, t: 0.12 }); if (f.ghosts.length > 2) f.ghosts.shift(); }
    if (f.t > 0.08 && it.attack) f.state = 'jump';            // 공중 대시 → 점프킥으로 바로 연결
    else if (f.t < 0.2) return;
    else { f.state = 'jump'; f.vx *= 0.6; }
  }
  if (f.state === 'dash') {
    const fwd = f.dash === 'fwd', dur = fwd ? 0.22 : 0.2;
    f.vx = (fwd ? 1 : -0.88) * (f.dashV || 170) * f.face;
    f.ghostT -= dt;
    if (f.ghostT <= 0) { f.ghostT = 0.05; f.ghosts.push({ x: f.x, y: f.y, t: 0.12 }); if (f.ghosts.length > 2) f.ghosts.shift(); }
    if (fwd && f.t > 0.08 && it.attack) { f.dashCarry = f.vx; f.state = 'idle'; } // 대시 공격으로 바로 연결
    else if (f.t < dur) return;
    else { f.state = 'idle'; f.vx *= 0.3; }
  }

  if (f.state === 'attack') {
    const d = f.atk.d, n = f.atk.name;
    if (n === 'special' && f.t >= d.start && !f.atk.lunged) { f.atk.lunged = true; f.vx = f.face * 70; }
    if (n === 'jumpcut' && f.t >= d.start - 0.12 && !f.atk.warped) { // 점프컷: 킥 0.12초 전에 상대 뒤로 나타남(보고 막을 틈)
      f.atk.warped = true; poof(f.x);
      f.x = clamp(opp.x - opp.face * 18, 10, W - 10); f.face = opp.x >= f.x ? 1 : -1;
      poof(f.x); SFX.dash();
    }
    if (n === 'rush' && f.t >= d.start && f.t < d.start + d.active && !f.atk.hasHit) {
      f.vx = f.face * 170;
      if (Math.random() < 0.5) dust(f.x - f.face * 6);
    }
    tryHit(f, opp);
    if (!f.atk) return; // 상대의 반사 등으로 공격이 끊김
    const total = d.start + d.active + d.rec;
    const canCancel = d.cancel && f.atk.hasHit && f.t > d.start + d.active && it.attack;
    if (!canCancel && f.t < total) return;
    if (!canCancel) { f.state = f.onGround ? 'idle' : 'jump'; f.atk = null; }
  }

  if (f.onGround) f.face = opp.x >= f.x ? 1 : -1;
  if (it.attack) {
    let name = it.attack;
    if (name === 'special' && f.side === 'me') name = heroStyle(f).special; // 주인공마다 필살기가 달라요
    if (!f.onGround) name = name === 'kick' || name === 'punch' ? 'airkick' : null;
    if (name) {
      const cost = ATK[name].cost || 0;
      if (cost && hasDebuff(f, 'silence')) {
        if (f.side === 'me') { popup('봉인!', f.x, GROUND - 56, P.red, 10, 0.6); SFX.nope(); }
        f.justAtk = name; name = null;
      }
      else if (f.gauge >= cost) { startAttack(f, name); return; }
      if (f.side === 'me' && name) { popup('게이지 부족!', f.x, GROUND - 56, P.lgray, 10, 0.6); SFX.nope(); f.justAtk = name; }
    }
  }
  if (!f.onGround) {
    if (it.dash && !f.airDashed && f.state === 'jump' && f.y < -10) { startAirDash(f, it.dash); return; } // 점프당 한 번
    if (f.state !== 'attack') f.state = 'jump';
    return;
  }
  if (it.dash && f.dashCd <= 0) { startDash(f, it.dash); return; }
  if (it.jump) { f.vy = -(f.jumpV || JUMP); f.onGround = false; f.state = 'jump'; f.vx = it.move * f.speed * 1.1 * (f.slowT > 0 ? 0.5 : 1); f.justJump = true; SFX.jump(); return; }
  if (it.block) { if (f.state !== 'block') f.blockStartT = T; f.state = 'block'; f.vx = 0; return; }
  f.vx = it.move * f.speed * (it.move === -f.face ? 0.8 : 1) * (f.slowT > 0 ? 0.5 : 1) * (hasDebuff(f, 'sticky') ? 0.7 : 1); // 물감 웅덩이: 절반, 끈적: 70%
  f.state = it.move ? 'walk' : 'idle';
}

function startAirDash(f, dir) {
  f.state = 'airdash'; f.t = 0; f.dash = dir; f.atk = null; f.ghostT = 0; f.airDashed = true; f.vy = 0;
  f.vx = (dir === 'fwd' ? 175 : -150) * (f.dashV || 170) / 170 * f.face;
  f.justDash = true;
  for (let i = 0; i < 6; i++) fx.parts.push({ x: f.x - f.face * (dir === 'fwd' ? 6 : -6), y: GROUND + f.y - rand(4, 30), vx: -f.face * (dir === 'fwd' ? 60 : -60), vy: 0, g: 0, life: 0.2, max: 0.2, color: '#c9d4df', size: 1, kind: 'px' });
  SFX.dash();
}
function startDash(f, dir) {
  f.state = 'dash'; f.t = 0; f.dash = dir; f.atk = null; f.ghostT = 0;
  f.dashCd = 0.35 + (dir === 'fwd' ? 0.22 : 0.2);
  if (dir === 'back') f.invuln = Math.max(f.invuln, 0.15); // 백스텝 무적
  f.justDash = true;
  dust(f.x); SFX.dash();
}

function tryHit(att, def) {
  const a = att.atk; let d = a.d;
  if (att.t < d.start || att.t > d.start + d.active) return;
  if (d.proj) { if (!a.fired) { a.fired = true; spawnProj(att); } return; }
  if (d.fire) { if (!a.fired) { a.fired = true; SPECIAL_FIRE[a.name](att, def); } return; }
  if (def.state === 'ko' || def.invuln > 0) return;
  if (a.hasHit && !(d.multi && (a.hitN || 0) < d.multi && att.t - a.lastHitT >= d.multiGap)) return; // 다단 히트
  if (d.groundOnly && !def.onGround) return; // 잡기는 공중의 상대를 못 잡아요
  const dx = (def.x - att.x) * att.face;
  if (dx < -4 || dx > d.range + 6) return;
  const top = att.y + d.h[0], bot = att.y + d.h[1];
  if (bot < def.y - (def.height || 44) || top > def.y) return;
  a.hasHit = true; a.hitN = (a.hitN || 0) + 1; a.lastHitT = att.t;
  if (d.multi && a.hitN >= d.multi) d = { ...d, kb: d.lastKb };
  applyHit(att, def, d, att.x + att.face * Math.min(Math.max(dx, 6), d.range), GROUND + att.y + (d.h[0] + d.h[1]) / 2, a.name);
}

function applyHit(att, def, d, px, py, name) {
  // 좋아요 반사: 자세 중에 맞으면 막고 강하게 반격 (광선·투사체는 반사 안 함)
  const ca = def.atk;
  if (ca && ca.name === 'counter' && def.state === 'attack' && def.t >= ca.d.start && def.t < ca.d.start + ca.d.active && !d.proj && !d.fire) {
    def.t = ca.d.start + ca.d.active;
    popup('반사!', def.x, GROUND - 58, P.yellow, 14, 0.8); burst(def.x, GROUND - 40, 12, [P.yellow, P.white], 70, 'star'); SFX.perfect();
    att.atk = null; if (att.state === 'attack') att.state = 'idle';
    def.face = att.x >= def.x ? 1 : -1;
    applyHit(def, att, ATK.counterhit, att.x, GROUND - 24, 'counterhit');
    return;
  }
  let mult = att.side === 'cpu' ? att.cfg.dmg : (att.dmgMul || 1);
  if (name === 'beam' && att.cfg) mult *= att.cfg.beamDmg || 1;
  const A = att.real || att; // 바닥 위험물은 대리 공격자라서 체력·게이지는 진짜 주인에게
  const blocked = !d.unblockable && def.state === 'block' && def.onGround && def.face === -att.face && !hasDebuff(def, 'noguard');
  if (d.unblockable && def.state === 'block' && name !== 'counterhit') popup('막기 불가!', def.x, GROUND - 64, P.red, 10, 0.7);
  if (name === 'grab') popup('사인 완료!', def.x, GROUND - 56, P.white, 12, 0.8);
  if (blocked && def.side === 'me' && T - def.blockStartT <= 0.15) { // 퍼펙트 가드
    def.blockstun = 0.05; def.vx = att.face * d.kb * 0.25;
    def.gauge = Math.min(100, def.gauge + 20);
    G.stats.perfects = (G.stats.perfects || 0) + 1;
    burst(px, py, 14, [P.white, P.cyan, P.yellow], 80, 'star');
    popup('퍼펙트!', def.x, GROUND - 56, P.cyan, 14, 0.8);
    flash('#ffffff', 0.08); SFX.perfect(); fx.hitStop = 0.08;
    if (name === 'rush') att.vx = -att.face * 60;
  } else if (blocked) {
    const dmg = Math.max(1, Math.round(d.dmg * (d.chip || 0.2) * mult));
    def.hp -= dmg; def.blockstun = 0.16; def.vx = att.face * d.kb * 0.5;
    gainGauge(A, dmg); gainGauge(def, dmg * 2);
    burst(px, py, 6, [P.cyan, P.white], 50);
    popup('막음!', def.x, GROUND - 52, P.cyan, 10, 0.5);
    SFX.block(); fx.hitStop = 0.03;
    if (name === 'rush') att.vx = -att.face * 60;
    // 연속으로 막으면 튕겨내기: 막기만 하다 계속 깎이는 상황 방지 (양쪽 공통)
    def.guardN = T - (def.lastBlockT || -9) < 0.8 ? (def.guardN || 0) + 1 : 1; def.lastBlockT = T;
    if (def.guardN >= GUARD_REPEL_N && !d.proj && Math.abs(att.x - def.x) < 60) repel(def, att);
  } else {
    const dmg = Math.round(d.dmg * mult);
    const chained = def.state === 'hit';
    def.chain = chained ? (def.chain || 1) + 1 : 1;
    def.guardN = 0;
    def.hp -= dmg; def.state = 'hit'; def.t = 0; def.stun = d.stun * Math.max(0.45, 1 - 0.13 * (def.chain - 1)); def.vx = att.face * d.kb; def.flash = 0.06;
    def.atk = null;
    if (!def.onGround) def.vy = Math.min(def.vy, -80);
    gainGauge(A, dmg * 1.6); gainGauge(def, dmg);
    specialEffects(A, def, d, dmg);
    const big = name === 'special';
    burst(px, py, big ? 22 : 8, [P.yellow, P.white, P.orange], big ? 110 : 70, 'star');
    shake(big ? 4 : (name === 'kick' || name === 'beam' || name === 'rush') ? 2.2 : 1.5, big ? 0.3 : 0.12);
    fx.hitStop = d.lag || 0.06;
    SFX[d.sfx || 'punch']();
    if (att.side === 'me') {
      G.combo = chained ? G.combo + 1 : 1; G.comboShow = 1.2;
      G.stats.hits++; G.stats.dmg += dmg; G.stats.maxCombo = Math.max(G.stats.maxCombo, G.combo);
      popup(big ? '뿅!!!' : pick(HIT_WORDS), px, py - 10, P.yellow, big ? 20 : 14, 0.5);
      if (Math.random() < 0.35 || big) def.bubble = { text: pick(def.cfg.hit), t: 0.7 };
      if (big) flash('#ffffff', 0.12);
      if (G.combo >= 7) { // 무한 콤보 방지
        def.invuln = 0.7; att.vx = -att.face * 140; def.vx = att.face * 200;
        popup(`${def.cfg.short} 튕겨냄!`, def.x, GROUND - 62, P.cyan, 10, 0.8);
        G.combo = 0;
      }
    } else {
      popup(name === 'beam' ? '지지직!' : name === 'rush' ? '쿵!' : '찰싹!', px, py - 10, P.pink, 12, 0.5);
      if (name === 'rush') att.vx = att.face * 20;
      G.combo = 0;
    }
  }
  if (def.hp <= 0) { def.hp = 0; knockOut(def, att); }
}

// ---- 필살기 디버프·특수 효과 ----
const DEBUFF = {
  dizzy:   { name: '어질어질', color: P.yellow },
  sticky:  { name: '끈적끈적', color: P.orange },
  silence: { name: '필살 봉인', color: P.red },
  noguard: { name: '귀 멍', color: P.pink },
};
const hasDebuff = (f, k) => !!(f.debuffs && f.debuffs[k] > 0);
function gainGauge(f, n) { if (!hasDebuff(f, 'silence')) f.gauge = Math.min(100, f.gauge + n); }
function applyDebuff(f, kind, dur) {
  if (f.hp <= 0) return;
  f.debuffs[kind] = Math.max(f.debuffs[kind] || 0, dur); // 다시 맞으면 시간만 새로 채움
  popup(DEBUFF[kind].name + '!', f.x, GROUND - (f.height || 44) - 22, DEBUFF[kind].color, 10, 0.9);
}
function specialEffects(att, def, d, dmg) {
  if (d.debuff) applyDebuff(def, d.debuff[0], d.debuff[1]);
  if (d.stars) { def.starsT = def.stun; popup('기절!', def.x, GROUND - (def.height || 44) - 22, P.yellow, 10, 0.9); }
  if (d.heal && att.hp > 0) {
    const n = Math.min(dmg, att.maxHp - att.hp); att.hp += n;
    popup(`+${dmg} 구독!`, att.x, GROUND - (att.height || 44) - 22, P.lgreen, 10, 0.9);
  }
  if (d.gaugeSteal) {
    const n = Math.min(def.gauge, d.gaugeSteal); def.gauge -= n; att.gauge = Math.min(100, att.gauge + n);
    if (n > 0) popup('게이지 강탈!', def.x, GROUND - (def.height || 44) - 22, P.yellow, 10, 0.7);
  }
  if (d.wallBounce) { def.wallBounce = true; def.vy = -130; def.onGround = false; } // 날아가서 벽에 튕김
  if (d.gaugeWipe && def.gauge > 0) { def.gauge = 0; popup('게이지 삭제!', def.x, GROUND - (def.height || 44) - 22, P.pink, 10, 0.9); }
}

const GUARD_REPEL_N = 3;
function repel(def, att) {
  def.guardN = 0; def.blockstun = 0; def.vx = 0;
  att.atk = null; att.state = 'hit'; att.t = 0; att.stun = 0.45; att.chain = 0;
  att.vx = -att.face * 160; if (!att.onGround) att.vy = Math.min(att.vy, -60);
  if (att.side === 'me') G.combo = 0;
  popup('튕겨내기!', def.x, GROUND - 62, P.cyan, 12, 0.8);
  burst((att.x + def.x) / 2, GROUND - 26, 12, [P.cyan, P.white], 90, 'star');
  shake(2, 0.12); SFX.perfect(); fx.hitStop = 0.08;
}

function knockOut(def, att) {
  def.state = 'ko'; def.t = 0; def.vy = -150; def.onGround = false; def.vx = att.face * 90; def.invuln = 99;
  if (def === G.ally) { // 동료가 쓰러져도 라운드는 계속
    def.bubble = { text: `${allyName(me)}, 나머진 부탁해!`, t: 1.6 }; G.slowT = 0.4;
    SFX.ko(); shake(3, 0.3);
    return;
  }
  if (def.side === 'me' && G.team && partnerOf().hp > 0) { // 동료가 남아 있으면 라운드 계속
    G.autoTagT = 1.1; G.slowT = 0.5;
    def.bubble = { text: def.id === 'me' ? '규민아, 부탁해!' : '정우야, 뒤를 부탁해!', t: 1.4 };
    SFX.ko(); shake(3, 0.3); flash('#ffffff', 0.1);
    return;
  }
  setMode('ko'); G.slowT = 0.9; G.koText = 'K.O.!';
  G.roundWinner = att.side;
  def.bubble = { text: def.side === 'cpu' ? def.cfg.ko : '으윽..', t: 1.6 };
  SFX.ko(); shake(4, 0.4); flash('#ffffff', 0.15);
}

function timeOver() {
  setMode('ko'); G.koText = '타임 오버!';
  const mine = G.team ? G.team.members : G.ally ? [me, G.ally] : [me];
  const ratio = mine.reduce((a, f) => a + Math.max(0, f.hp), 0) / mine.reduce((a, f) => a + f.maxHp, 0);
  G.roundWinner = ratio >= foe.hp / foe.maxHp ? 'me' : 'cpu';
  SFX.bell();
}

function rage(f) {
  f.raged = true;
  f.cfg = { ...f.cfg, aggr: f.cfg.aggr * 1.35, speed: f.cfg.speed * 1.2, block: Math.min(0.85, f.cfg.block * 1.2),
    skill: Math.min(1, (f.cfg.skill ?? 0.5) + 0.15) };
  f.speed = f.cfg.speed; f.gauge = Math.min(100, f.gauge + 50);
  f.bubble = { text: '이제 진심이다!!', t: 1.3 };
  popup('진심 모드!', f.x, GROUND - 66, P.cyan, 14, 1.2);
  flash('#73eff7', 0.2); shake(3, 0.3); fx.hitStop = 0.25;
  burst(f.x, GROUND - 40, 20, [P.cyan, P.white], 90, 'star');
  SFX.rage(); SFX.glint();
}

/* ---------------- 태그 교대 ---------------- */
function partnerOf() { return G.team ? G.team.members[1 - G.team.idx] : null; }
function canTag() {
  const t = G.team; if (!t || G.mode !== 'fight' || G.autoTagT > 0) return false;
  const pt = partnerOf();
  return t.cd <= 0 && pt.hp > 0 && me.onGround && me.blockstun <= 0 && ['idle', 'walk', 'block'].includes(me.state);
}
function doTag(auto) {
  const t = G.team, out = me, inn = partnerOf();
  Object.assign(inn, { x: clamp(out.x, 12, W - 12), y: 0, vx: 0, vy: 0, face: out.face, state: 'idle', t: 0, onGround: true, atk: null,
    invuln: 0.5, gauge: out.gauge, flash: 0, blockstun: 0, stun: 0,
    bubble: { text: auto ? '맡겨줘!' : pick(['교대!', '내 차례!', '간다!']), t: 0.8 } });
  if (out.state !== 'ko') { out.state = 'idle'; out.atk = null; }
  out.bubble = null;
  t.idx = 1 - t.idx; t.cd = 1.5; me = inn; G.autoTagT = 0;
  poof(inn.x); popup('교대!', inn.x, GROUND - 62, P.yellow, 12, 0.7); SFX.tag();
}
function updateTeam(dt) {
  const t = G.team, pt = partnerOf();
  t.cd -= dt;
  if (pt.hp > 0) pt.hp = Math.min(pt.maxHp, pt.hp + 4 * dt);
  pt.dispHp = pt.hp;
  if (G.autoTagT > 0) { G.autoTagT -= dt; if (G.autoTagT <= 0) doTag(true); }
  else if (T - buf.tag < 0.15) { if (canTag()) doTag(false); buf.tag = -9; }
}

/* ---------------- 적 필살기 발동과 바닥 위험물 ---------------- */
const HAZ_GRAV = 500;
function lob(att, tx, o = {}) { // 포물선: 0.7초 뒤 tx에 떨어지게
  const x0 = att.x + att.face * 8, y0 = att.y - 30, tf = 0.7;
  hazards.push({ kind: 'lob', x: x0, y: y0, vx: (clamp(tx, 12, W - 12) - x0) / tf, vy: (-y0 - 0.5 * HAZ_GRAV * tf * tf) / tf,
    t: -(o.delay || 0), owner: att, d: ATK[att.atk.name], name: att.atk.name, sprite: o.sprite, puddle: o.puddle, r: o.r || 12 });
}
function drop(att, o) { // 그림자로 예고하고 위에서 떨어짐
  hazards.push({ kind: 'drop', x: o.x, track: o.track, t: -(o.delay || 0), tele: o.tele || 0.6, owner: att,
    d: ATK[att.atk.name], name: att.atk.name, sprite: o.sprite });
}
const SPECIAL_FIRE = {
  sunspot(att, tgt) { hazards.push({ kind: 'spot', x: tgt.x, t: 0, tele: 0.8, owner: att, d: ATK.sunspot, name: 'sunspot' }); },
  paintbomb(att, tgt) { lob(att, tgt.x, { sprite: 'paint', puddle: true }); },
  pudding(att, tgt) { [-22, 0, 22].forEach((o, i) => lob(att, tgt.x + o, { sprite: 'pudding', delay: i * 0.12 })); },
  eraserdrop(att) { [0, 0.35, 0.7].forEach(dl => drop(att, { track: true, delay: dl, sprite: 'eraser' })); },
  sweep(att) { hazards.push({ kind: 'sweep', x: att.x, vx: att.face * 130, t: 0, owner: att, d: ATK.sweep, name: 'sweep' }); },
  hyungno(att) {
    const x = clamp(att.x - att.face * 14, 10, W - 10), fig = newFighter('hyungno', x, att.face, 0, 'me');
    poof(x);
    hazards.push({ kind: 'summon', x, face: att.face, t: 0, owner: att, d: ATK.hyungno, name: 'hyungno', fig });
  },
  donation(att) {
    for (let i = 0; i < 6; i++) drop(att, { x: i === 0 ? undefined : 16 + Math.random() * (W - 32), track: i === 0, delay: i * 0.15, tele: 0.5, sprite: 'coin' });
  },
};
const canBeHit = t => t.state !== 'ko' && t.invuln <= 0;
function hazardHit(h, tgt, x, y) { // 위험물이 때릴 때는 위험물 쪽에서 날아온 것으로 처리
  const src = Object.assign(Object.create(h.owner), { face: tgt.x >= x ? 1 : -1, real: h.owner });
  applyHit(src, tgt, h.d, x, y, h.name);
}
function updateHazards(dt) {
  for (const h of hazards) {
    h.t += dt;
    if (h.t < 0) continue;
    const tgt = h.owner.side === 'me' ? foe : (h.owner.target || me);
    if (h.kind === 'summon') { // 윤형노: 잠깐 나타났다가 달려가 몸통박치기
      const f = h.fig; f.bubble && (f.bubble.t -= dt);
      if (h.t >= 0.28) {
        if (!h.ran) { h.ran = true; SFX.rush(); f.bubble = { text: '누나 불렀어?!', t: 0.9 }; f.state = 'attack'; f.atk = { name: 'rush', d: ATK.rush, hasHit: false }; }
        f.t = ATK.rush.start + 0.05; h.x += h.face * 230 * dt; f.x = h.x;
        if (Math.random() < 0.5) dust(h.x - h.face * 6);
        if (canBeHit(tgt) && Math.abs(tgt.x - h.x) < 14 && tgt.y > -16) { hazardHit(h, tgt, h.x, GROUND - 24); h.dead = true; }
        if (h.x < -16 || h.x > W + 16) h.dead = true;
        if (h.dead) poof(clamp(h.x, 8, W - 8));
      }
      continue;
    }
    if (h.kind === 'spot') {
      if (!h.done && h.t >= h.tele) {
        h.done = true; shake(2, 0.15); burst(h.x, GROUND - 6, 14, [P.yellow, P.white, P.orange], 80, 'star'); SFX.kick();
        if (canBeHit(tgt) && tgt.onGround && Math.abs(tgt.x - h.x) < 14) hazardHit(h, tgt, h.x, GROUND - 12);
      }
      if (h.t >= h.tele + 0.2) h.dead = true;
    } else if (h.kind === 'lob') {
      h.x += h.vx * dt; h.y += h.vy * dt; h.vy += HAZ_GRAV * dt;
      if (h.y >= 0) {
        h.dead = true; burst(h.x, GROUND - 4, 8, h.sprite === 'paint' ? [P.pink, P.blue, P.yellow] : [P.yellow, '#8a5a3c', P.white], 50); SFX.punch();
        if (canBeHit(tgt) && Math.abs(tgt.x - h.x) < h.r && tgt.y > -30) hazardHit(h, tgt, h.x, GROUND - 8);
        if (h.puddle) hazards.push({ kind: 'puddle', x: h.x, t: 0, life: 2.5, owner: h.owner });
      }
    } else if (h.kind === 'puddle') {
      if (h.t >= h.life) h.dead = true;
      else if (tgt.onGround && Math.abs(tgt.x - h.x) < 13) tgt.slowT = 0.12;
    } else if (h.kind === 'drop') {
      if (h.x === undefined || (h.track && !h.locked)) { h.x = clamp(tgt.x, 12, W - 12); h.locked = true; }
      if (!h.done && h.t >= h.tele) {
        h.done = true; shake(1.5, 0.1); burst(h.x, GROUND - 4, 8, h.sprite === 'coin' ? [P.yellow, P.white] : [P.pink, P.white], 60, 'star'); SFX.kick();
        if (canBeHit(tgt) && Math.abs(tgt.x - h.x) < 12 && tgt.y > -36) hazardHit(h, tgt, h.x, GROUND - 20);
      }
      if (h.t >= h.tele + 0.15) h.dead = true;
    } else if (h.kind === 'sweep') {
      h.x += h.vx * dt;
      if (!h.hit && canBeHit(tgt) && Math.abs(tgt.x - h.x) < 14 && tgt.y > -16) { h.hit = true; hazardHit(h, tgt, h.x, GROUND - 8); }
      if (h.x < -30 || h.x > W + 30) h.dead = true;
    }
  }
  hazards = hazards.filter(h => !h.dead);
}
function drawHazards() {
  const flick = (T * 12 | 0) % 2;
  const ellipse = (x, y, rx, ry, c) => { ctx.fillStyle = c; for (let dy = -ry; dy <= ry; dy++) { const hw = Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.5)) ** 2)); ctx.fillRect(x - hw, y + dy, hw * 2, 1); } };
  for (const h of hazards) {
    if (h.t < 0) continue;
    const x = Math.round(h.x);
    if (h.kind === 'summon') {
      drawShadow(h.fig, x); drawFighter(h.fig, x, GROUND);
      if (h.fig.bubble && h.fig.bubble.t > 0) drawBubble(h.fig.bubble.text, x, GROUND - 46);
      continue;
    }
    if (h.kind === 'spot') {
      const k = Math.min(1, h.t / h.tele), r = Math.round(4 + 10 * k);
      if (h.t < h.tele) {
        ctx.globalAlpha = 0.25; ctx.fillStyle = P.yellow; ctx.fillRect(x - 2, 0, 4, GROUND); ctx.globalAlpha = 1;
        ellipse(x, GROUND - 1, r, 2, flick ? P.yellow : P.orange);
      } else { ctx.fillStyle = P.white; ctx.fillRect(x - 6, GROUND - 60, 12, 60); ctx.fillStyle = P.yellow; ctx.fillRect(x - 10, GROUND - 4, 20, 4); }
    } else if (h.kind === 'puddle') {
      ctx.globalAlpha = Math.min(1, (h.life - h.t) * 2);
      ellipse(x, GROUND - 1, 13, 2, P.pink); ctx.fillStyle = P.blue; ctx.fillRect(x - 6, GROUND - 2, 4, 1); ctx.fillStyle = P.yellow; ctx.fillRect(x + 3, GROUND - 1, 4, 1);
      ctx.globalAlpha = 1;
    } else if (h.kind === 'lob') {
      const y = Math.round(GROUND + h.y);
      if (h.sprite === 'pudding') { ctx.fillStyle = P.ink; ctx.fillRect(x - 4, y - 4, 8, 8); ctx.fillStyle = P.yellow; ctx.fillRect(x - 3, y - 2, 6, 5); ctx.fillStyle = '#6b4226'; ctx.fillRect(x - 3, y - 3, 6, 2); }
      else { ctx.fillStyle = P.ink; ctx.fillRect(x - 4, y - 4, 8, 8); ctx.fillStyle = [P.pink, P.blue, P.yellow, P.lgreen][(T * 10 | 0) % 4]; ctx.fillRect(x - 3, y - 3, 6, 6); }
      ellipse(x, GROUND - 1, 4, 1, 'rgba(26,28,44,0.35)');
    } else if (h.kind === 'drop' && h.x !== undefined) {
      const k = Math.min(1, h.t / h.tele);
      ellipse(x, GROUND - 1, Math.round(3 + 8 * k), 1, flick ? 'rgba(26,28,44,0.6)' : 'rgba(177,62,83,0.6)');
      if (h.t > h.tele - 0.25 && h.t < h.tele + 0.05) {
        const y = Math.round(GROUND - 110 * Math.max(0, (h.tele - h.t) / 0.25) - 8);
        if (h.sprite === 'coin') { ctx.fillStyle = P.ink; ctx.fillRect(x - 4, y - 4, 8, 8); ctx.fillStyle = P.yellow; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = P.orange; ctx.fillRect(x - 1, y - 2, 2, 4); }
        else { ctx.fillStyle = P.ink; ctx.fillRect(x - 8, y - 5, 16, 10); ctx.fillStyle = P.pink; ctx.fillRect(x - 7, y - 4, 14, 8); ctx.fillStyle = P.white; ctx.fillRect(x - 7, y - 4, 5, 8); }
      }
    } else if (h.kind === 'sweep') {
      const y = GROUND - 15;
      ctx.fillStyle = P.ink; ctx.fillRect(x - 15, y - 1, 30, 16);
      ctx.fillStyle = P.pink; ctx.fillRect(x - 14, y, 28, 14);
      ctx.fillStyle = P.white; ctx.fillRect(x - 14 + ((T * 30 | 0) % 20), y, 6, 14);
      for (let i = 0; i < 2; i++) fx.parts.push({ x: x - Math.sign(h.vx) * 14, y: GROUND - rand(1, 12), vx: -h.vx * 0.2, vy: rand(-20, 0), g: 60, life: 0.3, max: 0.3, color: '#ffd0d8', size: 1, kind: 'px' });
    }
  }
}

function spawnProj(att) {
  const sh = att.atk && att.atk.name === 'shout'; // 임소리 고음 샤우팅: 빠르고 위아래로 넓은 음파
  projs.push({ x: att.x + att.face * 12, y: att.y - (sh ? 24 : 27), vx: att.face * (sh ? 190 : 130), owner: att, life: 2.5,
    col: sh ? 'wave' : (att.cfg && att.cfg.beamColor) || 'cyan', h: sh ? 16 : 0, def: sh ? ATK.shout : ATK.beam, name: sh ? 'shout' : 'beam',
    target: att.side === 'cpu' ? att.target : null });
  if (!sh) SFX.beam();
}
function updateProjs(dt) {
  for (const p of projs) {
    p.x += p.vx * dt; p.life -= dt;
    if (Math.random() < 0.6) fx.parts.push({ x: p.x - Math.sign(p.vx) * 4, y: GROUND + p.y + rand(-2, 2), vx: -p.vx * 0.1, vy: 0, g: 0, life: 0.2, max: 0.2, color: beamCols(p.col)[1], size: 1, kind: 'px' });
    const def = p.owner.side === 'me' ? foe : (p.target || me);
    if (def.state !== 'ko' && def.invuln <= 0 && Math.abs(p.x - def.x) < 9 + (p.h ? 3 : 0)
        && p.y + (p.h || 0) >= def.y - (def.height || 44) && p.y - (p.h || 0) <= def.y) {
      applyHit(p.owner, def, p.def || ATK.beam, p.x, GROUND + p.y, p.name || 'beam');
      p.life = 0;
    }
    if (p.x < -10 || p.x > W + 10) p.life = 0;
  }
  projs = projs.filter(p => p.life > 0);
}

// ---- 최종전 동료 AI (단순): 다가가서 때리고, 적의 공격은 확률적으로 막고, 게이지가 차면 필살기 ----
const ALLY_DMG = 0.7; // 2:1이라 동료 데미지는 줄이고
function allyIntent(a, f, dt) {
  const it = { move: 0, jump: false, block: false, attack: null, dash: null };
  if (f.hp <= 0 || f.state === 'ko' || a.state === 'hit') return it;
  const dx = f.x - a.x, d = Math.abs(dx);
  a.aiT = (a.aiT || 0) - dt;
  if (f.atk !== a.seenAtk) { a.seenAtk = f.atk; a.guardRoll = Math.random(); }
  if (f.state === 'attack' && f.atk && d < 46 && f.target === a && a.guardRoll < 0.45) { it.block = true; return it; }
  if (a.gauge >= heroStyle(a).cost && d > 30 && d < 150 && Math.random() < dt * 1.5) { it.attack = 'special'; return it; }
  if (d > 22) { it.move = Math.sign(dx); if (Math.random() < dt * 0.3) it.jump = true; }
  else if (a.aiT <= 0) { it.attack = Math.random() < 0.6 ? 'punch' : 'kick'; a.aiT = 0.35 + Math.random() * 0.45; }
  else if (d < 12) it.move = -Math.sign(dx);
  return it;
}
// 적은 2~4초마다(또는 맞았을 때) 노릴 대상을 다시 골라요
function pickFoeTarget(dt) {
  G.allyTargetT -= dt;
  const alive = [me, G.ally].filter(f => f.hp > 0 && f.state !== 'ko');
  if (!alive.length) return;
  if (!alive.includes(foe.target) || G.allyTargetT <= 0 || (foe.state === 'hit' && foe.t < dt * 1.5)) {
    // 주로 미수를 노리고(65%), 가끔 동료를 노려요
    foe.target = alive.length === 1 ? alive[0] : Math.random() < 0.65 ? me : G.ally;
    G.allyTargetT = 2 + Math.random() * 2;
  }
}
function separate(me_ = me, foe_ = foe) {
  const me = me_, foe = foe_;
  if (me.state === 'ko' || foe.state === 'ko') return;
  if (Math.abs(me.y - foe.y) > 30) return;
  const min = 14 + ((foe.cfg.bodyW || 9) - 9);
  const dx = foe.x - me.x;
  if (Math.abs(dx) >= min) return;
  const push = (min - Math.abs(dx)) / 2 * (dx >= 0 ? 1 : -1) || 1;
  me.x -= push; foe.x += push;
  me.x = clamp(me.x, 10, W - 10); foe.x = clamp(foe.x, 10, W - 10);
  if (Math.abs(foe.x - me.x) < min) {
    if (me.x <= 10 || me.x >= W - 10) foe.x = me.x + (me.x <= 10 ? min : -min);
    else me.x = foe.x + (foe.x <= 10 ? min : -min);
  }
}
