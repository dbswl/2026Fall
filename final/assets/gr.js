/* 공유받은 월간 학습 성장 차트 보기 (학부모용)
   링크의 # 뒤에 담긴 달별 숫자만 풀어 보여 준다. 서버에 묻는 것이 없다. */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const { CK, pct, monLabel, josa } = GrowChart;
// 학부모께 드리는 설명: 실수 유형이 무엇인지, 가정에서 어떻게 도울지
const CAUSE = {
  C: { name: '개념 부족', short: '개념', what: '배운 개념이나 규칙을 아직 정확히 이해하지 못해 틀린 경우입니다.', home: '오늘 배운 내용을 아이가 직접 설명해 보게 해 주세요. 설명이 막히는 부분이 다시 볼 곳입니다.' },
  K: { name: '계산 실수', short: '계산', what: '풀이 방법은 알지만 계산 과정에서 틀린 경우입니다.', home: '숙제를 마친 뒤 답을 한 번 더 검산하는지 봐 주시고, 검산하는 습관을 칭찬해 주세요.' },
  R: { name: '문제 오독', short: '오독', what: '문제를 잘못 읽어 묻는 것과 다른 것을 구한 경우입니다.', home: '문제를 소리 내어 읽거나, 구하는 것에 밑줄을 긋고 풀게 해 주세요.' },
  S: { name: '풀이 전략 오류', short: '전략', what: '식을 세우거나 풀이 순서를 정하는 데서 막힌 경우입니다.', home: '풀기 전에 어떻게 풀 생각인지 먼저 말로 설명해 보게 하면 도움이 됩니다.' }
};
const names = {}; CK.forEach(k => { names[k] = CAUSE[k].name; });

