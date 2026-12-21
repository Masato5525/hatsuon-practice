(function(){
'use strict';
const KEY='hatsuon.autoAnalysis.pending.v1';
const box=document.createElement('section');box.id='autoAnalysisBox';box.className='panel';box.hidden=true;
box.innerHTML='<h3>保存後の分析</h3><p id="autoAnalysisStatus" role="status" aria-live="polite"></p><button type="button" id="autoAnalysisRetry" hidden>未完了の分析を再試行</button>';
document.getElementById('analysisScreen').insertBefore(box,document.getElementById('analysisPanel'));
const status=document.getElementById('autoAnalysisStatus'),retry=document.getElementById('autoAnalysisRetry');
let running=null,memory=[],storageOK=true,activeId=null;
function read(){if(!storageOK)return memory;try{const ids=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(ids)?ids.filter(x=>typeof x==='string'):[];}catch{storageOK=false;return memory;}}
function write(ids){memory=[...new Set(ids)];if(!storageOK)return false;try{localStorage.setItem(KEY,JSON.stringify(memory));return true;}catch{storageOK=false;return false;}}
function mark(id){const durable=write([...read(),id]);if(!durable)show('端末の再開情報を保存できません。ページを閉じる前に分析を完了してください。',true);return durable;}
function unmark(id){write(read().filter(x=>x!==id));}
function show(message,canRetry=false){box.hidden=false;status.textContent=message;retry.hidden=!canRetry;if(typeof CustomEvent==='function')window.dispatchEvent(new CustomEvent('hatsuon:auto-status',{detail:{recordingId:activeId,text:message,canRetry}}));}
function waitAcoustic(id){return new Promise(resolve=>{
 let done=false;const finish=state=>{if(done)return;done=true;clearTimeout(timer);window.removeEventListener('hatsuon:acoustic',handler);resolve(state);};
 const handler=event=>{if(event.detail?.recordingId===id)finish(event.detail.state);};
 window.addEventListener('hatsuon:acoustic',handler);
 const timer=setTimeout(()=>finish('failed'),300000);
 Promise.resolve(window.AnalysisUI.open(id,true)).catch(()=>finish('failed'));
 });}
async function process(id){
 const record=await RecordingStore.get(id);
 if(!record){unmark(id);return 'done';}
 show('「'+record.target+'」の保存済み結果を確認しています…');
 let acoustic=await RecordingStore.snapshots(id);
 let needsConfirmation=false;
 if(acoustic.length){await window.AnalysisUI.open(id,false);show('保存済みの音響結果を表示しました。音素結果を確認しています…');}
 else{
  if(window.RecordingUI.isBusy()){show('録音・分析の操作が終わると再開できます。',true);return 'paused';}
  show('音響分析中です。録音は端末に保存済みです。');
  const state=await waitAcoustic(id);
  if(state==='failed'){show('音響分析を完了できませんでした。録音は保存されています。',true);return 'failed';}
  needsConfirmation=state==='needs-confirmation';
 }
 const [saved]=await PhonemeStore.forRecording(id);
 if(saved){show('保存済みの音素照合結果を表示しました。');}
 else{
  show('音素分析を準備しています。初回のみモデルの取得確認が表示されます。');
  const state=await window.HubertUI.ensure(id);
  if(state!=='saved'){show(state==='paused'?'モデルの取得待ちです。録音は保存されています。':'音素分析を完了できませんでした。録音は保存されています。',true);return state;}
 }
 acoustic=await RecordingStore.snapshots(id);
 if(needsConfirmation||!acoustic.length){show('音素結果は保存しました。5音の音響区間を確認すると音響結果も保存できます。',true);return 'paused';}
 unmark(id);show('音響分析と音素照合の保存が完了しました。');return 'done';
}
async function runQueue(){
 if(running)return running;
 running=(async()=>{const seen=new Set();let incomplete=0;while(true){const id=read().find(value=>!seen.has(value));if(!id)break;seen.add(id);activeId=id;try{const outcome=await process(id);if(outcome!=='done')incomplete++;}catch(error){show('分析を再開できませんでした：'+error.message+'。録音は保存されています。',true);incomplete++;}}if(incomplete&&read().length)show('未完了の分析が'+read().length+'件あります。録音は保存済みです。詳細を確認して再試行できます。',true);})();
 try{await running;}finally{running=null;activeId=null;}
}
retry.onclick=()=>runQueue();
window.addEventListener('hatsuon:analysis-progress',event=>{if(event.detail?.recordingId===activeId)show(event.detail.text);});
window.addEventListener('hatsuon:acoustic',event=>{if(event.detail?.state==='saved'&&!running&&read().includes(event.detail.recordingId))queueMicrotask(runQueue);});
window.AutoAnalysis={mark,unmark,start:async id=>{mark(id);return runQueue();},retry:id=>{mark(id);return runQueue();}};
queueMicrotask(()=>{if(read().length)runQueue();});
})();
