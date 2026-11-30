# 발표 슬라이드용 화면 캡처 (가짜 AI 응답 + 샘플 반). 실제 시험지 사진은 쓰지 않음.
import asyncio, json, base64, os
from playwright.async_api import async_playwright
BASE = 'http://localhost:3999'
OUT = 'assets/deck'
SCAN = {'questions': [{'no': '12', 'x': .04, 'y': .1, 'w': .92, 'h': .75, 'student_answer': '2.76 km', 'verdict': 'wrong',
                       'topic': '거리·속력·시간', 'unit': '일차방정식'}]}
DIAG = dict(question_found=True, problem_text='12. 집에서 도서관까지 갈 때는 시속 4 km, 올 때는 시속 6 km로 걸었더니 1시간 15분이 걸렸다. 집에서 도서관까지의 거리를 구하시오.',
            correct_answer='3 km', transcribed_lines=['x/4 + x/6 = 1.15', '3x + 2x = 13.8', '5x = 13.8', 'x = 2.76', '답 2.76 km'],
            student_answer='2.76 km', is_correct=False, first_error_line=0, stopped_midway=False, cause='C',
            evidence='1시간 15분을 1.15시간으로 바꿈. 15분은 0.25시간이므로 바른 값은 5/4시간', correct_line='x/4 + x/6 = 5/4',
            confidence=.86, legibility='good', teacher_note='분 단위를 시간으로 바꿀 때 60으로 나누는 것부터 다시 짚어 주세요.',
            similar_problem={'text': '집에서 공원까지 갈 때는 시속 3 km, 올 때는 시속 5 km로 걸었더니 1시간 20분이 걸렸다. 거리를 구하시오.', 'answer': '2.5 km'},
            topic='거리·속력·시간', unit='일차방정식')
async def handle(route):
    if route.request.method != 'POST': return await route.continue_()
    b = json.loads(route.request.post_data); await asyncio.sleep(.2)
    await route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': SCAN if b.get('scan') else DIAG}))
async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1200, 'height': 900}, device_scale_factor=2)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.abort()); await pg.route('**/api/diagnose', handle)
        await pg.goto(BASE + '/app.html'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(600)
        # 1) 진단서: 새 반 → 사진 한 장 → 진단
        await pg.fill('#gName', '중2 A반'); await pg.fill('[data-gi="0"]', '학생 A'); await pg.click('#gCreate'); await pg.wait_for_timeout(300)
        await pg.set_input_files('#file', ['dev/a12_concept.jpg']); await pg.wait_for_timeout(900)
        await pg.click('[data-rv=start]'); await pg.wait_for_function("!document.querySelector('#go').textContent.includes('진단 중')", timeout=30000)
        await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
        await pg.locator('#resCard').screenshot(path=f'{OUT}/dx-card.png')
        # 2) 샘플 반: 진찰 기록 · 처방전 · 성장 차트
        await pg.goto(BASE + '/app.html'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(600)
        await pg.click('#gSample'); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
        await pg.click('#t-brief'); await pg.wait_for_timeout(400)
        await pg.locator('.versus').first.locator('xpath=..').screenshot(path=f'{OUT}/brief.png')
        await pg.click('#t-stu'); await pg.click('[data-stu="학생 C"]'); await pg.wait_for_timeout(300)
        await pg.click('[data-rxsug] >> nth=0'); await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
        await pg.add_style_tag(content='.wsframe{max-height:none!important;height:auto!important;overflow:visible!important}')
        await pg.wait_for_timeout(200)
        await pg.locator('.wsframe .ws').screenshot(path=f'{OUT}/worksheet.png')
        await pg.click('#t-grow'); await pg.click('[data-grow="학생 C"]'); await pg.wait_for_timeout(300)
        await pg.click('[data-act=parentPdf]'); await pg.wait_for_timeout(300)
        await pg.click('[data-pasug] >> nth=0'); await pg.wait_for_timeout(1500)
        src = await pg.get_attribute('#paImg', 'src')
        open(f'{OUT}/parent.jpg', 'wb').write(base64.b64decode(src.split(',', 1)[1]))
        print('errors', errs); await b.close()
asyncio.run(main())
