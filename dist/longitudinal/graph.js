import {constrained} from '../hybrid/proposals.js';
import {suspicious} from '../nlp/extract.js';
import {identityBarrier} from './identity.js';
import {bounds,interval,compareBounds} from './time.js';

export const version='document-graph-1';
const field=(m,k)=>m.fields[k]?.value.toLowerCase();
const act=m=>field(m,'action')??'listed';
const amount=m=>field(m,'dose')??field(m,'quantity');
const maxEvents=96;
const span=(text,start,end,value=text.slice(start,end))=>({start,end,value,original:text.slice(start,end)});
function parseLine(raw,offset,document){
  const supersedes=/^Replaces prior instruction: /i.exec(raw)?.[0];
  if(supersedes){
    if(/^Replaces prior instruction: /i.test(raw.slice(supersedes.length)))return [];
    const events=parseLine(raw.slice(supersedes.length),offset+supersedes.length,document);
    if(events.length!==1||events[0].fields.supersession)return [];
    events[0].fields.supersession={start:offset,end:offset+supersedes.length,value:supersedes,original:supersedes};
    return events;
  }
  const past=/^Previously (started|stopped) /i.exec(raw);
  const prefix=past?'Previously '.length:0;
  const verb=past?.[1].toLowerCase()==='started'?'start':'stop';
  const cut=past?past[0].length-verb.length-1:0;
  let text=past?verb+raw.slice(past[0].length-1):raw;
  const suffix=/ ((?:on|effective) \d{4}(?:-\d\d)?|yesterday|next week|in \d{1,2} weeks?)\.?$/i.exec(text);
  if(suffix)text=text.slice(0,suffix.index);
  // The legacy grammar requires a separator after a labeled strength.
  // It never becomes part of a source span.
  if(/ strength \d+(?:\.\d+)? (?:mg|mcg|ml|g)\.?$/i.test(text))text=text.replace(/\.?$/,',');
  const rows=constrained(text);
  if(!rows.length||(suffix||past)&&rows.length!==1)return [];
  return rows.map(row=>{
    const fields={};
    for(const [k,s] of Object.entries(row)){
      const start=past&&k==='action'?prefix:s.start+cut,end=s.end+cut;
      const evidence=span(raw,start,end,s.value);
      if(k!=='action'&&evidence.original!==s.value)throw Error('Lost source alignment');
      fields[k]={...evidence,start:start+offset,end:end+offset};
    }
    if(suffix){
      if(fields.date)throw Error('Ambiguous dates');
      const start=suffix.index+1+cut,end=start+suffix[1].length;
      fields.date={...span(raw,start,end),start:start+offset,end:end+offset};
    }
    const time=interval(document.date,fields,Boolean(past));
    const reasons=[];
    for(const key of ['negation','condition','uncertainty'])if(fields[key])reasons.push(key);
    if(document.kind!=='text')reasons.push('manual layout or OCR review');
    if(!time.order)reasons.push(time.anchor);
    if(fields.name.value.length<4||/^(?:saline-substitute|other|placebo|meds)$/i.test(fields.name.value))reasons.push('ambiguous identity');
    return {fields,time,reasons,retrospective:Boolean(past)};
  });
}
function evidence(d,line,start,raw) {
  return {documentId:d.id,line,start,end:start+raw.length,text:raw,documentDate:d.date,kind:d.kind};
}
function relation(a,b,when) {
  const p=act(a),q=act(b);
  const differs=(x,y)=>Boolean(x&&y&&x!==y);
  const change=differs(amount(a),amount(b)),freq=differs(field(a,'frequency'),field(b,'frequency'));
  const inactive=x=>['hold','stop'].includes(x);
  if(when==='same-day'){
    if((p!=='listed'&&q!=='listed'&&inactive(p)!==inactive(q))||change||freq)return 'contradicts';
    return null;
  }
  if(b.fields.supersession)return 'supersedes';
  if(q==='restart'&&inactive(p))return 'restarts';
  if(q==='stop'&&!inactive(p))return 'stops';
  if(q==='hold'&&!inactive(p))return 'holds';
  if(!inactive(p)&&!inactive(q)){
    if(field(b,'taper'))return 'taper';
    if(change&&!freq&&Boolean(a.fields.dose)===Boolean(b.fields.dose))return 'amount';
    if(freq&&!change&&Boolean(amount(a))===Boolean(amount(b)))return 'schedule';
  }
  if(a.support.text===b.support.text&&Object.keys(a.fields).every(k=>field(a,k)===field(b,k)))return 'repeats';
  return null;
}

