'use strict';
/* ---------------- update ---------------- */
const NO_INPUT = { move: 0, jump: false, block: false, attack: null };
function playerIntent() {
  let dash = null;
  if (T - buf.dash < 0.12) {
    const dir = dashKey === 'left' ? -1 : dashKey === 'right' ? 1 : me.face;
    dash = dir === me.face ? 'fwd' : 'back';
  }
  return { move: (held.right ? 1 : 0) - (held.left ? 1 : 0), jump: T - buf.up < 0.1, block: held.block, attack: takeAttack(), dash };
}
function update(rawDt) {
  if (G.mode === 'pause') { T += rawDt; document.body.classList.remove('tagmode'); return; } // 게임 시간 멈춤
  T += rawDt; G.modeT += rawDt;
  updateFx(rawDt);
  if (fx.hitStop > 0) { fx.hitStop -= rawDt; return; }
  G.slowT -= rawDt;
  const dt = rawDt * (G.slowT > 0 ? 0.3 : 1);

  if (G.mode === 'fight') {
    G.timer -= dt; G.stats.time += dt;
    me.justAtk = null; me.justJump = false; me.justDash = false;
    stepFighter(me, foe, playerIntent(), dt);
    if (me.justAtk) buf[me.justAtk === 'airkick' ? (T - buf.kick < 0.15 ? 'kick' : 'punch') : (me.justAtk === 'beam' || me.justAtk === 'shout' || me.justAtk === 'hyungno') ? 'special' : me.justAtk] = -9;
    if (me.justJump) buf.up = -9;
    if (me.justDash) buf.dash = -9;
    if (G.ally) { // 최종전 동료(교대 아님): 같은 화면에서 함께 싸워요
      G.ally.justAtk = null;
      stepFighter(G.ally, foe, G.ally.hp > 0 ? allyIntent(G.ally, foe, dt) : NO_INPUT, dt);
      pickFoeTarget(dt);
    } else foe.target = me;
    const tgt = foe.target;
    aiRecord(tgt);
    stepFighter(foe, tgt, aiIntent(foe, tgt, dt), dt);
    separate();
    if (G.ally && G.ally.hp > 0) separate(G.ally, foe);
    if (G.team) updateTeam(dt);
    const st = G.game === 'story' ? CH().stages[G.stage] : null;
    if (st && st.midEvent && !G.midDone && G.round === 1 && foe.hp > 0 && me.hp > 0 && foe.hp < foe.maxHp / 2) startMidEvent(st.midEvent);
    if (G.mode === 'fight' && G.game === 'story' && foe.cfg.boss && !foe.cfg.noRage && !foe.raged && foe.hp > 0 && foe.hp < foe.maxHp / 2) rage(foe);
    if (foe.raged && Math.random() < rawDt * 8) fx.parts.push({ x: foe.x + rand(-8, 8), y: GROUND + foe.y - rand(4, 44), vx: 0, vy: -20, g: 0, life: 0.4, max: 0.4, color: P.cyan, size: 1, kind: 'px' });
    if (G.mode === 'fight' && G.timer <= 0) { G.timer = 0; timeOver(); }
  } else if (!['title', 'chapterSelect', 'stageSelect', 'vsSelect', 'difficulty', 'theEnd', 'ranking'].includes(G.mode)) {
    stepFighter(me, foe, NO_INPUT, dt);
    stepFighter(foe, me, NO_INPUT, dt);
    if (G.scenePartner) stepFighter(G.scenePartner, foe, NO_INPUT, dt);
    if (G.ally) stepFighter(G.ally, foe, NO_INPUT, dt);
    if (G.mode === 'intro' && G.modeT >= 1.7) { setMode('fight'); SFX.go(); }
    if (G.mode === 'ko') {
      const w = G.roundWinner === 'me' ? me : foe;
      if (G.modeT > 1.0 && w.state !== 'win' && w.onGround) {
        w.state = 'win'; w.t = 0; w.atk = null;
        if (w === foe) w.bubble = { text: pick(foe.cfg.taunt), t: 1.5 };
      }
      if (G.modeT > 2.6) {
        if (G.roundWinner === 'me') G.pW++; else G.gW++;
        setMode('roundEnd');
      }
    }
    if (G.mode === 'roundEnd' && G.modeT > 1.6) {
      if (G.pW >= G.roundsToWin || G.gW >= G.roundsToWin) onMatchEnd(G.pW >= G.roundsToWin);
      else { G.round++; resetRound(false); }
    }
  }
  if (G.mode === 'story' && G.dlg) {
    const c = Math.floor((T - G.dlg.t0) * 32);
    if (c > G.dlg.lastC + 1 && c <= lineText(G.dlg.lines[G.dlg.i]).length) { G.dlg.lastC = c; SFX.blip(); }
  }
  updateProjs(dt);
  updateHazards(dt);
  for (const f of G.ally ? [me, foe, G.ally] : [me, foe]) f.dispHp = approach(f.dispHp, f.hp, 30 * rawDt);
  if (specialBtn) specialBtn.classList.toggle('ready', G.mode === 'fight' && me.gauge >= heroStyle(me).cost);
  document.body.classList.toggle('tagmode', !!G.team && ['intro', 'fight', 'ko', 'roundEnd'].includes(G.mode));
}

/* ---------------- draw: fighters ---------------- */
function getPose(f) {
  switch (f.state) {
    case 'walk': return POSES[(T * 8 | 0) % 2 ? 'walk1' : 'walk0'];
    case 'jump': return POSES.jump;
    case 'block': return POSES.block;
    case 'hit': return POSES.hit;
    case 'ko': return f.onGround ? POSES.ko : POSES.hit;
    case 'taunt': return POSES.taunt;
    case 'dash': return f.dash === 'back' ? POSES.backstep : POSES.dash;
    case 'airdash': return f.dash === 'back' ? POSES.airback : POSES.airdash;
    case 'win': return f.side === 'me' ? POSES.win : POSES.taunt;
    case 'attack': {
      const n = f.atk.name, d = f.atk.d;
      if (n === 'airkick') return POSES.airkick;
      const pn = SP_POSE[n] || n;
      if (f.t < d.start) return POSES[pn + 'W'] || POSES[pn];
      return POSES[pn];
    }
    default: return POSES[(T * 2 | 0) % 2 ? 'idle1' : 'idle0'];
  }
}
function headFor(f) {
  if (f.flash > 0) return HEAD.white;
  const id = f.id;
  if (f.state === 'hit' || f.state === 'ko') return headOf(id, 'hit');
  if (f.state === 'attack' && f.atk.name === 'beam' && f.t < f.atk.d.start + 0.1) return headOf(id, 'glint');
  if (f.state === 'attack' && f.atk.name === 'shout') return headOf(id, 'angry');
  if (f.side === 'me') return headOf(id, f.state === 'win' ? (HEAD[id].win ? 'win' : 'taunt') : 'normal');
  if (f.raged && (T % 1.4) < 0.15) return headOf(id, 'glint');
  if (f.state === 'taunt' || f.state === 'win') return headOf(id, 'taunt');
  return headOf(id, 'normal');
}

