import {priorEvidence,barriers} from './context.mjs';
import {randomUUID} from 'node:crypto';
import {Worker} from 'node:worker_threads';
import {requireThat as check} from './store.mjs';
import {assign,agreement,judges,packet,lock} from './review.mjs';
import {changes,extend,query} from './history.mjs';
import {bounds} from '../dist/longitudinal/time.js';

const schema={
  withdraw:'revision',context:'id',create:'',view:'',restore:'pass backup',backup:'pass',remove:'revision',
  append:'revision docs',query:'filter',decision:'revision id decision',grant:'revision role',
  experiment:'revision split selection seed',author:'revision docs',
  lock:'revision id spans relation identity confidence reason effort',
  adjudicate:'revision id spans relation identity confidence reason effort'
};
function fields(data,allowed){
  check(data&&typeof data==='object'&&!Array.isArray(data)&&Object.keys(data).every(k=>allowed.split(' ').includes(k)&&k.length));
}
function sources(docs,blind=false){
  check(Array.isArray(docs)&&docs.length>=(blind?2:1)&&docs.length<=(blind?8:32));
  return docs.map((d,i)=>{
    fields(d,'id text date kind');
    check(typeof d.text==='string'&&d.text.trim()&&d.text.length<=(blind?2000:15000));
    bounds(d.date);
    check(['text','ocr','columns','table'].includes(d.kind??'text'));
    return {id:blind?'D'+(i+1):d.id,text:d.text,date:d.date??null,kind:d.kind??'text'};
  });
}
const empty=()=>({schema:'workspace-1',graph:extend(null,[]),changes:[],reviews:[],runs:[],cases:[],assignments:{}});
let running=false;
async function experiment(input){
  check(!running,429);
  running=true;
  try{
    return await new Promise((resolve,reject)=>{
      const worker=new Worker(new URL('./run.mjs',import.meta.url),{workerData:input,resourceLimits:{maxOldGenerationSizeMb:128}});
      const timer=setTimeout(()=>worker.terminate(),30000);
      worker.once('message',resolve);
      worker.once('error',reject);
      worker.once('exit',()=>{clearTimeout(timer);reject(Error('Stopped'));});
    });
  }finally{running=false;}
}
export function service(db){
  return async (op,token,data)=>{
    check(Object.hasOwn(schema,op),404);
    fields(data,schema[op]);
    const {revision,pass}=data;
    if(op==='create')return db.create(token,empty());
    if(op==='restore')return db.restore(token,pass,data.backup);
    if(op==='remove')return db.remove(token,revision);
    if(op==='backup')return db.backup(token,pass);
    const {role,body,rev,audit}=db.read(token);
    check(body.schema==='workspace-1');
    const dev=role==='developer';
    const {graph,reviews,runs}=body;
    if(op==='view')return {role,revision:rev,...(dev?{docs:graph.documents,issues:graph.issues,
      reviews,runs,audit,changes:body.changes,agreement:agreement(body.cases)}:packet(body,role))};
    if(op==='context'){
      check(dev,403);
      const link=graph.links.find(l=>l.id===data.id);
      check(link);
      return {link,barriers:barriers(graph,link),earlier:priorEvidence(graph,link)};
    }
    if(op==='query'){
      check(dev,403);
      fields(data.filter,'medication source start end contradictions identity dependency status');
      for(const [k,v] of Object.entries(data.filter))check(['identity','contradictions'].includes(k)?
        typeof v==='boolean':typeof v==='string'&&v.length<=100);
      return query(graph,data.filter,reviews);
    }
    check(rev===revision,409);
    let run;
    if(op==='experiment'){
      check(dev,403);
      check(['challenge','development'].includes(data.split)&&Number.isInteger(data.seed)&&typeof data.selection==='string');
      run={id:randomUUID(),at:new Date().toISOString(),...await experiment([data.split,data.selection,data.seed])};
    }
    return db.update(token,revision,op,(s,who,grant,revoke)=>{
      if(op==='withdraw'){
        check(who!=='developer',403);
        if(who==='author'){
          s.cases=[];s.assignments={};
        }else{
          for(const c of s.cases){
            delete c[who];delete c.final;
          }
          delete s.assignments[who];
        }
        s.withdrawn??=[];
        s.withdrawn.push(who);
        revoke(who);
        return {withdrawn:true};
      }
      if(op==='author'){
        check(who==='author',403);
        check(!Object.keys(s.assignments).length&&s.cases.length<100);
        s.cases.push({id:randomUUID(),docs:sources(data.docs,true)});
        return {authored:s.cases.length};
      }
      if(['lock','adjudicate'].includes(op))return lock(s,who,data,op==='adjudicate');
      check(who==='developer',403);
      if(op==='grant'){
        const role=data.role;
        check(!s.withdrawn?.includes(role),403);
        if(judges.includes(role)){
          check(s.cases.length);
          s.assignments[role]??=assign(s.cases,role);
        }
        return {role,token:grant(role)};
      }
      if(op==='append'){
        const next=extend(s.graph,sources(data.docs));
        const delta=changes(s.graph,next);
        // Preserve exact evidence behind retired reviews.
        s.changes.push({revision:revision+1,...delta});
        s.graph=next;
        return delta;
      }
      if(op==='decision'){
        const edge=s.graph.links.find(p=>p.id===data.id);
        check(edge&&(data.decision==='rejected'||(data.decision==='checked'&&edge.uncertainty==='derived')));
        const record={id:edge.id,decision:data.decision,edge,at:new Date().toISOString()};
        s.reviews.push(record);
        return record;
      }
      check(op==='experiment'&&run);
      s.runs.push(run);return {id:run.id};
    });
  };
}
