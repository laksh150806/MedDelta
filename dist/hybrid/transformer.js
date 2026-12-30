import {validateMentions} from '../nlp/schema.js';

export const modelDigest = '38f7ede18569fa52c61449df77c29b01884983c7dfc90c293566562255843a28';
const width = 32;

function linear(input, weights, bias) {
  return bias.map((b,i) => {
    let sum=b;
    for (let j=0;j<input.length;j++) sum+=input[j]*weights[i*input.length+j];
    return sum;
  });
}

function normalize(x,scale,bias) {
  const mean=x.reduce((a,b)=>a+b,0)/width;
  const sd=Math.sqrt(x.reduce((s,v)=>s+(v-mean)**2,0)/width+1e-5);
  return x.map((v,i)=>(v-mean)/sd*scale[i]+bias[i]);
}

function attention(qkv, query) {
  const joined=[];
  for (const start of [0,16]) {
    const scores=qkv.map(key=>{
      let dot=0;
      for(let i=start;i<start+16;i++) dot+=query[i]*key[width+i];
      return dot/4;
    });
    const max=Math.max(...scores), exp=scores.map(v=>Math.exp(v-max));
    const sum=exp.reduce((a,b)=>a+b,0);
    for(let i=start;i<start+16;i++) {
      joined.push(qkv.reduce((s,v,j)=>s+v[2*width+i]*exp[j]/sum,0));
    }
  }
  return joined;
}

function tokenize(text) {
  return [...text.matchAll(/[A-Za-z]+(?:[-'][A-Za-z]+)*|[0-9]+(?:\.[0-9]+)?|[^\s]/gu)];
}

// Convert constrained BIO labels to ordered evidence. The model cannot emit
// free-form text. A broken continuation or duplicate field causes abstention.
function decode(text,tokens,tags) {
  const out=[];
  let fields={}, prior;
  for(let i=0;i<tokens.length;i++) {
    const tag=tags[i], token=tokens[i];
    if (tag==='O') { prior=null; continue; }
    const [key,event]=tag.slice(2).split(':');
    const start=token.index, end=start+token[0].length;
    if (tag.startsWith('I-')) {
      if(prior!==key || !fields[key]) return [];
      fields[key].end=end;
      fields[key].value=text.slice(fields[key].start,end);
    } else {
      if (fields.name && (key==='action'||key==='negation'||key==='name')) {
        out.push(fields);
        fields={};
      }
      if (fields[key]) return [];
      fields[key]={start,end,value:event??token[0]};
    }
    prior=key;
  }
  if (Object.keys(fields).length) out.push(fields);
  try { validateMentions(text,out); } catch { return []; }
  return out;
}

export async function loadTagger(bytes) {
  if (bytes.byteLength!==179347) throw new Error('Unexpected model length');
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  if (Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')!==modelDigest) {
    throw new Error('Unexpected model digest');
  }
  const {vocab,labels,weights:w,version}=JSON.parse(new TextDecoder().decode(bytes));
  const lexicon=new Map(vocab.map((word,i)=>[word,i]));
  const affine=(x,name)=>linear(x,w[name+'.weight'],w[name+'.bias']);
  const residual=(x,y,name)=>normalize(x.map((v,i)=>v+y[i]),w[name+'.weight'],w[name+'.bias']);
  function predict(text) {
    if(typeof text!=='string'||text.length>2000) return {mentions:[],tags:[]};
    const tokens=tokenize(text);
    if(tokens.length>48) return {mentions:[],tags:[]};
    const inputs=tokens.map(([word],p)=>{
      const key=/^[0-9]/.test(word)?'#num':word.toLowerCase();
      const offset=(lexicon.get(key)??1)*width;
      return w['word.weight'].slice(offset,offset+width).map((v,i)=>v+.35*w['position.weight'][p*width+i]);
    });
    const qkv=inputs.map(x=>linear(x,w['block.self_attn.in_proj_weight'],w['block.self_attn.in_proj_bias']));
    const tags=inputs.map((x,i)=>{
      const ctx=affine(attention(qkv,qkv[i]),'block.self_attn.out_proj');
      const hidden=residual(x,ctx,'block.norm1');
      const ff=affine(affine(hidden,'block.linear1').map(v=>Math.max(v,0)),'block.linear2');
      const logits=affine(residual(hidden,ff,'block.norm2'),'head');
      return labels[logits.indexOf(Math.max(...logits))];
    });
    return {mentions:decode(text,tokens,tags),tags};
  }
  return {version,predict};
}
