"""Build from explicit human-readable spans, independent of model code."""
from pathlib import Path
import re, json, hashlib, sys
root = Path(__file__).parent
slots = {
 'a':'Norevo Zelve Varelu Kelvine Toriva Silvori Illora Pepven',
 'b':'Jirvan Dilven Qemra Imova Calrex Yavren Luroxa Welvir',
 'x':'Orvixal Telnira Quenaro Filxava Bralune Zenlith Tevrisa Omnova',
 'i':'Eziron Falnor Minvyl Lorpen Trinor Voslin Afrix Wexril',
 'j':'Kaviro Paltine Eseril Pomral Romven Xonril Luravo Cerux',
 'n':'0.5 2 1.25 3 5 0.05 10 1',
 'm':'2 5 2.5 6 10 0.1 20 4',
 'u':'mg mcg mg ml mg g mcg mg',
 'd':'4 5 7 8 10 12 14 21',
 'generic':'something everything vitamins supplements medication treatment tablets drugs',
 'group':'capsules medications liquids medicines inhalers injections drops creams',
 'adverb':'temporarily permanently immediately slowly abruptly now gradually completely',
 'object':'anything nothing that this therapy saline-substitute food water',
 'color':'blue white orange green red purple yellow pink',
 'f':'daily|twice daily|weekly|once daily|once weekly|three times daily|every day|nightly',
 'c':'the review is incomplete|the report changes|the check fails|the result is pending|the meeting moves|the record is missing|the form is blank|the date changes'
}
slots={k:s.split('|' if '|' in s else ' ') for k,s in slots.items()}
def digest(b): return hashlib.sha256(b).hexdigest()
def save(file,raw):
    if '--create' in sys.argv:
        with (root/file).open('xb') as f: f.write(raw)
    elif (root/file).read_bytes()!=raw: raise ValueError('Frozen file drift '+file)
    return digest(raw)
rows={'development':[], 'challenge':[]}
families=set()
seen=set()
for definition in (root/'templates.txt').read_text().splitlines():
    if definition.startswith('#'):
        split=definition.split()[1]
        continue
    family,cat,pattern=definition.split(' ',2)
    if family in families: raise ValueError(family)
    families.add(family)
    for i in range(8):
        line=re.sub(r'\$([a-z]+)',lambda m:slots[m[1]][i],pattern)
        text='';gold=[];last=0
        for m in re.finditer(r'\[([a-z]+)(?:=(\w+))?\|([^\]]+)\]',line):
            key,label,raw=m.groups()
            text+=line[last:m.start()]
            if not gold or key in gold[-1] or (key=='negation' and 'name' in gold[-1]): gold.append({})
            gold[-1][key]=dict(start=len(text),end=len(text)+len(raw),value=label or raw)
            text+=raw
            last=m.end()
        text+=line[last:]
        if not gold:
            if not text.startswith('!'):raise ValueError(text)
            text=text[1:]
        if text in seen or any('name' not in g for g in gold):raise ValueError(text)
        seen.add(text)
        rows[split].append(dict(id=family+'-'+str(i+1),family=family,category=cat,text=text,gold=gold))
files={'templates.txt':digest((root/'templates.txt').read_bytes())}
for split,data in rows.items():
    raw=''.join(json.dumps(r,separators=(',',':'))+'\n' for r in data).encode()
    files[split+'.jsonl']=save(split+'.jsonl',raw)
    print(split,len(data),'lines',sum(not r['gold'] for r in data),'withhold')
manifest=dict(id='meddelta-challenge-v2',schema='meddelta-spans-v1',authorship='Developer-authored, AI-assisted fictional patterns. No independent labels.',files=files)
save('manifest.json',(json.dumps(manifest,indent=2)+'\n').encode())
