# 정답표: 사진 두 장 읽기 → 칸에 채움·합침 → 직접 고침 → 시험지 진단 때 정답표 전달 (AI 응답은 가짜)
import asyncio, json
from playwright.async_api import async_playwright
BASE = 'http://localhost:3999'
sent = []
KEYS = [[{'no': '1', 'answer': '④'}, {'no': '2', 'answer': '④'}, {'no': '3', 'answer': '⑤'}],
        [{'no': '21', 'answer': '40'}, {'no': '22', 'answer': '제1사분면'}, {'no': '24', 'answer': '-75'}]]
async def handle(route):
    if route.request.method != 'POST': return await route.continue_()
    b = json.loads(route.request.post_data); sent.append({k: v for k, v in b.items() if k != 'image'})
    await asyncio.sleep(.2)
    if b.get('key'):
        n = sum(1 for x in sent if x.get('key')) - 1
        return await route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': {'answers': KEYS[n % 2]}}))
    await route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': {'questions': [{'no': '1', 'student_answer': '④', 'verdict': 'correct', 'topic': '소인수분해'}]}}))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.abort()); await pg.route('**/api/diagnose', handle)
        await pg.goto(BASE + '/app.html'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(700)
        await pg.fill('#gName', '반'); await pg.click('#gCreate'); await pg.wait_for_timeout(300)
        await pg.click('details.opt summary'); await pg.wait_for_timeout(100)
        print('textarea before:', await pg.locator('#sans').count())
        await pg.set_input_files('#keyFile', ['dev/real/p1.png', 'dev/real/p3.png']); await pg.wait_for_timeout(200)
        print('busy:', ' '.join((await pg.text_content('.keybox')).split())[-12:])
        await pg.wait_for_function("!document.querySelector('.keybox').textContent.includes('읽는 중')", timeout=20000)
        print('note:', await pg.text_content('.keynote'))
        print('key:', await pg.input_value('#sans'))
        print('summary:', ' '.join((await pg.text_content('details.opt summary')).split()))
        await pg.screenshot(path='dev/shots/k1_key.png', full_page=True)
        await pg.fill('#sans', (await pg.input_value('#sans')).replace('24:-75', '24:-75, 25:30/7'))
        await pg.set_input_files('#file', ['dev/real/p2.png']); await pg.wait_for_timeout(900)
        await pg.click('[data-rv=start]'); await pg.wait_for_function("!document.querySelector('#go').textContent.includes('진단 중')", timeout=20000)
        print('scan sent answer:', [x.get('answer') for x in sent if x.get('scan')])
        # 직접 입력 버튼 (새 반에서 빈 상태)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(500)
        await pg.fill('#gName', '반2'); await pg.click('#gCreate'); await pg.wait_for_timeout(300); await pg.click('details.opt summary')
        await pg.click('[data-act=keymanual]'); await pg.wait_for_timeout(200)
        print('manual textarea:', await pg.locator('#sans').count(), '| focused:', await pg.evaluate('document.activeElement.id'))
        print('errors', errs); await b.close()
asyncio.run(main())
