'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=__dirname,html=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
const context={};context.globalThis=context;
vm.runInNewContext(fs.readFileSync(path.join(root,'d2-evaluation-browser.js'),'utf8'),context);
const d=context.D2Evaluation;
assert.equal(d.singleTargets.length,46);
assert.equal(d.sequenceTargets.filter(x=>x!=='あーいーうーえーおー').length,10);
for(const target of [...d.singleTargets,...d.sequenceTargets])assert(d.expectedFor(target)?.length,target+' lacks expected phonemes');
assert.deepEqual(Array.from(d.expectedFor('を'),x=>x.role),['vowel']);
assert.deepEqual(Array.from(d.expectedFor('ん'),x=>x.role),['other']);
for(const file of ['analysis-focus.js','analysis-focus.css','analysis-ui.js','ui-analysis.js','sequence-ui.js','practice-guide.js','hubert-ui.js','auto-analysis.js']){
 const ref='./'+file+'?v=u6-1';assert(html.includes(ref),file+' HTML reference');assert(sw.includes("'"+ref+"'"),file+' offline asset');assert(fs.existsSync(path.join(root,file)));
}
assert(html.indexOf('auto-analysis.js')<html.indexOf('analysis-focus.js'));
assert(sw.includes("const VERSION='hatsuon-v52-analysis-focus-u6'"));
for(const file of ['recording-store.js','phoneme-store.js','hubert-worker.js','formant-core.js'])assert(!html.includes('./'+file+'?v=u6-1'),file+' changed unexpectedly');
console.log('U1–U6: target coverage, special roles, script order and offline assets passed');
