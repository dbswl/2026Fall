/* 성장 차트 그리기 (선생님 화면·학부모용 페이지 공용)
   G: [{ m:'2026-09', n, ok, wrong, rate, by:{C,K,R,S} }]  names: { C:'개념 부족', ... }
   SVG를 그 칸의 실제 폭에 맞춰 그려 글자가 늘 12px 안팎으로 보이게 한다. 값은 마우스·터치·키보드로 본다. */
(function () {
'use strict';
const CK = ['C', 'K', 'R', 'S'];
const pct = x => Math.round(x * 1000) / 10;
// 조사: 마지막 글자에 받침이 있으면 앞의 것(이·을·은), 없으면 뒤의 것(가·를·는)
const josa = (w, pair) => { const c = String(w).charCodeAt(String(w).length - 1); const has = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 > 0; return w + (has ? pair[0] : pair[1]); };
const monLabel = m => `${+String(m).slice(5)}월`;
function draw(rateEl, causeEl, G, names) {
  const css = getComputedStyle(document.documentElement);
  const v = n => css.getPropertyValue(n).trim();
  const surface = v('--surface'), line = v('--line'), muted = v('--muted'), ink = v('--ink'), accent = v('--accent');
  const mk = (el, w, h) => { el.innerHTML = ''; el.style.height = h + 'px'; return { w, h }; };
  // 공통 말풍선 (값을 먼저, 이름은 뒤에). 글자는 textContent로만 넣는다
  const tipOf = el => { let t = el.querySelector('.ctip'); if (!t) { t = document.createElement('div'); t.className = 'ctip'; t.hidden = true; el.appendChild(t); } return t; };
  const showTip = (el, x, y, rows) => {
    const t = tipOf(el); t.innerHTML = '';
    rows.forEach(([val, lab, color]) => {
      const r = document.createElement('div'); r.className = 'trow';
      if (color) { const k = document.createElement('i'); k.className = 'tkey'; k.style.background = color; r.appendChild(k); }
      const b = document.createElement('b'); b.textContent = val; r.appendChild(b);
      const sp = document.createElement('span'); sp.textContent = lab; r.appendChild(sp);
      t.appendChild(r);
    });
    t.hidden = false;
    const W = el.clientWidth, tw = t.offsetWidth;
    t.style.left = Math.max(0, Math.min(W - tw, x - tw / 2)) + 'px'; t.style.top = Math.max(0, y - t.offsetHeight - 10) + 'px';
  };
  const hideTip = el => { const t = el.querySelector('.ctip'); if (t) t.hidden = true; };
  const NS = 'http://www.w3.org/2000/svg';
  const E = (tag, at, parent) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); if (parent) parent.appendChild(n); return n; };

  // 1) 정답률: 선 하나 (범례 없음, 제목이 이름), 끝점에만 값 표시, 세로선 따라다니는 말풍선
  const el1 = rateEl;
  if (el1) {
    const W = Math.max(280, el1.clientWidth), H = 220; mk(el1, W, H);
    const m = { l: 40, r: 48, t: 16, b: 28 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const svg = E('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '달별 정답률: ' + G.map(x => `${monLabel(x.m)} ${pct(x.rate)}%`).join(', ') }, el1);
    const X = i => m.l + (G.length === 1 ? iw / 2 : i * iw / (G.length - 1));
    const Y = r => m.t + ih * (1 - r);
    [0, 0.25, 0.5, 0.75, 1].forEach(r => {
      E('line', { x1: m.l, x2: W - m.r, y1: Y(r), y2: Y(r), stroke: line, 'stroke-width': 1 }, svg);
      const tx = E('text', { x: m.l - 8, y: Y(r) + 4, 'text-anchor': 'end', fill: muted, 'font-size': 11 }, svg); tx.textContent = `${r * 100}%`;
    });
    G.forEach((x, i) => { const tx = E('text', { x: X(i), y: H - 8, 'text-anchor': 'middle', fill: muted, 'font-size': 11 }, svg); tx.textContent = monLabel(x.m); });
    if (G.length > 1) {
      E('path', { d: `M${G.map((x, i) => `${X(i)},${Y(x.rate)}`).join(' L')} L${X(G.length - 1)},${Y(0)} L${X(0)},${Y(0)} Z`, fill: accent, 'fill-opacity': 0.08 }, svg);
      E('polyline', { points: G.map((x, i) => `${X(i)},${Y(x.rate)}`).join(' '), fill: 'none', stroke: accent, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
    }
    const cross = E('line', { y1: m.t, y2: m.t + ih, stroke: muted, 'stroke-width': 1, visibility: 'hidden' }, svg);
    G.forEach((x, i) => E('circle', { cx: X(i), cy: Y(x.rate), r: 4.5, fill: accent, stroke: surface, 'stroke-width': 2 }, svg));
    const last = G[G.length - 1];
    const lt = E('text', { x: X(G.length - 1) + 10, y: Y(last.rate) + 4, fill: ink, 'font-size': 12, 'font-weight': 700 }, svg); lt.textContent = `${pct(last.rate)}%`;
    const at = i => { const x = G[i]; cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('visibility', 'visible');
      showTip(el1, X(i), Y(x.rate), [[`${pct(x.rate)}%`, `${monLabel(x.m)} 정답률`, accent], [`${x.ok} / ${x.n}`, '맞힌 문항']]); };
    const hit = E('rect', { x: m.l - 10, y: m.t, width: iw + 20, height: ih, fill: 'transparent', tabindex: 0, 'aria-label': '정답률 차트, 좌우 화살표로 달 이동' }, svg);
    let fi = G.length - 1;
    const near = e => { const r = svg.getBoundingClientRect(); const px = e.clientX - r.left; let bi = 0, bd = 1e9; G.forEach((x, i) => { const d = Math.abs(X(i) - px); if (d < bd) { bd = d; bi = i; } }); fi = bi; at(bi); };
    hit.addEventListener('pointermove', near); hit.addEventListener('pointerdown', near);   // 휴대폰은 눌러서 보기
    hit.addEventListener('pointerleave', () => { cross.setAttribute('visibility', 'hidden'); hideTip(el1); });
    hit.addEventListener('focus', () => at(fi));
    hit.addEventListener('blur', () => { cross.setAttribute('visibility', 'hidden'); hideTip(el1); });
    hit.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); fi = Math.max(0, Math.min(G.length - 1, fi + (e.key === 'ArrowRight' ? 1 : -1))); at(fi); } });
  }

  // 2) 원인별 오답 수: 쌓은 막대 (24px 이하, 조각 사이 2px 틈, 맨 위만 둥글게), 막대 위에 합계
  const el2 = causeEl;
  if (el2) {
    const W = Math.max(280, el2.clientWidth), H = 230; mk(el2, W, H);
    const m = { l: 36, r: 12, t: 22, b: 28 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const max = Math.max(1, ...G.map(x => x.wrong));
    const step = max <= 5 ? 1 : max <= 10 ? 2 : max <= 25 ? 5 : max <= 50 ? 10 : Math.ceil(max / 5 / 10) * 10;
    const top = Math.ceil(max / step) * step;
    const svg = E('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '달별 원인별 오답 수' }, el2);
    const Y = n => m.t + ih * (1 - n / top);
    for (let n = 0; n <= top; n += step) {
      E('line', { x1: m.l, x2: W - m.r, y1: Y(n), y2: Y(n), stroke: line, 'stroke-width': 1 }, svg);
      const tx = E('text', { x: m.l - 8, y: Y(n) + 4, 'text-anchor': 'end', fill: muted, 'font-size': 11 }, svg); tx.textContent = n;
    }
    const slot = iw / G.length, bw = Math.min(24, slot * 0.5);
    G.forEach((x, i) => {
      const cx = m.l + slot * (i + 0.5);
      const tx = E('text', { x: cx, y: H - 8, 'text-anchor': 'middle', fill: muted, 'font-size': 11 }, svg); tx.textContent = monLabel(x.m);
      let y0 = Y(0);
      const segs = CK.filter(k => x.by[k] > 0);
      segs.forEach((k, j) => {
        const h = ih * x.by[k] / top;
        const isTop = j === segs.length - 1;
        const gap = j ? 2 : 0;                       // 아래 조각과의 틈
        const y1 = y0 - h, hh = Math.max(1, h - gap);
        const color = v('--c' + k);
        let node;
        if (isTop) {
          const r = Math.min(4, hh / 2, bw / 2), xL = cx - bw / 2, xR = cx + bw / 2, yb = y1 + hh;
          node = E('path', { d: `M${xL},${yb} L${xL},${y1 + r} Q${xL},${y1} ${xL + r},${y1} L${xR - r},${y1} Q${xR},${y1} ${xR},${y1 + r} L${xR},${yb} Z`, fill: color }, svg);
        } else node = E('rect', { x: cx - bw / 2, y: y1, width: bw, height: hh, fill: color }, svg);
        node.setAttribute('tabindex', 0); node.setAttribute('class', 'seg');
        node.setAttribute('aria-label', `${monLabel(x.m)} ${names[k]} ${x.by[k]}건`);
        const show = () => showTip(el2, cx, y1, [[`${x.by[k]}건`, `${monLabel(x.m)} ${names[k]}`, color], [`${x.wrong}건`, '그달 오답 합계']]);
        node.addEventListener('pointerenter', show); node.addEventListener('pointerdown', show); node.addEventListener('focus', show);
        node.addEventListener('pointerleave', () => hideTip(el2)); node.addEventListener('blur', () => hideTip(el2));
        y0 = y1;
      });
      const tt = E('text', { x: cx, y: Y(x.wrong) - 6, 'text-anchor': 'middle', fill: ink, 'font-size': 11, 'font-weight': 700 }, svg); tt.textContent = x.wrong;
    });
  }
}
// 달마다 묶은 기록에 정답률·오답 수를 채운다
function fill(G) { return G.map(x => { const wrong = CK.reduce((a, k) => a + (x.by[k] || 0), 0); const n = x.n || 0; return { ...x, wrong: x.wrong != null ? x.wrong : wrong, ok: x.ok != null ? x.ok : n - wrong, rate: n ? (x.ok != null ? x.ok : n - wrong) / n : 0 }; }); }
window.GrowChart = { draw, fill, monLabel, pct, CK, josa };
})();