function drawHammerAt(x, y, ang, face, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face * s, s); ctx.rotate(ang);
  const L = 14;
  ctx.fillStyle = P.ink; ctx.fillRect(-2.5, -L, 5, L + 3);
  ctx.fillStyle = P.yellow; ctx.fillRect(-1.5, -L + 1, 3, L + 1);
  ctx.fillStyle = P.ink; ctx.fillRect(-8, -L - 8, 16, 10);
  ctx.fillStyle = '#e0475b'; ctx.fillRect(-7, -L - 7, 14, 8);
  ctx.fillStyle = '#ff7b8c'; ctx.fillRect(-7, -L - 7, 14, 2);
  ctx.fillStyle = P.yellow; ctx.fillRect(-7, -L - 7, 2, 8); ctx.fillRect(5, -L - 7, 2, 8);
  ctx.restore();
}

function drawShadow(f, bx) {
  const s = clamp(1 + f.y / 60, 0.4, 1), hw = Math.round(9 * s);
  ctx.fillStyle = 'rgba(26,28,44,0.35)';
  ctx.fillRect(bx - hw, GROUND - 1, hw * 2, 2); ctx.fillRect(bx - hw + 2, GROUND - 2, hw * 2 - 4, 4);
}

// 적 필살기가 빌려 쓰는 자세
const SP_POSE = { hyungno: 'beam', sunspot: 'beam', eraserdrop: 'beam', staple: 'punch', ruler: 'punch', grab: 'punch', jumpcut: 'kick',
  paintbomb: 'throw', pudding: 'throw', sweep: 'throw', donation: 'win', counter: 'win' };
