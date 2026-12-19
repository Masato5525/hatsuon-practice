(function(root){
'use strict';
// Keep the recording database at version 2 so the previous release can reopen it.
let opened;
function db(){
 if(opened)return opened;
 opened=new Promise((resolve,reject)=>{
  const request=indexedDB.open('hatsuon-phoneme-v1',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('results',{keyPath:'id'}).createIndex('recordingId','recordingId');
  request.onsuccess=()=>{const value=request.result;value.onversionchange=()=>{value.close();opened=null;};resolve(value);};
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(Error('別のタブを閉じてから再試行してください。'));
 }).catch(error=>{opened=null;throw error;});
 return opened;
}
async function use(mode,action){
 const database=await db();
 return new Promise((resolve,reject)=>{
  const transaction=database.transaction('results',mode),store=transaction.objectStore('results');
  let value;
  transaction.oncomplete=()=>resolve(value);
  transaction.onabort=()=>reject(transaction.error||Error('音素結果の保存処理が中断されました。'));
  action(store,result=>{value=result;});
 });
}
async function forRecording(id){
 if(!await root.RecordingStore.get(id)){await removeForRecording(id);return [];}
 return use('readonly',(store,done)=>{
  const rows=[];
  store.index('recordingId').openCursor(id,'prev').onsuccess=event=>{
   const cursor=event.target.result;
   if(cursor){rows.push(cursor.value);cursor.continue();}else done(rows.sort((a,b)=>b.savedAt.localeCompare(a.savedAt)));
  };
 });
}
async function save(entry){
 if(!await root.RecordingStore.get(entry.recordingId))throw Error('録音が削除されたため音素結果を保存できません。');
 return use('readwrite',(store,done)=>{
  const id=crypto.randomUUID();
  store.add({...entry,id,savedAt:new Date().toISOString()});done(id);
 });
}
async function saveIfAbsent(entry){
 if(!await root.RecordingStore.get(entry.recordingId))throw Error('録音が削除されたため音素結果を保存できません。');
 return use('readwrite',(store,done)=>{
  store.index('recordingId').getKey(entry.recordingId).onsuccess=event=>{
   if(event.target.result!==undefined){done(event.target.result);return;}
   const id=crypto.randomUUID();
   store.add({...entry,id,savedAt:new Date().toISOString()});done(id);
  };
 });
}
function removeForRecording(id){
 return use('readwrite',store=>{
  store.index('recordingId').openKeyCursor(id).onsuccess=event=>{
   const cursor=event.target.result;
   if(cursor){store.delete(cursor.primaryKey);cursor.continue();}
  };
 });
}
root.PhonemeStore={forRecording,save,saveIfAbsent,removeForRecording};
})(globalThis);
