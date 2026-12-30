import {buildGraph,review,serialize} from './graph.js';
import {lookup} from './identity.js';
import {needsOcrReview} from '../provenance.js';

const node=(tag,value,style)=>{
  const el=document.createElement(tag);
  if(value!=null)el.textContent=value;
  if(style)el.className=style;
  return el;
};
const button=(text,fn)=>{
  const b=node('button',text,'button button-outline');
  b.type='button';b.onclick=fn;return b;
};
const metric=n=>(n*100).toFixed(1)+'%';
const range=b=>!b?'Unresolved':b.lo===b.hi?b.lo:b.lo+' – '+b.hi;
function quote(event){
  const {text,start}=event.support;
  const p=node('blockquote');
  let at=0;
  for(const [key,s] of Object.entries(event.fields).sort((a,b)=>a[1].start-b[1].start)){
    const mark=node('mark',s.original);
    mark.title=key+' ['+s.start+', '+s.end+')';
    p.append(text.slice(at,s.start-start),mark);
    at=s.end-start;
  }
  p.append(text.slice(at));
  return p;
}

function explore(root){
  const model=node('select');
  model.setAttribute('aria-label','Benchmark configuration');
  const out=node('section');
  const rows=[
    ['Document order',335,151,167,16],
    ['Effective time',343,159,159,0],
    ['Neural name gate',311,127,127,0],
    ['Rules at matched coverage',311,127,127,0],
    ['Neural reranking at matched coverage',311,127,127,0],
  ];
  for(const [i,[name]] of rows.entries())model.add(new Option(name,String(i)));
  model.onchange=()=>{
    const [,exact,pos,n,wrong]=rows[Number(model.value)];
    out.replaceChildren();
    for(const [label,value,total] of [['All exact',exact,384],['Positive exact',pos,200],['Coverage',n,384],['Incorrect among covered',wrong,n]]){
      const meter=node('meter');
      meter.max=total;meter.value=value;meter.setAttribute('aria-label',label);
      out.append(node('p',label+' · '+value+'/'+total+' ('+metric(value/total)+')'),meter);
    }
  };
  model.value='1';model.onchange();
  root.append(node('h3','Longitudinal challenge 1'),node('p','384 fictional developer cases across 48 families. The evaluation has no independent labels. Zero observed errors cannot establish safety.'),model,out);
}

