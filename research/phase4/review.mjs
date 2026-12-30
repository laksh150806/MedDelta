import {randomUUID,randomInt} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {readFileSync,writeFileSync,mkdirSync,realpathSync} from 'node:fs';
import {dirname,resolve,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const labels=['stops','restarts','holds','amount','schedule','taper','repeats','contradicts','withhold'];
export function mask(rows){
  const key=[],seen=new Set();
  if(!rows.length)throw Error('Empty sources');
  const forms=rows.map(({id,docs})=>{
    if(typeof id!=='string'||!id||seen.has(id)||!Array.isArray(docs)||docs.length!==2)throw Error('Invalid pair');
    seen.add(id);
    const code=randomUUID();key.push({id,code});
    return {code,docs:docs.map(({date,text},i)=>{
      if(typeof text!=='string'||!text.trim()||text.length>15000||date!=null&&typeof date!=='string')throw Error('Invalid text');
      return {id:i?'B':'A',date:date??null,text};
    }),decision:null,reason:'',evidence:[]};
  });
  for(let i=forms.length-1;i>0;i--){const j=randomInt(i+1);[forms[i],forms[j]]=[forms[j],forms[i]];}
  return {key,forms};
}
export function agreement(forms,left,right){
  const codes=new Set(forms.map(f=>f.code));
  if(!codes.size||codes.size!==forms.length)throw Error('Invalid packet');
  const index=rows=>{
    const map=new Map();
    for(const r of rows){
      if(!codes.has(r.code)||map.has(r.code))throw Error('Unknown or repeated code');
      map.set(r.code,r);
    }
    return map;
  };
  const a=index(left),b=index(right),matrix={},missing=[],disputes=[];
  let n=0,agree=0,exact=0;
  for(const f of forms){
    const x=a.get(f.code),y=b.get(f.code);
    for(const r of [x,y]){
      if(!r)continue;
      if(!equal(r.docs,f.docs))throw Error('Changed source');
      if(r.decision===null)continue;
      if(!labels.includes(r.decision)||typeof r.reason!=='string'||!r.reason.trim()||!Array.isArray(r.evidence))throw Error('Missing judgment');
      const cited=new Set();
      for(const e of r.evidence){
        const doc=f.docs.find(d=>d.id===e.id);
        if(!doc||!Number.isInteger(e.start)||!Number.isInteger(e.end)||e.start<0||e.end>doc.text.length||e.start>=e.end||
          e.text!==doc.text.slice(e.start,e.end))throw Error('Invalid citation');
        cited.add(e.id);
      }
      if(r.decision!=='withhold'&&cited.size!==2)throw Error('Cite both sources');
    }
    if(!x?.decision||!y?.decision){missing.push(f.code);continue;}
    n++;
    const row=matrix[x.decision]??={};
    row[y.decision]=(row[y.decision]??0)+1;
    if(x.decision===y.decision)agree++;
    if(x.decision===y.decision&&equal(x.evidence,y.evidence))exact++;
    else disputes.push(f.code);
  }
  let expected=0;
  for(const k of labels)expected+=Object.values(matrix[k]??{}).reduce((s,v)=>s+v,0)*
    Object.values(matrix).reduce((s,row)=>s+(row[k]??0),0);
  return {total:forms.length,paired:n,missing,disputes,agree,exact,matrix,
    kappa:n*n===expected?null:(n*agree-expected)/(n*n-expected)};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [command,a,b,c]=process.argv.slice(2);
  const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
  const outside=path=>{
    const full=realpathSync(path);
    if(full===root||full.startsWith(root+sep))throw Error('Private storage must be outside the checkout');
    return full;
  };
  const read=path=>readFileSync(outside(path),'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
  if(command==='prepare'&&a&&b&&!c){
    const {forms,key}=mask(read(a));
    const dir=resolve(b);
    outside(dirname(dir));
    mkdirSync(dir,{mode:0o700});
    for(const [name,rows] of [['forms',forms],['private-key',key]])
      writeFileSync(join(dir,name+'.jsonl'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n',{mode:0o600,flag:'wx'});
  }else if(command==='agreement'&&a&&b&&c)console.log(JSON.stringify(agreement(read(a),read(b),read(c))));
  else throw Error('prepare SOURCES NEW_DIRECTORY or agreement FORMS LEFT RIGHT');
}
