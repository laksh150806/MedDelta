import {readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const read = name => readFileSync(new URL('../' + name, import.meta.url));
const historical = JSON.parse(read('research/v0.5.json'));
function check(files, prefix = '', description = 'historical v0.5') {
  for (const [file, hash] of Object.entries(files)) {
    assert.equal(createHash('sha256').update(read(prefix + file)).digest('hex'), hash, prefix + file);
  }
  console.log(Object.keys(files).length, prefix || description, 'files verified');
}
check(historical.sha256);
check(JSON.parse(read('research/frozen.json')), '', 'Phase 1 reports and Phase 2 research inputs');
check(JSON.parse(read('research/phase3/pins.json')), '', 'Phase 2 reports and Phase 3 experiments');
check(JSON.parse(read('research/phase4/pins.json')), '', 'Phase 4 inputs, results and upstream notices');
check(JSON.parse(read('research/phase5/pins.json')), '', 'Phase 5 protocols, experiments and runtime evidence');
for (const vendor of ['pdfjs', 'tesseract']) {
  const dir = 'dist/vendor/' + vendor + '/';
  const manifest = JSON.parse(read(dir + 'VENDOR.json'));
  const files = manifest.sha256 ?? manifest.files;
  const list = readdirSync(new URL('../' + dir, import.meta.url), {recursive: true, withFileTypes: true})
    .filter(entry => entry.isFile());
  assert.equal(list.length, Object.keys(files).length + 1, 'Untracked vendor asset in ' + dir);
  check(files, dir);
}
