import os, socket, subprocess, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parent
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0))
    port=sock.getsockname()[1]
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
            page=browser.new_page(viewport={'width':390,'height':900},accept_downloads=True)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base+'/') else route.abort())
            page.goto(base)
            page.locator('#import-file').set_input_files(str(root/'synthetic-supply-a3.json'))
            expect(page.locator('#import-status')).to_have_text('Imported. Replay PASS.')
            page.get_by_text('Evidence Card — research summary',exact=True).click()
            expect(page.locator('#card-readable')).to_contain_text('SYNTHETIC EXAMPLE')
            expect(page.locator('#card-readable')).to_contain_text('-20.000000 token units')
            with page.expect_download() as dl:
                page.get_by_role('button',name='Download research card').click()
            downloaded=Path(dl.value.path()).read_text(encoding='utf-8')
            assert downloaded==page.locator('#evidence-card').text_content() or downloaded.strip()==page.locator('#evidence-card').text_content().strip()
            assert '{"result":' not in downloaded
            assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
            assert not errors,errors
            print('Evidence Card synthetic import/display/download: PASS; external requests blocked')
        finally: browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