POSES.throwW = { hip: [0, -17], neck: [-2, -31], eF: [-3, -35], hF: [-7, -40], eB: [4, -25], hB: [8, -27], kF: [6, -9], fF: [9, 0], kB: [-4, -9], fB: [-8, 0] };
POSES.throw = { hip: [1, -17], neck: [4, -31], eF: [10, -33], hF: [16, -36], eB: [-4, -25], hB: [-8, -22], kF: [6, -9], fF: [10, 0], kB: [-5, -9], fB: [-9, 0] };
function drawFighter(f, ox, oy) {
  if (f.state === 'attack' && f.atk.name === 'jumpcut' && !f.atk.warped && (T * 20 | 0) % 2) return; // 사라지는 중
  const pose = getPose(f), L = LOOK[f.id], white = f.flash > 0;
  const bx = Math.round(ox ?? f.x), by = Math.round(oy ?? (GROUND + f.y));
  const face = f.face, bodyW = (f.cfg && f.cfg.bodyW) || 9, big = bodyW > 10;
  const armT = big ? 4 : 3, legT = big ? 5 : 4;
  const sc = f.scale || 1; // 임소리는 작게
  const J = k => [bx + Math.round(pose[k][0] * face * sc), by + Math.round(pose[k][1] * sc)];
  const col = c => (white ? '#ffffff' : c);
  const neck = J('neck'), sh = [neck[0], neck[1] + 3], hip = J('hip');
  const limb = (a, b, c, t, color) => {
    thick(a[0], a[1], b[0], b[1], t + 2, P.ink); thick(b[0], b[1], c[0], c[1], t + 2, P.ink);
    thick(a[0], a[1], b[0], b[1], t, col(color)); thick(b[0], b[1], c[0], c[1], t, col(color));
  };
  const hand = p => { ctx.fillStyle = P.ink; ctx.fillRect(p[0] - 2, p[1] - 2, 5, 5); ctx.fillStyle = col('#ffd2a8'); ctx.fillRect(p[0] - 1, p[1] - 1, 3, 3); };
  const shoe = p => {
    const x0 = face > 0 ? p[0] - 2 : p[0] - 4;
    ctx.fillStyle = P.ink; ctx.fillRect(x0 - 1, p[1] - 3, 8, 4);
    ctx.fillStyle = col(L.shoe); ctx.fillRect(x0, p[1] - 2, 6, 2);
  };
  const isSpecial = f.state === 'attack' && f.atk.name === 'special';
  let hammerAng = 0;
  if (isSpecial) {
    const d = f.atk.d;
    hammerAng = f.t < d.start ? -0.3 - 1.3 * (f.t / d.start) : 2.1;
    if (f.t < d.start) drawHammerAt(...J('hF'), hammerAng, face, 1.4);
  }
  limb(sh, J('eB'), J('hB'), armT, L.shirtB); hand(J('hB'));
  limb(hip, J('kB'), J('fB'), legT, L.pantsB); shoe(J('fB'));
  thick(hip[0], hip[1], neck[0], neck[1] + 2, bodyW + 2, P.ink);
  thick(hip[0], hip[1], neck[0], neck[1] + 2, bodyW, col(L.shirt));
  if (!white) {
    if (L.deco === 'belt') { ctx.fillStyle = P.ink; ctx.fillRect(hip[0] - 5, hip[1] - 2, 11, 2); }
    else if (L.deco === 'tie' || L.deco === 'goldtie') {
      ctx.fillStyle = P.white; ctx.fillRect(neck[0] - 2, neck[1] + 1, 5, 2);
      ctx.fillStyle = L.deco === 'tie' ? P.red : P.yellow; ctx.fillRect(neck[0], neck[1] + 2, 1, 6);
    } else if (L.deco === 'stripe') { ctx.fillStyle = P.white; ctx.fillRect(neck[0] - 3, neck[1] + 4, 1, 10); ctx.fillRect(neck[0] + 3, neck[1] + 4, 1, 10); }
    else if (L.deco === 'hood') { ctx.fillStyle = P.white; ctx.fillRect(neck[0] - 1, neck[1] + 3, 1, 4); ctx.fillRect(neck[0] + 1, neck[1] + 3, 1, 4); }
    else if (L.deco === 'paint') {
      ctx.fillStyle = P.red; ctx.fillRect(neck[0] - 2, neck[1] + 6, 2, 2);
      ctx.fillStyle = P.blue; ctx.fillRect(neck[0] + 2, neck[1] + 10, 2, 2);
      ctx.fillStyle = P.yellow; ctx.fillRect(neck[0] - 1, neck[1] + 13, 2, 1);
    } else if (L.deco === 'ruler') {
      ctx.fillStyle = P.yellow; ctx.fillRect(neck[0] + 3, neck[1] + 3, 2, 12);
      ctx.fillStyle = P.ink; for (let k = 0; k < 12; k += 3) ctx.fillRect(neck[0] + 3, neck[1] + 3 + k, 1, 1);
    }
  }
  limb(hip, J('kF'), J('fF'), legT, L.pants); shoe(J('fF'));
  const head = headFor(f);
  if (pose.headRot) {
    ctx.save(); ctx.translate(neck[0], neck[1]); ctx.scale(face, 1); ctx.rotate(-Math.PI / 2);
    ctx.drawImage(head, -10, -16); ctx.restore();
  } else {
    if (f.id === 'me' && !white) {
      const tx = neck[0] - face * 11, ty = neck[1] - 13, fl = (T * 10 | 0) % 2;
      ctx.fillStyle = P.red; ctx.fillRect(face > 0 ? tx - 3 : tx, ty, 4, 2); ctx.fillRect(face > 0 ? tx - 5 : tx + 2, ty + 1 + fl, 3, 2);
    }
    ctx.save(); ctx.translate(neck[0], 0); ctx.scale(face, 1);
    ctx.drawImage(head, -10, neck[1] - 16); ctx.restore();
  }
  limb(sh, J('eF'), J('hF'), armT, L.shirt); hand(J('hF'));
  if (isSpecial && f.t >= f.atk.d.start) drawHammerAt(...J('hF'), hammerAng, face, 1.4);
  if (f.state === 'attack' && !white) {
    const an = f.atk.name, ad = f.atk.d, [hx, hy] = J('hF');
    if (an === 'ruler' && f.t >= ad.start && f.t < ad.start + ad.active + 0.1) { // 30cm 자
      const x0 = face > 0 ? hx : hx - 34;
      ctx.fillStyle = P.ink; ctx.fillRect(x0, hy - 2, 35, 4);
      ctx.fillStyle = P.yellow; ctx.fillRect(x0 + 1, hy - 1, 33, 2);
      ctx.fillStyle = P.ink; for (let k = 3; k < 33; k += 4) ctx.fillRect(x0 + k, hy - 1, 1, 1);
    }
    if (an === 'counter' && f.t >= ad.start && f.t < ad.start + ad.active) { // 엄지척
      const tx = bx - 3, ty = by - (f.height || 44) - 14;
      ctx.fillStyle = P.ink; ctx.fillRect(tx - 1, ty - 1, 8, 10);
      ctx.fillStyle = P.yellow; ctx.fillRect(tx, ty + 3, 6, 5); ctx.fillRect(tx + 1, ty, 3, 4);
    }
    if (an === 'grab' && f.t < ad.start) { // 계약서
      ctx.fillStyle = P.ink; ctx.fillRect(hx - 4, hy - 6, 8, 10);
      ctx.fillStyle = P.white; ctx.fillRect(hx - 3, hy - 5, 6, 8);
      ctx.fillStyle = P.red; ctx.fillRect(hx - 2, hy + 1, 3, 1);
    }
  }
  if (f.slowT > 0 && !white) { ctx.fillStyle = P.pink; ctx.fillRect(bx - 5, by - 3, 2, 2); ctx.fillStyle = P.blue; ctx.fillRect(bx + 3, by - 2, 2, 2); } // 물감 묻음
}

function drawFighterOverlay(f) {
  const bx = Math.round(f.x), by = Math.round(GROUND + f.y);
  const lying = f.state === 'ko' && f.onGround;
  if (lying) for (let i = 0; i < 3; i++) { const a = T * 7 + i * 2.094; star(Math.round(bx - f.face * 22 + Math.cos(a) * 8), Math.round(by - 8 + Math.sin(a) * 3), P.yellow); }
  if (f.state === 'attack' && f.atk.name === 'beam' && f.t < f.atk.d.start && (T * 20 | 0) % 2) star(bx + f.face * 4, by - 40, P.white);
  if (!lying && f.hp > 0) drawDebuffIcons(f, bx, by - Math.round((f.height || 44) * (f.scale || 1)) - 6);
  if (f.bubble && f.bubble.t > 0) drawBubble(f.bubble.text, bx, (lying ? by - 16 : by - (f.height || 44) - 6) - 2);
}
// 머리 위 디버프 아이콘
function drawDebuffIcons(f, cx, top) {
  if (f.starsT > 0 && f.state === 'hit') // 기절: 별 3개가 머리 주위를 돌아요
    for (let i = 0; i < 3; i++) { const a = T * 8 + i * 2.094; star(Math.round(cx + Math.cos(a) * 9), Math.round(top + 2 + Math.sin(a) * 3), P.yellow); }
  const ks = Object.keys(f.debuffs);
  ks.forEach((k, i) => {
    const x = Math.round(cx - (ks.length - 1) * 5 + i * 10), y = top - 4 + ((T * 4 + i) | 0) % 2;
    if (k === 'dizzy') { const a = T * 9; ctx.fillStyle = P.yellow; for (let j = 0; j < 4; j++) ctx.fillRect(x + Math.round(Math.cos(a + j * 1.57) * 3), y + Math.round(Math.sin(a + j * 1.57) * 2), 1, 1); ctx.fillRect(x, y, 1, 1); }
    else if (k === 'sticky') { ctx.fillStyle = P.ink; ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = '#b07a3a'; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillRect(x, y + 2 + ((T * 3 | 0) % 2), 1, 2); }
    else if (k === 'silence') { ctx.fillStyle = P.red; for (let j = -2; j <= 2; j++) { ctx.fillRect(x + j, y + j, 1, 1); ctx.fillRect(x + j, y - j, 1, 1); } }
    else if (k === 'noguard') { ctx.fillStyle = P.pink; ctx.fillRect(x, y - 3, 1, 5); ctx.fillRect(x - 2, y + 1, 2, 2); ctx.fillRect(x + 1, y - 3, 2, 1); }
  });
}
// HUD: 게이지 위에 걸린 디버프 이름과 남은 시간
function drawDebuffHud(f, right) {
  let x = right ? W - 6 : 6;
  for (const k in f.debuffs) {
    const lab = `${DEBUFF[k].name} ${f.debuffs[k].toFixed(1)}`, w = Math.ceil(textW(lab, 8));
    ctx.fillStyle = 'rgba(26,28,44,0.75)'; ctx.fillRect(right ? x - w - 2 : x - 2, 123, w + 4, 10);
    text(lab, x, 128, 8, DEBUFF[k].color, right ? 'right' : 'left');
    x += (right ? -1 : 1) * (w + 6);
  }
}

