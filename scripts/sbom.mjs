import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read = name => readFileSync(new URL('../dist/vendor/'+name,import.meta.url));
const pdf = JSON.parse(read('pdfjs/VENDOR.json')), ocr = JSON.parse(read('tesseract/VENDOR.json'));
const sha = data => createHash('sha256').update(data).digest('hex');
const components = [pdf,...ocr.packages].map(({name,package:pkg,version,license})=>({
  type:'library',name:name??pkg,version,
  licenses:[{license:{name:license}}],
  purl:'pkg:npm/'+(name??pkg).replace('@','%40')+'@'+version,
}));
for(const [prefix,files] of [['pdfjs',pdf.sha256],['tesseract',ocr.files]]) {
  for(const [name,digest] of Object.entries(files)) {
    const path=prefix+'/'+name;
    if (sha(read(path))!==digest) throw new Error('Asset mismatch '+path);
    components.push({type:'file',name:'dist/vendor/'+path,hashes:[{alg:'SHA-256',content:digest}]});
  }
}
const retired=new Set(['QuickJS','pdf.js.quickjs','Liberation Sans','naptha/tessdata English best_int']);
components.push(...JSON.parse(readFileSync(new URL('../research/phase4/inventory.json',import.meta.url))).filter(c=>!retired.has(c.name)));
components.push(...JSON.parse(readFileSync(new URL('../research/phase6/inventory.json',import.meta.url))));
components.push({type:'file',name:'dist/hybrid/token-model.json',version:'md-token-1',hashes:[{alg:'SHA-256',
  content:sha(readFileSync(new URL('../dist/hybrid/token-model.json',import.meta.url)))}]});
components.push(...JSON.parse(readFileSync(new URL('../research/phase5/inventory.json',import.meta.url))));
const output = JSON.stringify({bomFormat:'CycloneDX',specVersion:'1.5',version:1,
  metadata:{component:{name:'meddelta-assets-and-research-tools',type:'application',version:'0.10.0-rc.1'}},components},null,2)+'\n';
const target = new URL('../sbom.cdx.json',import.meta.url);
if (process.argv.includes('--check')) {
  if(readFileSync(target,'utf8')!==output)throw new Error('Inventory drift');
} else writeFileSync(target,output);
console.log(components.length,'inventory entries');
