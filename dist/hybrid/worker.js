import {loadTagger} from './transformer.js';
import {propose} from './proposals.js';
import {suspicious} from '../nlp/extract.js';

self.onmessage=async ({data:{id,text,ocr}})=>{
  try {
    if (typeof text!=='string'||text.length>15000||suspicious(text)) throw new Error();
    const lines=text.split('\n').map((text,i)=>({text,line:i+1})).filter(r=>r.text.trim());
    if(lines.length>128)throw new Error();
    const response=await fetch('./token-model.json',{mode:'same-origin',credentials:'omit',redirect:'error'});
    if (!response.ok) throw new Error();
    const model=await loadTagger(await response.arrayBuffer());
    self.postMessage({rows:lines.map(r=>propose(r.text,{documentId:id,line:r.line,ocr},model))});
  } catch { self.postMessage({error:true}); }
  finally {self.close();}
};
