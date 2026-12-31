import {originalRegion,ambiguousNumber} from '../scan.js';

const mid=w=>(w.bbox.y0+w.bbox.y1)/2;
const height=w=>w.bbox.y1-w.bbox.y0;
const start=/^(start|hold|continue|restart|stop)$/i;
const amount=/^\d+(?:\.\d+)? (?:mg|ml|mcg|g)$/i;
const name=/^(?:(?:start|continue|hold|restart|stop) )?[a-z][a-z-]{2,}$/i;
const value=words=>words.map(w=>w.text).join(' ');
const box=words=>Object.fromEntries(['x0','y0','x1','y1'].map(k=>[k,
  (k.endsWith('0')?Math.min:Math.max)(...words.map(w=>w.bbox[k]))]));
const header=t=>/^(medicine|drug|medication|page)\b/i.test(t);

// Layout hypotheses only. Preserve fragments whenever the page lacks a unique row match.
export function associate(lines,transform){
  const fallback=reason=>({lines,applied:false,possibleTable:false,reason});
  if(!lines.length||lines.some(l=>!l.words?.length||value(l.words).replace(/\s/g,'')!==l.text.replace(/\s/g,'')))
    return fallback('Incomplete word evidence');
  const words=lines.flatMap(l=>l.words.map(w=>({...w,sourceLine:l.line,raw:l.originalText})));
  if(words.length>2000||words.some(w=>!w.bbox||!Object.values(w.bbox).every(Number.isFinite)||height(w)<=0||w.bbox.x1<=w.bbox.x0))
    return fallback('Invalid geometry or too many words');
  const rows=[];
  for(const w of words.sort((a,b)=>mid(a)-mid(b))){
    const row=rows.at(-1);
    if(!row||mid(w)-mid(row[0])>.55*Math.max(height(w),height(row[0])))rows.push([w]);
    else row.push(w);
  }
  const groups=rows.map(row=>{
    const cells=[];
    let prev;
    for(const w of row.sort((a,b)=>a.bbox.x0-b.bbox.x0)){
      if(!prev||start.test(w.text)||w.bbox.x0-prev.bbox.x1>Math.max(2.5*height(w),transform.w*.045))cells.push([]);
      cells.at(-1).push(w);prev=w;
    }
    return cells;
  });
  const body=groups.filter(r=>!header(value(r.flat())));
  const paired=body.length>=2&&body.every(r=>r.length===2&&name.test(value(r[0]))&&amount.test(value(r[1])));
  const table=paired&&[0,1].every(i=>{
    const left=body.map(r=>r[i][0].bbox.x0);
    return Math.max(...left)-Math.min(...left)<transform.w*.04;
  });
  const candidates=[];
  for(const row of groups){
    const merge=table&&body.includes(row);
    for(const cells of merge?[row.flat()]:row){
      const bbox=box(cells),text=value(cells);
      const confidence=Math.min(...cells.map(w=>Number.isFinite(w.confidence)?w.confidence:0));
      const reasons=[];
      if(confidence<75)reasons.push('Low OCR confidence');
      if(ambiguousNumber(text)||/\d/.test(text)&&!/(?:^| )\d+(?:\.\d+)? (mg|mcg|ml|g)$/i.test(text))
        reasons.push('Uncertain number or unit');
      if(!merge&&(amount.test(text)||name.test(text)))reasons.push('Unpaired fragment');
      const source=lines.find(l=>l.line===cells[0].sourceLine);
      candidates.push({...source,bbox,text,words:cells,originalText:text,confidence,needsCloserLook:true,
        layout:{mode:'geometry-1',reviewRequired:true,association:merge?'possible name and amount':'unconfirmed',
          reasons,cells:cells.map(w=>({...w,region:originalRegion(w.bbox,transform)}))}});
    }
  }
  if(candidates.length>500)return fallback('Too many reconstructed fragments');
  // Cluster repeated left edges to recover arbitrary column counts.
  const cols=[];
  for(const line of [...candidates].sort((a,b)=>a.bbox.x0-b.bbox.x0)){
    if(!cols.length||line.bbox.x0-cols.at(-1)[0].bbox.x0>transform.w*.05)cols.push([]);
    cols.at(-1).push(line);
  }
  const columnar=!table&&cols.length>1&&cols.every(c=>c.length>=2&&c.every(l=>start.test(l.text.split(' ')[0])));
  const sorted=columnar?cols.flatMap(c=>c.sort((a,b)=>mid(a)-mid(b))):candidates;
  return {applied:true,possibleTable:table,lines:sorted.map((l,i)=>({...l,line:i+1})),columns:columnar?cols.length:1};
}
