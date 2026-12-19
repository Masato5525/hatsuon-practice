'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const elements=new Map();
function element(id){
 if(!elements.has(id)){
  const options=['recordVowel','historyVowel'].includes(id)?(id==='historyVowel'?[{value:''}]:[]).concat([...('あいうえお')].map(value=>({value})),{value:'あーいーうーえーおー'}):[];
  elements.set(id,{id,textContent:'',hidden:false,disabled:false,options,
   append(){},add(option,before){const index=options.indexOf(before);options.splice(index<0?options.length:index,0,option)},
   querySelector(){return options.find(x=>x.value==='あーいーうーえーおー')},replaceChildren(){},setAttribute(){}});
 }
 return elements.get(id);
}
let saved,target='な';
let workerReply,savedEntries=[];
class TestWorker{
 postMessage(message){
  assert.equal(message.type,'analyze');
  queueMicrotask(()=>this.onmessage({data:workerReply}));
 }
 terminate(){}
}
const context={
 document:{createElement:()=>element('created-'+Math.random()),getElementById:element,querySelectorAll:()=>[]},
 window:{AnalysisUI:{open(){},forget(){}},addEventListener(){}},
 RecordingStore:{get:async()=>({id:'r',target}),remove:async()=>{}},
 PhonemeStore:{forRecording:async()=>[saved],save:async entry=>{savedEntries.push(entry)}},
 Option:function(text,value){this.text=text;this.value=value},
 caches:{match:async()=>false},location:{href:'http://127.0.0.1:8765/'},navigator:{userAgent:'Chrome'},URL,
};
context.globalThis=context;context.window.D2Evaluation=context.D2Evaluation;
vm.runInNewContext(fs.readFileSync(__dirname+'/d2-evaluation-browser.js','utf8'),context);
context.window.D2Evaluation=context.D2Evaluation;
vm.runInNewContext(fs.readFileSync(__dirname+'/hubert-ui.js','utf8'),context);
assert.equal(element('recordVowel').options.length,57);
assert.equal(element('historyVowel').options.length,58);
assert.deepEqual(element('recordVowel').options.slice(0,46).map(x=>x.value),Array.from(context.D2Evaluation.singleTargets));
assert.deepEqual(element('recordVowel').options.slice(46).map(x=>x.value).sort(),Array.from(context.D2Evaluation.sequenceTargets).sort());
async function check(tokens,status,parts,note){
 saved={id:'p',recordingId:'r',target:'な',status,tokens,runs:[]};
 context.window.AnalysisUI.open('r');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(element('hubertParts').textContent,parts);
 assert(element('hubertNote').textContent.includes(note));
 assert.equal(element('hubertTokens').textContent,tokens.length?'モデルが出した音素列：'+tokens.join(' '):'モデルが出した音素列：認識不能');
 const counts=element('hubertCounts').textContent;
 if(status==='unrecognized')assert(counts.includes('認識不能'));
 else{assert(counts.includes('子音：'));assert(counts.includes('母音：'));assert(counts.includes('発音の点数ではありません'));}
}
(async()=>{
 await check(['n','a'],'recognized','子音 n：一致 ／ 母音 a：一致','発音の正しさは判定できません');
 await check(['n','a','N'],'recognized','子音 n：一致 ／ 母音 a：一致 ／ 追加 N','発音の正しさは判定できません');
 await check(['a'],'recognized','子音 n：欠落 ／ 母音 a：一致','発音の正しさは判定できません');
 await check(['n','n','a'],'recognized','子音 n：対応不確定 ／ 母音 a：一致 ／ 追加候補 n ／ 追加候補 n','対応を決められません');
 await check([],'unrecognized','音素：認識不能','発音の誤りを示すものではありません');
 for(const letter of context.D2Evaluation.singleTargets){
  target=letter;saved=null;context.window.AnalysisUI.open('r');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(element('hubertRun').disabled,false,letter);
 }
 target='ん';saved={id:'p',recordingId:'r',target,status:'recognized',tokens:['N'],runs:[]};
 context.window.AnalysisUI.open('r');await new Promise(resolve=>setImmediate(resolve));
 assert.equal(element('hubertParts').textContent,'音素 N：一致');
 assert(element('hubertCounts').textContent.includes('その他の音素：'));
 for(const row of context.D2Evaluation.sequenceTargets){
  target=row;saved=null;context.window.AnalysisUI.open('r');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(element('hubertRun').disabled,false,row);
 }
 async function showRow(row,tokens,status='recognized'){
  target=row;saved={id:'p',recordingId:'r',target:row,status,tokens,runs:[]};
  context.window.AnalysisUI.open('r');await new Promise(resolve=>setImmediate(resolve));
  return element('hubertParts').textContent;
 }
 const vowelRows=await showRow('あーいーうーえーおー',['a','i','y','u','u','e','o']);
 assert(vowelRows.includes('「う」 母音 u：対応不確定'));
 assert(vowelRows.includes('「え」 母音 e：一致'));
 assert(vowelRows.includes('「お」 母音 o：一致'));
 assert(vowelRows.includes('列全体の追加音素：'));
 assert(vowelRows.includes('母音重複候補'));
 const kaRows=await showRow('かきくけこ',['k','k','I','k','k','e','k','o']);
 assert(kaRows.includes('「か」 子音 k：一致 ／ 母音 a：欠落'));
 assert(kaRows.includes('「き」 子音 k：一致 ／ 母音 i：不一致（モデル出力 I）'));
 assert(kaRows.includes('「く」 子音 k：一致 ／ 母音 u：欠落'));
 assert(kaRows.includes('「け」 子音 k：一致 ／ 母音 e：一致'));
 assert(kaRows.includes('「こ」 子音 k：一致 ／ 母音 o：一致'));
 assert.equal(await showRow('わをん',['w','a','o','N']),'「わ」 子音 w：一致 ／ 母音 a：一致\n「を」 母音 o：一致\n「ん」 音素 N：一致');
 assert.equal(await showRow('やゆよ',[],'unrecognized'),'音素：認識不能');
 for(const row of context.D2Evaluation.sequenceTargets){
  const exact=Array.from(context.D2Evaluation.expectedFor(row),x=>x.token);
  const display=await showRow(row,exact);
  assert.equal(display.split('\n').length,row==='あーいーうーえーおー'?5:[...row].length,row);
  assert(!display.includes('不一致')&&!display.includes('欠落')&&!display.includes('追加'),row);
 }
 target='かきくけこ';saved=null;context.window.AnalysisUI.open('r');
 await new Promise(resolve=>setImmediate(resolve));
 context.Worker=context.window.Worker=TestWorker;
 workerReply={type:'result',result:{status:'recognized',tokens:['k','a','k','i','k','u','k','e','k','o'],runs:[]}};
 await element('hubertRun').onclick();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(savedEntries.length,1);
 assert.equal(savedEntries[0].target,'かきくけこ');
 assert.equal(savedEntries[0].tokens.join(' '),'k a k i k u k e k o');
 assert(element('hubertParts').textContent.includes('「こ」 子音 k：一致 ／ 母音 o：一致'));
 workerReply={type:'error',message:'test error'};
 await element('hubertRun').onclick();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(savedEntries.length,1);
 assert(element('hubertStatus').textContent.includes('test error'));
 target='な';
 context.PhonemeStore.forRecording=async()=>{throw Error('test failure')};
 context.window.AnalysisUI.open('r');
 await new Promise(resolve=>setImmediate(resolve));
 assert(element('hubertStatus').textContent.includes('録音を開けません：test failure'));
 let confirmations=0,automaticSaves=0;
 target='か';saved=null;context.navigator.onLine=true;
 context.confirm=()=>{confirmations++;return true};
 context.PhonemeStore.forRecording=async()=>saved?[saved]:[];
 context.PhonemeStore.saveIfAbsent=async entry=>{automaticSaves++;saved={...entry,id:'auto-p',savedAt:new Date().toISOString()};return saved.id};
 workerReply={type:'result',result:{status:'recognized',tokens:['k','a'],runs:[]}};
 assert.equal(await context.window.HubertUI.ensure('r'),'saved');
 assert.equal(confirmations,1);assert.equal(automaticSaves,1);
 assert.equal(saved.evaluationVersion,'d2-v1');
 assert.equal(saved.evaluation.comparison.phonemes[0].status,'match');
 assert.equal(await context.window.HubertUI.ensure('r'),'saved');
 assert.equal(automaticSaves,1,'saved recording must not be analyzed twice');
 saved=null;context.confirm=()=>false;
 assert.equal(await context.window.HubertUI.ensure('r'),'paused');
 assert.equal(automaticSaves,1,'declining the initial download must not save a new result');
 console.log('D2-6 saved-result UI flow passed');
})().catch(e=>{console.error(e);process.exitCode=1});
