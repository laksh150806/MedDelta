import {needsOcrReview,sourceLocation} from '../provenance.js';
import {reviewMatches} from '../review.js';

const node=(type,value)=>{
  const el=document.createElement(type);
  el.textContent=value;
  return el;
};
let stop;
export function cancelHybrid() {stop?.();stop=null;}

export function hybridPanel(root,doc) {
  cancelHybrid();
  root.open=false;
  const run=node('button','Check with the local transformer');
  run.type='button';
  run.className='button button-outline';
  const output=node('div','');
  output.setAttribute('aria-live','polite');
  const state=node('p','Checks all fields against the clause parser. Agreement can still be wrong. Decisions stay outside the timeline.');
  root.replaceChildren(node('summary','Hybrid evidence check'),state,run,output);
  let read=()=>[];
  function render(rows) {
    output.replaceChildren();
    const checks=rows.map(row=>{
      const box=node('section','');
      box.append(node('strong','Line '+row.source.line),node('blockquote',row.text));
      output.append(box);
      if(row.reason) {box.append(node('p','Withheld · '+row.reason));return null;}
      for(const fields of row.mentions) {
        const list=node('ul','');
        for(const [key,f] of Object.entries(fields)) {
          list.append(node('li',key+' · '+f.original+' ['+f.start+', '+f.end+') · '+f.uncertainty));
        }
        box.append(list);
      }
      const label=node('label','Hybrid decision · line '+row.source.line);
      const select=node('select','');
      for(const [value,title] of [['pending','Pending'],['confirmed','I checked the original and all fields'],['rejected','Reject these proposals']]) {
        select.add(new Option(title,value));
      }
      select.value=row.confirmation;
      label.append(select);
      box.append(label);
      return select;
    });
    read=()=>rows.map((row,i)=>{
      const copy=structuredClone(row);
      copy.confirmation=checks[i]?.value || 'pending';
      copy.source.location=sourceLocation(doc,row.source.line,row.text.trim());
      for(const m of copy.mentions) for(const f of Object.values(m))f.confirmation=copy.confirmation;
      return copy;
    });
  }
  if (reviewMatches(doc,doc.extractionReview) && doc.extractionReview.hybridReview?.length) render(doc.extractionReview.hybridReview);
  run.onclick=()=>{
    run.disabled=true;
    state.textContent='Checking locally…';
    let worker, timer;
    stop=()=>{clearTimeout(timer);worker?.terminate();run.disabled=false;};
    const fail=()=>{cancelHybrid();state.textContent='Check unavailable. Verify the model, input and document length manually. Previous saved checks are unchanged.';};
    try {
      worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
      timer=setTimeout(fail,15000);
      worker.onerror=fail;
      worker.onmessage=({data})=>{
        if(data.error) return fail();
        cancelHybrid();
        state.textContent='Local model md-token-1 · agreement requires human review. No timeline changes.';
        render(data.rows);
      };
      worker.postMessage({id:doc.id,text:doc.text,ocr:needsOcrReview(doc)});
    } catch {fail();}
  };
  return ()=>read();
}