function render(d) {
  const G = GrowChart.fill((d.mo || []).filter(x => x && x.m && x.by).map(x => ({ m: x.m, n: +x.n || 0, ok: +x.ok || 0, by: { C: +x.by.C || 0, K: +x.by.K || 0, R: +x.by.R || 0, S: +x.by.S || 0 } })));
  if (!G.length) throw new Error('empty');
  const name = d.n ? esc(d.n) : '학생';
  document.title = `${d.n || '학생'} 월간 학습 성장 차트 · 한 줄 진단`;
  const cur = G[G.length - 1], prev = G.length > 1 ? G[G.length - 2] : null, first = G[0];
  const per = (x, k) => x.n ? x.by[k] / x.n : 0;
  const dRate = prev ? Math.round((cur.rate - prev.rate) * 100) : null;
  const down = G.length > 1 ? CK.map(k => ({ k, d: per(cur, k) - per(first, k) })).filter(x => x.d < -0.01).sort((a, b) => a.d - b.d)[0] : null;
  const topK = CK.filter(k => cur.by[k]).sort((a, b) => cur.by[b] - cur.by[a])[0];
  // 쉬운 말로 한두 문장
  let say = '';
  if (G.length > 1) {
    say = `${monLabel(first.m)}에는 맞힌 문항이 ${pct(first.rate)}%였는데, ${monLabel(cur.m)}에는 ${pct(cur.rate)}%${cur.rate >= first.rate ? '로 올랐습니다' : '입니다'}.`;
    if (down) say += ` 특히 ${josa(CAUSE[down.k].name, '이가')} ${first.by[down.k]}건에서 ${cur.by[down.k]}건으로 줄었습니다.`;
  } else say = `${monLabel(cur.m)}에 채점한 ${cur.n}문항 중 ${cur.ok}문항을 맞혔습니다. 다음 달부터 변화를 함께 보여 드립니다.`;
  if (topK) say += ` 지금은 ${josa(CAUSE[topK].name, '을를')} 줄이는 데 집중하고 있습니다.`;
  const delta = dRate == null ? '' : dRate === 0 ? `<span class="small muted">${monLabel(prev.m)}과 같음</span>`
    : `<span class="small"><span class="delta ${dRate > 0 ? 'up' : 'down'}">${dRate > 0 ? '▲' : '▼'} ${Math.abs(dRate)}%p</span> <span class="muted">${monLabel(prev.m)}보다</span></span>`;
  const shown = CK.filter(k => G.some(x => x.by[k]));
  $('gr').innerHTML = `
    <div class="card rxsum">
      <div><h1>${name} 월간 학습 성장 차트</h1><p class="muted small">${d.d ? esc(d.d) + ' · ' : ''}${G.length > 1 ? `${monLabel(first.m)}~${monLabel(cur.m)}` : monLabel(cur.m)}</p></div>
      ${d.m ? `<div class="rxmsg"><b>선생님 한마디</b><br>${esc(d.m).replace(/\n/g, '<br>')}</div>` : ''}
      <div class="kpis grow">
        <div class="kpi"><b class="num">${pct(cur.rate)}%</b><span>${monLabel(cur.m)}에 맞힌 비율</span>${delta}</div>
        <div class="kpi"><b>${down ? CAUSE[down.k].name : '-'}</b><span>${down ? `가장 많이 줄어든 실수 (${first.by[down.k]} → ${cur.by[down.k]}건)` : '줄어든 실수 (두 달 이상 기록 필요)'}</span></div>
        <div class="kpi"><b>${topK ? CAUSE[topK].name : '없음'}</b><span>지금 가장 많이 하는 실수</span></div>
      </div>
      <p class="insight">${esc(say)}</p>
    </div>
    <div class="card"><div><h2>맞힌 비율</h2><p class="muted small">달마다 채점한 문항 중 맞힌 문항의 비율입니다.</p></div><div class="chart" id="chRate"></div></div>
    <div class="card"><div><h2>실수 유형별 변화</h2><p class="muted small">막대 높이는 그 달에 틀린 문항 수, 색은 틀린 이유입니다.</p></div>
      <div class="legend chart-legend">${CK.map(k => `<span><i class="sw" style="background:var(--c${k})"></i>${CAUSE[k].name}</span>`).join('')}</div>
      <div class="chart" id="chCause"></div>
      <details class="tbl"><summary>표로 보기</summary><div class="tablewrap"><table class="grid gtable"><thead><tr><th>달</th><th>채점</th><th>맞힌 비율</th>${CK.map(k => `<th>${CAUSE[k].short}</th>`).join('')}</tr></thead>
        <tbody>${G.map(x => `<tr><td>${monLabel(x.m)}</td><td class="num">${x.n}</td><td class="num">${pct(x.rate)}%</td>${CK.map(k => `<td class="num">${x.by[k]}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>
    </div>
    ${shown.length ? `<div class="card"><div><h2>실수 유형과 가정에서 도와주는 방법</h2></div>
      <div class="homes">${(topK ? [topK].concat(shown.filter(k => k !== topK)) : shown).map(k => `<div class="home"><div><span class="tag ${k}">${CAUSE[k].short}</span> <b>${CAUSE[k].name}</b>${k === topK ? ' <span class="small muted">지금 가장 많음</span>' : ''}</div>
        <p class="small">${CAUSE[k].what}</p><p class="small"><b class="okc">가정에서</b> ${CAUSE[k].home}</p></div>`).join('')}</div></div>` : ''}`;
  const redraw = () => GrowChart.draw($('chRate'), $('chCause'), G, names);
  redraw();
  let t = null; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(redraw, 150); });
  window.addEventListener('beforeprint', redraw);
  $('printBtn').hidden = false;
}

function fail(msg) {
  $('gr').innerHTML = `<div class="card"><h1>성장 차트를 열 수 없습니다</h1><p class="muted">${esc(msg)}</p><p class="small muted">선생님께 링크를 다시 받아 주세요. 메신저에서 링크 끝부분이 잘리면 열리지 않을 수 있습니다.</p></div>`;
}
$('printBtn').addEventListener('click', () => window.print());
window.addEventListener('hashchange', () => location.reload());

(async () => {
  const code = decodeURIComponent((location.hash || '').slice(1));
  if (!code) return fail('링크에 성장 차트가 들어 있지 않습니다.');
  try {
    const d = await RxCodec.decode(code);
    if (d && d.v === 1 && Array.isArray(d.it)) { location.replace('rx.html' + location.hash); return; }   // 처방전 링크면 그 페이지로
    if (!d || d.v !== 1 || d.t !== 'g') throw new Error('형식이 맞지 않음');
    render(d);
  } catch (e) { fail('링크가 손상되었거나 이 브라우저에서 열 수 없는 형식입니다.'); }
})();
})();
