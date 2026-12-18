'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const app=__dirname;
const context={};context.globalThis=context;
vm.runInNewContext(fs.readFileSync(path.join(app,'d2-evaluation-browser.js'),'utf8'),context);
const test=(tokens,status='recognized')=>context.D2Evaluation.evaluateSaved({id:'r',target:'な'},
 {recordingId:'r',target:'な',status,tokens});
assert.deepEqual(Array.from(test(['n','a']).comparison.phonemes,x=>x.status),['match','match']);
assert.equal(test(['n','a','N']).comparison.extras[0].token,'N');
assert.equal(test(['a']).comparison.phonemes[0].status,'missing');
assert.equal(test([], 'unrecognized').status,'unrecognized');
assert.equal(test(['n','a']).pronunciationJudgment,'withheld');
const html=fs.readFileSync(path.join(app,'index.html'),'utf8');
assert(html.indexOf('d2-evaluation-browser.js')<html.indexOf('hubert-ui.js?v=d2-5-1'));
const sw=fs.readFileSync(path.join(app,'sw.js'),'utf8');
assert(sw.includes("'./d2-evaluation-browser.js?v=d2-5-1'"));
assert(sw.includes("'./hubert-ui.js?v=d2-5-1'"));
console.log('D2-5 browser module and PWA asset references passed');

