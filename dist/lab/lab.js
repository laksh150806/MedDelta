import {client} from './sdk.js';
const $=id=>document.getElementById(id);
let call,view,timer;
function resetIdle(){
  if(!view)return;
  clearTimeout(timer);
  timer=setTimeout(()=>location.replace(location.pathname),15*60*1000);
}
for(const type of ['pointerdown','keydown','touchstart'])addEventListener(type,resetIdle);
addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
const text=(id,s)=>$(id).textContent=s;
function node(parent,tag,s='',cls=''){
  const n=document.createElement(tag);
  n.textContent=s;n.className=cls;parent.append(n);return n;
}
function section(parent,title){
  const n=node(parent,'section');node(n,'h2',title);return n;
}
function info(parent,title,value){
  const n=node(parent,'details');node(n,'summary',title);
  node(n,'pre',JSON.stringify(value,null,2));return n;
}
let busy=false;
function bind(button,fn){
  button.onclick=async()=>{
    if(busy)return;
    busy=true;button.disabled=true;text('status','Working…');
    try{await fn();text('status','Updated locally.');}
    catch(e){text('status',e instanceof SyntaxError?'Check the file or JSON format.':e.message);$('status').scrollIntoView();}
    finally{button.disabled=false;busy=false;}
  };
}
function action(parent,s,fn,cls=''){bind(node(parent,'button',s,cls),fn);}
function input(parent,title,value='',options){
  const l=node(parent,'label',title),n=node(l,options?'select':'input');
  if(options)for(const option of options)node(n,'option',option);
  n.value=value;n.autocomplete='off';return n;
}
function save(data,file){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function issue(token){
  text('secret',token);$('issued').hidden=false;$('issued').scrollIntoView();
}
async function connect(token){
  call=client(token);await refresh();
  $('login').hidden=true;$('session').hidden=false;$('token').value='';$('restorePass').value='';
}
async function open(restore){
  const file=$('archive').files[0];
  if(restore&&(!file||file.size>6300000))throw Error('Choose a valid backup.');
  const data=restore?{backup:JSON.parse(await file.text()).backup,pass:$('restorePass').value}:{};
  const result=await client($('token').value)(restore?'restore':'create',data);
  issue(result.token);await connect(result.token);
}
bind($('connect'),()=>connect($('token').value));
bind($('create'),()=>open(false));
bind($('restore'),()=>open(true));
bind($('refresh'),refresh);
$('leave').onclick=()=>location.replace(location.pathname);
$('hide').onclick=()=>{text('secret','');$('issued').hidden=true;};
async function mutate(op,data){
  const {result}=await call(op,{...data,revision:view.revision});
  await refresh();return result;
}
const sample=['Start Meravo.','Hold Meravo.','Restart Meravo.'].map((text,i)=>({id:'d'+i,date:'2030-01-0'+(i+1),text}));
function editor(parent,blind){
  const n=section(parent,blind?'Author a fictional case':'Import fictional sources');
  node(n,'p',blind?'Use 2–8 documents without labels, predictions, personal details or clues. Assigning a judge freezes the batch.':
    'Append new IDs only. Dates may be partial or null. Use kind “ocr” for transcribed scans. No binary uploads.');
  const area=node(node(n,'label','Document array · JSON'),'textarea');
  area.rows=6;area.spellcheck=false;area.value=blind||view.docs.length===0?JSON.stringify(sample,null,2):'[]';
  action(n,blind?'Submit case':'Append documents',()=>mutate(blind?'author':'append',{docs:JSON.parse(area.value)}));
}
async function graph(parent){
  const n=section(parent,'Trace evidence');
  node(n,'p','Literal mentions and proposed links. Checked links describe documentary evidence only.');
  const row=node(n,'div','','row'),fields={};
  for(const [key,title] of Object.entries({medication:'Written name',source:'Source ID',start:'From date',end:'Through date',dependency:'Dependency ID'}))
    fields[key]=input(row,title);
  fields.status=input(row,'Review','',['','pending','checked','rejected']);
  const focus=input(row,'Filter','All',['All','Conflicts','Unresolved identities']);
  const buttons=node(n,'div','','row'),output=node(n,'div');
  async function search(){
    const filter=Object.fromEntries(Object.entries(fields).filter(([,n])=>n.value).map(([k,n])=>[k,n.value]));
    if(focus.value==='Conflicts')filter.contradictions=true;
    if(focus.value==='Unresolved identities')filter.identity=true;
    const {explicit,relationships}=await call('query',{filter});
    output.replaceChildren();
    node(output,'h3',explicit.length+' source events including dependencies · '+relationships.length+' links');
    for(const e of explicit){
      const d=node(output,'details');
      node(d,'summary',e.id+' · '+(e.time.order?.lo??'Unknown order')+' · '+e.fields.name.original+' · '+(e.fields.action?.original??'listed'));
      node(d,'blockquote',e.support.text);info(d,'Fields, intervals and candidate identities',e);
    }
    let first=0;
    const more=node(output,'div'),next=node(output,'button','More links');
    function render(){
      for(const p of relationships.slice(first,first+20)){
        const a=node(more,'article','',p.uncertainty==='derived'?'':'warn');
        node(a,'h3',p.from+' → '+p.to+' · '+p.type+' · '+p.confirmation);
        for(const s of p.support)node(a,'blockquote',s.documentId+' ['+s.start+', '+s.end+')  '+s.text);
        node(a,'p',p.reasons.join(' · ')||'Derived from written evidence');
        info(a,'Derivation and dependencies',p);
        const buttons=node(a,'div','','row');
        action(buttons,'Inspect uncertainty',async()=>{
          const details=info(a,'Barriers and prior view · excluded from decisions',await call('context',{id:p.id}));
          details.open=true;
        },'alt');
        for(const decision of ['checked','rejected'])if(decision==='rejected'||p.uncertainty==='derived')
          action(buttons,decision==='checked'?'Mark checked':'Reject',()=>mutate('decision',{id:p.id,decision}),'alt');
      }
      first+=20;next.hidden=first>=relationships.length;
    }
    next.onclick=render;render();
  }
  action(buttons,'Search evidence',search);await search();
}
function table(n,rows){
  const t=node(node(n,'div','','scroll'),'table');
  rows.forEach((r,i)=>{const tr=node(t,'tr');for(const x of r)node(tr,i?'td':'th',String(x));});
}
function chart(n,points,title){
  node(n,'h3',title);
  const c=node(n,'canvas');c.width=640;c.height=240;
  c.setAttribute('aria-label',title+'. Values in the accompanying data.');c.setAttribute('role','img');
  const ctx=c.getContext('2d');ctx.font='16px system-ui';ctx.fillStyle='#183d37';
  ctx.fillText('1',8,23);ctx.fillText('0',8,221);ctx.fillText('1',603,235);
  ctx.strokeStyle='#94b8ac';ctx.strokeRect(30,16,580,200);
  ctx.fillStyle=ctx.strokeStyle='#12685b';ctx.lineWidth=3;ctx.beginPath();
  for(const [x,y] of points){ctx.lineTo(30+x*580,216-y*200);ctx.fillRect(27+x*580,213-y*200,6,6);}
  ctx.stroke();info(n,'Plot values',points);
}
function experiments(parent){
  const n=section(parent,'Experiment registry');
  node(n,'p','chains-1 · AI-assisted synthetic families. Challenge results are descriptive. No clinical validation.');
  const row=node(n,'div','','row');
  const split=input(row,'Dataset','challenge',['development','challenge']);
  const selection=input(row,'Baseline','all',['all','inherited','history','neural','hybrid']);
  const seed=input(row,'Tie and bootstrap seed','506');seed.type='number';
  action(n,'Run experiment',()=>mutate('experiment',{split:split.value,selection:selection.value,seed:Number(seed.value)}));
  for(const run of [...view.runs].reverse()){
    const {results,config,matched}=run.report;
    const a=node(n,'article');node(a,'h3',config.split+' · '+run.at);
    node(a,'p','Run '+run.id);
    table(a,[['Method','Exact','Covered','Errors','Matched errors / k','ms / history'],...Object.entries(results).map(([m,r])=>
      [m,r.exact+'/'+r.n,r.accepted,r.incorrect,matched[m].errors+' / '+matched[m].k,run.profile.profiles[m].msPerHistory.toFixed(3)])]);
    for(const [m,r] of Object.entries(results)){
      const d=node(a,'details');node(d,'summary',m+' · risk and error analysis');
      chart(d,r.curve.map(([k,e])=>[k/r.n,e/k]),'Coverage → conditional error');
      chart(d,(r.reliability?.bins??[]).filter(b=>b.n).map(b=>[b.estimate,b.hits/b.n]),'Fitted → observed agreement');
      const labels=[...new Set([...Object.keys(r.matrix),...Object.values(r.matrix).flatMap(Object.keys)])];
      table(d,[['Reference ↓ / proposal →',...labels],...labels.map(l=>[l,...labels.map(x=>r.matrix[l]?.[x]??0)])]);
      info(d,'Errors and quality indicators',r.errors);
    }
    info(a,'Configuration and hardware',[config,run.report.configHash,run.profile]);
    action(a,'Export plaintext research report',()=>save(run,'run-'+run.id+'.json'),'alt');
    action(a,'Rerun',()=>mutate('experiment',{split:config.split,selection:config.selection,seed:config.seed}));
  }
}
function controls(parent){
  const n=section(parent,'Simulation access');
  node(n,'p','Issue an author token first. Judges receive separate shuffled packets after authoring. Reissuing revokes that role’s previous token.');
  const role=input(n,'Role','author',['author','left','right','adjudicator']);
  action(n,'Issue role token',async()=>issue((await mutate('grant',{role:role.value})).token));
  info(n,'Paired simulation agreement',view.agreement);
  const b=section(parent,'Workspace controls');
  info(b,'Sources and unsupported lines',[view.docs,view.issues]);
  info(b,'Changes, decisions and audit',[view.changes,view.reviews,view.audit]);
  action(b,'Export plaintext source array',()=>save(view.docs,'fictional-sources.json'),'alt');
  const pass=input(b,'Backup passphrase · at least 16 characters');pass.type='password';
  action(b,'Download encrypted backup',async()=>{
    save(await call('backup',{pass:pass.value}),'workspace.mdb1');pass.value='';
  });
  node(b,'p','Restore requires this installation’s key, operator token and passphrase.');
  action(b,'Delete workspace',async()=>{
    if(confirm('Permanently delete this workspace and revoke all tokens?')){
      await call('remove',{revision:view.revision});location.reload();
    }
  },'alt');
}
function annotate(parent){
  if(!view.tasks.length)node(parent,'p','No available assignments. Refresh after both judgments are locked.');
  for(const [i,task] of view.tasks.entries()){
    const a=section(parent,'Case '+(i+1)+(task.locked?' · locked':''));
    for(const d of task.docs){node(a,'h3',d.id+' · '+(d.date??'Undated')+' · '+d.kind);node(a,'blockquote',d.text);}
    if(task.independent)info(a,'Original judgments and third vote',[task.independent,task.own,task.final]);
    if(task.locked&&(!task.independent||task.final))continue;
    const spans=[0,1].map(i=>{
      const row=node(a,'div','','row');
      const doc=input(row,'Evidence '+(i+1),task.docs[i].id,task.docs.map(d=>d.id));
      const start=input(row,'Start offset','0'),end=input(row,'End exclusive',String(task.docs[i].text.length));
      return ()=>({doc:doc.value,start:+start.value,end:+end.value});
    });
    const row=node(a,'div','','row');
    const relation=input(row,'First relative to second','withhold',['before','after','overlap','contradiction','withhold']);
    const identity=input(row,'Identity','uncertain',['same','different','uncertain']);
    const confidence=input(row,'Confidence','low',['low','medium','high']);
    const effort=input(row,'Correction seconds'),reason=input(a,'Evidence and uncertainty rationale');
    action(a,task.locked?'Lock adjudication':'Lock independent judgment',()=>{
      if(!effort.value)throw Error('Record correction seconds.');
      return mutate(task.locked?'adjudicate':'lock',{id:task.id,spans:spans.map(f=>f()),relation:relation.value,
        identity:identity.value,confidence:confidence.value,reason:reason.value,effort:Number(effort.value)});
    });
  }
}
async function refresh(){
  view=await call('view');resetIdle();const parent=$('desk');parent.replaceChildren();
  text('title',view.role+' · revision '+view.revision);
  if(view.role!=='developer'){
    node(parent,'p','Simulation only. This grant expires after eight hours. The page resets after 15 minutes idle.');
    action(parent,'Withdraw simulation data',async()=>{
      if(confirm('Withdraw this role, remove its judgments and revoke access? Author withdrawal deletes the entire simulated case bank. Offline backups need separate deletion.')){
        await call('withdraw',{revision:view.revision});location.reload();
      }
    },'alt');
  }
  if(view.role==='developer'){
    editor(parent,false);await graph(parent);experiments(parent);controls(parent);
  }else if(view.role==='author')editor(parent,true);
  else annotate(parent);
}
