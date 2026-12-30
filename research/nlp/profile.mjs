import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import {methods} from './methods.mjs';
import {load} from './runner.mjs';

const pipelines = methods(load('development'));
const method = process.argv[2];
if (!method) {
  const observations = Object.keys(pipelines).map(name => JSON.parse(execFileSync(
    process.execPath, [fileURLToPath(import.meta.url),name], {encoding:'utf8'})));
  console.log(JSON.stringify({node:process.version,arch:process.arch,platform:process.platform,
    protocol:'20 warm-up passes then 100 measured passes of 120 evaluation lines per fresh process. Wall microseconds per instruction. Process RSS includes runtime, dataset, all method definitions and cue fit.',
    observations},null,2));
} else {
  const texts = load('evaluation').map(r=>r.text);
  const predict = pipelines[method];
  for (let pass=0; pass<20; pass++) for (const text of texts) predict(text);
  const times = [];
  for (let pass=0; pass<100; pass++) for (const text of texts) {
    const start = performance.now();
    predict(text);
    times.push((performance.now()-start)*1000);
  }
  times.sort((a,b)=>a-b);
  const percentile = p => Number(times[Math.ceil(times.length*p)-1].toFixed(3));
  console.log(JSON.stringify({method,n:times.length,medianUs:percentile(.5),p95Us:percentile(.95),
    peakRssKiB:process.resourceUsage().maxRSS}));
}
