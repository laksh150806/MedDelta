import {homedir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from '../server.js';
import {storage,requireThat as check} from './store.mjs';
import {service} from './service.mjs';

export function platform(dir){
  const db=storage(dir),call=service(db);
  let until=0,count=0,heavy=0;
  const server=createServer(async(req,res)=>{
    res.setHeader('Content-Type','application/json');
    try{
      const h=req.headers,host='127.0.0.1:'+server.address().port;
      check(h.host===host&&h.origin==='http://'+host&&(!h['sec-fetch-site']||h['sec-fetch-site']==='same-origin'),403);
      check(req.method==='POST',405);
      check(h['content-type']==='application/json'&&!h['content-encoding'],415);
      check(/^Bearer [0-9a-f]{64}$/.test(h.authorization??''),401);
      const op=req.url.match(/^\/api\/v1\/([a-z]+)$/)?.[1];
      check(op,404);
      if(Date.now()>until){count=0;heavy=0;until=Date.now()+60000;}
      check(++count<=240,429);
      if(['create','experiment','restore','backup'].includes(op))check(++heavy<=12,429);
      const cap=op==='restore'?6300000:400000;
      check(Number(h['content-length'])<=cap,413);
      const parts=[];
      let size=0;
      for await(const chunk of req){
        check((size+=chunk.length)<=cap,413);parts.push(chunk);
      }
      const input=JSON.parse(Buffer.concat(parts).toString('utf8'));
      const result=await call(op,h.authorization.slice(7),input);
      res.end(JSON.stringify(result));
    }catch(e){
      res.writeHead(Number.isInteger(e?.status)&&e.status>=400&&e.status<500?e.status:400).end('{"error":"Request refused"}');
    }
  });
  server.requestTimeout=15000;
  server.headersTimeout=10000;
  server.maxConnections=16;
  server.setTimeout(35000);
  server.on('close',()=>db.close());
  return server;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  process.umask(0o077);
  const server=platform(process.env.MEDDELTA_HOME||join(homedir(),'.meddelta5'));
  server.listen(3217,'127.0.0.1',()=>console.log('Research lab http://127.0.0.1:3217/lab/index.html'));
}
