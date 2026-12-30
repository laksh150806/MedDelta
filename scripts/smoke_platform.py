"""A disposable installation with fictional simulated roles only."""
import os, tempfile, subprocess, shutil, time, statistics
from pathlib import Path
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as root,sync_playwright() as p:
    url='http://127.0.0.1:3217/lab/index.html'
    server=subprocess.Popen(['node','platform/main.mjs'],env=dict(os.environ,MEDDELTA_HOME=root))
    try:
        key=Path(root)/'operator.token'
        for i in range(100):
            if key.exists():break
            time.sleep(.05)
        assert server.poll() is None
        browser=p.chromium.launch(executable_path=shutil.which('chromium'))
        page=browser.new_page(viewport={'width':390,'height':844})
        page.set_default_timeout(8000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:errors.append('foreign request') if not r.url.startswith(url.split('/lab')[0]+'/') else None)
        def button(name):
            page.get_by_role('button',name=name,exact=True).first.click()
            page.locator('#status').get_by_text('Updated locally.',exact=True).wait_for()
        def login(token,mode='Connect'):
            page.goto(url)
            page.locator('#token').fill(token)
            button(mode)
        def issue(role):
            page.get_by_role('combobox',name='Role').select_option(role)
            button('Issue role token')
            return page.locator('#secret').inner_text()
        login(key.read_text(),'Create workspace')
        developer=page.locator('#secret').inner_text()
        button('Dismiss token')
        button('Append documents')
        assert page.locator('article blockquote').count()==6
        button('Mark checked')
        page.get_by_label('Source ID').fill('d1')
        times=[]
        for i in range(8):
            start=time.perf_counter()
            button('Search evidence')
            page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
            times.append(round((time.perf_counter()-start)*1000,1))
        print('Chromium',browser.version,'mobile query interaction incl Playwright and two frames ms',statistics.median(times),max(times))
        button('Run experiment')
        assert page.locator('canvas').count()==8
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        with page.expect_download() as download:button('Export plaintext research report')
        assert developer not in Path(download.value.path()).read_text()
        page.get_by_label('Backup passphrase').fill('temporary passphrase')
        with page.expect_download() as saved:button('Download encrypted backup')
        assert 'Meravo' not in Path(saved.value.path()).read_text()
        author=issue('author')
        login(author)
        button('Submit case')
        login(developer)
        judges=[issue(x) for x in ['left','right','adjudicator']]
        for token in judges:
            login(token)
            assert page.locator('canvas').count()==0 and 'reference' not in page.locator('body').inner_text().lower()
            page.get_by_label('Correction seconds').fill('12')
            page.get_by_label('Evidence and uncertainty rationale').fill('<img src=x onerror=alert(1)>')
            button('Lock independent judgment')
        assert page.locator('img').count()==0
        page.get_by_label('Correction seconds').fill('20')
        page.get_by_label('Evidence and uncertainty rationale').fill('No consensus claimed')
        button('Lock adjudication')
        assert page.evaluate('localStorage.length+sessionStorage.length')==0
        assert not errors,errors
        browser.close()
        print('Local session, evidence, runs, export, simulated blinding and adjudication passed.')
    finally:
        server.terminate()
        server.wait()
