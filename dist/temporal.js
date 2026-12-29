import {amountKey} from './amounts.js';
import {validDate} from './dates.js';

// Consume parsed records, without depending on a particular text or model adapter.
export function compareTimeline(docs, parsed, {normalizeMass = true} = {}) {
  const issues = parsed.flatMap(p => p.issues);
  function signature(event) {
    if (event.action === 'stop') return 'stop';
    return [amountKey(event, normalizeMass), event.route, event.frequency].join('|');
  }
  if(docs.length<2) return {items:[],issues:[...issues,{docId:'',line:0,text:'',reason:'Add at least two records to compare.'}],blocked:true};
  if(docs.some(d=>!validDate(d.date))) return {items:[],issues,blocked:true};
  const all=parsed.flatMap(p=>p.events);
  const keys=[...new Set(all.map(e=>e.key))];
  const latestDate=docs.map(d=>d.date).sort().at(-1);
  const latestDocs=docs.filter(d=>d.date===latestDate);
  const items=keys.map(key=>{
    const events=all.filter(e=>e.key===key).sort((a,b)=>a.date.localeCompare(b.date)||a.docId.localeCompare(b.docId)||a.line-b.line);
    const first=events[0], last=events.at(-1), transitions=[];
    let unresolved=false,changed=false;
    for(let i=1;i<events.length;i++) {
      const before=events[i-1],after=events[i];
      if(before.date===after.date && signature(before)!==signature(after)) {unresolved=true;transitions.push({kind:'conflict',before,after,text:'Different instructions share a document date; their order is unknown.'});}
      else if(signature(before)===signature(after)) {transitions.push({kind:'same',before,after,text:'The supported fields agree.'});}
      else if(after.action==='stop') {changed=true;transitions.push({kind:'change',before,after,text:'An explicit stop is documented. Confirm its intended effective date.'});}
      else if(after.action==='change' || (before.action==='stop' && after.action==='start')) {changed=true;transitions.push({kind:'change',before,after,text:'An explicit change is documented. This does not resolve earlier unexplained discrepancies.'});}
      else {unresolved=true;transitions.push({kind:'conflict',before,after,text:'The instruction differs without an explicit change explaining the transition.'});}
    }
    // Omission describes the record only; it never changes treatment state.
    const absent=latestDocs.some(d=>!events.some(e=>e.docId===d.id));
    const incomplete=issues.length>0;
    let status,label,summary,question;
    if(unresolved) {status='conflict';label='Needs clarification';summary='The records contain a difference that is not fully explained.';question=`Which documented instruction for ${first.name} was intended, and from what date? Confirm against the original records.`;}
    else if(absent && last.action!=='stop') {status='missing';const selection=latestDocs.some(d=>['pdf','image'].includes(d.sourceImport?.type)&&!events.some(e=>e.docId===d.id));label=selection?'Not in imported selection':'Not in latest record';summary=selection?'This medicine was not found in the reviewed selection. Check the original document; it may appear in unread, unselected, or unconfirmed content.':'This medicine is not listed in at least one of the latest records. That does not establish that it was stopped.';question=`Was ${first.name} intentionally omitted, continued elsewhere, or explicitly stopped?`;}
    else if(last.action==='stop') {status='stopped';label='Stop documented';summary=last.extraction==='human-confirmed'?'A reviewer interpreted the latest available instruction as a stop. Check the original text and confirmed fields.':'An explicit stop appears in the latest available instruction for this medicine.';question='Confirm the intended effective date and whether later instructions exist.';}
    else if(changed) {status='change';label='Change documented';summary='The records explicitly describe a change in the written instruction.';question='Confirm the change and its effective date with the source record.';}
    else if(events.length===1) {status='new';label='First documented';summary='Only one instruction was found. This does not establish when treatment began.';question='Confirm earlier history if needed.';}
    else {status='consistent';label='Matching instructions';summary='The supported fields match across the records where this medicine appears.';question='Confirm the extracted fields and any details not included in this prototype.';}
    return {key,name:first.name,events,transitions,status,label,summary,question,latest:last,incomplete,absent};
  });
  const priority={conflict:0,missing:1,change:2,stopped:3,new:4,consistent:5};
  items.sort((a,b)=>priority[a.status]-priority[b.status]||a.name.localeCompare(b.name));
  return {items,issues,blocked:false,latestDate};
}