function drawBubble(str, cx, bottom) {
  const tw = Math.ceil(textW(str, 10)), bw = tw + 8, bh = 14;
  const bx = Math.round(Math.min(W - bw - 2, Math.max(2, cx - bw / 2)));
  const by = Math.round(Math.max(24, bottom - bh - 3));
  box(bx, by, bw, bh, P.white);
  const tx = Math.round(Math.min(bx + bw - 5, Math.max(bx + 4, cx)));
  ctx.fillStyle = P.ink; ctx.fillRect(tx - 2, by + bh - 1, 5, 1); ctx.fillRect(tx - 1, by + bh, 3, 1); ctx.fillRect(tx, by + bh + 1, 1, 2);
  ctx.fillStyle = P.white; ctx.fillRect(tx - 1, by + bh - 1, 3, 1); ctx.fillRect(tx, by + bh, 1, 1);
  text(str, bx + bw / 2, by + bh / 2 + 1, 10, P.ink, 'center', null);
}

function beamCols(k) {
  if (k === 'sun') return [P.orange, P.yellow];
  if (k === 'eraser') return ['#e0607e', '#ffd0d8'];
  if (k === 'paper') return [P.lgray, P.white];
  if (k === 'wave') return [P.pink, P.white];
  if (k === 'paint') { const c = [P.red, P.yellow, P.green, P.blue], i = (T * 12 | 0) % 4; return [c[i], c[(i + 1) % 4]]; }
  return [P.sky, P.cyan];
}
function drawProjs() {
  for (const p of projs) {
    const x = Math.round(p.x), y = Math.round(GROUND + p.y), fl = (T * 20 | 0) % 2, [c1, c2] = beamCols(p.col);
    if (p.col === 'wave') { // ))) 모양 음파
      const dir = Math.sign(p.vx);
      for (let a = 0; a < 3; a++) {
        const ox = x - dir * a * 6, hh = 8 + a * 3 + fl;
        for (let dy = -hh; dy <= hh; dy++) {
          const bend = Math.round((dy * dy) / (hh * hh) * 4) * -dir;
          ctx.fillStyle = a === 0 ? P.white : c1; ctx.fillRect(ox + bend, y + dy, 2, 1);
        }
      }
      continue;
    }
    if (p.col === 'paper') { // 날아오는 계약서
      ctx.fillStyle = P.ink; ctx.fillRect(x - 5, y - 4, 10, 8);
      ctx.fillStyle = P.white; ctx.fillRect(x - 4, y - 3, 8, 6);
      ctx.fillStyle = P.lgray; ctx.fillRect(x - 3, y - 2, 6, 1); ctx.fillRect(x - 3, y, 6, 1);
      ctx.fillStyle = P.red; ctx.fillRect(x + 1, y + 1, 2, 1);
      continue;
    }
    ctx.fillStyle = c1; ctx.fillRect(x - 6, y - 3, 12, 6);
    ctx.fillStyle = c2; ctx.fillRect(x - 5, y - 2, 10, 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 3 + fl, y - 1, 5, 2);
  }
}

function drawParts() {
  for (const p of fx.parts) {
    const x = Math.round(p.x), y = Math.round(p.y);
    if (p.kind === 'star') { if (p.life / p.max > 0.15) star(x, y, p.color); }
    else { ctx.fillStyle = p.color; ctx.fillRect(x, y, p.size, p.size); }
  }
  for (const p of fx.pops) {
    ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.4));
    text(p.str, Math.round(p.x), Math.round(p.y), p.size + (p.max - p.life < 0.08 ? 2 : 0), p.color);
    ctx.globalAlpha = 1;
  }
}

/* ---------------- draw: UI ---------------- */
function muteRect() {
  const inFight = ['intro', 'fight', 'ko', 'roundEnd', 'pause'].includes(G.mode);
  return inFight ? { x: W / 2 - 6, y: 22 } : { x: W - 18, y: 4 };
}
function drawMute() {
  const { x, y } = muteRect();
  ctx.fillStyle = P.white;
  ctx.fillRect(x, y + 3, 3, 4); ctx.fillRect(x + 3, y + 2, 1, 6); ctx.fillRect(x + 4, y + 1, 1, 8); ctx.fillRect(x + 5, y, 1, 10);
  if (muted) {
    ctx.fillStyle = P.red;
    for (let i = 0; i < 5; i++) { ctx.fillRect(x + 7 + i, y + 3 + i, 1, 1); ctx.fillRect(x + 11 - i, y + 3 + i, 1, 1); }
  } else {
    ctx.fillRect(x + 7, y + 4, 1, 2); ctx.fillRect(x + 9, y + 2, 1, 6); ctx.fillRect(x + 10, y + 3, 1, 4);
  }
}

