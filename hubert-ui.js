(function(){
'use strict';
const targets=new Set([...window.D2Evaluation.singleTargets,...window.D2Evaluation.sequenceTargets]);
const card=document.createElement('section');card.className='hubertCard panel';card.id='hubertCard';
card.innerHTML='<h3>音素の確認</h3><p>録音後、必要なときだけ端末内でモデルを動かします。初回は約63 MBを取得します。文字ごとの認識精度は未検証です。照合結果は発音の正誤を示しません。</p><div class="tools"><button type="button" id="hubertRun">音素を確認</button><button type="button" id="hubertCancel" hidden>中止</button></div><p id="hubertStatus" role="status" aria-live="polite"></p><div id="hubertOutput" hidden><p id="hubertTokens"></p><p id="hubertParts"></p><p id="hubertNote"></p><details><summary>音素ごとの上位候補</summary><div id="hubertCandidates"></div><p>PADは音素がないフレームを表します。数値はモデル内部の出力で、発音の正解率や聞き取り確率ではありません。</p></details></div><p id="hubertCache"></p>';
document.getElementById('analysisPanel').append(card);
const attribution=document.createElement('p');attribution.className='muted';
attribution.innerHTML='モデル：<a href="https://huggingface.co/air-air/japanese-hubert-base-phoneme-ctc-v4-ONNX" target="_blank" rel="noopener">Japanese HuBERT v4 ONNX</a>。<a href="./licenses/MODEL-APACHE-2.0.txt">モデルのライセンス</a>。リンクを開かなくても分析音声は送信されません。';
card.append(attribution);
const $=id=>document.getElementById(id),run=$('hubertRun'),stop=$('hubertCancel');
let selected=null,worker=null,serial=0;
const record=$('recordVowel'),history=$('historyVowel');
for(const letter of targets){
 const label=window.D2Evaluation.sequenceTargets.includes(letter)?'連続（'+(letter==='あーいーうーえーおー'?'あいうえお':letter)+'）':letter;
 if(![...record.options].some(option=>option.value===letter))record.add(new Option(label,letter),record.querySelector('option[value="あーいーうーえーおー"]'));
 if(history&&![...history.options].some(option=>option.value===letter))history.add(new Option(label,letter),history.querySelector('option[value="あーいーうーえーおー"]'));
}
function cancel(){serial++;worker?.terminate();worker=null;stop.hidden=true;run.disabled=!selected||!targets.has(selected.target);}
function render(entry){
 $('hubertOutput').hidden=false;
 const tokens=entry.tokens||[];
 $('hubertTokens').textContent=tokens.length?'モデルが出した音素列：'+tokens.join(' '):'モデルが出した音素列：認識不能';
 const evaluation=window.D2Evaluation.evaluateSaved({id:selected.id,target:selected.target},
  {recordingId:selected.id,target:selected.target,status:entry.status,tokens:entry.tokens});
 const labels={match:'一致',substitution:'不一致',missing:'欠落',ambiguous:'対応不確定'};
 const describe=x=>{
  const role=x.role==='consonant'?'子音':x.role==='vowel'?'母音':'音素';
  const recognized=x.status==='substitution'&&x.actualCandidates.length===1?'（モデル出力 '+tokens[x.actualCandidates[0]]+'）':'';
  return role+' '+x.token+'：'+labels[x.status]+recognized;
 };
 if(evaluation.status==='unrecognized')$('hubertParts').textContent='音素：認識不能';
 else if(evaluation.comparison?.phonemes){
  const {phonemes,extras}=evaluation.comparison;
  if(window.D2Evaluation.sequenceTargets.includes(selected.target)){
   const lines=[];
   for(const index of [...new Set(phonemes.map(x=>x.charIndex))]){
    const group=phonemes.filter(x=>x.charIndex===index);
    lines.push('「'+group[0].character+'」 '+group.map(describe).join(' ／ '));
   }
   if(extras.length)lines.push('列全体の追加音素：'+extras.map(x=>(x.status==='extra'?'追加':'追加候補')+' '+x.token+'（出力位置 '+(x.actualIndex+1)+'）'+(x.duplicateVowelCandidate?'・母音重複候補':'')).join(' ／ '));
   $('hubertParts').textContent=lines.join('\n');
  }else{
   const parts=phonemes.map(describe);
   for(const x of extras)parts.push('追加'+(x.status==='extra'?'':'候補')+' '+x.token);
   $('hubertParts').textContent=parts.join(' ／ ');
  }
 }else $('hubertParts').textContent='音素：照合保留';
 $('hubertNote').textContent=evaluation.message||'照合を保留しました。発音の正しさは判定できません。';
 const container=$('hubertCandidates');container.replaceChildren();
 for(const [i,row] of (entry.runs||[]).entries()){
  const p=document.createElement('p');p.textContent=`${i+1}. ${row.token}：`+row.candidates.map(x=>`${x.token} ${x.meanLogit.toFixed(2)}`).join(' ／ ');container.append(p);
 }
}
async function cacheStatus(){
 try{const base=new URL('./',location.href),model=new URL('models/air-air/japanese-hubert-base-phoneme-ctc-v4-ONNX/onnx/model_q4.onnx',base);
  const isIos=/iPhone|iPad/.test(navigator.userAgent),version=Number(/OS (\d+)_/.exec(navigator.userAgent)?.[1]||0);
  const name=isIos&&version<26?'ort-wasm-simd-threaded':'ort-wasm-simd-threaded.asyncify';
  const wasm=new URL(`vendor/${name}.wasm`,base);
  const ready=await caches.match(model.href)&&await caches.match(wasm.href);
  $('hubertCache').textContent=ready?'モデルと実行ファイルは端末に保存済みです。オフライン分析を試せます。':'モデルのオフライン準備は未完了です。初回は通信が必要です。';
 }catch{$('hubertCache').textContent='キャッシュ状態を確認できません。';}
}
async function select(id){
 cancel();selected=null;card.hidden=false;$('hubertOutput').hidden=true;$('hubertStatus').textContent='録音を確認しています…';run.disabled=true;
 const mine=serial;
 try{const record=await RecordingStore.get(id);if(mine!==serial)return;
  if(!record){$('hubertStatus').textContent='録音が見つかりません。';return;}
  selected={id,target:record.target};
  if(!targets.has(record.target)){$('hubertStatus').textContent='音素の確認は基本46文字の単音と指定の連続発音に対応します。';return;}
  $('hubertStatus').textContent='「'+record.target+'」の保存音声を確認できます。';run.disabled=false;
  const [saved]=await PhonemeStore.forRecording(id);if(mine!==serial)return;
  if(saved){render(saved);$('hubertStatus').textContent='保存済みの音素結果を表示しています。再分析もできます。';}
  cacheStatus();
 }catch(e){if(mine===serial)$('hubertStatus').textContent='録音を開けません：'+e.message;}
}
run.onclick=async()=>{
 if(!selected||worker)return;
 const id=selected.id,mine=++serial;run.disabled=true;stop.hidden=false;$('hubertOutput').hidden=true;
 $('hubertStatus').textContent='保存音声を確認しています…';
 try{const record=await RecordingStore.get(id);if(mine!==serial)return;
  if(!record)throw Error('録音が削除されています。');
  if(!window.Worker)throw Error('このブラウザはWorkerに対応していません。');
  worker=new Worker('./hubert-worker.js',{type:'module'});
  worker.onmessage=async({data})=>{
   if(mine!==serial)return;
   if(data.type==='progress'){$('hubertStatus').textContent=data.text;return;}
   if(data.type==='error'){$('hubertStatus').textContent='音素を確認できません：'+data.message;cancel();return;}
   if(data.type==='result'){
    const entry={recordingId:id,target:selected.target,...data.result};
    render(entry);$('hubertStatus').textContent='端末内での分析が終わりました。結果を保存しています…';
    worker?.terminate();worker=null;stop.hidden=true;run.disabled=false;
    try{await PhonemeStore.save(entry);if(mine===serial)$('hubertStatus').textContent='音素結果を端末に保存しました。';}
    catch(e){if(mine===serial)$('hubertStatus').textContent='結果は表示中ですが保存できません：'+e.message;}
    cacheStatus();
   }
  };
  worker.onerror=e=>{e.preventDefault();if(mine===serial){$('hubertStatus').textContent='モデルを実行できませんでした。';cancel();}};
  worker.postMessage({type:'analyze',blob:record.blob});
 }catch(e){if(mine===serial){$('hubertStatus').textContent='音素を確認できません：'+e.message;cancel();}}
};
stop.onclick=()=>{cancel();$('hubertStatus').textContent='中止しました。録音と既存の音響分析は残ります。';};
const oldOpen=window.AnalysisUI.open,oldForget=window.AnalysisUI.forget;
window.AnalysisUI.open=(id,auto)=>{select(id);return oldOpen(id,auto);};
window.AnalysisUI.forget=id=>{if(selected?.id===id){cancel();selected=null;card.hidden=true;}return oldForget(id);};
const oldRemove=RecordingStore.remove;
RecordingStore.remove=async id=>{await oldRemove(id);await PhonemeStore.removeForRecording(id);};
document.querySelectorAll('[data-screen]').forEach(button=>button.addEventListener('click',()=>{if(button.dataset.screen!=='analysis'&&worker){cancel();$('hubertStatus').textContent='画面を移動したため音素分析を中止しました。';}}));
window.addEventListener('pagehide',cancel);
})();
