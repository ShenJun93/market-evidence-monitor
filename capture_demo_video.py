"""Capture actual static-viewer states for a local captioned demo; no provider requests."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'qa-local'/'video-p73'
OUT.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    edge=Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
    browser=p.chromium.launch(executable_path=str(edge),headless=True) if edge.exists() else p.chromium.launch(headless=True)
    try:
        ctx=browser.new_context(viewport={'width':1600,'height':900},offline=True,accept_downloads=True)
        page=ctx.new_page()
        errors=[]; network=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:network.append(r.url) if r.url.startswith(('https:','http:')) else None)
        page.goto((ROOT/'public-demo/index.html').as_uri())
        def snap(name):
            page.screenshot(path=str(OUT/(name+'.png')),animations='disabled')
        snap('01-start')
        page.locator('#load-demo').click()
        expect(page.locator('#status')).to_have_text('Synthetic demo loaded. Build replay PASS.')
        expect(page.locator('#history-chart .chart-row')).to_have_count(3)
        snap('02-supply')
        page.locator('#history-chart').scroll_into_view_if_needed()
        snap('03-history')
        page.locator('#mint-result').scroll_into_view_if_needed()
        expect(page.locator('#mint-result')).to_contain_text('same slot consistent')
        snap('04-mint')
        page.locator('#entries button').nth(1).click()
        expect(page.locator('#pool-chart .chart-row')).to_have_count(2)
        page.locator('#pool-chart').scroll_into_view_if_needed()
        snap('05-liquidity')
        page.locator('#card-details summary').click()
        page.locator('#evidence-card').scroll_into_view_if_needed()
        snap('06-card')
        with page.expect_download() as dl: page.locator('#card-download').click()
        card=Path(dl.value.path()).read_text(encoding='utf8')
        assert 'SYNTHETIC EXAMPLE' in card
        with page.expect_download() as dl: page.locator('#context-download').click()
        bundle=json.loads(Path(dl.value.path()).read_text(encoding='utf8'))
        assert bundle['receipt']['synthetic'] is True
        (OUT/'synthetic-export.json').write_text(json.dumps(bundle),encoding='utf8')
        assert not errors,errors
        assert not network,network
        print('Six real browser states captured; card and bundle download PASS; zero HTTP requests')
    finally: browser.close()
