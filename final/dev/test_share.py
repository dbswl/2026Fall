# 처방전 공유: 링크 만들기 → 받은 사람 화면 (이름 숨김·선생님 한마디·손상된 링크)
import asyncio
from playwright.async_api import async_playwright
BASE = 'http://localhost:3999'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        await ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=BASE)
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        await pg.goto(BASE + '/app.html'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(600)
        await pg.click('#gSample'); await pg.wait_for_timeout(300)
        await pg.click('#t-stu'); await pg.click('[data-stu="학생 B"]'); await pg.wait_for_timeout(300)
        await pg.click('[data-act=share]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='dev/shots/sh1_dialog.png')
        await pg.fill('#shMsg', '계산 실수만 줄이면 금방 올라요. 연습 문제 꼭 풀어 오기!')
        await pg.click('[data-sh=copy]'); await pg.wait_for_timeout(400)
        url = await pg.input_value('#shLink')
        print('done:', await pg.text_content('#shDone'), '| clipboard same:', (await pg.evaluate('navigator.clipboard.readText()')) == url)
        print('link length:', len(url), url[:70] + '…')
        rx = await ctx.new_page(); rx.on('pageerror', lambda e: errs.append('rx:' + str(e)))
        await rx.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        await rx.goto(url); await rx.wait_for_timeout(700)
        print('rx title:', await rx.title())
        print('rx head:', ' '.join((await rx.text_content('.rxsum')).split())[:200])
        print('items:', await rx.locator('.rxitem').count(), '| first:', ' '.join((await rx.locator('.rxitem').first.text_content()).split())[:180])
        await rx.screenshot(path='dev/shots/sh2_rx.png', full_page=True)
        # 이름 숨김
        await pg.check('#shHide'); await pg.click('[data-sh=copy]'); await pg.wait_for_timeout(300)
        url2 = await pg.input_value('#shLink'); await rx.goto(url2); await rx.reload(); await rx.wait_for_timeout(600)
        print('hidden name:', await rx.text_content('.rxsum h1'))
        # 손상된 링크
        await rx.goto(BASE + '/rx.html#zAAAA'); await rx.reload(); await rx.wait_for_timeout(500)
        print('broken:', ' '.join((await rx.text_content('#rx')).split())[:60])
        await rx.goto(BASE + '/rx.html'); await rx.reload(); await rx.wait_for_timeout(400)
        print('empty:', ' '.join((await rx.text_content('#rx')).split())[:60])
        print('errors', errs); await b.close()
asyncio.run(main())
