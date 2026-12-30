"""Local evidence review and export boundaries. Only fictional examples."""
import json
import shutil
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright


def download(page, selector):
    with page.expect_download() as data:
        page.locator(selector).click()
    return json.loads(Path(data.value.path()).read_text())


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    errors, requests = [], []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('request', lambda req: requests.append((req.method, urlparse(req.url).hostname)))
    page.goto('http://localhost:3000')
    text = 'Do not stop Norevo; hold Virelo if the check fails.'
    page.locator('#add-record').click()
    page.locator('#record-title').fill('Span test')
    page.locator('#record-date').fill('2026-12-20')
    page.locator('#record-text').fill(text)
    page.get_by_role('button', name='Save & compare').click()
    page.get_by_role('tab', name='Source records').click()
    card = page.locator('.record-card').filter(has_text='Span test')
    card.get_by_role('button', name='Review extraction').click()
    page.locator('#span-review summary').click()
    panel = page.locator('#span-review')
    assert 'negated' in panel.inner_text() and 'conditional' in panel.inner_text()
    assert panel.locator('select').input_value() == 'pending'
    assert panel.evaluate('(el)=>el.scrollWidth<=el.clientWidth')
    panel.locator('select').select_option('confirmed')
    page.locator('#extraction-reviewer').fill('Span fixture')
    page.get_by_role('button', name='Save confirmed fields').click()
    data = download(page, '#export-button')
    doc = next(d for d in data['records'] if d['title'] == 'Span test')
    span, = doc['extractionReview']['spanReview']
    assert span['schema'] == 'meddelta-spans-v1' and span['confirmation'] == 'confirmed'
    assert span['text'] == text and len(span['mentions']) == 2
    assert not any(e['docId'] == doc['id'] for i in data['comparison']['items'] for e in i['events'])
    result = download(page, '#counts-button')
    assert set(result) == {'application','version','scope','blocked','issues','counts'}
    assert 'Norevo' not in str(result) and 'Span fixture' not in str(result)
    assert not errors, errors
    assert all(m in ('GET', 'HEAD') and host == 'localhost' for m, host in requests), requests
    print('Mobile evidence spans, independent confirmation, timeline isolation and minimal export passed.')
    browser.close()
