'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context={};context.globalThis=context;
vm.runInNewContext(fs.readFileSync(__dirname+'/practice-menu.js','utf8'),context);
vm.runInNewContext(fs.readFileSync(__dirname+'/d2-evaluation-browser.js','utf8'),context);
const {PracticeMenu,D2Evaluation}=context;
assert.equal(PracticeMenu.rows.length,10);
assert.equal(PracticeMenu.rows.map(x=>x.letters).join(''),'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん');
for(const row of PracticeMenu.rows){
 const course=PracticeMenu.build(row.id);assert.equal(course.steps.length,5);
 assert.deepEqual(Array.from(course.steps[1],x=>x.target),[...row.letters]);
 assert(D2Evaluation.sequenceTargets.includes(course.steps[4][0].target));
 for(const item of course.steps.flat())if(['record','long','sequence'].includes(item.type))assert(D2Evaluation.expectedFor(item.target),item.target);
 for(const letter of row.letters){const single=PracticeMenu.build('single:'+letter);assert(single);assert.equal(single.steps.length,5);assert.equal(single.steps[1][0].target,letter);}
}
assert.equal(PracticeMenu.build('single:が'),null);
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const sw=fs.readFileSync(__dirname+'/sw.js','utf8');
assert(html.indexOf('auto-analysis.js?v=auto-1')<html.indexOf('practice-menu.js?v=d5-1'));
assert(html.indexOf('practice-menu.js?v=d5-1')<html.indexOf('practice-course.js?v=d5-1'));
for(const asset of ['practice-course.css?v=d5-1','practice-menu.js?v=d5-1','practice-course.js?v=d5-1'])assert(html.includes(asset)&&sw.includes(asset),asset);
assert(/recording-ui\.js\?v=[^"']+/.test(html));
assert(fs.readFileSync(__dirname+'/recording-ui.js','utf8').includes("hatsuon:recording-saved"));
console.log('D5: 10行・46文字・5段階・録音/分析導線 OK');
