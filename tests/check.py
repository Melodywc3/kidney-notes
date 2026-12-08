"""開啟 index.html，檢查 JS 錯誤、圖片載入、題目數量，並輸出截圖到 tests/out/。
用法：python tests/check.py   （需要 pip install playwright && playwright install chromium）"""
import asyncio, pathlib, sys
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'tests' / 'out'

async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
        await pg.goto((ROOT / 'index.html').as_uri())
        await pg.wait_for_timeout(800)
        nq = await pg.locator('.q').count()
        ng = await pg.locator('.gal figure').count()
        broken = await pg.evaluate("""async()=>{const imgs=[...document.querySelectorAll('.gal img')];
          for(const i of imgs){i.loading='eager'}
          await Promise.all(imgs.map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));
          return imgs.filter(i=>!i.naturalWidth).map(i=>i.getAttribute('src'))}""")
        await pg.screenshot(path=str(OUT / 'top.png'))
        for sid in ['s2', 's5', 's9']:
            await pg.evaluate(f"document.getElementById('{sid}').scrollIntoView()")
            await pg.wait_for_timeout(200)
            await pg.screenshot(path=str(OUT / f'{sid}.png'))
        await pg.set_viewport_size({'width': 390, 'height': 844})
        await pg.screenshot(path=str(OUT / 'mobile.png'))
        await b.close()
    print(f'題目 {nq}、共筆圖 {ng}、載入失敗 {len(broken)}、錯誤 {len(errors)}')
    for x in broken + errors: print('  ', x)
    sys.exit(1 if broken or errors else 0)

asyncio.run(main())