function connect(first,second,mode){
  const basis=m=>mode==='document'?m.time.created:m.time.order;
  let a=first,b=second;
  let when=compareBounds(basis(a),basis(b));
  if(when==='after'){[a,b]=[b,a];when='before';}
  const reasons=[...new Set([...a.reasons,...b.reasons,identityBarrier(a,b)].filter(Boolean))];
  if(when==='unknown'||when==='overlap')reasons.push('Uncertain ordering');
  if(field(b,'previous')&&amount(a)&&field(b,'previous')!==amount(a)+' '+field(a,'unit'))reasons.push('Prior amount mismatch');
  if(field(a,'date')&&field(b,'date')&&a.time.effective&&b.time.effective&&
    compareBounds(a.time.created,b.time.created)==='after')reasons.push('Document chronology reversed');
  if(a.fields.supersession)reasons.push('Replaced source unspecified');
  const type=reasons.length?null:relation(a,b,when);
  if(!type&&!reasons.length)reasons.push('No supported transition');
  const assumption=m=>mode==='document'?'document order baseline':m.time.anchor;
  return {from:a.id,to:b.id,type:type??'withhold',order:when,method:'paired documentary constraints',version,
    assumptions:['Same literal name is a candidate link only',assumption(a),assumption(b)],
    support:[a.support,b.support],reasons,uncertainty:reasons.length?'unresolved':type==='contradicts'?'conflict':'derived',
    confirmation:'pending'};
}

export function buildGraph(input,{mode='effective'}={}){
  if(!Array.isArray(input)||input.length>32||!['effective','document'].includes(mode))throw Error('Invalid graph request');
  const ids=new Set(),documents=[],events=[],issues=[],links=[];
  let size=0;
  for(const source of input){
    const {id,date=null,text,kind='text'}=source;
    if(typeof id!=='string'||!/^[-a-zA-Z0-9_]{1,80}$/.test(id)||ids.has(id)||typeof text!=='string'||
      text.length>15000||(size+=text.length)>90000||!['text','ocr','table','columns'].includes(kind))throw Error('Invalid or oversized document');
    ids.add(id);
    bounds(date);
    const d={id,date,text,kind};
    documents.push(d);
    if(suspicious(text)){issues.push({id,reason:'Document directive or unsafe content'});continue;}
    let offset=0;
    const lines=text.split('\n');
    if(lines.length>256)throw Error('Too many lines');
    for(const [index,raw] of lines.entries()){
      const support=evidence(d,index+1,offset,raw);
      let parsed=[];
      if(raw.trim()){
        try{parsed=parseLine(raw,offset,d);}catch{parsed=[];}
        if(!parsed.length)issues.push({support,reason:'Unsupported text or ambiguous evidence'});
      }
      for(const event of parsed){
        if(events.length>=maxEvents)throw Error('Too many events for local graph');
        events.push({id:'e'+events.length,...event,support,version,method:'source parser',confirmation:'pending'});
      }
      offset+=raw.length+1;
    }
  }
  const groups=new Map();
  for(const e of events){
    const key=field(e,'name');
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(e);
  }
  for(const group of groups.values()){
    // All pairs within one written name. Bounds establish a partial order.
    const pairs=[];
    for(let i=0;i<group.length;i++)for(const b of group.slice(i+1)){
      if(links.length+pairs.length>=512)throw Error('Too many related events');
      pairs.push(connect(group[i],b,mode));
    }
    const uncertain=new Set(group.filter(m=>m.reasons.length).map(e=>e.id));
    for(const link of pairs)if(link.reasons.some(reason=>['Unresolved strength','Unresolved identity','Unresolved ingredient','Unresolved route','Different written units','Prior amount mismatch'].includes(reason)))uncertain.add(link.to);
    for(const link of pairs)if(link.type==='contradicts'||['unknown','overlap'].includes(link.order)){
      uncertain.add(link.from);uncertain.add(link.to);
    }
    // Propagate unresolved roots through forward dependencies only.
    for(let changed=true;changed;){
      changed=false;
      for(const link of pairs)if(link.order==='before'&&uncertain.has(link.from)&&!uncertain.has(link.to)){
        uncertain.add(link.to);changed=true;
      }
    }
    for(const link of pairs){
      const between=group.some(e=>pairs.some(p=>p.from===link.from&&p.to===e.id&&p.order==='before')&&
        pairs.some(p=>p.from===e.id&&p.to===link.to&&p.order==='before'));
      if(link.type!=='contradicts'&&(between||uncertain.has(link.from)||uncertain.has(link.to))){
        link.type='withhold';link.uncertainty='unresolved';
        link.reasons.push(between?'Intervening evidence':'Dependent uncertainty');
      }
      links.push(link);
    }
  }
  return {version,mode,documents,events,links,issues};
}

export function serialize(graph){
  const expected=buildGraph(graph.documents,{mode:graph.mode});
  const encoded=JSON.stringify(expected);
  if(JSON.stringify(graph)!==encoded)throw Error('Graph differs from source-derived evidence');
  return encoded;
}
export function validateImport(raw,trustedDocuments){
  if(typeof raw!=='string'||raw.length>4000000)throw Error('Invalid graph size');
  const rebuilt=buildGraph(trustedDocuments);
  if(raw!==JSON.stringify(rebuilt))throw Error('Source mismatch or modified graph');
  return rebuilt;
}
export function review(graph,index,decision,reviewer){
  serialize(graph);
  const edge=graph.links[index];
  if(!Number.isInteger(index)||!edge||!['checked','rejected'].includes(decision)||typeof reviewer!=='string'||!reviewer.trim()||reviewer.length>80)
    throw Error('Invalid review');
  if(decision==='checked'&&edge.uncertainty!=='derived')throw Error('Cannot confirm unresolved links');
  return {index,edge:structuredClone(edge),decision,reviewer:reviewer.trim(),version};
}
