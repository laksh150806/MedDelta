"""Exercise the paired-negation review gate using a fictional record in Chromium."""
import json
import shutil
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright


def events(page):
    with page.expect_download() as download:
        page.locator('#export-button').click()
    report = json.loads(Path(download.value.path()).read_text())
    return [event for item in report['comparison']['items'] for event in item['events']
            if event['docTitle'] == 'Fictional clarification']


with sync_playwright() as playwright:
    chromium = shutil.which('chromium')
    browser = playwright.chromium.launch(headless=True, executable_path=chromium)
    page = browser.new_page()
    requests, errors = [], []
    page.on('request', lambda req: requests.append((req.method, urlparse(req.url).hostname)))
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://localhost:3000')
    source = 'Do not stop Examplemed. Continue Examplemed 250 mcg orally daily.'
    page.locator('#add-record').click()
    page.locator('#record-title').fill('Fictional clarification')
    page.locator('#record-date').fill('2026-10-01')
    page.locator('#record-text').fill(source)
    page.get_by_role('button', name='Save & compare').click()
    assert events(page) == []
    page.get_by_role('tab', name='Source records').click()
    card = page.locator('.record-card').filter(has_text='Fictional clarification')
    card.get_by_role('button', name='Review extraction').click()
    assert page.locator('[data-field="action"]').input_value() == 'continue'
    assert not page.locator('[data-confirm]').is_checked()
    page.locator('#extraction-reviewer').fill('Fictional software test')
    page.locator('[data-confirm]').check()
    page.get_by_role('button', name='Save confirmed fields').click()
    event, = events(page)
    assert event['source'] == source and event['action'] == 'continue'
    assert event['extraction'] == 'human-confirmed'
    assert all(method in ('GET', 'HEAD') and host == 'localhost' for method, host in requests)
    assert not errors, errors
    browser.close()
    print('Paired negation, confirmation gate, original evidence and local requests passed.')
