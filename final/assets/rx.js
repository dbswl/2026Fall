/* 공유받은 오답 처방전 보기 (학생·학부모용)
   링크의 # 뒤에 담긴 처방전을 풀어 보여 준다. 서버에 묻는 것이 없다. */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// 학생에게 하는 말로 쓴 원인 설명
const CAUSE = {
  C: { name: '개념 부족', short: '개념', tip: '정의나 규칙을 한 문장으로 직접 써 보고, 같은 개념의 쉬운 문제부터 다시 풀어 보세요.' },
  K: { name: '계산 실수', short: '계산', tip: '풀이를 한 줄씩 나눠 쓰고 음수에는 괄호를 쳐요. 답이 나오면 처음 식에 넣어 검산해 보세요.' },
  R: { name: '문제 오독', short: '오독', tip: '구하는 것에 밑줄을 긋고, 답을 쓰기 전에 물음을 한 번 더 읽어 보세요.' },
  S: { name: '풀이 전략 오류', short: '전략', tip: '① 구할 것 ② 쓸 식 ③ 계산 순서를 먼저 적고 나서 풀이를 시작해 보세요.' }
};
const tag = k => CAUSE[k] ? `<span class="tag ${k}">${CAUSE[k].short}</span>` : '';

function work(it) {
  const w = it.w || [];
  if (!w.length) return '';
  const lines = w.map((l, i) => i === it.e
    ? `<div class="wl err"><span class="t">${esc(l)}</span><span class="errmark">← 여기서 틀렸어요</span></div>` + (it.f ? `<div class="fix">바른 줄: ${esc(it.f)}</div>` : '')
    : `<div class="wl"><span class="t">${esc(l)}</span></div>`).join('');
  return `<div class="paper" role="group" aria-label="내 풀이">${lines}${it.s ? '<div class="wl stop">… 여기서 풀이를 멈췄어요</div>' : ''}</div>`;
}

function render(d) {
  const items = Array.isArray(d.it) ? d.it : [];
  const by = {}; items.forEach(x => { if (CAUSE[x.k]) by[x.k] = (by[x.k] || 0) + 1; });
  const keys = Object.keys(CAUSE).filter(k => by[k]);
  const mx = Math.max(0, ...keys.map(k => by[k]));
  const top = keys.filter(k => by[k] === mx);
  const name = d.n ? esc(d.n) : '학생';
  document.title = `${d.n || '학생'} 오답 처방전 · 한 줄 진단`;
  const head = `<div class="card rxsum">
    <div><h1>${name} 오답 처방전</h1><p class="muted small">${d.d ? esc(d.d) + ' · ' : ''}틀린 문항 ${items.length}개${keys.length ? ' · ' + keys.map(k => CAUSE[k].short + ' ' + by[k]).join(', ') : ''}</p></div>
    ${top.length ? `<div class="note"><b>가장 먼저 고칠 것: ${top.map(k => CAUSE[k].name).join(' · ')}</b><br>${top.map(k => CAUSE[k].tip).join(' ')}</div>` : ''}
    ${d.m ? `<div class="rxmsg"><b>선생님 한마디</b><br>${esc(d.m).replace(/\n/g, '<br>')}</div>` : ''}
  </div>`;
  const list = items.map((x, i) => `<article class="card rxitem">
    <div class="rxq"><span class="rxno">${esc(x.q || i + 1 + '번')}</span><div><b>${esc(x.tp || '')}</b>${x.x ? `<div class="small muted">${esc(x.x)}</div>` : ''}</div>${tag(x.k)}</div>
    ${x.p ? `<div class="prob">${esc(x.p).replace(/\n/g, '<br>')}</div>` : ''}
    ${work(x)}
    <div class="ans"><span>쓴 답 <span class="w">${esc(x.g || '-')}</span></span>${x.a && x.a !== '-' ? `<span>정답 <b>${esc(x.a)}</b></span>` : ''}</div>
    ${x.y ? `<div class="rxwhy"><b>왜 틀렸을까?</b> ${esc(x.y)}</div>` : ''}
    ${CAUSE[x.k] ? `<div class="rxfix"><b>이렇게 고쳐요</b> ${CAUSE[x.k].tip}</div>` : ''}
    ${x.sp && x.sp !== '-' ? `<div class="note small"><b>연습 문제</b> <span class="muted">같은 유형으로 한 번 더</span><br>${esc(x.sp)}${x.sa ? `<details><summary>정답 보기</summary>${esc(x.sa)}</details>` : ''}</div>` : ''}
  </article>`).join('');
  $('rx').innerHTML = head + (list || '<div class="card"><p>틀린 문항이 없어요. 잘했어요!</p></div>');
  $('printBtn').hidden = false;
}

function fail(msg) {
  $('rx').innerHTML = `<div class="card"><h1>처방전을 열 수 없습니다</h1><p class="muted">${esc(msg)}</p><p class="small muted">선생님께 링크를 다시 받아 주세요. 메신저에서 링크 끝부분이 잘리면 열리지 않을 수 있습니다.</p></div>`;
}

$('printBtn').addEventListener('click', () => {
  document.querySelectorAll('details').forEach(x => { x.open = true; });   // 인쇄할 때는 연습 문제 정답까지 보이게
  window.print();
});

window.addEventListener('hashchange', () => location.reload());
(async () => {
  const code = decodeURIComponent((location.hash || '').slice(1));
  if (!code) return fail('링크에 처방전이 들어 있지 않습니다.');
  try {
    const d = await RxCodec.decode(code);
    if (d && d.t === 'g') { location.replace('gr.html' + location.hash); return; }   // 성장 차트 링크면 그 페이지로
    if (!d || d.v !== 1) throw new Error('형식이 맞지 않음');
    render(d);
  } catch (e) { fail('링크가 손상되었거나 이 브라우저에서 열 수 없는 형식입니다.'); }
})();
})();
