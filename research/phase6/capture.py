"""Trusted synthetic page generation. Run alongside npm start. Keep captures outside Git."""
from pathlib import Path
import hashlib, base64, subprocess, time, json, sys, csv, io, resource, tempfile
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
out=Path(sys.argv[1]).resolve()
if root.parents[1] in out.parents or root.parents[1]==out: raise ValueError('Use external output')
out.mkdir(mode=0o700,parents=True,exist_ok=True)
def sha(data): return hashlib.sha256(data).hexdigest()
lang=Path('/usr/share/tesseract-ocr/5/tessdata/eng.traineddata')
assert sha(lang.read_bytes())=='7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2'
def native(file):
    data=subprocess.check_output(['tesseract',str(file),'stdout','--tessdata-dir',str(lang.parent),'-l','eng','--psm','11','tsv'],stderr=subprocess.DEVNULL,timeout=45)
    lines=[]
    for r in csv.DictReader(io.StringIO(data.decode()),delimiter='\t',quoting=csv.QUOTE_NONE):
        if r['level']!='5' or not r['text'].strip():continue
        x,y,w,h=[int(r[k]) for k in ('left','top','width','height')]
        box=dict(x0=x,y0=y,x1=x+w,y1=y+h)
        word=dict(text=r['text'],bbox=box,confidence=float(r['conf']))
        lines.append(dict(**word,words=[word],line=len(lines)+1,originalText=word['text']))
    return lines

generate=r"""async ([kind,cols,rows,gap,scale=1])=>{
 const {prepareScan}=await import('./scan.js');
 const {recognizeCanvas}=await import('./ocr.js');
 const page=document.createElement('canvas'),w=cols===1?1140:cols*483,h=rows*97+150;
 page.width=w*scale;page.height=h*scale;
 const c=page.getContext('2d');c.scale(scale,scale);
 const grad=c.createLinearGradient(0,0,w,0);grad.addColorStop(0,'#999');grad.addColorStop(1,'white');
 c.fillStyle=kind==='shadow'?grad:'white';c.fillRect(0,0,w,h);
 const turn=kind==='book-b'?180:0;
 if(turn){c.translate(w,h);c.rotate(Math.PI)}
 c.fillStyle=kind==='faint'?'#c6c6c6':'#111';c.font='32px DejaVu Sans';
 if(kind==='blur')c.filter='blur(1.1px)';
 if(kind==='merged'||kind.startsWith('book')){
    c.fillText(kind==='merged'?'Medicine and amount':'Medication                    Dose',45,52);
    c.strokeRect(28,8,920,62);
 }
 const names=['Meravo','Tervil','Rinelo','Dorval','Qemira','Calrex','Norevo','Kelvine','Felora','Zelve'];
 const expected=[];
 for(let j=0;j<cols;j++)for(let i=0;i<rows;i++){
    if(kind==='unequal'&&j===0&&i>2)continue;
    const n=i+j*rows, name=names[(kind==='repeated'?i%2:n+(turn?4:0))%10];
    const dose=['0.5 mg','25 mcg','2 mg','6 ml','1.25 mg','5 mg'][n%6];
    const text='Start '+name+' '+dose;
    const x=38+483*j+(kind==='unequal'?40*j:0);
    const y=125+i*97+(kind==='tilted'?21*j:0);
    const dy=kind==='stagger'?38:kind==='offset'?86:0;
    const dx=x+gap;
    if(gap){c.fillText('Start '+name,x,y);c.fillText(dose,dx,y+dy)}
    else c.fillText(text,x,y);
    if(kind==='decimal'&&!i){c.fillStyle='white';c.fillRect(dx+21,y-7,9,9);c.fillStyle='#111'}
    if(kind==='units'&&i===1)c.clearRect(x+c.measureText(text).width-25,y-32,26,34);
    const end=gap?dx+c.measureText(dose).width:x+c.measureText(text).width;
    expected.push({name,dose,text,bbox:{x0:x*scale,x1:end*scale,y0:(y-25)*scale,y1:(y+dy+6)*scale}});
 }
 const prepared=prepareScan(page,{rotation:turn,enhance:false});
 const start=performance.now();let lines=[],error=null;
 try{lines=await recognizeCanvas(prepared.canvas)}catch(e){error=e.message}
 const ms=performance.now()-start;
 return {kind,expected,lines,error,ms,transform:prepared.transform,original:page.toDataURL(),input:prepared.canvas.toDataURL()};
}"""
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium')
    page=browser.new_page()
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:3000/') else r.abort())
    page.goto('http://127.0.0.1:3000')
    cdp=page.context.new_cdp_session(page)
    session=browser.new_browser_cdp_session()
    def resources():
        processes=session.send('SystemInfo.getProcessInfo')['processInfo']
        rss=0
        for proc in processes:
            try:rss+=int(Path('/proc/'+str(proc['id'])+'/statm').read_text().split()[1])*4
            except OSError:pass
        return sum(proc['cpuTime'] for proc in processes),rss
    for split,layouts in json.loads((root/'layouts.json').read_text()).items():
        for spec in layouts:
            before,_=resources()
            r=page.evaluate(generate,spec)
            cpu,rss=resources()
            for key in ['original','input']:
                file=out/(r['kind']+'-'+key+'.png')
                data=base64.b64decode(r.pop(key).split(',')[1])
                file.write_bytes(data)
                r[key+'Digest']=sha(data)
            start=time.monotonic()
            prior=resource.getrusage(resource.RUSAGE_CHILDREN)
            r['native']=native(file)
            later=resource.getrusage(resource.RUSAGE_CHILDREN)
            r.update(split=split,browser=browser.version,measures=dict(browserMs=r.pop('ms'),browserCpuSeconds=cpu-before,browserRssKiB=rss,
                nativeMs=(time.monotonic()-start)*1000,nativeCpuSeconds=later.ru_utime+later.ru_stime-prior.ru_utime-prior.ru_stime,nativePeakKiB=later.ru_maxrss))
            (out/(r['kind']+'.json')).write_text(json.dumps(r))
            print(split,r['kind'],flush=True)
    browser.close()
