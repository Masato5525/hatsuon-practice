'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const source=fs.readFileSync(__dirname+'/ui-record.js','utf8');
const guide=html.search(/<script src="\.\/practice-guide\.js\?v=[^"]+">/);
const recorder=html.search(/<script src="\.\/ui-record\.js\?v=[^"]+">/);
assert(guide>=0&&guide<recorder,'発音ガイドを練習画面より先に読み込む');
const data=JSON.parse(html.match(/const data=(\[.*?\]);const sources=/s)[1]);
const options=[...'あいうえお'].map(value=>({value}));
const legacy={value:'あーいーうーえーおー'};options.push(legacy);
const target={options,querySelector:()=>legacy,add(option,before){const index=options.indexOf(before);options.splice(index<0?options.length:index,0,option)}};
const start=source.indexOf('const target=$(\'recordVowel\')');
const end=source.indexOf('targetBox.innerHTML=',start);
assert(start>=0&&end>start);
vm.runInNewContext(source.slice(start,end),{
 $:()=>target,document:{createElement:()=>({})},data,
 Option:function(label,value){this.label=label;this.value=value}
});
assert.deepEqual(options.slice(0,46).map(option=>option.value),data.slice(0,46).map(item=>item.ch));
assert.equal(new Set(options.map(option=>option.value)).size,options.length);
assert.equal(options.length,57);
for(const kana of ['か','な','ん'])assert(options.some(option=>option.value===kana));
console.log('単音46文字、連続対象、スクリプト読込順: OK');
