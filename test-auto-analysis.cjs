'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/auto-analysis.js','utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function setup({audio=false,phoneme=false,fail=false,pending=[]}={}){
 const cells=new Map(),listeners=new Map(),storage=new Map();
 storage.set('hatsuon.autoAnalysis.pending.v1',JSON.stringify(pending));
 const element=id=>{if(!cells.has(id))cells.set(id,{id,hidden:false,textContent:'',insertBefore(){},replaceChildren(){}});return cells.get(id);};
 const state={audio,phoneme,opened:0,recognized:0,record:{id:'r',target:'か'}};
 const win={
  addEventListener(name,listener){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(listener)},
  removeEventListener(name,listener){listeners.get(name)?.delete(listener)},
  dispatchEvent(event){for(const listener of listeners.get(event.type)||[])listener(event)},
  RecordingUI:{isBusy:()=>false},
  AnalysisUI:{open:async(id,auto)=>{state.opened++;if(auto)queueMicrotask(()=>{if(!fail)state.audio=true;win.dispatchEvent({type:'hatsuon:acoustic',detail:{recordingId:id,state:fail?'failed':'saved'}});})}},
  HubertUI:{ensure:async()=>{state.recognized++;state.phoneme=true;return 'saved'}}
 };
 const context={window:win,document:{createElement:()=>element('new-'+Math.random()),getElementById:element},
  localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},
  RecordingStore:{get:async()=>state.record,snapshots:async()=>state.audio?[{id:'a'}]:[]},
  PhonemeStore:{forRecording:async()=>state.phoneme?[{id:'p'}]:[]},
  queueMicrotask,setTimeout,clearTimeout,console};
 vm.runInNewContext(source,context);
 return {state,storage,ui:context.window.AutoAnalysis,win};
}
(async()=>{
 const reused=setup({audio:true,phoneme:true});await reused.ui.start('r');
 assert.equal(reused.state.opened,1,'saved acoustic result is opened for display');
 assert.equal(reused.state.recognized,0,'saved phoneme result is not recomputed');
 assert.equal(reused.storage.get('hatsuon.autoAnalysis.pending.v1'),'[]');
 const fresh=setup();await fresh.ui.start('r');
 assert.equal(fresh.state.opened,1);assert.equal(fresh.state.recognized,1);
 assert.equal(fresh.storage.get('hatsuon.autoAnalysis.pending.v1'),'[]');
 const failed=setup({fail:true});await failed.ui.start('r');
 assert.deepEqual(JSON.parse(failed.storage.get('hatsuon.autoAnalysis.pending.v1')),['r']);
 assert.equal(failed.state.record.id,'r');assert.equal(failed.state.recognized,0);
 const resumed=setup({audio:true,pending:['r']});await tick();await tick();
 assert.equal(resumed.state.recognized,1);
 assert.equal(resumed.storage.get('hatsuon.autoAnalysis.pending.v1'),'[]');
 const during=setup();let added=false;
 during.win.HubertUI.ensure=async()=>{during.state.recognized++;if(!added){added=true;during.ui.mark('s');}during.state.phoneme=true;return 'saved'};
 await during.ui.start('r');
 assert.equal(during.storage.get('hatsuon.autoAnalysis.pending.v1'),'[]','a recording queued during analysis must also run');
 assert.equal(during.state.opened,2);
 console.log('Automatic analysis queue: reuse, save, failure and resume passed');
})().catch(error=>{console.error(error);process.exitCode=1});
