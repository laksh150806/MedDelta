// Conservative comparison; expanded extraction enters only after human confirmation.
import {confirmedEvent} from './review.js';
import {sourceLocation,needsOcrReview} from './provenance.js';
import {validDate} from './dates.js';
import {supportedName} from './language.js';
import {validAmount} from './amounts.js';
import {compareTimeline} from './temporal.js';
export const VERSION = '0.5.1';
const FREQUENCIES = ['once daily','twice daily','three times daily','once weekly','as needed','daily','weekly'];
export {validDate};
export function parseRecord(doc) {
  const events=[], issues=[];
  for(const warning of doc.sourceImport?.warnings||[])issues.push({docId:doc.id,line:0,text:doc.sourceImport.fileName,reason:warning});
  if(!validDate(doc.date)) issues.push({docId:doc.id,line:0,text:doc.date || '(missing date)',reason:'A valid document date is required before comparison.'});
  const lines=(doc.text || '').split('\n');
  lines.forEach((raw,index)=>{
    const source=raw.trim(); if(!source) return;
    const reviewed=confirmedEvent(doc,index+1,source);
    if(reviewed){events.push(reviewed);return;}
    if(needsOcrReview(doc)){issues.push({docId:doc.id,line:index+1,text:source,reason:'This record includes OCR. Review extraction and confirm each instruction against the original image before it enters the comparison.'});return;}
    const clean=source.replace(/^[-•]\s*/, '').replace(/[.]$/, '').trim();
    // Entire line must match. Additional qualifiers are never silently dropped.
    const stop=clean.match(/^stop\s+([a-z][a-z -]{1,60})$/i);
    const re=new RegExp('^(?:(start|continue|change)\\s+)?([a-z][a-z -]{1,60}?)\\s+(\\d+(?:\\.\\d+)?)\\s*(mg|mcg|g|ml|units?)\\s+(?:(orally|oral|topically|topical)\\s+)?('+FREQUENCIES.join('|')+')$','i');
    const match=clean.match(re);
    if(!stop && (!match || !validAmount(match[3]))) {issues.push({docId:doc.id,line:index+1,text:source,reason:'Not fully understood. Use one instruction per line, such as “Continue Metformin 500 mg orally twice daily”. Tapers, combinations, durations, and other qualifiers need manual review.'});return;}
    const name=(stop?stop[1]:match[2]).trim().replace(/\s+/g,' ');
    if (!supportedName(name)) { issues.push({docId:doc.id,line:index+1,text:source,reason:'Unsupported action or qualifier. Review extraction or leave unresolved.'}); return; }
    const event={docId:doc.id,docTitle:doc.title,date:doc.date,line:index+1,source,sourceLocation:sourceLocation(doc,index+1,source),key:name.toLowerCase(),name:name[0].toUpperCase()+name.slice(1),action:stop?'stop':(match[1]?.toLowerCase() || 'listed')};
    if(!stop) {event.amount=Number(match[3]);event.unit=match[4].toLowerCase().replace(/^unit$/,'units');event.route=match[5]?.toLowerCase().replace('orally','oral').replace('topically','topical') || 'unspecified';event.frequency=match[6].toLowerCase().replace(/^daily$/,'once daily').replace(/^weekly$/,'once weekly');}
    events.push(event);
  });
  if(!events.length && !issues.length) issues.push({docId:doc.id,line:0,text:'(empty record)',reason:'Add at least one medication instruction.'});
  return {events,issues};
}
export function regimen(e) {return e.action==='stop'?'Explicit stop recorded':`${e.amount} ${e.unit} · ${e.route==='unspecified'?'route not stated':e.route} · ${e.frequency}`;}
export function compareRecords(documents) {
  return compareTimeline(documents, documents.map(parseRecord));
}
export const DEMOS={
  natural:{title:'Review natural wording',description:'Review model suggestions against the original words before comparing.',records:[
    {id:'d1',title:'Earlier medication list',date:'2026-09-02',text:'Continue Metformin 500 mg orally once daily.\nContinue Amlodipine 5 mg orally once daily.\nContinue Cetirizine 10 mg orally once daily.'},
    {id:'d2',title:'Follow-up instructions',date:'2026-09-18',text:'Please increase Metformin to 500 mg by mouth twice a day.\nPlease keep taking Amlodipine 5 mg by mouth every day.\nPlease discontinue taking Cetirizine.'}
  ]},
  handoff:{title:'Discharge & follow-up',description:'An unexplained difference, an explicit change, and a missing instruction.',records:[
    {id:'d1',title:'Clinic prescription',date:'2026-09-02',text:'Continue Metformin 500 mg orally once daily.\nContinue Amlodipine 5 mg orally once daily.\nContinue Atorvastatin 10 mg orally once daily.\nContinue Cetirizine 10 mg orally once daily.'},
    {id:'d2',title:'Discharge medication list',date:'2026-09-10',text:'Change Metformin 500 mg orally twice daily.\nContinue Amlodipine 5 mg orally once daily.\nContinue Atorvastatin 10 mg orally once daily.\nStop Cetirizine.'},
    {id:'d3',title:'Follow-up note',date:'2026-09-18',text:'Continue Metformin 500 mg orally twice daily.\nContinue Amlodipine 10 mg orally once daily.'}
  ]},
  clear:{title:'A documented change',description:'A small example with an explicit change and matching instructions.',records:[
    {id:'d1',title:'Earlier medication list',date:'2026-09-02',text:'Continue Metformin 500 mg orally once daily.\nContinue Amlodipine 5 mg orally once daily.'},
    {id:'d2',title:'Follow-up medication list',date:'2026-09-18',text:'Change Metformin 500 mg orally twice daily.\nContinue Amlodipine 5 mg orally once daily.'}
  ]},
  uncertain:{title:'Missing information',description:'An unread instruction stays visible for manual review.',records:[
    {id:'d1',title:'Earlier medication list',date:'2026-09-02',text:'Continue Metformin 500 mg orally once daily.\nContinue Atorvastatin 10 mg orally once daily.'},
    {id:'d2',title:'Incomplete follow-up note',date:'2026-09-18',text:'Continue Metformin 500 mg orally once daily.\nAtorvastatin — instruction unclear.'}
  ]}
};
