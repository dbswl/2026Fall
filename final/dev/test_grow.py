# 성장 차트: 샘플 반(넉 달 기록) · 학생별 · 말풍선 · 빈 반 · 반영 뒤 한 달치 · 어두운 화면
import asyncio, json
from playwright.async_api import async_playwright
BASE = 'http://localhost:3999'
async def handle(route):
    if route.request.method != 'POST': return await route.continue_()
    b = json.loads(route.request.post_data)
    if b.get('scan'):
        body = {'questions': [{'no': '1', 'student_answer': '④', 'verdict': 'correct', 'topic': '소인수분해'}, {'no': '2', 'student_answer': '②', 'verdict': 'correct', 'topic': '등식'}]}
    await route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': body}))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for mode, vp in [('desk', {'width': 1200, 'height': 900}), ('mob', {'width': 390, 'height': 844})]:
            pg = await b.new_page(viewport=vp, device_scale_factor=2 if mode == 'mob' else 1)
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('https://fonts.googleapis.com/**', lambda r: r.abort()); await pg.route('**/api/diagnose', handle)
            await pg.goto(BASE + '/app.html'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(600)
            await pg.click('#gSample'); await pg.wait_for_timeout(300)
            await pg.click('#t-grow'); await pg.wait_for_timeout(400)
            print(mode, 'kpis:', [' '.join(t.split()) for t in await pg.locator('.kpis.grow .kpi').all_inner_texts()])
            print(mode, 'insight:', await pg.text_content('.insight'))
            await pg.screenshot(path=f'dev/shots/gr_{mode}_class.png', full_page=True)
            await pg.click('[data-grow="학생 B"]'); await pg.wait_for_timeout(300)
            print(mode, 'B insight:', await pg.text_content('.insight'))
            await pg.locator('#chRate').scroll_into_view_if_needed(); await pg.wait_for_timeout(100)
            box = await pg.locator('#chRate svg').bounding_box()
            await pg.mouse.move(box['x'] + box['width'] * 0.45, box['y'] + 80); await pg.wait_for_timeout(150)
            print(mode, 'rate tip:', ' '.join((await pg.text_content('#chRate .ctip')).split()))
            seg = pg.locator('#chCause .seg').first; await seg.scroll_into_view_if_needed(); await seg.hover(); await pg.wait_for_timeout(150)
            print(mode, 'seg tip:', ' '.join((await pg.text_content('#chCause .ctip')).split()))
            await pg.screenshot(path=f'dev/shots/gr_{mode}_B.png', full_page=True)
            print(mode, 'scrollW', await pg.evaluate('document.documentElement.scrollWidth'), 'errors', errs)
            await pg.close()
        # 어두운 화면
        pg = await b.new_page(viewport={'width': 1200, 'height': 900}, color_scheme='dark')
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        await pg.goto(BASE + '/app.html'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(500)
        await pg.click('#gSample'); await pg.click('#t-grow'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='dev/shots/gr_dark.png', full_page=True); await pg.close()
        # 새 반: 빈 화면 → 반영 뒤 한 달치
        pg = await b.new_page(viewport={'width': 1200, 'height': 900}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.abort()); await pg.route('**/api/diagnose', handle)
        await pg.goto(BASE + '/app.html'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(500)
        await pg.fill('#gName', '새 반'); await pg.click('#gCreate'); await pg.wait_for_timeout(300)
        await pg.click('#t-grow'); await pg.wait_for_timeout(200); print('empty:', ' '.join((await pg.text_content('#p-grow h2')).split()))
        await pg.click('#t-dx'); await pg.set_input_files('#file', ['dev/real/p1.png']); await pg.wait_for_timeout(800)
        await pg.click('[data-rv=start]'); await pg.wait_for_function("!document.querySelector('#go').textContent.includes('진단 중')", timeout=20000)
        await pg.click('[data-act=confirmall]'); await pg.wait_for_timeout(300)
        await pg.click('#t-grow'); await pg.wait_for_timeout(300)
        print('one month:', [' '.join(t.split()) for t in await pg.locator('.kpis.grow .kpi').all_inner_texts()][:2], '|', ' '.join((await pg.text_content('#p-grow .card .small.muted:last-child')).split())[:40])
        print('errors', errs); await b.close()
asyncio.run(main())
