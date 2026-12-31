// Offline custodian library. Never imported by the platform or exposed over HTTP.
// Only the custodian has the full ledger. Send the relevant packet over a separate
// approved secure channel. Signatures authenticate content, not professional status.
import {randomUUID,randomInt,createHash,sign,verify} from 'node:crypto';
import {bounds} from '../../dist/longitudinal/time.js';

const check=ok=>{if(!ok)throw Error('Invalid custody transition');};
const bytes=x=>Buffer.from(JSON.stringify(x));
export const hash=x=>createHash('sha256').update(bytes(x)).digest('hex');
const roles=['author','left','right','adjudicator','predictor','custodian'];
const labels=['holds','stops','restarts','amount','schedule','contradicts','repeats','taper','supersedes','withhold'];
export function signed(body,privateKey){
 check(privateKey.asymmetricKeyType==='ed25519');
 const value=structuredClone(body);
 return {body:value,signature:sign(null,bytes(value),privateKey).toString('base64')};
}
function validate(envelope,key){
 check(key.type==='public'&&key.asymmetricKeyType==='ed25519'&&verify(null,bytes(envelope.body),key,Buffer.from(envelope.signature,'base64')));
 return structuredClone(envelope.body);
}
function only(obj,keys){
 check(obj&&typeof obj==='object'&&Object.keys(obj).sort().join(' ')===keys.split(' ').sort().join(' '));
}
function shuffle(a){
 for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}
 return a;
}
export function sealSources(envelope,keys,planDigest){
 const keyIds=Object.fromEntries(roles.map(r=>[r,hash(keys[r].export({type:'spki',format:'der'}))]));
 check(new Set(Object.values(keyIds)).size===roles.length&&/^[a-f0-9]{64}$/.test(planDigest));
 const bank=validate(envelope,keys.author);
 only(bank,'schema provenance cases declaration');
 check(bank.schema==='sources-1'&&['simulated','independently-authored-fictional'].includes(bank.provenance));
 check(bank.declaration==='fictional-original-no-exposure-no-conflict');
 check(Array.isArray(bank.cases)&&bank.cases.length&&bank.cases.length<=5000);
 const seen=new Set();
 for(const c of bank.cases){
   only(c,'family docs focus');
   check(typeof c.family==='string'&&c.family.length<=80&&c.family.trim());
   check(Array.isArray(c.docs)&&c.docs.length>=3&&c.docs.length<=32);
   check(Array.isArray(c.focus)&&c.focus.length===2&&c.focus[0]!==c.focus[1]&&c.focus.every(i=>Number.isInteger(i)&&i>=0&&i<c.docs.length));
   for(const d of c.docs){
     only(d,'text date kind');bounds(d.date);
     check(['text','ocr','columns','table'].includes(d.kind)&&typeof d.text==='string'&&d.text.trim()&&d.text.length<=2000);
   }
   const digest=hash(c.docs);
   check(!seen.has(digest));seen.add(digest);
 }
 const assignments=Object.fromEntries(roles.slice(1,5).map(r=>[r,shuffle(bank.cases.map((_,i)=>({id:randomUUID(),i})))]));
 return {schema:'custody-1',id:randomUUID(),sourceHash:hash(envelope),keyIds,planDigest,provenance:bank.provenance,
   source:structuredClone(envelope),assignments};
}
export function packet(study,role){
 check(Object.hasOwn(study.assignments,role));
 const tasks=study.assignments[role].map(({id,i})=>{
   const {docs,focus}=study.source.body.cases[i];
   return {id,docs,focus};
 });
 return structuredClone({schema:'blind-1',study:study.id,role,tasks});
}
function ballots(study,keys,role,envelope,final=false){
 const body=validate(envelope,keys[role]);
 only(body,'schema packetHash answers declaration');
 check(body.schema===(final?'adjudicated-1':'judgment-1')&&body.packetHash===hash(packet(study,role)));
 check(body.declaration===(role==='predictor'?'frozen-pipeline':final?'post-lock-adjudication':'independent-no-conflict-no-exposure'));
 const refs=study.assignments[role],ordered=[];
 check(Array.isArray(body.answers)&&body.answers.length===refs.length);
 body.answers.forEach(a=>{
   const ref=refs.find(t=>t.id===a.id);
   check(ref&&!ordered[ref.i]);
   const item=study.source.body.cases[ref.i];
   only(a,'id label evidence identity confidence seconds');
   check(labels.includes(a.label)&&['same','uncertain','different'].includes(a.identity));
   check(['low','medium','high','unknown'].includes(a.confidence)&&Number.isInteger(a.seconds)&&a.seconds>=0&&a.seconds<=86400);
   check(Array.isArray(a.evidence)&&a.evidence.length===2);
   a.evidence.forEach(([s,e],i)=>{
     const text=item.docs[item.focus[i]].text;
     check(Number.isInteger(s)&&Number.isInteger(e)&&s>=0&&s<e&&e<=text.length&&text.slice(s,e).trim());
   });
   ordered[ref.i]=a;
 });
 return ordered;
}
// Each checkpoint must be countersigned by the external custodian and archived
// independently. A subsequently supplied different ballot cannot match the receipt.
export function lock(study,keys,submissions){
 check(study.sourceHash===hash(study.source));
 validate(study.source,keys.author);
 for(const r of roles)check(study.keyIds[r]===hash(keys[r].export({type:'spki',format:'der'})));
 const hashes={};
 for(const r of ['left','right','adjudicator']){
   ballots(study,keys,r,submissions[r]);hashes[r]=hash(submissions[r]);
 }
 check(/^[a-f0-9]{64}$/.test(submissions.predictionCommitment));
 return {schema:'locks-1',manifest:hash(study),hashes,predictionCommitment:submissions.predictionCommitment};
}
export function adjudication(study,keys,submissions,receipt){
 check(hash(validate(receipt,keys.custodian))===hash(lock(study,keys,submissions)));
 const votes=['left','right','adjudicator'].map(r=>ballots(study,keys,r,submissions[r]));
 return study.assignments.adjudicator.map(({id,i})=>({id,votes:votes.map(v=>{
   const {id:omit,...answer}=v[i];return answer;
 })}));
}
export function reference(study,keys,submissions,receipt,final){
 adjudication(study,keys,submissions,receipt);
 ballots(study,keys,'adjudicator',final,true);
 return {schema:'reference-1',locks:hash(receipt),adjudicated:hash(final),provenance:study.provenance};
}
export function release(study,keys,submissions,receipt,final,referenceReceipt,predictions){
 check(hash(validate(referenceReceipt,keys.custodian))===hash(reference(study,keys,submissions,receipt,final)));
 check(hash(predictions)===submissions.predictionCommitment);
 const pred=ballots(study,keys,'predictor',predictions);
 const gold=ballots(study,keys,'adjudicator',final,true);
 const left=ballots(study,keys,'left',submissions.left),right=ballots(study,keys,'right',submissions.right);
 const n=gold.length;
 const observed=left.filter((a,i)=>a.label===right[i].label).length/n;
 const chance=labels.reduce((v,l)=>v+left.filter(a=>a.label===l).length*right.filter(a=>a.label===l).length/n**2,0);
 const accepted=pred.filter(a=>a.label!=='withhold').length;
 const wrong=pred.filter((a,i)=>a.label!=='withhold'&&a.label!==gold[i].label).length;
 return {schema:'aggregate-1',provenance:study.provenance,reference:hash(referenceReceipt),n,observed,
   kappa:chance===1?null:(observed-chance)/(1-chance),accepted,wrong,risk:accepted?wrong/accepted:null,
   missed:gold.filter((a,i)=>a.label!=='withhold'&&a.label!==pred[i].label).length,
   exact:gold.filter((a,i)=>a.label===pred[i].label).length};
}

