import {originalRegion,ambiguousNumber} from '../scan.js';
const middle=b=>(b.y0+b.y1)/2;
function box(items){
  const boxes=items.map(w=>w.bbox);
  return {x0:Math.min(...boxes.map(b=>b.x0)),y0:Math.min(...boxes.map(b=>b.y0)),
    x1:Math.max(...boxes.map(b=>b.x1)),y1:Math.max(...boxes.map(b=>b.y1))};
}

// Require manual layout choice. A large gap is a possible cell boundary,
// never evidence that a number belongs to the name on the left.
export function reconstruct(lines,transform,mode='original'){
  if(!['columns','table','original'].includes(mode))throw Error('Unknown layout');
  const cells=[];
  for(const l of lines){
    const words=l.words??[];
    const chunks=[];
    if(mode!=='original'&&words.length&&words.map(w=>w.text).join('').replace(/\s/g,'')===l.text.replace(/\s/g,'')){
      let prev;
      for(const word of words){
        if(!prev||word.bbox.x0-prev.x1>Math.max(2*(prev.y1-prev.y0),transform.w*.045))chunks.push([]);
        chunks.at(-1).push(word);
        prev=word.bbox;
      }
    }
    for(const chunk of chunks.length>1?chunks:[null]){
      const bbox=chunk?box(chunk):l.bbox;
      cells.push({text:chunk?chunk.map(w=>w.text).join(' '):l.text,bbox,
        sourceLine:l.line,raw:l.originalText,region:originalRegion(bbox,transform),
        confidence:chunk?Math.min(...chunk.map(w=>w.confidence??0)):l.confidence});
    }
  }
  if(cells.length>500)throw Error('Too many candidate cells');
  const positioned=cells.every(c=>c.bbox);
  const rows=[];
  if(positioned)for(const c of [...cells].sort((a,b)=>middle(a.bbox)-middle(b.bbox))){
    const previous=rows.at(-1);
    if(!previous||Math.abs(middle(previous[0].bbox)-middle(c.bbox))>0.52*(c.bbox.y1-c.bbox.y0))rows.push([]);
    rows.at(-1).push(c);
  }
  rows.forEach((row,r)=>row.sort((a,b)=>a.bbox.x0-b.bbox.x0).forEach((c,i)=>{c.row=r+1;c.column=i+1;}));
  const dual=rows.filter(r=>r.length===2&&r[0].bbox.x1<r[1].bbox.x0);
  const split=dual.length>=2?[Math.max(...dual.map(r=>r[0].bbox.x1)),Math.min(...dual.map(r=>r[1].bbox.x0))]:null;
  const aligned=Boolean(split&&split[0]<split[1]);
  const possibleTable=aligned&&dual.some(r=>/^(?:\d|dose|amount|strength)/i.test(r[1].text));
  if(mode==='original'||!positioned)return {lines,aligned,possibleTable,applied:false};
  let groups;
  if(mode==='table')groups=rows.map(row=>row);
  else{
    if(!aligned)return {lines,aligned,possibleTable,applied:false};
    const center=(split[0]+split[1])/2;
    const sorted=rows.flat().sort((a,b)=>Number(a.bbox.x0>=center)-Number(b.bbox.x0>=center)||a.row-b.row);
    groups=sorted.map(c=>[c]);
  }
  const output=groups.map((group,i)=>{
    const base=lines.find(l=>l.line===group[0].sourceLine);
    const text=group.map(c=>c.text).join(' ');
    const bbox=box(group);
    const confidence=group.some(c=>c.confidence==null)?null:Math.min(...group.map(c=>c.confidence));
    const association=mode==='table'&&aligned&&group.length===2&&
      /^[a-z][a-z-]{3,}$/i.test(group[0].text)&&/^\d+(?:\.\d+)? (mg|mcg|ml|g)\b/i.test(group[1].text)&&!ambiguousNumber(text);
    return {...base,words:undefined,line:i+1,text,originalText:text,bbox,confidence,needsCloserLook:true,
      layout:{mode,cells:group,association:association?'possible name and amount':'unresolved',reviewRequired:true}};
  });
  return {lines:output,aligned,possibleTable,applied:true};
}

export function sections(pages) {
  const seen=new Map();
  for(const page of pages)for(const line of page.lines){
    const key=line.text.trim().toLowerCase();
    if(!seen.has(key))seen.set(key,new Set());
    seen.get(key).add(page.number);
  }
  return pages.flatMap(page=>page.lines.map((l,i)=>{
    const repeated=seen.get(l.text.trim().toLowerCase()).size>1;
    const role=/\bcontinued\b|^cont\./i.test(l.text)?'continuation':
      /^(?:page \d+|confidential)/i.test(l.text)?'footer':
      /^(?:medication|drug)\s+(?:name|dose|amount|strength)/i.test(l.text)?'header':
      repeated&&(i===0||i===page.lines.length-1)?'repeated margin':'body';
    return {page:page.number,line:l.line,role,repeated};
  }));
}

// Avoid contrast clipping when only pale ink is present. Blank or
// unmeasurable input falls back to the original contrast too.
export function faintInk(canvas){
  const thumb=document.createElement('canvas');
  thumb.width=400;thumb.height=400;
  const ctx=thumb.getContext('2d');
  ctx.drawImage(canvas,0,0,400,400);
  const bytes=ctx.getImageData(0,0,400,400).data;
  let dark=0;
  for(let i=0;i<bytes.length;i+=4)if(bytes[i+3]>200&&bytes[i]+bytes[i+1]+bytes[i+2]<450)dark++;
  return dark<12;
}
