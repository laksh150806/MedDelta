"""Only fictional data, with a real browser worker and checked model."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, shutil
from urllib.parse import urlparse

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=shutil.which('chromium'))
    page=browser.new_page(viewport={'width':390,'height':844})
    requests=[];errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:requests.append((r.method,urlparse(r.url).hostname)))
    page.goto('http://localhost:3000')
    page.locator('#add-record').click()
    page.locator('#record-title').fill('Hybrid fixture')
    page.locator('#record-date').fill('2026-12-12')
    page.locator('#record-text').fill('Do not stop Zelve; hold Norevo.')
    page.get_by_role('button',name='Save & compare').click()
    page.get_by_role('tab',name='Source records').click()
    card=page.locator('.record-card').filter(has_text='Hybrid fixture')
    card.get_by_role('button',name='Review extraction').click()
    panel=page.locator('#hybrid-review')
    panel.locator('summary').click()
    panel.locator('button').click()
    panel.locator('select').wait_for(timeout=20000)
    assert panel.locator('select').input_value()=='pending'
    assert 'negation' in panel.inner_text()
    assert panel.evaluate('(el)=>el.scrollWidth<=el.clientWidth')
    panel.locator('select').select_option('confirmed')
    page.locator('#extraction-reviewer').fill('Software fixture')
    page.get_by_role('button',name='Save confirmed fields').click()
    with page.expect_download() as d:page.locator('#export-button').click()
    data=json.loads(Path(d.value.path()).read_text())
    record=next(r for r in data['records'] if r['title']=='Hybrid fixture')
    proposal,=record['extractionReview']['hybridReview']
    assert proposal['mentions'][1]['name']['confirmation']=='confirmed'
    assert proposal['mentions'][0]['negation']['original']=='Do not'
    assert not any(e['docId']==record['id'] for i in data['comparison']['items'] for e in i['events'])
    page.locator('#protected-launch').click()
    phrase='fictional browser test phrase'
    page.locator('#protected-password').fill(phrase)
    page.locator('#protected-repeat').fill(phrase)
    with page.expect_download() as enc:page.locator('#protected-submit').click()
    encrypted=Path(enc.value.path()).read_bytes()
    assert encrypted.startswith(b'MDX1') and b'Hybrid fixture' not in encrypted
    page.locator('#protected-launch').click()
    page.locator('#protected-file').set_input_files(dict(name='report.mdx',mimeType='application/octet-stream',buffer=encrypted))
    page.locator('#protected-password').fill(phrase)
    with page.expect_download() as plain:page.locator('#protected-submit').click()
    assert json.loads(Path(plain.value.path()).read_text())['records']==data['records']
    assert not errors,errors
    assert all(method=='GET' and host=='localhost' for method,host in requests)
    print('Local transformer, human confirmation, mobile rendering and timeline isolation passed.')
    browser.close()
