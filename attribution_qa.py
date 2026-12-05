"""Offline UI attribution checks. Provider responses are mocked unless a private receipt is passed."""
import json, os, socket, subprocess, time, urllib.request, sys, hashlib, base64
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
            page=browser.new_page(viewport={'width':390,'height':900})
            network=[]; errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:')) and not r.url.startswith(base+'/') else None)
            page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base+'/') or route.request.url.startswith('data:') else route.abort())
            page.goto(base)
            page.locator('#load-demo').click()
            expect(page.locator('#status')).to_have_text('Synthetic demo loaded. Replay PASS.')
            expect(page.locator('#market-logo-credit')).to_be_hidden()
            page.locator('#entries button').nth(1).click()
            expect(page.locator('#pool-logo-credit')).to_be_hidden()
            # Fixture-only branch simulation; not a market observation.
            r=json.loads((root/'synthetic-supply-b.json').read_text())
            pool=json.loads((root/'synthetic-pools.json').read_text())
            r.pop('synthetic');pool.pop('synthetic')
            bundle={'receipt':r,'context':{'mint':r['r']['mint'],'mintEvidence':{'status':'unavailable'},'poolEvidence':{'status':'captured','receipt':pool},'alignment':'unavailable','conclusion':'cause_unresolved'}}
            page.locator('#import-file').set_input_files({'name':'test-only.json','mimeType':'application/json','buffer':json.dumps(bundle).encode()})
            expect(page.locator('#import-status')).to_have_text('Imported. Replay PASS.')
            expect(page.locator('#market-logo-credit')).to_be_visible()
            expect(page.locator('#pool-logo-credit')).to_be_visible()
            expect(page.locator('#market-logo-link')).to_have_attribute('href','https://www.geckoterminal.com/')
            for id in ['market-logo','pool-logo']:
                expect(page.locator('#'+id)).to_have_js_property('naturalWidth',2003)
                src=page.locator('#'+id).get_attribute('src')
                assert hashlib.sha256(base64.b64decode(src.split(',',1)[1])).hexdigest()=='d905390653e780a737f73c6663423dc63587d092c7a8c8277ccea2ecb308f26a'
            if len(sys.argv)>1:
                page.locator('#import-file').set_input_files(str(Path(sys.argv[1]).resolve()))
                expect(page.locator('#import-status')).to_have_text('Imported. Replay PASS.')
                expect(page.locator('#market-attribution')).to_have_text('CoinGecko API (Analyst)')
                expect(page.locator('#market-logo-link')).to_have_attribute('href','https://www.coingecko.com/en/api')
                expect(page.locator('#market-logo')).to_have_js_property('naturalWidth',2003)
                print('Private Analyst receipt attribution: PASS')
            assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
            assert not errors,errors
            assert not network,network
            print('Synthetic hidden; mocked public context logos visible; official PNG hash verified; zero external requests')
        finally: browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
