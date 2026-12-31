"""Ninth suite. Isolated browser-only session with real local OCR."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'))
    context=browser.new_context(viewport={'width':390,'height':844})
    origin='http://127.0.0.1:3000/'
    errors=[]
    def guard(route):
        if route.request.url.startswith(origin) and route.request.method in ('GET','HEAD'):
            route.continue_()
        else:
            errors.append('Unexpected request')
            route.abort()
    context.route('**/*',guard)
    page=context.new_page()
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto(origin)
    page.locator('#add-record').click()
    page.locator('#sample-scan').click()
    choice=page.get_by_label('Reading order')
    assert choice.input_value()=='original'
    choice.select_option('geometry')
    page.locator('#pdf-ocr').click()
    page.locator('[data-ocr-key]').first.wait_for(timeout=120000)
    assert page.locator('#pdf-apply').is_disabled()
    assert not page.locator('[data-pdf-key]:checked').count()
    assert not page.locator('#pdf-checked').is_checked()
    page.locator('#pdf-warnings summary').click()
    assert 'OCR' in page.locator('#pdf-warnings').inner_text()
    assert page.evaluate('localStorage.length+sessionStorage.length')==0
    assert not errors,errors
    print('Experimental layout, review gate and loopback-only OCR verified.',browser.version)
    browser.close()
