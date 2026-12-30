"""Build synthetic pairs from labeled templates only. No dependency on system predictions."""
from pathlib import Path
from string import Template
import json, hashlib, sys
root = Path(__file__).parent
splits = dict(development=[], challenge=[])
families, seen = set(), set()
manifest = {'version':'longitudinal-1', 'source':'AI-assisted developer fixtures only', 'sha256':{}}
def save(name, data):
    if '--freeze' in sys.argv:
        (root / name).open('xb').write(data)
    elif (root / name).read_bytes()!=data:
        raise ValueError('Drift in '+name)
    manifest['sha256'][name]=hashlib.sha256(data).hexdigest()
for file in ['families.txt','PLAN.md','build.py']:
    manifest['sha256'][file]=hashlib.sha256((root/file).read_bytes()).hexdigest()
for line in (root/'families.txt').read_text().splitlines():
    if line.startswith('# '):
        split=line[2:]
        continue
    family,target,left,right,*extra=line.split('|')
    assert family not in families
    families.add(family)
    l,r,kind=(extra+['D','E','text'][len(extra):])
    for k,a in enumerate('Meravo Tervil Rinelo Dorval Qemira Zenaro Fevoni Kalivo'.split()):
        year=str(2028+k)
        dates=dict(D=year+'-01-04',E=year+'-01-10',F=year+'-03-01',M=year+'-01',N=year+'-02',Y=year)
        slots=dict(**dates,a=a,b='Jerno Noxim Vilta Lerul Arvox Zorvo Dexyn Emavo'.split()[k],
                   look=a[:-1]+'e',i='Ingred'+chr(97+k),j='Elem'+chr(97+k),n=['0.5','1','2','3','4','5','6','7'][k],m=str(10+k),d=str(2+k))
        docs=[dict(id=id,date=dates.get(date),text=Template(t.replace('\\n','\n')).substitute(slots),kind=source)
              for id,date,t,source in [('A',l,left,'text'),('B',r,right,kind)]]
        signature=tuple((d['text'].lower(), d['date']) for d in docs)
        assert signature not in seen
        seen.add(signature)
        splits[split].append(dict(id=family+'-'+str(k),family=family,docs=docs,target=target))
for name,rows in splits.items():
    print(name,len(rows),sum(x['target']=='withhold' for x in rows),'withhold')
    save(name+'.jsonl',''.join(json.dumps(x,separators=(',',':'))+'\n' for x in rows).encode())
save('manifest.json',(json.dumps(manifest,indent=2)+'\n').encode())
