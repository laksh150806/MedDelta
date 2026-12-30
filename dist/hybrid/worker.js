import {loadTagger} from './transformer.js';
import {propose} from './proposals.js';
import {suspicious} from '../nlp/extract.js';

self.onmessage=async ({data:{id,text,ocr}})=>{
  try {
    if (typeof text!=='string'||text.length>15000||suspicious(text)) throw new Error();
    const lines=text.split('\n').map((text,i)=>({text,line:i+1})).filter(r=>r.text.trim());
    if(lines.length>128)throw new Error();
    const response=await fetch('./token-model.json',{mode:'same-origin',credentials:'omit',redirect:'error'});
    if (!response.ok || !response.body) throw new Error();
    const reader=response.body.getReader();
    const bytes=new Uint8Array(179347);
    let position=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if(position+value.byteLength>bytes.length){await reader.cancel();throw new Error();}
      bytes.set(value,position);
      position+=value.byteLength;
    }
    if(position!==bytes.length)throw new Error();
    const model=await loadTagger(bytes);
    self.postMessage({rows:lines.map(r=>propose(r.text,{documentId:id,line:r.line,ocr},model))});
  } catch { self.postMessage({error:true}); }
  finally {self.close();}
};
