# 결과물: 학생 처방전(인쇄) · 반 전체 인쇄 · 학부모용 성장 차트 PDF
import asyncio, os
from playwright.async_api import async_playwright
BASE = 'http://localhost:3999'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, accept_downloads=True)
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        await pg.goto(BASE + '/app.html'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(600)
        await pg.click('#gSample'); await pg.click('#t-stu'); await pg.click('[data-stu="학생 C"]'); await pg.wait_for_timeout(300)
        print('ws items:', await pg.locator('.wsframe .ws-q').count(), '| prev line:', ' '.join((await pg.locator('.wsframe .ws-prev').first.text_content()).split()))
        await pg.click('[data-rxsug] >> nth=0'); await pg.wait_for_timeout(100)
        print('msg in ws:', ' '.join((await pg.text_content('.wsframe .ws-msg')).split())[:50])
        print('answers shown:', await pg.locator('.wsframe .ws-key').count())
        await pg.screenshot(path='dev/shots/o1_stu.png', full_page=True)
        # 인쇄: 실제 인쇄 창 대신 PDF로 확인
        await pg.evaluate('window.print = () => {}')
        await pg.click('[data-act=print]'); await pg.emulate_media(media='print')
        print('print area students:', await pg.locator('#printArea .ws').count())
        await pg.pdf(path='/tmp/ws_one.pdf', format='A4', print_background=True)
        await pg.emulate_media(media='screen'); await pg.wait_for_timeout(1700)
        await pg.click('[data-act=printAll]'); await pg.emulate_media(media='print')
        print('print all students:', await pg.locator('#printArea .ws').count())
        await pg.pdf(path='/tmp/ws_all.pdf', format='A4', print_background=True)
        await pg.emulate_media(media='screen'); await pg.wait_for_timeout(1700)
        # 학부모용 PDF
        await pg.click('#t-grow'); await pg.click('[data-grow="학생 C"]'); await pg.wait_for_timeout(300)
        await pg.click('[data-act=parentPdf]')
        await pg.wait_for_function("document.querySelector('#paImg') && document.querySelector('#paImg').src", timeout=20000)
        print('pdf info:', await pg.text_content('#paWait'))
        print('sms:', (await pg.input_value('#paSms')).replace('\n', ' / ')[:160])
        await pg.click('[data-pasug] >> nth=0'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='dev/shots/o2_parent.png')
        async with pg.expect_download() as dl:
            await pg.click('[data-pa=down]')
        d = await dl.value; path = '/tmp/' + d.suggested_filename; await d.save_as(path)
        print('download:', d.suggested_filename, os.path.getsize(path), 'bytes')
        print('errors', errs); await b.close()
asyncio.run(main())
