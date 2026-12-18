'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context={};context.globalThis=context;
vm.runInNewContext(fs.readFileSync(__dirname+'/d2-evaluation-browser.js','utf8'),context);
const {expectedFor,evaluateSaved}=context.D2Evaluation;
// Independent transcription of the D1-2 table, grouped by the requested rows.
const rows={
 'あいうえお':'a i u e o',
 'かきくけこ':'k a k i k u k e k o',
 'さしすせそ':'s a sh i s u s e s o',
 'たちつてと':'t a ch i ts u t e t o',
 'なにぬねの':'n a n i n u n e n o',
 'はひふへほ':'h a h i f u h e h o',
 'まみむめも':'m a m i m u m e m o',
 'やゆよ':'y a y u y o',
 'らりるれろ':'r a r i r u r e r o',
 'わをん':'w a o N'
};
assert.equal(Object.keys(rows).reduce((n,row)=>n+[...row].length,0),46);
for(const [row,tokens] of Object.entries(rows)){
 const expected=tokens.split(' ');
 assert.deepEqual(Array.from(expectedFor(row),x=>x.token),expected,row);
 const chars=[...row];
 for(let i=0;i<chars.length;i++){
  const single=expectedFor(chars[i]);
  assert(single,chars[i]);
  assert.deepEqual(Array.from(expectedFor(row).filter(x=>x.charIndex===i),x=>x.token),Array.from(single,x=>x.token),chars[i]);
 }
}
assert.deepEqual(Array.from(expectedFor('あーいーうーえーおー'),x=>x.token),Array.from(expectedFor('あいうえお'),x=>x.token));
assert.deepEqual(Array.from(expectedFor('し'),x=>x.token),['sh','i']);
assert.deepEqual(Array.from(expectedFor('ち'),x=>x.token),['ch','i']);
assert.deepEqual(Array.from(expectedFor('つ'),x=>x.token),['ts','u']);
assert.deepEqual(Array.from(expectedFor('ふ'),x=>x.token),['f','u']);
assert.deepEqual(Array.from(expectedFor('を'),x=>x.role),['vowel']);
assert.deepEqual(Array.from(expectedFor('ん'),x=>x.role),['other']);
assert.equal(expectedFor('が'),null);
assert.equal(expectedFor('かが'),null);
const result=evaluateSaved({id:'r',target:'な'},{recordingId:'r',target:'な',status:'recognized',tokens:['n','a','N']});
assert.deepEqual(Array.from(result.comparison.phonemes,x=>x.status),['match','match']);
assert.equal(result.comparison.extras[0].token,'N');
assert.equal(result.pronunciationJudgment,'withheld');
console.log('D3-1: 46 single kana, 10 ordered sequences, aliases, and D2 regression passed');
