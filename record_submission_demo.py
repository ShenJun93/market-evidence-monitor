"""Record genuine browser interactions in an isolated offline synthetic demo."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json,time,subprocess
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'qa-local'/'video-p85b'
OUT.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    edge=Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
    browser=p.chromium.launch(executable_path=str(edge),headless=True) if edge.exists() else p.chromium.launch(headless=True)
    ctx=browser.new_context(viewport={'width':1600,'height':900},offline=True,accept_downloads=True,record_video_dir=str(OUT),record_video_size={'width':1600,'height':900})
    page=ctx.new_page()
    network=[];errors=[];marks=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:')) else None)
    start=time.monotonic()
    def mark(title,caption):
        marks.append({'at':round(time.monotonic()-start,2),'title':title,'caption':caption})
        print(title,flush=True)
    def hold(ms): page.wait_for_timeout(ms)
    def click(locator):
        locator.scroll_into_view_if_needed()
        box=locator.bounding_box()
        page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2,steps=12)
        hold(100)
        locator.click()
    page.goto((ROOT/'public-demo/index.html').as_uri())
    page.add_style_tag(content='*{scroll-behavior:smooth} .demo-pointer{position:fixed;z-index:99999;width:22px;height:22px;border:3px solid #8ce0cb;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%);box-shadow:0 0 0 3px #0b1118}')
    page.evaluate("""()=>{const d=document.createElement('div');d.className='demo-pointer';document.body.append(d);document.addEventListener('mousemove',e=>{d.style.left=e.clientX+'px';d.style.top=e.clientY+'px'});}""")
    mark('01 / Explore','Synthetic examples only. No API key, wallet or network requests.')
    hold(1000)
    for i,title,caption in [
        (0,'02 / Discover','Analyst Megafilter screens pools. Freeze a sample before capture.'),
        (1,'03 / Detect','Different reported quantities alone do not establish provider error.'),
        (2,'04 / Investigate','Compare separate finalized RPC observations.'),
        (3,'05 / Reconcile','Invented burn equals the RPC supply reduction. Not a cross-provider explanation.')
    ]:
        click(page.locator(f'[data-wf="{i}"]'))
        expect(page.locator(f'[data-wf-panel="{i}"]')).to_be_visible()
        mark(title,caption)
        hold(1000)
    page.screenshot(path=str(OUT/'guided-reconciliation.png'))
    click(page.locator('#load-demo'))
    expect(page.locator('#status')).to_have_text('Synthetic demo loaded. Build replay PASS.')
    mark('06 / Compare','Compare finalized mint supply with reported supply. The definitions and update times may differ.')
    hold(1000)
    page.locator('#history-chart').scroll_into_view_if_needed()
    expect(page.locator('#history-chart .chart-row')).to_have_count(3)
    expect(page.locator('#comparison')).to_contain_text('RPC supply change: -10.000000; reported supply change: 90.000000')
    mark('07 / Compare observations','Separate changes in RPC and reported supply. Arithmetic decomposition does not establish causation.')
    hold(1000)
    page.locator('#mint-result').scroll_into_view_if_needed()
    expect(page.locator('#mint-result')).to_contain_text('same slot consistent')
    mark('08 / Check context','Same-slot mint consistency is an internal RPC check, not independent corroboration.')
    hold(1000)
    click(page.locator('#entries button').nth(1))
    expect(page.locator('#pool-chart .chart-row')).to_have_count(2)
    page.locator('#pool-chart').scroll_into_view_if_needed()
    mark('09 / Scope liquidity','A separate synthetic mint: reserve shares describe one returned page, not the whole market.')
    hold(1000)
    click(page.locator('#card-details > summary'))
    page.locator('#card-readable').scroll_into_view_if_needed()
    mark('10 / Export research','The card records exact observations, limitations, sources and receipt references.')
    hold(1000)
    with page.expect_download() as d: click(page.locator('#card-download'))
    assert 'SYNTHETIC EXAMPLE' in Path(d.value.path()).read_text(encoding='utf8')
    with page.expect_download() as d: click(page.locator('#context-download'))
    bundle=json.loads(Path(d.value.path()).read_text(encoding='utf8'))
    assert bundle['receipt']['synthetic'] is True
    (OUT/'synthetic-export.json').write_text(json.dumps(bundle),encoding='utf8')
    mark('11 / Preserve evidence','Research card and investigation bundle downloaded. Verify the bundle locally.')
    hold(1000)
    assert not errors,errors
    assert not network,network
    video=page.video
    ctx.close()
    video.save_as(str(OUT/'interaction.webm'))
    browser.close()
    (OUT/'marks.json').write_text(json.dumps(marks,indent=2),encoding='utf8')
    print('Actual browser recording saved; downloads PASS; zero HTTP requests',flush=True)