function hpBar(x, y, w, f, rightSide) {
  box(x, y, w, 8, P.ink, P.white);
  const iw = w - 4;
  const fill = Math.round(iw * f.hp / f.maxHp), trail = Math.round(iw * f.dispHp / f.maxHp);
  const r = f.hp / f.maxHp;
  const c = r > 0.5 ? P.lgreen : r > 0.25 ? P.yellow : P.red;
  if (rightSide) {
    ctx.fillStyle = P.red; ctx.fillRect(x + 2 + iw - trail, y + 2, trail, 4);
    ctx.fillStyle = c; ctx.fillRect(x + 2 + iw - fill, y + 2, fill, 4);
  } else {
    ctx.fillStyle = P.red; ctx.fillRect(x + 2, y + 2, trail, 4);
    ctx.fillStyle = c; ctx.fillRect(x + 2, y + 2, fill, 4);
  }
}
function gaugeBar(x, y, w, v, rightSide, label) {
  ctx.fillStyle = P.ink; ctx.fillRect(x, y, w, 5);
  const iw = w - 2, fill = Math.round(iw * clamp(v, 0, 100) / 100);
  const full = v >= 100;
  ctx.fillStyle = full ? ((T * 6 | 0) % 2 ? P.yellow : P.orange) : P.sky;
  ctx.fillRect(rightSide ? x + 1 + iw - fill : x + 1, y + 1, fill, 3);
  text(label, rightSide ? x - 3 : x + w + 3, y + 2, 8, full ? P.yellow : P.white, rightSide ? 'right' : 'left');
}

function drawHUD() {
  hpBar(6, 4, 104, me, false);
  hpBar(W - 110, 4, 104, foe, true);
  box(W / 2 - 12, 2, 24, 16, P.ink, P.white);
  const sec = Math.ceil(G.timer);
  text(String(sec), W / 2, 11, 12, sec <= 10 && (T * 4 | 0) % 2 ? P.red : P.yellow, 'center', null);
  if (G.game === 'story' && G.easy) text('쉬움', W / 2, 139, 8, P.lgreen);
  const ln = allyName(me), rn = foe.cfg.short;
  text(ln, 7, 18, 10, P.white, 'left');
  text(rn, W - 7, 18, 10, foe.raged ? P.cyan : P.white, 'right');
  if (G.roundsToWin > 1) {
    const lx = 7 + Math.ceil(textW(ln, 10)) + 5, rx = W - 7 - Math.ceil(textW(rn, 10)) - 11;
    for (let i = 0; i < 2; i++) {
      box(lx + i * 7, 15, 6, 6, i < G.pW ? P.yellow : P.dgray, P.ink);
      box(rx - i * 7, 15, 6, 6, i < G.gW ? P.yellow : P.dgray, P.ink);
    }
  }
  drawMute();
  if (G.mode !== 'pause') { // 일시정지 버튼 ∥
    const { x, y } = PAUSE_BTN;
    ctx.fillStyle = P.white; ctx.fillRect(x + 3, y + 2, 3, 10); ctx.fillRect(x + 8, y + 2, 3, 10);
  }
  const sCost = heroStyle(me).cost, sName = heroStyle(me).label;
  const myLabel = me.gauge >= sCost ? (touchUI() ? `${sName} OK!` : `${sName} OK! (I)`) : sName;
  gaugeBar(6, 136, 60, me.gauge, false, myLabel);
  if (G.team) {
    const pt = partnerOf(), nm = allyName(pt), bx = 7 + Math.ceil(textW(nm, 8)) + 4;
    text(nm, 7, 28, 8, P.lgray, 'left');
    ctx.fillStyle = P.ink; ctx.fillRect(bx, 26, 40, 4);
    ctx.fillStyle = pt.hp > 0 ? P.lgreen : P.red; ctx.fillRect(bx + 1, 27, Math.round(38 * Math.max(0, pt.hp) / pt.maxHp), 2);
    const ready = pt.hp > 0 && G.team.cd <= 0;
    text(pt.hp <= 0 ? '쓰러짐' : ready ? (touchUI() ? '교대 OK' : 'O 교대') : '대기', bx + 44, 28, 8, pt.hp <= 0 ? P.red : ready ? P.yellow : P.gray, 'left');
  }
  if (foe.cfg.special !== 'none') {
    const room = W - 2 * 72 - textW(myLabel, 8) - 8; // 가운데에서 두 라벨이 겹치지 않게
    gaugeBar(W - 66, 136, 60, foe.gauge, true, textW(foe.cfg.specialName, 8) <= room ? foe.cfg.specialName : '필살');
  }
  drawDebuffHud(me, false); drawDebuffHud(foe, true);
  if (G.ally) { // 함께 싸우는 동료 체력
    const a = G.ally, nm = allyName(a), bx = 7 + Math.ceil(textW(nm, 8)) + 4;
    text(nm, 7, 28, 8, P.lgray, 'left');
    ctx.fillStyle = P.ink; ctx.fillRect(bx, 26, 40, 4);
    ctx.fillStyle = a.hp > 0 ? P.lgreen : P.red; ctx.fillRect(bx + 1, 27, Math.round(38 * Math.max(0, a.hp) / a.maxHp), 2);
    if (a.hp <= 0) text('쓰러짐', bx + 44, 28, 8, P.red, 'left');
  }
  if (G.comboShow > 0 && G.combo >= 2) text(`${G.combo} 콤보!`, 8, G.team || G.ally ? 40 : 32, 12 + (G.comboShow > 1.1 ? 2 : 0), P.yellow, 'left');
}

function drawMenu(cx, y0, w, h, gap, opts = {}) {
  const m = G.menu, ready = T >= G.menuReadyAt;
  m.items.forEach((it, i) => {
    const x = opts.horizontal ? cx - (m.items.length * (w + gap) - gap) / 2 + i * (w + gap) : cx - w / 2;
    const y = opts.horizontal ? y0 : y0 + i * (h + gap);
    it.rect = [x, y, w, h];
    const sel = i === m.sel && ready;
    box(x, y, w, h, it.disabled ? P.dgray : sel ? P.yellow : P.white, P.ink);
    const tc = it.disabled ? P.gray : P.ink;
    if (it.sub !== undefined && !opts.horizontal) {
      text((sel ? '▶ ' : '') + it.label, x + 6, y + h / 2 + 1, 10, tc, 'left', null);
      text((it.star ? '★ ' : '') + (it.sub || ''), x + w - 6, y + h / 2 + 1, 8, it.disabled ? P.gray : it.star ? P.orange : P.gray, 'right', null);
    } else {
      text((sel && !opts.horizontal ? '▶ ' : '') + it.label, x + w / 2, y + h / 2 + 1, 10, tc, 'center', null);
    }
  });
}

