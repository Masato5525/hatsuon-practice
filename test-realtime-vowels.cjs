'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root={VowelCompare:{compare:()=>''}};root.globalThis=root;
vm.runInNewContext(fs.readFileSync(__dirname+'/live-feedback.js','utf8'),root);
for(const target of 'あいうえお'){
 const matched=root.LiveFeedback.describe({f1:500,f2:1500},target,()=>`響きが近い候補は「${target}」です。`);
 assert(matched.includes(`「${target}」`));assert(matched.includes('正しさは判定できません'));
 const different=root.LiveFeedback.describe({f1:500,f2:1500},target,()=>`響きが近い候補は「${target==='あ'?'い':'あ'}」です。`);
 assert(different.includes(`選択中の「${target}」`));assert(different.includes('発音の誤りとは限りません'));
}
assert(root.LiveFeedback.describe(null,'お').includes('測定できません'));
const html=fs.readFileSync(__dirname+'/index.html','utf8'),sw=fs.readFileSync(__dirname+'/sw.js','utf8');
for(const asset of ['practice-live-mode.css?v=r4-2','practice-live-mode.js?v=r4-2','live-ui.js?v=r4-2','live-feedback.js?v=r4-1'])assert(html.includes(asset)&&sw.includes(asset),asset);
assert(html.includes('id="liveMapLegend"')&&html.includes('id="livePrompt"'));
const live=fs.readFileSync(__dirname+'/live-ui.js','utf8'),record=fs.readFileSync(__dirname+'/recording-ui.js','utf8');
assert(live.includes('Object.keys(tones)')&&live.includes('VowelData[target].points'));
assert(live.includes('r.target===target')&&live.includes('pendingEpoch!==targetEpoch'));
assert(live.includes("$('livePanel').hidden=false"));
const recordUi=fs.readFileSync(__dirname+'/ui-record.js','utf8');
assert(!recordUi.includes("vowel?'「いー」"));
assert(recordUi.includes("live.hidden=!screen.classList.contains('realtimeMode')"));
assert.equal((record.match(/'あいうえお'\.includes\(target\)/g)||[]).length,2);
console.log('R4: five vowels, target feedback, past filter, stale-frame protection and PWA assets OK');