export function setupTimeline(getDocs,showOriginal){
  const dialog=document.getElementById('history-lab');
  const content=dialog.querySelector('.history-body');
  const reviewer=dialog.querySelector('input');
  const status=dialog.querySelector('[role=status]');
  let graph,key,decisions=[],kind='timeline';
  const current=()=>getDocs().map(d=>({id:d.id,text:d.text,date:d.date,
    kind:needsOcrReview(d)?'ocr':'text'}));
  const saved=()=>graph&&key===JSON.stringify(current())?{graph,decisions}:null;
  function decide(record){
    if(!reviewer.value.trim()){status.textContent='Enter a reviewer code before saving.';reviewer.focus();return;}
    decisions.push({...record,at:new Date().toISOString(),reviewer:reviewer.value.trim()});
    status.textContent='Recorded for protected export only. Comparison unchanged.';
  }
  function showEvent(e){
    const details=node('details',null,'event-proof');
    const source=e.support;
    const doc=getDocs().find(d=>d.id===source.documentId);
    const caption=node('summary',e.fields.name.original+' · '+(e.fields.action?.value??'listed')+' · '+(e.reasons.length?'Unresolved':'Proposed'));
    details.append(caption,quote(e),node('p',(doc?.title??source.documentId)+' · line '+source.line+' · document '+(source.documentDate??'unknown')));
    details.append(node('p','Effective date · '+range(e.time.effective)+' / ordering basis · '+e.time.anchor));
    if(e.time.course)details.append(node('p',range(e.time.course)+' · '+e.time.course.assumption));
    if(e.reasons.length)details.append(node('p',e.reasons.join(' · '),'warning'));
    const list=node('ul');
    for(const [k,s] of Object.entries(e.fields))list.append(node('li',k+' · '+s.original+' ['+s.start+', '+s.end+')'));
    details.append(list);
    if(doc?.sourceImport){
      const line=doc.sourceImport.importedText===doc.text&&doc.sourceImport.lines.find(l=>l.recordLine===source.line);
      if(line)details.append(node('p','Page '+line.page+' · '+(line.method||'text')+' · confidence '+(line.confidence??'unknown')+
        (line.originalText?' · original OCR “'+line.originalText+'”':'')));
      else details.append(node('p','Source edited. Verify the original manually.'));
      details.append(button('Open original',()=>showOriginal(doc.id)));
    }
    const control=button('Check transcription',()=>{
      decide({event:e.id,decision:'source checked'});
      if(reviewer.value.trim())control.textContent='Transcription checked';
    });
    if(decisions.some(d=>d.event===e.id))control.textContent='Transcription checked';
    details.append(control);
    return details;
  }
  function links(){
    const filter=node('select');
    filter.setAttribute('aria-label','Filter relationships');
    for(const name of ['All','Conflict','Unresolved','Derived'])filter.add(new Option(name,name.toLowerCase()));
    const result=node('section');
    const fill=()=>{
      result.replaceChildren();
      const event=id=>graph.events.find(e=>e.id===id);
      graph.links.forEach((edge,index)=>{
        if(filter.value!=='all'&&filter.value!==edge.uncertainty)return;
        const a=event(edge.from),b=event(edge.to);
        const item=node('article',null,'history-card '+edge.uncertainty);
        const check=decisions.filter(d=>d.index===index).at(-1);
        const badge=node('p',check?'Documentary review · '+check.decision:edge.uncertainty+' · pending','history-state');
        const heading=node('h3',a.fields.name.original+' · '+edge.type);
        const flow=node('p',range(a.time.order)+' → '+range(b.time.order)+' · '+edge.order);
        const save=(value)=>{
          if(!reviewer.value.trim()){reviewer.focus();status.textContent='Enter a reviewer code.';return;}
          decide(review(graph,index,value,reviewer.value));
          badge.textContent='Documentary review · '+value;
        };
        item.append(badge,heading,flow,showEvent(a),showEvent(b),
          node('p',edge.reasons.join(' · ')||edge.assumptions.join(' · ')));
        if(edge.uncertainty==='derived'&&!graph.issues.length){
          item.append(button('Confirm documentary link',()=>{
            if(![a,b].every(e=>decisions.some(d=>d.event===e.id))){
              status.textContent='Open and check both source transcriptions first.';return;
            }
            save('checked');
          }));
        }
        item.append(button('Reject link',()=>save('rejected')));
        result.append(item);
      });
      if(!result.childElementCount)result.append(node('p','No matching relationships. Absence does not establish discontinuation.'));
    };
    filter.onchange=fill;fill();content.append(filter,result);
  }
  function render(){
    content.replaceChildren();
    for(const b of dialog.querySelectorAll('[data-panel]'))b.setAttribute('aria-pressed',String(kind===b.dataset.panel));
    if(kind==='study')return explore(content);
    if(!graph)return;
    if(graph.issues.length)content.append(node('p','Some source lines are unsupported. Link confirmation is disabled.','warning'));
    if(kind==='links')return links();
    if(kind==='identity'){
      content.append(node('p','Fictional catalogue only. Scores rank strings. A candidate check never merges records.'));
      const seen=new Set();
      for(const e of graph.events){
        const f=e.fields;
        const result=lookup(f.name.value,{strength:f.strength?.value,route:f.route?.value,dose:f.dose?.value});
        const key=JSON.stringify(result);
        if(seen.has(key))continue;
        seen.add(key);
        const card=node('article',null,'history-card');
        card.append(node('h3',result.original+' · '+(result.suggestion?'candidate '+result.suggestion:'abstain')),quote(e));
        for(const o of result.options)card.append(node('p',[o.id,o.brand,o.ingredients,o.strength,o.form,o.route,o.reason,...o.conflicts.map(c=>c+' conflict')].join(' · ')));
        card.append(button('Flag identity for review',()=>decide({sourceEvent:e.id,query:result.original,decision:'identity unresolved'})));
        content.append(card);
      }
      return;
    }
    content.append(node('p','Ordered by earliest documentary bound. Overlapping ranges have no established sequence.'));
    const list=node('ol',null,'history-line');
    for(const e of graph.events.slice().sort((a,b)=>(a.time.order?.lo??'~').localeCompare(b.time.order?.lo??'~'))){
      const item=node('li');
      item.append(node('strong',range(e.time.order)),showEvent(e));list.append(item);
    }
    content.append(list);
    for(const issue of graph.issues)content.append(node('p',issue.reason+' · '+(issue.support?.text??issue.id),'warning'));
    if(!graph.events.length)content.append(node('p','No supported events in these records.'));
  }
  dialog.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>{kind=b.dataset.panel;render();});
  document.getElementById('history-open').onclick=()=>{
    const docs=current(),next=JSON.stringify(docs);
    status.textContent='';
    if(next!==key){
      graph=null;decisions=[];reviewer.value='';
      try{graph=buildGraph(docs);serialize(graph);key=next;}
      catch{status.textContent='This case exceeds the graph limits or contains invalid dates. Inspect individual records.';}
    }
    kind='timeline';render();dialog.showModal();
  };
  const pair=dialog.querySelector('#pair-edit');
  const summary=pair.querySelector('div');
  pair.oninput=()=>summary.replaceChildren();
  pair.querySelector('button').onclick=()=>{
    try {
      const dates=pair.querySelectorAll('input');
      const exercise=buildGraph([...pair.querySelectorAll('textarea')].map((area,i)=>({
        id:i?'B':'A',text:area.value,date:dates[i].value.trim()||null
      })));
      summary.replaceChildren(node('p','Fictional exercise · excluded from review'));
      for(const event of exercise.events)summary.append(quote(event),node('p',range(event.time.order)));
      for(const edge of exercise.links)summary.append(node('p',edge.type+' · '+edge.order+' · '+edge.reasons.join(', ')));
      if(!exercise.links.length||exercise.issues.length)summary.append(node('p','Incomplete or unsupported evidence.'));
    } catch {summary.textContent='Check calendar precision and source limits.';}
  };
  dialog.onclose=()=>{
    content.replaceChildren();summary.replaceChildren();pair.open=false;
    for(const el of pair.querySelectorAll('input,textarea'))el.value=el.defaultValue;
  };
  return {saved,reset(){key=null;graph=null;decisions=[];reviewer.value='';}};
}
