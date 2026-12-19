'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const events={};
const scope='http://127.0.0.1:8765/';
const context={
 self:{registration:{scope},addEventListener:(name,fn)=>events[name]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}},
 caches:{open:async()=>({addAll:async requests=>{
  const paths=requests.map(r=>new URL(r.url).pathname);
  for(const pathname of paths){const file=path.join(__dirname,pathname==='/'?'index.html':pathname.slice(1));assert(fs.existsSync(file),pathname+' missing');}
  assert(paths.includes('/d2-evaluation-browser.js'));
  assert(paths.includes('/hubert-ui.js'));
  assert(paths.includes('/auto-analysis.js'));
 }}),keys:async()=>[],delete:async()=>true},
 Request:class{constructor(url){this.url=url}},URL,
};
vm.runInNewContext(fs.readFileSync(__dirname+'/sw.js','utf8'),context);
(async()=>{
 let wait;
 events.install({waitUntil:promise=>wait=promise});
 await wait;
 assert(events.activate);
 console.log('D2-6 PWA install asset list passed');
})().catch(e=>{console.error(e);process.exitCode=1});
