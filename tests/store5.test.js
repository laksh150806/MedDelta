import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {storage} from '../platform/store.mjs';
const fixture=t=>{
 const dir=mkdtempSync(join(tmpdir(),'meddelta-'));
 const f={dir,db:storage(dir),admin:readFileSync(join(dir,'operator.token'),'utf8')};
 t.after(()=>{f.db.close();rmSync(dir,{recursive:true});});
 return f;
};
const body={schema:'workspace-1',title:'Fictional sample 77841'};
test('SQLite migrations and encrypted workspace restart preserve isolation',t=>{
 const f=fixture(t),a=f.db.create(f.admin,body),b=f.db.create(f.admin,{...body,title:'B'});
 assert.throws(()=>f.db.create(a.token,body));
 f.db.update(a.token,1,'change',state=>{state.value='only A';});
 f.db.close();f.db=storage(f.dir);
 assert.equal(f.db.read(a.token).body.value,'only A');
 assert.equal(f.db.read(b.token).body.value,undefined);
 assert(!readFileSync(join(f.dir,'workspaces.sqlite')).includes(body.title));
 assert.throws(()=>f.db.read("' OR true --"));
});
test('stale revisions and exceptions roll back grants, body and audit together',t=>{
 const {db,admin}=fixture(t),a=db.create(admin,body);
 let key;
 assert.throws(()=>db.update(a.token,1,'abort',(s,r,grant)=>{key=grant('left');s.title='bad';throw Error();}));
 assert.throws(()=>db.read(key));assert.equal(db.read(a.token).body.title,body.title);
 const b=db.update(a.token,1,'assign',(s,r,grant)=>grant('left'));
 assert.equal(db.read(b.result).role,'left');
 assert.throws(()=>db.update(a.token,1,'edit',()=>{}));
 assert.throws(()=>db.remove(b.result,2));
 assert.equal(db.read(a.token).audit.length,2);
 db.remove(a.token,2);assert.throws(()=>db.read(b.result));
});
test('authenticated backup restores only to a new workspace on same installation',t=>{
 const {db,admin}=fixture(t),a=db.create(admin,body),pass='synthetic test password';
 const {backup}=db.backup(a.token,pass);
 assert(!backup.includes(body.title));
 assert.throws(()=>db.restore(admin,pass+'x',backup));
 assert.throws(()=>db.restore(admin,pass,backup.slice(0,72)+(backup[72]==='a'?'b':'a')+backup.slice(73)));
 const restored=db.restore(admin,pass,backup);
 assert.notEqual(a.id,restored.id);assert.deepEqual(db.read(restored.token).body,body);
 assert.throws(()=>db.restore(a.token,pass,backup));
});
