import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes,randomUUID,createCipheriv,createDecipheriv,scryptSync} from 'node:crypto';
import {mkdirSync,lstatSync,readFileSync,writeFileSync,statSync,existsSync,realpathSync} from 'node:fs';
import {join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

export function requireThat(ok,status=400){
  if(!ok)throw Object.assign(Error('Request refused'),{status});
}
export const digest=s=>createHash('sha256').update(s).digest('hex');
const secret=()=>randomBytes(32).toString('hex');
const max=4*1024*1024;
function seal(key,scope,value){
  const payload=Buffer.from(JSON.stringify(value));
  requireThat(payload.length<=(scope==='backup1'?max:max-512*1024),413);
  const nonce=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',key,nonce);
  cipher.setAAD(Buffer.from(scope));
  const bytes=Buffer.concat([cipher.update(payload),cipher.final()]);
  return Buffer.concat([nonce,cipher.getAuthTag(),bytes]);
}
function open(key,scope,value){
  const cipher=createDecipheriv('aes-256-gcm',key,value.subarray(0,12));
  cipher.setAAD(Buffer.from(scope));
  cipher.setAuthTag(value.subarray(12,28));
  return JSON.parse(Buffer.concat([cipher.update(value.subarray(28)),cipher.final()]).toString());
}
function derive(pass,salt){
  requireThat(typeof pass==='string'&&pass.trim().length>=16&&pass.length<=512);
  return scryptSync(pass,salt,32,{N:131072,r:8,p:1,maxmem:192*1024*1024});
}

export function storage(dir){
  requireThat(typeof dir==='string'&&dir.length>0);
  mkdirSync(dir,{mode:0o700,recursive:true});
  const root=realpathSync(dir);
  requireThat(!(statSync(root).mode&0o077)&&!(root+sep).startsWith(fileURLToPath(new URL('../',import.meta.url)))&&
    !(root+sep).includes(sep+'dist'+sep));
  const dbFile=join(root,'workspaces.sqlite');
  const local=name=>{
    const file=join(root,name);
    if(!existsSync(file)){
      requireThat(!existsSync(dbFile));
      writeFileSync(file,secret(),{flag:'wx',mode:0o600});
    }
    requireThat(realpathSync(file)===file&&statSync(file).nlink===1&&!(statSync(file).mode&0o077));
    const value=readFileSync(file,'utf8');
    requireThat(/^[a-f0-9]{64}$/.test(value));return value;
  };
  const key=Buffer.from(local('key'),'hex'), admin=digest(local('operator.token'));
  for(const suffix of ['','-shm','-wal','-journal']){
    const stat=lstatSync(dbFile+suffix,{throwIfNoEntry:false});
    requireThat(!stat||stat.isFile()&&stat.nlink===1);
  }
  const db=new DatabaseSync(dbFile);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; PRAGMA busy_timeout=2000; PRAGMA trusted_schema=OFF;');
  function transaction(fn){
    db.exec('BEGIN IMMEDIATE');
    try {const result=fn();db.exec('COMMIT');return result;}
    catch(e){db.exec('ROLLBACK');throw e;}
  }
  const migrations=[
    'CREATE TABLE space(id TEXT PRIMARY KEY, rev INTEGER NOT NULL, body BLOB NOT NULL) STRICT; CREATE TABLE grant_key(hash TEXT PRIMARY KEY, space TEXT REFERENCES space(id) ON DELETE CASCADE, role TEXT NOT NULL, UNIQUE(space,role)) STRICT;',
    'CREATE TABLE audit(id INTEGER PRIMARY KEY, space TEXT REFERENCES space(id) ON DELETE CASCADE, rev INTEGER NOT NULL, at TEXT NOT NULL, role TEXT NOT NULL, action TEXT NOT NULL) STRICT;'
  ];
  transaction(()=>{
    const v=db.prepare('PRAGMA user_version').get().user_version;
    requireThat(v<=migrations.length);
    for(let i=v;i<migrations.length;i++)db.exec(migrations[i]+' PRAGMA user_version='+(i+1));
  });
  const log=(id,rev,role,action)=>db.prepare('INSERT INTO audit(space,rev,at,role,action) VALUES(?,?,?,?,?)')
    .run(id,rev,new Date().toISOString(),role,action);
  const insert=(body,prior=[])=>{
    const id=randomUUID(),token=secret();
    db.prepare('INSERT INTO space VALUES(?,?,?)').run(id,1,seal(key,id+'@1',body));
    db.prepare('INSERT INTO grant_key VALUES(?,?,?)').run(digest(token),id,'developer');
    for(const e of prior)db.prepare('INSERT INTO audit(space,rev,at,role,action) VALUES(?,?,?,?,?)').run(id,e.rev,e.at,e.role,e.action);
    log(id,1,'operator',prior.length?'restore':'create');
    return {id,token,revision:1};
  };
  function access(token){
    const row=db.prepare('SELECT space.id,role,rev,body FROM grant_key JOIN space ON grant_key.space=space.id WHERE hash=?').get(digest(token));
    requireThat(row,403);
    return {...row,body:open(key,row.id+'@'+row.rev,row.body)};
  }
  const audit=id=>db.prepare('SELECT rev,at,role,action FROM audit WHERE space=? ORDER BY id').all(id);
  return {
    close:()=>db.close(),
    create(token,body){requireThat(digest(token)===admin,403);return transaction(()=>insert(body));},
    read(token){const r=access(token);return {...r,audit:r.role==='developer'?audit(r.id):[]};},
    update(token,expected,action,fn){
      return transaction(()=>{
        const {id,role,body,rev}=access(token);
        requireThat(expected===rev,409);
        requireThat(db.prepare('SELECT count(*) AS n FROM audit WHERE space=?').get(id).n<2000,413);
        const grant=who=>{
          requireThat(role==='developer'&&['author','left','right','adjudicator'].includes(who),403);
          const value=secret();
          db.prepare('INSERT INTO grant_key VALUES(?,?,?) ON CONFLICT(space,role) DO UPDATE SET hash=excluded.hash')
            .run(digest(value),id,who);
          return value;
        };
        const result=fn(body,role,grant);
        requireThat(!result?.then);
        db.prepare('UPDATE space SET rev=?,body=? WHERE id=?').run(rev+1,seal(key,id+'@'+(rev+1),body),id);
        log(id,rev+1,role,action);
        return {revision:rev+1,result};
      });
    },
    remove(token,revision){
      return transaction(()=>{
        const r=access(token);
        requireThat(r.role==='developer',403);requireThat(r.rev===revision,409);
        db.prepare('DELETE FROM space WHERE id=?').run(r.id);
        return {deleted:true};
      });
    },
    backup(token,pass){
      const {role,body,id}=access(token);requireThat(role==='developer',403);
      const salt=randomBytes(16);
      const archive=seal(key,'backup1',{body,audit:audit(id)});
      const pw=derive(pass,salt),nonce=randomBytes(12);
      const cipher=createCipheriv('aes-256-gcm',pw,nonce);
      cipher.setAAD(Buffer.from('MDB1'));
      const result=Buffer.concat([cipher.update(archive),cipher.final()]);
      return {backup:'MDB1.'+Buffer.concat([salt,nonce,cipher.getAuthTag(),result]).toString('base64')};
    },
    restore(token,pass,archive){
      requireThat(digest(token)===admin,403);
      requireThat(typeof archive==='string'&&archive.startsWith('MDB1.')&&archive.length<6200000);
      const all=Buffer.from(archive.slice(5),'base64');
      requireThat(all.length>60&&all.toString('base64')===archive.slice(5));
      const cipher=createDecipheriv('aes-256-gcm',derive(pass,all.subarray(0,16)),all.subarray(16,28));
      cipher.setAAD(Buffer.from('MDB1'));cipher.setAuthTag(all.subarray(28,44));
      const {body,audit:prior}=open(key,'backup1',Buffer.concat([cipher.update(all.subarray(44)),cipher.final()]));
      requireThat(body.schema==='workspace-1');
      return transaction(()=>insert(body,prior));
    }
  };
}
