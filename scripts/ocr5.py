"""Run with the static server on 3000. Only generated and frozen fictional inputs."""
import base64,json,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'))
    page=browser.new_page()
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:3000/') else r.abort())
    page.goto('http://127.0.0.1:3000')
    out=[]
    for kind in ['borderless','staggered','merged','repeat','low','gradient','faded','three','columns','decimal','book1','book2','scan','digital']:
        pdf={'scan':'tests/fixtures/ocr/printed-scan.pdf','digital':'dist/samples/fictional-followup.pdf'}.get(kind)
        result=page.evaluate(r"""async ([kind,data])=>{
          const {prepareScan}=await import('./scan.js');
          const {recognizeCanvas}=await import('./ocr.js');
          const {reconstruct}=await import('./longitudinal/layout.js');
          const canvas=document.createElement('canvas');
          const columns=['three','columns'].includes(kind);
          let expected=['Meravo 0.5 mg','Tervil 25 mcg','Calrex 2 mg','Rinelo 5 ml'];
          const angle=kind==='book2'?180:0;
          if(data){
            const {openDocument}=await import('./documents.js');
            const pdf=await openDocument(new File([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],'fixture.pdf'));
            await pdf.render(1,canvas,{ocr:true});
            await pdf.destroy();
            expected=kind==='scan'?['Change Metformin 500 mg orally twice daily.','Continue Amlodipine 5 mg orally once daily.','Stop Cetirizine.']:
            ['Please increase Metformin to 500 mg by mouth twice a day.','Please keep taking Amlodipine 5 mg by mouth every day.'];
          }else{
            const scale=kind==='low'?0.34:1;
            canvas.width=1500*scale;canvas.height=640*scale;
            const ctx=canvas.getContext('2d');ctx.scale(scale,scale);
            if(angle){ctx.translate(1500,640);ctx.rotate(Math.PI)}
            const gradient=ctx.createLinearGradient(0,0,1500,640);
            gradient.addColorStop(0,'#666');gradient.addColorStop(1,'white');
            ctx.fillStyle=kind==='gradient'?gradient:'white';ctx.fillRect(0,0,1500,640);
            ctx.font='34px DejaVu Sans';ctx.fillStyle=kind==='faded'?'#cecece':'#151515';
            if(kind==='merged'){ctx.strokeRect(50,12,1100,72);ctx.fillText('Fictional medicines',380,64)}
            if(kind==='repeat')expected[2]='Meravo 10 mg';
            if(kind==='three')expected.push('Zelve 12 mg','Dorval 6 mg');
            if(kind.startsWith('book')){
              ctx.fillText('Medication                         Dose',80,66);
              if(angle)expected.reverse();
            }
            expected.forEach((s,i)=>{
              if(columns)ctx.fillText(s,72+Math.floor(i/2)*465,120+(i%2)*150);
              else{
                ctx.fillText(s.split(' ')[0],80,155+i*125);
                ctx.fillText(s.slice(s.indexOf(' ')+1),780,155+i*125+(kind==="staggered"?111:0));
              }
            });
            if(kind==='decimal'){ctx.fillStyle='white';ctx.fillRect(802,148,8,9)}
          }
          const original=canvas.toDataURL();
          const {canvas:input,transform}=prepareScan(canvas,{rotation:angle,enhance:false});
          let lines=[],error=null;try{lines=await recognizeCanvas(input)}catch(e){error=e.message}
          const probe=reconstruct(lines,transform,'columns');
          const auto=probe.possibleTable?'table':probe.aligned?'columns':'original';
          const manual=data?'original':columns?'columns':'table';
          const summary=mode=>{
            const layout=reconstruct(lines,transform,mode);
            const actual=layout.lines.map(l=>l.text);
            const matches=actual.filter(t=>expected.some(s=>s.split(' ').some(w=>w.length>4&&t.includes(w))));
            const ref=data?expected.filter(t=>t.includes(' mg')):expected;
            const pair=s=>{
              const hits=[...s.matchAll(/([A-Z][a-z]+) (?:to )?([0-9.]+) (mg|mcg|ml)\b/g)];
              return hits.length===1?hits[0].slice(1).join(' '):null;
            };
            const found=actual.map(pair).filter(Boolean);
            return {mode,applied:layout.applied,actual,exact:expected.filter((t,i)=>t===matches[i]).length,
              associated:ref.filter(t=>pair(t)&&found.includes(pair(t))).length,targets:ref.length,
              unexpected:found.filter(t=>!ref.map(pair).includes(t))};
          };
          return {kind,error,expected,transform,original,lines,auto:summary(auto),manual:summary(manual)};
        }""",[kind,base64.b64encode(Path(pdf).read_bytes()).decode() if pdf else None])
        import hashlib
        image=base64.b64decode(result.pop('original').split(',')[1])
        result['pngDigest']=hashlib.sha256(image).hexdigest()
        folder=Path('research/phase5/ocr-originals')
        folder.mkdir(exist_ok=True)
        (folder/(kind+'.png')).write_bytes(image)
        out.append(result)
    print(json.dumps(dict(browser=browser.version,rows=out),indent=2))
    browser.close()
