import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1600, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:3999/deck.html'); await pg.wait_for_timeout(1500)
        n = await pg.locator('.slide').count()
        for k in range(n):
            await pg.goto(f'http://localhost:3999/deck.html#{k+1}'); await pg.wait_for_timeout(700)
            # 넘침 확인
            over = await pg.evaluate("""() => { const s = document.querySelector('.slide.on'); const r = s.getBoundingClientRect(); let bad = [];
              s.querySelectorAll('*').forEach(e => { if (e.closest('.notes')) return; const q = e.getBoundingClientRect(); if (q.width && (q.bottom > r.bottom - 20 || q.right > r.right + 1)) bad.push(e.tagName + '.' + e.className + ' ' + Math.round(q.bottom)); }); return bad.slice(0, 5); }""")
            print(k + 1, 'overflow:', over)
            await pg.screenshot(path=f'dev/shots/deck_{k+1}.png')
        await pg.keyboard.press('n'); await pg.wait_for_timeout(300); await pg.screenshot(path='dev/shots/deck_notes.png')
        print('errors', errs); await b.close()
asyncio.run(main())
