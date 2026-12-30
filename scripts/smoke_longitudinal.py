"""Exercise evidence decisions, review isolation and protected export with fictional sources."""
import json, shutil, statistics
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=shutil.which('chromium'))
    page=browser.new_page(viewport={'width':390,'height':844})
    requests=[];errors=[]
    page.on('request',lambda r:requests.append((r.method,urlparse(r.url).hostname)))
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://localhost:3000')
    times=page.evaluate("""async ()=>{
      const samples=[];
      for(let i=0;i<15;i++){
        const start=performance.now();
        document.getElementById('history-open').click();
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        samples.push(performance.now()-start);
        document.getElementById('history-lab').close();
      }
      return samples;
    }""")
    print('Chromium',browser.version,'15 mobile opens, two-frame median/max ms',statistics.median(times),max(times))
    page.locator('#history-open').click()
    lab=page.locator('#history-lab')
    assert lab.locator('mark').count()>3
    editor=lab.locator('#pair-edit')
    editor.locator('summary').click()
    editor.locator('button').click()
    assert 'overlap' in editor.inner_text() and 'withhold' in editor.inner_text()
    editor.locator('input').first.fill('2027-02')
    editor.locator('button').click()
    assert 'restarts' in editor.inner_text()
    editor.locator('summary').click()
    def section(name):
        lab.locator('[data-panel="'+name+'"]').click()
        assert lab.evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
    section('links')
    lab.locator('#history-reviewer').fill('Fixture A')
    card=lab.locator('.history-card.derived').first
    card.get_by_text('Confirm documentary link').click()
    assert 'both source' in lab.locator('[role=status]').inner_text()
    for detail in card.locator('details').all():
        detail.locator('summary').click()
        detail.get_by_text('Check transcription').click()
    card.get_by_text('Confirm documentary link').click()
    assert 'checked' in card.locator('.history-state').inner_text()
    lab.locator('select').select_option('unresolved')
    assert not lab.get_by_text('Confirm documentary link').count()
    section('identity')
    lab.get_by_text('Flag identity for review').first.click()
    section('study')
    lab.locator('select').select_option('2')
    assert '127/200' in lab.inner_text()
    page.keyboard.press('Escape')
    with page.expect_download() as d:page.locator('#export-button').click()
    assert 'longitudinal' not in json.loads(Path(d.value.path()).read_text())
    page.locator('#protected-launch').click()
    password='fictional passphrase for automation'
    for field in ['password','repeat']: page.locator('#protected-'+field).fill(password)
    with page.expect_download() as encrypted:page.locator('#protected-submit').click()
    data=Path(encrypted.value.path()).read_bytes()
    assert b'Fixture A' not in data
    page.locator('#protected-launch').click()
    page.locator('#protected-file').set_input_files(dict(name='case.mdx',mimeType='application/octet-stream',buffer=data))
    page.locator('#protected-password').fill(password)
    with page.expect_download() as plain:page.locator('#protected-submit').click()
    review=json.loads(Path(plain.value.path()).read_text())['longitudinal']
    assert review['decisions'][2]['decision']=='checked'
    assert review['decisions'][-1]['decision']=='identity unresolved'
    assert all(e['confirmation']=='pending' for e in review['graph']['links'])
    page.locator('#add-record').click()
    page.locator('#record-title').fill('Untrusted')
    page.locator('#record-date').fill('2029-01-01')
    page.locator('#record-text').fill('<b>Example only</b> Stop Meravo.')
    page.get_by_role('button',name='Save & compare').click()
    page.locator('#history-open').click()
    assert lab.locator('#history-reviewer').input_value()==''
    assert 'unsafe content' in lab.inner_text()
    section('links')
    assert not lab.get_by_text('Confirm documentary link').count()
    assert not page.evaluate('localStorage.length || sessionStorage.length')
    assert not errors,errors
    assert all(m=='GET' and host=='localhost' for m,host in requests)
    print('Evidence highlighting, review, rejection boundaries, protected copy, stale reset and local processing passed.')
    browser.close()
