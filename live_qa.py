import json, os, socket, subprocess, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parent
out=root/'qa-local'
out.mkdir(exist_ok=True)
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
            with urllib.request.urlopen(base+'/api/status',timeout=1) as r:
                assert json.load(r)['analystEnabled'] is False
            break
        except OSError:
            if server.poll() is not None: raise RuntimeError('Server exited')
            time.sleep(.1)
    else: raise RuntimeError('Server unavailable')
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',headless=True)
        try:
            context=browser.new_context(viewport={'width':390,'height':900},accept_downloads=True)
            page=context.new_page()
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(base)
            page.get_by_role('button',name='Capture evidence').click()
            expect(page.locator("#status")).to_have_text("Capture complete. Replay PASS.",timeout=25000)
            assert page.locator('#result').is_visible()
            assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
            page.get_by_text('Inspect raw evidence',exact=True).click()
            assert page.locator('#raw').is_visible()
            with page.expect_download() as d:
                page.get_by_role('button',name='Download receipt JSON').click()
            path=out/'live-capture.json'
            d.value.save_as(path)
            subprocess.run(['node','replay.mjs',str(path)],cwd=root,check=True)
            x=json.loads(path.read_text(encoding='utf-8'))
            assert x['g']['source']=='geckoterminal_public'
            assert x['r']['mint']==page.locator('#mint').input_value()
            assert page.locator('#context-result').is_visible()
            with page.expect_download() as bundle:
                page.get_by_role('button',name='Download investigation bundle').click()
            bundle_path=out/'live-investigation.json'
            bundle.value.save_as(bundle_path)
            b=json.loads(bundle_path.read_text(encoding='utf-8'))
            assert b['receipt']==x
            assert b['context']['mint']==x['r']['mint']
            assert b['context']['mintEvidence']['status']=='captured', b['context']['mintEvidence']['status']
            assert b['context']['poolEvidence']['status']=='captured', b['context']['poolEvidence']['status']
            subprocess.run(['node','--input-type=module','-e',"import {readFileSync} from 'node:fs';import {verify} from './replay.mjs';import {verifyMint} from './mint-evidence.mjs';import {verifyPools} from './pool-evidence.mjs';const b=JSON.parse(readFileSync(process.argv[1],'utf8'));const c=b.context;const ok=verify(b.receipt).ok&&verifyMint(c.mintEvidence.receipt)&&verifyPools(c.poolEvidence.receipt)&&[c.mint,c.mintEvidence.receipt.mint,c.poolEvidence.receipt.mint].every(m=>m===b.receipt.r.mint);if(!ok)process.exit(1);console.log(JSON.stringify({bundleReplay:ok,mintAssessment:c.mintEvidence.receipt.result.assessment,pools:c.poolEvidence.receipt.result.accepted,alignment:c.alignment}));",str(bundle_path)],cwd=root,check=True)
            page.get_by_text('Inspect raw evidence',exact=True).click()
            page.screenshot(path=str(out/'live-390.png'),full_page=True)
            assert not errors, errors
            assert page.locator('#count').inner_text()=='1'
            page.wait_for_timeout(2100)
            page.locator('#context').uncheck()
            page.get_by_role('button',name='Capture evidence').click()
            expect(page.locator('#status')).to_have_text('Capture complete. Replay PASS.',timeout=25000)
            assert page.locator('#count').inner_text()=='2'
            assert 'Change in observed difference' in page.locator('#comparison').inner_text()
            assert page.locator('#context-result').is_hidden()
            page.locator('#entries button').last.click()
            assert page.locator('#context-result').is_visible()
            assert page.locator('#time').inner_text()==x['capturedAt']
            assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
            page.screenshot(path=str(out/'workspace-390.png'),full_page=True)
            page.set_viewport_size({'width':1440,'height':900})
            assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
            page.screenshot(path=str(out/'workspace-1440.png'),full_page=True)
            print(json.dumps({'session_history':'PASS','compare_same_mint':'PASS','restore_context':'PASS','viewport_widths':[390,1440]}))
            assert page.locator('#history-chart .chart-row').count()==2
            assert page.locator('#pool-chart .chart-row').count()>0
            page.reload()
            expect(page.locator('#count')).to_have_text('0')
            page.locator('#import-file').set_input_files(str(bundle_path))
            expect(page.locator('#import-status')).to_have_text('Imported. Replay PASS.')
            assert page.locator('#context-result').is_visible()
            assert page.locator('#time').inner_text()==x['capturedAt']
            page.locator('#import-file').set_input_files(str(bundle_path))
            expect(page.locator('#import-status')).to_have_text('Already in session. Replay PASS.')
            assert page.locator('#count').inner_text()=='1'
            page.locator('#import-file').set_input_files(str(root/'synthetic-supply-a3.json'))
            expect(page.locator('#import-status')).to_have_text('Imported. Replay PASS.')
            assert page.locator('#count').inner_text()=='2'
            page.locator('#entries button').first.click()
            assert page.locator('#history-chart .chart-row').count()==1
            assert 'No earlier comparable observation' in page.locator('#comparison').inner_text()
            b['context']['conclusion']='tampered'
            page.locator('#import-file').set_input_files({'name':'tampered.json','mimeType':'application/json','buffer':json.dumps(b).encode()})
            expect(page.locator('#import-status')).to_have_text('Receipt or bundle replay failed')
            assert page.locator('#count').inner_text()=='2'
            page.set_viewport_size({'width':390,'height':900})
            assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
            page.screenshot(path=str(out/'import-chart-390.png'),full_page=True)
            print(json.dumps({'import_bundle':'PASS','duplicate':'PASS','chronological_history':'PASS','chart':'PASS','tampered_bundle':'REJECTED'}))
            page.locator('#mint').fill('bad')
            page.get_by_role('button',name='Capture evidence').click()
            expect(page.locator("#status")).to_have_text("Invalid mint or source")
            assert page.locator('#result').is_hidden()
            page.get_by_role('link',name='Open offline evidence demo').click()
            assert page.get_by_role('heading',name='Supply investigation',exact=True).is_visible()
            assert not errors, errors
            print(json.dumps({'live_browser':'PASS','source':x['g']['source'],'slot':x['r']['slot'],'assessment':x['result'],'download_replay':'PASS','invalid_mint':'PASS','offline_demo':'PASS','page_errors':len(errors)}))
        finally: browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
