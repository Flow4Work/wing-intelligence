import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync, openSync, closeSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname, '..');
process.chdir(root);
const mode = process.argv[2] || 'help';
const state = resolve(root, '.parallel');
const next = require.resolve('next/dist/bin/next');
const run = (file, args, env = process.env) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [file, ...args], {cwd:root, env, stdio:'inherit'});
  child.once('error', reject);
  child.once('exit', (code, signal) => code === 0 ? resolve() : reject(new Error('Exit '+(code ?? signal))));
});
const portFree = port => new Promise((resolve, reject) => {
  const s = createServer(); s.once('error', reject);
  s.listen(port, '127.0.0.1', () => s.close(resolve));
});
function config(id, dist) {
  const name = 'tsconfig.parallel-'+id+'.json';
  const original = JSON.parse(readFileSync('tsconfig.json','utf8'));
  original.compilerOptions = {...original.compilerOptions, incremental:true, tsBuildInfoFile:'.parallel/'+id+'.tsbuildinfo'};
  original.include = ['next-env.d.ts','src/**/*.ts','src/**/*.tsx',dist+'/types/**/*.ts',dist+'/dev/types/**/*.ts'];
  original.exclude = ['node_modules'];
  writeFileSync(name, JSON.stringify(original,null,2)+'\n');
  return {...process.env, INTEL_BUILD_DIR:dist, INTEL_TSCONFIG:name, INTEL_LOCAL_OWNER:'0'};
}
async function locked(id, action) {
  const lock = resolve(state,id+'.lock'); let fd;
  try {fd = openSync(lock,'wx');} catch(e) {if(e.code==='EEXIST') throw new Error(id+' already running; inspect '+lock+' before removing a stale lock.');throw e;}
  writeFileSync(fd, JSON.stringify({pid:process.pid,started:new Date().toISOString()}));
  try {await action();} finally {closeSync(fd);unlinkSync(lock);}
}
async function main() {
  if(mode==='help'){console.log('preview [port=6118] | check [task-id] | release | status');return;}
  mkdirSync(state,{recursive:true});
  if(mode==='status'){console.log('Preview: http://127.0.0.1:6118/ | release lock:',existsSync(resolve(state,'release.lock')));return;}
  if(mode==='preview'){await run(resolve(root,'scripts/live-local.mjs'),['serve']);}else if(mode==='check'){
    const id=(process.argv[3]||'task').replace(/[^a-zA-Z0-9_-]/g,'-');
    await locked('check-'+id,async()=>{const env=config('check-'+id,'.next-wing-6118');await run(require.resolve('typescript/bin/tsc'),['--noEmit','-p',env.INTEL_TSCONFIG],env);});
  }else if(mode==='release'){
    await locked('release',async()=>{
      const id='release-'+Date.now(),dist='.next-parallel-'+id,env=config(id,dist);
      await run(next,['build','--webpack'],env);
      if(!existsSync(resolve(dist,'BUILD_ID')))throw new Error('Missing BUILD_ID');
      writeFileSync(resolve(state,'candidate.json'),JSON.stringify({dist,tsconfig:env.INTEL_TSCONFIG,created:new Date().toISOString()},null,2));
      console.log('BUILD PASSED. Isolated export candidate '+dist+'; never promote it to local 6118.');
    });
  }else throw new Error('Unknown mode '+mode);
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
