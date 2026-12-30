"""Real local Chromium/Tesseract observations on controlled fictional canvas inputs."""
import json, shutil
from playwright.sync_api import sync_playwright


def distance(a, b):
    prev=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        row=[i]
        for j,y in enumerate(b,1):
            row.append(min(row[-1]+1, prev[j]+1, prev[j-1]+int(x!=y)))
        prev=row
    return prev[-1]


with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=shutil.which('chromium'))
    page=browser.new_page()
    page.route('**/*', lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:3000/') else r.abort())
    page.goto('http://127.0.0.1:3000')
    rows=[]
    for case in ['clean','faded','skew','rotated','columns','table','dose-table']:
        for enhance in [False,True]:
            result=page.evaluate("""async ([kind,enhance])=>{
              const {prepareScan,originalRegion}=await import('./scan.js');
              const {recognizeCanvas}=await import('./ocr.js');
              const {reconstruct,faintInk}=await import('./longitudinal/layout.js');
              const {extract}=await import('./nlp/extract.js');
              const lines=kind==='dose-table'?['Norevo 0.5 mg','Zelve 20 mcg','Kelvine 2 mg','Calrex 5 mg']:['Continue Norevo 0.5 mg daily.', 'Start Zelve 20 mcg weekly.',
                           'Stop Kelvine.', 'Hold Calrex.'];
              const canvas=document.createElement('canvas');
              canvas.width=1320;canvas.height=600;
              const ctx=canvas.getContext('2d');
              ctx.fillStyle='white';ctx.fillRect(0,0,1320,600);
              if(kind==='skew'||kind==='rotated'){
                ctx.translate(660,300);ctx.rotate((kind==='rotated'?180:4)*Math.PI/180);ctx.translate(-660,-300);
              }
              ctx.font='32px DejaVu Sans';ctx.fillStyle=kind==='faded'?'#bcbcbc':'black';
              if(kind==='faded')ctx.filter='blur(1.4px)';
              lines.forEach((t,i)=>{
                 if(kind==='dose-table'){
                   const y=110+i*110;
                   ctx.fillText(t.split(' ')[0],80,y);
                   ctx.fillText(t.slice(t.indexOf(' ')+1),680,y);
                   return;
                 }
                 const side=['columns','table','dose-table'].includes(kind);
                 const x=80+(side?Math.floor(i/2)*600:0), y=140+(side?i%2:i)*100;
                 ctx.fillText(t,x,y);
                 if(kind==='table')ctx.strokeRect(x-10,y-60,600,100);
              });
              const skip=enhance&&faintInk(canvas);
              const {canvas:prepared, transform}=prepareScan(canvas,{rotation:kind==='rotated'&&enhance?180:0,enhance:enhance&&!skip});
              let output=[],error=null;
              try{output=await recognizeCanvas(prepared)}catch(e){error=e.message}
              const mode=kind==='dose-table'?'table':['columns','table'].includes(kind)?'columns':'original';
              const layout=reconstruct(output,transform,enhance?mode:'original');
              output=layout.lines;
              const actual=output.map(r=>r.text);
              const exact=lines.filter((t,i)=>actual[i]&&JSON.stringify(extract(t))===JSON.stringify(extract(actual[i]))).length;
              return {kind,enhance,skip,mode,applied:layout.applied,possibleTable:layout.possibleTable,
                associations:output.filter(x=>x.layout?.association.startsWith('possible')).length,
                exactLines:lines.filter((l,i)=>actual[i]===l).length,expected:lines,actual,error,angle:transform.degrees,exact,
                regions:output.filter(r=>originalRegion(r.bbox,transform)).length};
            }""",[case,enhance])
            ref='\n'.join(result['expected'])
            actual='\n'.join(result['actual'])
            result['cer']=distance(ref,actual)/len(ref)
            result['wer']=distance(ref.split(),actual.split())/len(ref.split())
            result['exactNumberUnits']=sum(v in actual for v in ['0.5 mg','20 mcg'])
            rows.append(result)
    print(json.dumps({'browser':browser.version,'rows':rows},indent=2))
    browser.close()
