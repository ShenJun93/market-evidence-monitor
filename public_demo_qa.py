from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parent
out=root/'qa-local'
out.mkdir(exist_ok=True)
with sync_playwright() as p:
    edge=Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
    browser=p.chromium.launch(executable_path=str(edge),headless=True) if edge.exists() else p.chromium.launch(headless=True)
    try:
        for width in [320,390,768,1024,1440]:
            ctx=browser.new_context(viewport={'width':width,'height':900},accept_downloads=True,offline=True)
            page=ctx.new_page()
            errors=[]
            network=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:')) else None)
            page.goto((root/'public-demo/index.html').as_uri())
            expect(page.locator('#empty')).to_be_visible()
            for i,heading in enumerate(['Freeze a pool-ranked token sample','Compare quantities without asserting equivalence','Check a later finalized RPC observation','Reconcile the observed reduction']):
                page.locator(f'[data-wf="{i}"]').click()
                expect(page.locator(f'[data-wf-panel="{i}"]')).to_be_visible()
                expect(page.locator(f'[data-wf-panel="{i}"] h3')).to_have_text(heading)
                assert page.locator('[data-wf-panel]:visible').count()==1
                assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
            expect(page.locator('[data-wf-panel="3"]')).to_contain_text('Unexplained atomic reduction')
            expect(page.locator('[data-wf-panel="3"]')).to_contain_text('250')
            page.locator('[data-wf="0"]').click()
            page.locator('#load-demo').click()
            expect(page.locator('#status')).to_have_text('Synthetic demo loaded. Build replay PASS.')
            expect(page.locator('#count')).to_have_text('4')
            expect(page.locator('#history-chart .chart-row')).to_have_count(3)
            expect(page.locator('#comparison')).to_contain_text('RPC supply change: -10.000000; reported supply change: 90.000000')
            expect(page.locator('#comparison')).to_contain_text('Arithmetic decomposition only; not causal attribution')
            expect(page.locator('#provenance')).to_contain_text('SYNTHETIC DEMO')
            expect(page.locator('#mint-result')).to_contain_text('same slot consistent')
            assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
            if width in [390,1440]: page.screenshot(path=str(out/f'public-demo-{width}.png'),full_page=True)
            page.locator('#entries button').nth(1).click()
            expect(page.locator('#pool-chart .chart-row')).to_have_count(2)
            page.locator('#card-details > summary').click()
            with page.expect_download() as d:
                page.locator('#card-download').click()
            assert 'SYNTHETIC EXAMPLE' in Path(d.value.path()).read_text(encoding='utf-8')
            with page.expect_download() as d:
                page.locator('#context-download').click()
            assert '"synthetic": true' in Path(d.value.path()).read_text(encoding='utf-8')
            page.locator('#load-demo').click()
            expect(page.locator('#count')).to_have_text('4')
            assert not errors,errors
            assert not network,network
            print(f'PASS {width}px: offline static demo; history, context, card and bundle downloads; zero HTTP requests')
            ctx.close()
    finally: browser.close()
