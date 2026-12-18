'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context={};context.globalThis=context;
vm.runInNewContext(fs.readFileSync(__dirname+'/d2-evaluation-browser.js','utf8'),context);
vm.runInNewContext(fs.readFileSync(__dirname+'/practice-guide.js','utf8'),context);
const {sequenceLetters,cue}=context.PracticeGuide;
for(const target of context.D2Evaluation.sequenceTargets){
 const chars=Array.from(sequenceLetters(target));
 assert.equal(chars.join(''),target==='あーいーうーえーおー'?'あいうえお':target);
 assert.equal(cue(target,0).letter,chars[0]);
 for(let i=0;i<chars.length;i++){
  assert.equal(cue(target,i*2.5+.2).letter,chars[i]);
  assert.equal(cue(target,i*2.5+.2).phase,'speak');
  assert.equal(cue(target,i*2.5+2.1).phase,i===chars.length-1?'done':'rest');
  assert.equal(cue(target,i*2.5+.2).next,chars[i+1]||null);
 }
 assert.equal(cue(target,chars.length*2.5).phase,'done');
}
assert.equal(sequenceLetters('な'),null);
assert.equal(sequenceLetters('かが'),null);
const elements=new Map();
function element(id){
 if(!elements.has(id))elements.set(id,{value:'',hidden:false,children:[],addEventListener(name,fn){this[name]=fn},
  replaceChildren(){this.children=[]},append(child){this.children.push(child)}});
 return elements.get(id);
}
context.document={getElementById:element,createElement:()=>({textContent:''})};
context.window=context;
context.SequenceCore={target:'あーいーうーえーおー',vowels:[...'あいうえお'],build(){}};
element('recordVowel').value='なにぬねの';
vm.runInNewContext(fs.readFileSync(__dirname+'/sequence-ui.js','utf8'),context);
assert.deepEqual(element('seqPrompt').children.map(x=>x.textContent),['なー','にー','ぬー','ねー','のー']);
element('recordVowel').value='やゆよ';element('recordVowel').change();
assert.deepEqual(element('seqPrompt').children.map(x=>x.textContent),['やー','ゆー','よー']);
element('recordVowel').value='な';element('recordVowel').change();
assert.equal(element('seqPrompt').hidden,true);
console.log('D3-3: ten sequences and legacy alias use the visual cue schedule');
