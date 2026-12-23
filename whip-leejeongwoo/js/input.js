/* 포인터 입력: 탭과 드래그를 이동 거리로 구분하고, 휠과 두 손가락으로 확대한다 */
const TAP_MOVE = 10, TAP_TIME = 450;
export function bindInput(el, h) {
  const pts = new Map(); let moved = false, t0 = 0, sx = 0, sy = 0, pinch = 0;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  el.addEventListener('pointerdown', e => {
    try { el.setPointerCapture(e.pointerId); } catch (_) { /* 합성 이벤트 */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) { moved = false; t0 = performance.now(); sx = e.clientX; sy = e.clientY; } else { moved = true; pinch = dist(); }
  });
  el.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size >= 2) { const d = dist(); if (pinch > 0 && d > 0) h.zoom(pinch / d); pinch = d; return; }
    if (!moved) { if (Math.hypot(e.clientX - sx, e.clientY - sy) <= TAP_MOVE) return; moved = true; h.drag(e.clientX - sx, e.clientY - sy); return; }
    h.drag(dx, dy);
  });
  const up = (e, cancel) => {
    if (!pts.delete(e.pointerId)) return;
    if (!cancel && !moved && !pts.size && performance.now() - t0 < TAP_TIME) h.tap(e.clientX, e.clientY);
  };
  el.addEventListener('pointerup', e => up(e, false)); el.addEventListener('pointercancel', e => up(e, true));
  el.addEventListener('wheel', e => { e.preventDefault(); h.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004)); }, { passive: false });
}