function drawTitle(full) {
  TITLE_GYU.state = (T % 3) > 2 ? 'taunt' : 'idle';
  drawShadow(TITLE_ME, 52); drawShadow(TITLE_GYU, 204);
  drawFighter(TITLE_ME, 52, GROUND); drawFighter(TITLE_GYU, 204, GROUND);
  if (!full) return;
  if (TITLE_GYU.state === 'taunt') drawBubble('메롱~', 204, GROUND - 52);
  text('규민이 때리기', W / 2 + 1, 24, 24, P.red);
  text('규민이 때리기', W / 2, 22, 24, P.yellow);
  text('안경파 소탕 작전', W / 2, 42, 10, P.white);
  drawMenu(W / 2, 50, 96, 15, 4);
  const info = [];
  CHAPTERS.forEach((c, i) => { if (G.prog[i].cleared) info.push(`${c.short || (i + 1) + '편'} ${Math.min(G.prog[i].cleared, c.stages.length)}/${c.stages.length}`); });
  if (G.rec.w || G.rec.l) info.push(`대전 ${G.rec.w}승 ${G.rec.l}패`);
  if (info.length) text(info.join('  ·  '), W / 2, 114, 8, P.cyan);
  if (!touchUI()) text((T % 8) < 4 ? '↑↓ 선택  ·  스페이스/엔터 결정  ·  M 소리' : '←← →→ / Shift 대시  ·  타이밍 맞춰 막기 = 퍼펙트 가드', W / 2, 138, 8, P.white);
}

function drawStageSelect() {
  ctx.fillStyle = 'rgba(26,28,44,0.55)'; ctx.fillRect(0, 0, W, H);
  text(CH().title + (G.easy ? ' · 쉬움' : ''), W / 2, 13, 12, P.yellow);
  const n = G.menu.items.length;
  drawMenu(W / 2, 26, 184, n > 6 ? 13 : 15, n > 6 ? 2 : 3);
}
function drawChapterSelect() {
  ctx.fillStyle = 'rgba(26,28,44,0.55)'; ctx.fillRect(0, 0, W, H);
  text('스토리 모드', W / 2, 13, 12, P.yellow);
  drawMenu(W / 2, 24, 184, 14, 2);
  if (!ch2Open()) text('1편을 끝까지 깨면 2편이 열려요', W / 2, 135, 8, P.lgray);
}
function drawDifficulty() {
  ctx.fillStyle = 'rgba(26,28,44,0.55)'; ctx.fillRect(0, 0, W, H);
  text(`${charName(G.vsHero)} vs ${charName(G.vsFoe)} · 3판 2선승`, W / 2, 13, 12, P.yellow);
  if (!vsClassic()) text('연습 대전이라 랭킹에는 올라가지 않아요', W / 2, 136, 8, P.lgray);
  drawMenu(W / 2, 26, 176, 15, 3);
}

function drawVsSelect() {
  ctx.fillStyle = 'rgba(26,28,44,0.55)'; ctx.fillRect(0, 0, W, H);
  text('대전 모드 · 캐릭터 선택', W / 2, 13, 12, P.yellow);
  drawMenu(W / 2, 24, 150, 13, 2);
  const m = G.menu.items[G.menu.sel].match;
  if (m) { // 고른 조합의 얼굴: 왼쪽이 나, 오른쪽이 상대
    ctx.drawImage(headOf(m[0], 'normal'), 18, 56);
    ctx.save(); ctx.translate(W - 18, 0); ctx.scale(-1, 1); ctx.drawImage(headOf(m[1], 'normal'), 0, 56); ctx.restore();
    text('나', 28, 84, 8, P.cyan); text('상대', W - 28, 84, 8, P.pink);
  }
}

function drawDialog() {
  const d = G.dlg; if (!d) return;
  const ln = d.lines[d.i], str = lineText(ln), n = Math.floor((T - d.t0) * 32);
  const nar = ln.who === 'nar';
  if (ln.fb) { ctx.fillStyle = 'rgba(140,96,48,0.45)'; ctx.fillRect(0, 0, W, H); text('~ 회상 ~', W / 2, 74, 10, '#ffe7c2'); }
  box(4, 20, W - 8, 48, nar ? P.ink : P.white, nar ? P.white : P.ink);
  let tx = 10;
  if (!nar) {
    box(8, 25, 40, 39, '#cfe7f7', P.ink);
    ctx.drawImage(headOf(ln.who, ln.face || 'normal'), 8, 27, 40, 36);
    const nm = speakerName(ln);
    const nw = Math.ceil(textW(nm, 10)) + 10;
    box(6, 10, nw, 13, ln.who === 'me' ? P.red : P.navy, P.ink);
    text(nm, 6 + nw / 2, 17, 10, P.white, 'center', null);
    tx = 54;
  }
  if (!d.wrapped) d.wrapped = wrapText(str, W - 8 - (tx - 4) - 10, 10);
  let rem = n;
  d.wrapped.forEach((line, li) => {
    if (rem <= 0) return;
    text(line.slice(0, rem), tx, 30 + li * 12, 10, nar ? P.white : P.ink, 'left', null);
    rem -= line.length;
  });
  if (n >= str.length && (T * 3 | 0) % 2) text('▼', W - 14, 61, 8, nar ? P.white : P.red, 'center', null);
  box(SKIP_BTN.x, SKIP_BTN.y, SKIP_BTN.w, SKIP_BTN.h, P.ink, P.white);
  text('건너뛰기 ▶▶', SKIP_BTN.x + SKIP_BTN.w / 2, SKIP_BTN.y + 7, 8, P.white, 'center', null);
}