// Custodian supplies a private directory, unique passphrase and out-of-band digest.
// Never overwrite a prior deposit. Keep withdrawal/deletion logs separately.
import {protect,openCopy} from '../../dist/protected-export.js';
import {realpathSync,statSync,readFileSync,writeFileSync} from 'node:fs';
import {join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
function file(folder,id){
 const root=realpathSync(folder);
 check(!(statSync(root).mode&0o077)&&!(root+sep).startsWith(fileURLToPath(new URL('../../',import.meta.url))));
 check(/^[a-z0-9_-]{1,64}$/.test(id));
 return join(root,id+'.mdx');
}
export async function deposit(folder,id,value,pass){
 const payload={application:'MedDelta',schema:'deposit-1',id,value};
 const target=file(folder,id);
 const encrypted=await protect(payload,pass);
 writeFileSync(target,new Uint8Array(await encrypted.arrayBuffer()),{flag:'wx',mode:0o600});
 return hash(payload);
}
export async function recover(folder,id,digest,pass){
 const target=file(folder,id);
 check(realpathSync(target)===target&&statSync(target).size<=32*1024*1024);
 const raw=await openCopy(new Blob([readFileSync(target)]),pass);
 const p=JSON.parse(await raw.text());
 check(p.schema==='deposit-1'&&p.id===id&&hash(p)===digest);
 return p.value;
}
