import os, socket, subprocess, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parent
with socket.socket() as s:
    s.bind(('127.0.0.1',0))
    port=s.getsockname()[1]
base=f'http://127.0.0.1:{port}'
env=os.environ.copy()
env.pop('COINGECKO_API_KEY',None)
env['PORT']=str(port)
server=subprocess.Popen(['node','live-server.mjs'],cwd=root,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    for _ in range(50):
        try:
            with urllib.request.urlopen(base+'/api/status',timeout=1): pass
            break
        except OSError: time.sleep(.1)
    else: raise RuntimeError('server unavailable')
    with sync_playwright() as p:
        edge=Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
        browser=p.chromium.launch(executable_path=str(edge),headless=True) if edge.exists() else p.chromium.launch(headless=True)
        try:
            out=root/'qa-local'
            out.mkdir(exist_ok=True)
            for width in [320,390,768,1024,1440]:
                page=browser.new_page(viewport={'width':width,'height':900},accept_downloads=True)
                errors=[]
                requests=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.on('request',lambda r:requests.append(r.url))
                page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base+'/') else route.abort())
                page.goto(base)
                expect(page.locator('#empty')).to_be_visible()
                page.locator('#load-demo').click()
                expect(page.locator('#status')).to_have_text('Synthetic demo loaded. Replay PASS.')
                expect(page.locator('#count')).to_have_text('4')
                expect(page.locator('#history-chart .chart-row')).to_have_count(3)
                expect(page.locator('#comparison')).to_contain_text('RPC supply change: -10.000000; reported supply change: 90.000000')
                expect(page.locator('#comparison')).to_contain_text('Arithmetic decomposition only; not causal attribution')
                expect(page.locator('#provenance')).to_contain_text('SYNTHETIC DEMO')
                expect(page.locator('#mint-result')).to_contain_text('same slot consistent')
                assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
                page.screenshot(path=str(out/f'workspace-demo-{width}.png'),full_page=True)
                page.locator('#entries button').nth(1).click()
                expect(page.locator('#pool-chart .chart-row')).to_have_count(2)
                page.locator('#card-details > summary').click()
                expect(page.locator('#card-readable')).to_contain_text('SYNTHETIC EXAMPLE')
                with page.expect_download() as dl:
                    page.locator('#card-download').click()
                assert 'SYNTHETIC EXAMPLE' in Path(dl.value.path()).read_text(encoding='utf-8')
                page.locator('#load-demo').click()
                expect(page.locator('#count')).to_have_text('4')
                assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
                assert not errors,errors
                assert all(url.startswith(base+'/') for url in requests),requests
                print(f'PASS {width}px: demo, history, pool context, card export, no duplicates, no external browser requests')
                page.close()
        finally: browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
