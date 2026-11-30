import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1600, 'height': 900})
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        for k in [2, 5, 7, 9]:
            await pg.goto(f'http://localhost:3999/deck.html#{k}'); await pg.wait_for_timeout(800)
            await pg.screenshot(path=f'dev/shots/deck_{k}.png')
        await pg.goto('http://localhost:3999/deck.html#1'); await pg.wait_for_timeout(500)
        pr = await ctx.new_page(); await pr.set_viewport_size({'width': 1200, 'height': 760}); pr.on('pageerror', lambda e: errs.append(str(e)))
        await pr.goto('http://localhost:3999/deck.html?presenter#1'); await pr.wait_for_timeout(500)
        await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(500)
        print('audience', pg.url, 'presenter', pr.url)
        await pr.keyboard.press('ArrowRight'); await pr.wait_for_timeout(500)
        print('after presenter next: audience', pg.url)
        await pr.screenshot(path='dev/shots/deck_presenter.png')
        print('errors', errs); await b.close()
asyncio.run(main())