function drawVsResult() {
  ctx.fillStyle = 'rgba(26,28,44,0.6)'; ctx.fillRect(0, 0, W, H);
  const r = G.result;
  box(24, 6, W - 48, 132, P.white);
  text(r.won ? '승리!' : '패배..', W / 2, 20, 20, r.won ? P.yellow : P.lgray);
  text(`${r.rounds[0]} : ${r.rounds[1]}  ·  난이도 ${r.difficulty} (${DIFF[r.difficulty - 1].name})`, W / 2, 36, 8, P.gray, 'center', null);
  text(`${r.score}점`, W / 2, 51, 16, P.red, 'center', P.ink);
  if (r.practice) text(`${charName(G.vsHero)} vs ${charName(G.vsFoe)} · 연습 대전`, W / 2, 65, 8, P.gray, 'center', null);
  else if (r.isBest && (T * 3 | 0) % 2 === 0) text('NEW BEST!', W / 2, 65, 8, P.orange, 'center', null);
  else if (!r.isBest) text(`최고 점수 ${r.best}`, W / 2, 65, 8, P.gray, 'center', null);
  const rows = [['때린 횟수', `${r.hits}번`], ['준 데미지', `${r.damage}`], ['최대 콤보', `${r.maxCombo}`], ['걸린 시간', `${r.timeSec}초`]];
  rows.forEach(([k, v], i) => {
    const x = i % 2 ? 136 : 36, y = 78 + (i / 2 | 0) * 11;
    text(k, x, y, 8, P.gray, 'left', null);
    text(v, x + 84, y, 8, P.ink, 'right', null);
  });
  const n = r.net;
  const netText = r.practice ? '연습 대전은 랭킹에 올라가지 않아요' : n === 'sending' ? '온라인 랭킹에 등록 중...'
    : n === 'needNick' ? '닉네임을 정하면 랭킹에 올라가요'
    : n === 'later' ? '나중에 랭킹 화면에서 닉네임을 정하면 등록돼요'
    : n === 'offline' ? '오프라인이에요. 다음에 접속하면 등록해요'
    : n && n.rank ? `온라인 랭킹 ${n.rank}위 / ${n.total}명` + (n.best > n.score ? `  (내 최고 ${n.best}점)` : '')
    : '';
  if (netText) text(netText, W / 2, 104, 8, n && n.rank ? P.blue : P.gray, 'center', null);
  drawMenu(W / 2, 118, 60, 15, 6, { horizontal: true });
}

function drawRanking() {
  const R = G.rank;
  ctx.fillStyle = 'rgba(26,28,44,0.78)'; ctx.fillRect(0, 0, W, H);
  text('대전 랭킹', W / 2, 10, 12, P.yellow);
  box(RANK_BACK.x, RANK_BACK.y, RANK_BACK.w, RANK_BACK.h, P.ink, P.white);
  text('뒤로', RANK_BACK.x + RANK_BACK.w / 2, RANK_BACK.y + 7, 8, P.white, 'center', null);
  box(RANK_NICK.x, RANK_NICK.y, RANK_NICK.w, RANK_NICK.h, P.ink, P.white);
  text(NET.nick ? '닉네임 변경' : '닉네임 등록', RANK_NICK.x + RANK_NICK.w / 2, RANK_NICK.y + 7, 8, P.white, 'center', null);
  for (let i = 0; i < 5; i++) {
    const t = rankTab(i), sel = R.d === i + 1;
    box(t.x, t.y, t.w, t.h, sel ? P.yellow : P.dgray, P.ink);
    text(`${i + 1}단계`, t.x + t.w / 2, t.y + 8, 8, sel ? P.ink : P.lgray, 'center', null);
  }
  text(DIFF[R.d - 1].name, W / 2, 41, 8, P.lgray);
  if (R.status === 'loading' && !R.rows) { text('불러오는 중...', W / 2, 84, 10, P.white); }
  else if (R.status === 'error') { text('랭킹을 불러오지 못했어요', W / 2, 78, 10, P.pink); text('인터넷 연결을 확인해 주세요', W / 2, 92, 8, P.lgray); }
  else if (R.rows && !R.rows.length) { text('아직 기록이 없어요. 첫 번째가 되어 보세요!', W / 2, 84, 10, P.white); }
  else if (R.rows) {
    R.rows.forEach((row, i) => {
      const y = 52 + i * 10;
      if (row.is_me) { ctx.fillStyle = 'rgba(255,205,117,0.25)'; ctx.fillRect(14, y - 5, W - 28, 10); }
      const c = row.is_me ? P.yellow : P.white;
      text(`${row.rank}위`, 40, y, 8, row.rank <= 3 ? P.orange : c, 'right', null);
      text(row.nickname, 50, y, 8, c, 'left', null);
      text(row.won ? '승' : '패', 176, y, 8, row.won ? P.lgreen : P.lgray, 'center', null);
      text(`${row.score}점`, W - 18, y, 8, c, 'right', null);
    });
  }
  const m = R.mine;
  const mineText = !NET.nick ? '닉네임을 등록하면 대전 기록이 랭킹에 올라가요'
    : m && m.rank ? `내 순위 ${m.rank}위 / ${m.total}명  ·  최고 ${m.best}점  (${NET.nick})`
    : m ? `아직 이 난이도 기록이 없어요  (${NET.nick})` : '';
  if (mineText) text(mineText, W / 2, 136, 8, P.cyan, 'center', null);
}

function drawPause() {
  ctx.fillStyle = 'rgba(26,28,44,0.72)'; ctx.fillRect(0, 0, W, H);
  if (G.paused && G.paused.view === 'guide') { drawGuide(); return; }
  text('일시정지', W / 2, 30, 16, P.yellow);
  drawMenu(W / 2, 46, 116, 15, 4);
  text(touchUI() ? '화면 위 ∥ 버튼으로 언제든 멈출 수 있어요' : 'Esc 또는 P로 멈추고, 다시 누르면 계속해요', W / 2, 134, 8, P.lgray);
}
function drawGuide() {
  box(6, 6, W - 12, 132, P.ink, P.white);
  text('조작 가이드', W / 2, 16, 12, P.yellow, 'center', null);
  const keys = GUIDE_KEYS();
  keys.forEach(([label, key], i) => {
    const y = 31 + i * 10;
    text(label, 14, y, 8, P.lgray, 'left', null);
    text(key, 124, y, 8, P.white, 'right', null);
  });
  ctx.fillStyle = P.gray; ctx.fillRect(130, 26, 1, 98);
  let y = 31;
  for (const tip of GUIDE_TIPS) {
    wrapText(tip, 104, 8).forEach((ln, i) => { text((i ? '  ' : '• ') + ln, 136, y, 8, P.cyan, 'left', null); y += 9; });
    y += 2;
  }
  text(touchUI() ? '화면이나 버튼을 누르면 돌아가요' : '아무 키나 누르면 돌아가요', W / 2, 131, 8, P.lgray, 'center', null);
}

function drawLose() {
  ctx.fillStyle = 'rgba(26,28,44,0.6)'; ctx.fillRect(0, 0, W, H);
  box(48, 18, W - 96, 108, P.white);
  text('패배..', W / 2, 32, 20, P.lgray);
  ctx.drawImage(headOf(foe.id, 'taunt'), W / 2 - 50, 50, 40, 36);
  drawBubble(G.loseLine, W / 2 + 36, 70);
  drawMenu(W / 2, 92, 110, 13, 3);
}

