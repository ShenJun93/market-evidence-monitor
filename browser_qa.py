"""Local offline report QA; uses a fresh test-only Chromium context."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'qa-local'
OUT.mkdir(exist_ok=True)
results=[]
with sync_playwright() as p:
    edge=Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
    browser=p.chromium.launch(executable_path=str(edge),headless=True) if edge.exists() else p.chromium.launch(headless=True)
    try:
        for width in [320,390,768,1440]:
            context=browser.new_context(viewport={'width':width,'height':900},offline=True)
            page=context.new_page()
            errors=[]
            page.on('pageerror',lambda error: errors.append(str(error)))
            page.goto((ROOT/'report.html').as_uri())
            assert page.get_by_role('heading',name='Market Evidence Monitor',exact=True).count()==1
            assert page.get_by_role('heading',name='Liquidity evidence',exact=True).count()==1
            assert page.get_by_role('heading',name='Supply investigation',exact=True).count()==1
            assert page.get_by_role('heading',name='Cause unresolved',exact=True).is_visible()
            mint=page.locator('#mint-evidence > summary')
            mint.focus()
            page.keyboard.press('Enter')
            assert mint.evaluate('(s)=>s.parentElement.open')
            assert page.get_by_text('Mint capture replay: PASS',exact=False).is_visible()
            mint.click()
            assert page.locator('article').count()==4
            assert page.locator('article').filter(has_text='Receipt rejected').count()==0
            overflow=page.evaluate('document.documentElement.scrollWidth - innerWidth')
            assert overflow<=1, f'{width}: initial horizontal overflow {overflow}'
            summary=page.locator('article').first.locator('summary').first
            summary.focus()
            page.keyboard.press('Enter')
            assert summary.evaluate('(s)=>s.parentElement.open')
            page.locator('article').first.locator('details details summary').click()
            assert page.locator('article').first.locator('details details').evaluate('(d)=>d.open')
            assert page.evaluate('document.documentElement.scrollWidth - innerWidth')<=1, f'{width}: expanded overflow'
            pool=page.locator('#liquidity summary').first
            pool.click()
            assert pool.evaluate('(s)=>s.parentElement.open')
            assert page.get_by_text('Pool replay: PASS',exact=True).is_visible()
            assert not errors, errors
            page.screenshot(path=str(OUT/f'report-{width}.png'),full_page=True)
            results.append({'width':width,'offline':True,'overflow':overflow,'keyboard':True,'pool_details':True,'page_errors':len(errors)})
            context.close()
    finally:
        browser.close()
(OUT/'results.json').write_text(json.dumps(results,indent=2),encoding='utf-8')
print(json.dumps(results))