function drawTheEnd() {
  ctx.fillStyle = P.ink; ctx.fillRect(0, 0, W, H);
  const a = Math.min(1, G.modeT / 1.2);
  ctx.globalAlpha = a;
  if (G.ch === 0) {
    text('1편 끝', W / 2, 30, 26, P.yellow);
    text('2편 「지우개 원정대」가 열렸어요!', W / 2, 58, 10, P.white);
    ctx.drawImage(HEAD.me.win, W / 2 - 46, 70, 40, 36);
    ctx.drawImage(HEAD.gyumin.normal, W / 2 + 6, 70, 40, 36);
  } else if (G.ch === 2) {
    text('외전 끝', W / 2, 30, 26, P.yellow);
    text('임소리의 복수는... 성공?', W / 2, 58, 10, P.white);
    ctx.drawImage(HEAD.sori.win, W / 2 - 66, 70, 40, 36);
    ctx.drawImage(HEAD.gyuminStream.hit, W / 2 - 20, 70, 40, 36);
    ctx.drawImage(HEAD.me.normal, W / 2 + 26, 70, 40, 36);
  } else if (G.ch === 3) {
    text('BAD END?', W / 2, 30, 26, P.red);
    text('미수의 분노는 계속된다...', W / 2, 58, 10, P.white);
    ctx.drawImage(HEAD.misu.angry, W / 2 - 66, 70, 40, 36);
    ctx.drawImage(HEAD.gyumin.taunt, W / 2 - 20, 70, 40, 36);
    ctx.drawImage(HEAD.hyungno.win, W / 2 + 26, 70, 40, 36);
  } else {
    text('2편 끝', W / 2, 30, 26, P.yellow);
    text('3편 「사라진 필통」... 과연?', W / 2, 58, 10, P.white);
    ctx.drawImage(HEAD.me.win, W / 2 - 66, 70, 40, 36);
    ctx.drawImage(HEAD.gyumin.taunt, W / 2 - 20, 70, 40, 36);
    ctx.drawImage(HEAD.jiwoon.hit, W / 2 + 26, 70, 40, 36);
  }
  text('플레이해 줘서 고마워요!', W / 2, 122, 10, P.cyan);
  ctx.globalAlpha = 1;
  if (G.modeT > 1.5 && (T * 2 | 0) % 2) text(touchUI() ? '터치해서 타이틀로' : '스페이스로 타이틀로', W / 2, 137, 8, P.lgray);
}

function draw() {
  ctx.setTransform(K, 0, 0, K, 0, 0);
  ctx.imageSmoothingEnabled = false;
  if (G.mode === 'theEnd') { drawTheEnd(); return; }
  ctx.save();
  if (fx.shakeT > 0) ctx.translate(Math.round(rand(-1, 1) * fx.shakeM), Math.round(rand(-1, 1) * fx.shakeM));
  ctx.drawImage(bgOf(G.bgKind), 0, 0);
  const menuBg = ['title', 'chapterSelect', 'stageSelect', 'vsSelect', 'difficulty', 'ranking'].includes(G.mode);
  if (menuBg) {
    drawTitle(G.mode === 'title');
  } else {
    if (G.scenePartner && G.mode === 'story') { drawShadow(G.scenePartner, Math.round(G.scenePartner.x)); drawFighter(G.scenePartner); }
    drawShadow(me, Math.round(me.x)); drawShadow(foe, Math.round(foe.x));
    if (G.ally) drawShadow(G.ally, Math.round(G.ally.x));
    const order = me.state === 'attack' ? [foe, me] : [me, foe];
    if (G.ally) order.unshift(G.ally); // 동료는 맨 뒤에
    for (const f of order) {
      for (const g of f.ghosts) { ctx.globalAlpha = 0.3 * g.t / 0.12; drawFighter(f, g.x, GROUND + g.y); }
      ctx.globalAlpha = 1;
      drawFighter(f);
    }
    drawHazards();
    drawProjs();
    drawParts();
    if (G.mode !== 'story') for (const f of order) drawFighterOverlay(f);
  }
  ctx.restore();
  const inFight = ['intro', 'fight', 'ko', 'roundEnd', 'result', 'lose', 'pause'].includes(G.mode);
  if (inFight) drawHUD();
  if (G.mode === 'intro') {
    if (G.modeT < 1.1) {
      const big = G.game === 'story' && G.roundsToWin === 1 ? `스테이지 ${G.stage + 1}` : `${G.round}라운드`;
      text(big, W / 2, 58, 24, P.white);
      if (G.round === 1) text(`VS ${foe.cfg.name}`, W / 2, 78, 10, P.yellow);
    } else text('시작!', W / 2, 62, 24 + (G.modeT < 1.2 ? 4 : 0), P.yellow);
  }
  if (G.mode === 'ko' && G.modeT > 0.15) text(G.koText, W / 2, 62, G.koText === 'K.O.!' ? 30 : 20, P.red);
  if (G.mode === 'roundEnd') {
    const w = G.roundWinner === 'me';
    const label = G.roundsToWin === 1 ? (w ? '승리!' : '패배..') : (w ? `${G.round}라운드 승리!` : `${G.round}라운드 패배..`);
    text(label, W / 2, 58, 16, w ? P.yellow : P.lgray);
    if (G.roundsToWin > 1) text(`${G.pW} : ${G.gW}`, W / 2, 76, 12, P.white);
  }
  if (G.mode === 'chapterSelect') drawChapterSelect();
  if (G.mode === 'stageSelect') drawStageSelect();
  if (G.mode === 'difficulty') drawDifficulty();
  if (G.mode === 'vsSelect') drawVsSelect();
  if (G.mode === 'ranking') drawRanking();
  if (G.mode === 'story') drawDialog();
  if (G.mode === 'result') drawVsResult();
  if (G.mode === 'lose') drawLose();
  if (G.mode === 'pause') drawPause();
  if (!inFight) drawMute();
  if (fx.flashT > 0) {
    ctx.globalAlpha = Math.min(0.5, fx.flashT * 4); ctx.fillStyle = fx.flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  }
}

goTitle();
if (loadJSON(PENDING_KEY, []).length && loadJSON(NICK_FLAG, 0)) netFlush().catch(() => {});
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
