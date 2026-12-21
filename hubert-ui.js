(function(){
'use strict';
const targets=new Set([...window.D2Evaluation.singleTargets,...window.D2Evaluation.sequenceTargets]);
const card=document.createElement('section');card.className='hubertCard panel';card.id='hubertCard';
card.innerHTML='<h3>音素の確認</h3><p>録音後、必要なときだけ端末内でモデルを動かします。初回は約63 MBを取得します。文字ごとの認識精度は未検証です。照合結果は発音の正誤を示しません。</p><div class="tools"><button type="button" id="hubertRun">音素を確認</button><button type="button" id="hubertCancel" hidden>中止</button></div><p id="hubertStatus" role="status" aria-live="polite"></p><div id="hubertOutput" hidden><section id="hubertSummary" aria-label="音素照合の要点"><h4>照合の要点</h4><p id="hubertCounts"></p><div id="hubertCharacters"></div><div id="hubertFocus"></div></section><p id="hubertNote"></p><details class="hubertRaw"><summary>モデルの原データ・音素列・上位候補</summary><p id="hubertTokens"></p><p id="hubertParts"></p><div id="hubertCandidates"></div><p>PADは音素がないフレームを表します。数値はモデル内部の出力で、発音の正解率や聞き取り確率ではありません。</p></details></div><p id="hubertCache"></p>';
const countCards=document.createElement('div');countCards.id='hubertCountCards';card.querySelector('#hubertCounts').after(countCards);
const analysisPanel=document.getElementById('analysisPanel');analysisPanel.append(card);analysisPanel.querySelector('#analysisTitle')?.after(card);
const introduction=card.querySelector('p');
if(introduction){const detail=document.createElement('details');detail.className='hubertRaw';detail.innerHTML='<summary>音素分析について</summary>';const longText=document.createElement('p');longText.textContent=introduction.textContent;detail.append(longText);introduction.textContent='モデルが認識した音素を確認します。発音の正誤は判定しません。';introduction.after(detail);}
const attribution=document.createElement('p');attribution.className='muted';
attribution.innerHTML='モデル：<a href="https://huggingface.co/air-air/japanese-hubert-base-phoneme-ctc-v4-ONNX" target="_blank" rel="noopener">Japanese HuBERT v4 ONNX</a>。<a href="./licenses/MODEL-APACHE-2.0.txt">モデルのライセンス</a>。リンクを開かなくても分析音声は送信されません。';
card.append(attribution);
const $=id=>document.getElementById(id),run=$('hubertRun'),stop=$('hubertCancel');
const manual=document.createElement('details');manual.className='hubertRaw';manual.innerHTML='<summary>手動で再分析</summary>';manual.append(run);card.append(manual);
run.textContent='音素を再分析する';
const retry=document.createElement('button');retry.type='button';retry.id='hubertRetry';retry.textContent='音素分析を再試行';retry.hidden=true;$('hubertStatus').after?.(retry);
let selected=null,worker=null,serial=0,pendingResolve=null;
const record=$('recordVowel'),history=$('historyVowel');
for(const letter of targets){
 const label=window.D2Evaluation.sequenceTargets.includes(letter)?'連続（'+(letter==='あーいーうーえーおー'?'あいうえお':letter)+'）':letter;
 if(![...record.options].some(option=>option.value===letter))record.add(new Option(label,letter),record.querySelector('option[value="あーいーうーえーおー"]'));
 if(history&&![...history.options].some(option=>option.value===letter))history.add(new Option(label,letter),history.querySelector('option[value="あーいーうーえーおー"]'));
}
function cancel(){serial++;worker?.terminate();worker=null;pendingResolve?.('cancelled');pendingResolve=null;stop.hidden=true;run.disabled=!selected||!targets.has(selected.target);}
function displayEvaluation(evaluation){
 const counts=$('hubertCounts'),characters=$('hubertCharacters'),focus=$('hubertFocus');
 characters.replaceChildren();focus.replaceChildren();countCards.replaceChildren();
 if(evaluation.status==='unrecognized'){counts.textContent='認識不能。音素を取り出せませんでした。発音の誤りは示しません。';const tile=document.createElement('p');tile.className='hubertState state-ambiguous';tile.textContent='× 認識不能：音素を特定できませんでした。';countCards.append(tile);return;}
 const comparison=evaluation.comparison;
 if(!comparison?.phonemes){counts.textContent='照合を保留しました。';const tile=document.createElement('p');tile.className='hubertState state-ambiguous';tile.textContent='? 対応不確定：照合を保留しました。';countCards.append(tile);return;}
 const phonemes=comparison.phonemes,extras=comparison.extras||[];
 const part=role=>{const rows=phonemes.filter(x=>x.role===role);return rows.length?`${rows.filter(x=>x.status==='match').length}件一致／対象${rows.length}件（不一致${rows.filter(x=>x.status==='substitution').length}、欠落${rows.filter(x=>x.status==='missing').length}、対応不確定${rows.filter(x=>x.status==='ambiguous').length}）`:'対象なし';};
 counts.textContent=`子音：${part('consonant')}。母音：${part('vowel')}。${phonemes.some(x=>x.role==='other')?'その他の音素：'+part('other')+'。':''}追加：${extras.filter(x=>x.status==='extra').length}件、追加候補：${extras.filter(x=>x.status==='ambiguous').length}件。これはモデル出力との一致数で、発音の点数ではありません。`;
 for(const [role,name] of [['consonant','子音'],['vowel','母音'],['other','その他の音素']]){
  const rows=phonemes.filter(x=>x.role===role);if(role==='other'&&!rows.length)continue;
  const tile=document.createElement('div');tile.className='hubertCountCard';
  const title=document.createElement('strong');title.textContent=name;const value=document.createElement('span');value.textContent=rows.length?`${rows.filter(x=>x.status==='match').length} / ${rows.length} 件一致`:'対象なし';
  tile.append(title,value);countCards.append(tile);
 }
 const labels={match:'一致',substitution:'不一致',missing:'欠落',ambiguous:'対応不確定'};
 const icons={match:'✓',substitution:'!',missing:'○',ambiguous:'?'};
 const sequence=window.D2Evaluation.sequenceTargets.includes(selected.target);
 const groups=new Map();for(const row of phonemes){if(!groups.has(row.charIndex))groups.set(row.charIndex,[]);groups.get(row.charIndex).push(row);}
 for(const group of groups.values()){
  const line=document.createElement('div');line.className='hubertCharacter';
  const title=document.createElement('strong');title.textContent='「'+group[0].character+'」';line.append(title);
  for(const row of group){const label=document.createElement('span');label.className='hubertState state-'+row.status;label.textContent=icons[row.status]+' '+(row.role==='consonant'?'子音':row.role==='vowel'?'母音':'音素')+' '+row.token+'：'+labels[row.status];line.append(label);}
  characters.append(line);
 }
 if(extras.length){const line=document.createElement('div');line.className='hubertCharacter';const title=document.createElement('strong');title.textContent=sequence?'列全体':'録音全体';line.append(title);for(const row of extras){const label=document.createElement('span');label.className='hubertState state-'+row.status;label.textContent='+ '+(row.status==='extra'?'追加':'追加候補')+' '+row.token;line.append(label);}characters.append(line);}
 const priority={missing:0,substitution:1,ambiguous:2};
 const issues=phonemes.filter(x=>x.status!=='match').sort((a,b)=>priority[a.status]-priority[b.status]);
 const heading=document.createElement('h4');heading.textContent='重点確認';focus.append(heading);
 const note=document.createElement('p');
 const first=issues[0];
 if(first)note.textContent=`「${first.character}」の${first.role==='consonant'?'子音':first.role==='vowel'?'母音':'音素'}は${labels[first.status]}です。モデルの結果を手がかりに教材を確認し、必要なら録り直してください。原因や正誤は断定できません。`;
 else if(extras.length)note.textContent='録音全体に追加音素または追加候補があります。どの文字に対応するかは決められません。';
 else note.textContent='今回の音素列では重点箇所を特定できません。一致は発音の正しさを示しません。';
 focus.append(note);
 const actions=document.createElement('div');actions.className='tools';
 const lesson=document.createElement('button');lesson.type='button';lesson.textContent=(first?'「'+first.character+'」の':'対象の')+'教材を見る';lesson.onclick=()=>{const letter=first?.character||phonemes[0]?.character;if(letter){choose(letter,false);document.querySelector('[data-screen=learn]').click();}};actions.append(lesson);
 const retry=document.createElement('button');retry.type='button';retry.textContent=sequence?'連続をもう一度練習':'もう一度練習';retry.onclick=()=>{const target=$('recordVowel');target.value=selected.target;target.dispatchEvent(new Event('change'));document.querySelector('[data-screen=record]').click();};actions.append(retry);
 if(sequence&&first){const single=document.createElement('button');single.type='button';single.textContent='「'+first.character+'」だけ練習';single.onclick=()=>{const target=$('recordVowel');target.value=first.character;target.dispatchEvent(new Event('change'));document.querySelector('[data-screen=record]').click();};actions.append(single);}
 focus.append(actions);
}
function render(entry){
 $('hubertOutput').hidden=false;
 const tokens=entry.tokens||[];
 $('hubertTokens').textContent=tokens.length?'モデルが出した音素列：'+tokens.join(' '):'モデルが出した音素列：認識不能';
 const evaluation=entry.evaluationVersion==='d2-v1'&&entry.evaluation||window.D2Evaluation.evaluateSaved({id:selected.id,target:selected.target},
  {recordingId:selected.id,target:selected.target,status:entry.status,tokens:entry.tokens});
 displayEvaluation(evaluation);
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
async function modelReady(){
 try{const base=new URL('./',location.href),model=new URL('models/air-air/japanese-hubert-base-phoneme-ctc-v4-ONNX/onnx/model_q4.onnx',base);
  const isIos=/iPhone|iPad/.test(navigator.userAgent),version=Number(/OS (\d+)_/.exec(navigator.userAgent)?.[1]||0);
  const name=isIos&&version<26?'ort-wasm-simd-threaded':'ort-wasm-simd-threaded.asyncify';
  const wasm=new URL(`vendor/${name}.wasm`,base);
  return !!(await caches.match(model.href)&&await caches.match(wasm.href));
 }catch{return false;}
}
async function cacheStatus(){
 const ready=await modelReady();
 $('hubertCache').textContent=ready?'モデルと実行ファイルは端末に保存済みです。オフライン分析を試せます。':'モデルのオフライン準備は未完了です。初回は通信が必要です。';
}
async function select(id){
 cancel();selected=null;card.hidden=false;retry.hidden=true;$('hubertOutput').hidden=true;$('hubertStatus').textContent='録音を確認しています…';run.disabled=true;
 const mine=serial;
 try{const record=await RecordingStore.get(id);if(mine!==serial)return;
  if(!record){$('hubertStatus').textContent='録音が見つかりません。';return;}
  selected={id,target:record.target};
  if(!targets.has(record.target)){$('hubertStatus').textContent='音素の確認は基本46文字の単音と指定の連続発音に対応します。';return;}
  $('hubertStatus').textContent='「'+record.target+'」の保存音声を確認できます。';run.disabled=false;
  const [saved]=await PhonemeStore.forRecording(id);if(mine!==serial)return;
  if(saved){render(saved);$('hubertStatus').textContent='保存済みの音素結果を表示しています。';window.dispatchEvent(new CustomEvent('hatsuon:phoneme',{detail:{recordingId:id,state:'saved'}}));}
  cacheStatus();
 }catch(e){if(mine===serial)$('hubertStatus').textContent='録音を開けません：'+e.message;}
}
async function analyze({automatic=false}={}){
 if(!selected||worker)return 'cancelled';
 const id=selected.id,mine=++serial;retry.hidden=true;run.disabled=true;
 try{
  if(automatic){const [saved]=await PhonemeStore.forRecording(id);if(mine!==serial)return 'cancelled';if(saved){render(saved);$('hubertStatus').textContent='保存済みの音素結果を表示しています。';run.disabled=false;return 'saved';}
   if(!await modelReady()){
    $('hubertStatus').textContent='初回のモデル取得には約63 MBの通信が必要です。';
    if(!navigator.onLine||!confirm('音素分析のモデル約63 MBを端末に取得しますか？ 録音は保存済みです。')){retry.hidden=false;run.disabled=false;return 'paused';}
   }
  }
  if(mine!==serial)return 'cancelled';
  const record=await RecordingStore.get(id);if(mine!==serial)return 'cancelled';
  if(!record)throw Error('録音が削除されています。');
  if(!window.Worker)throw Error('このブラウザはWorkerに対応していません。');
  $('hubertOutput').hidden=true;stop.hidden=false;$('hubertStatus').textContent='音素を分析しています…';
  const result=await new Promise(resolve=>{
   pendingResolve=resolve;worker=new Worker('./hubert-worker.js',{type:'module'});
   worker.onmessage=({data})=>{if(mine!==serial)return;if(data.type==='progress'){$('hubertStatus').textContent=data.text;window.dispatchEvent(new CustomEvent('hatsuon:analysis-progress',{detail:{recordingId:id,text:data.text}}));return;}pendingResolve=null;resolve(data);};
   worker.onerror=e=>{e.preventDefault();pendingResolve=null;resolve({type:'error',message:'モデルを実行できませんでした。'});};
   worker.postMessage({type:'analyze',blob:record.blob});
  });
  if(mine!==serial)return 'cancelled';
  worker?.terminate();worker=null;stop.hidden=true;
  if(result==='cancelled')return 'cancelled';
  if(result.type==='error')throw Error(result.message);
  if(result.type!=='result')throw Error('音素結果を受け取れませんでした。');
  const entry={recordingId:id,target:record.target,...result.result};
  entry.evaluation=window.D2Evaluation.evaluateSaved({id,target:record.target},entry);entry.evaluationVersion='d2-v1';
  render(entry);$('hubertStatus').textContent='照合結果を端末に保存しています…';
  if(automatic){await PhonemeStore.saveIfAbsent(entry);const [stored]=await PhonemeStore.forRecording(id);if(stored&&mine===serial)render(stored);}else await PhonemeStore.save(entry);
  if(mine===serial){$('hubertStatus').textContent='音素分析・照合結果を保存しました。';window.dispatchEvent(new CustomEvent('hatsuon:phoneme',{detail:{recordingId:id,state:'saved'}}));}
  cacheStatus();return 'saved';
 }catch(e){if(mine===serial){$('hubertStatus').textContent='音素分析に失敗しました：'+e.message;retry.hidden=false;window.dispatchEvent(new CustomEvent('hatsuon:phoneme',{detail:{recordingId:id,state:'failed'}}));}return 'failed';}
 finally{if(mine===serial){worker?.terminate();worker=null;pendingResolve=null;stop.hidden=true;run.disabled=false;}}
}
run.onclick=()=>analyze();
retry.onclick=()=>window.AutoAnalysis?.retry?.(selected?.id)||analyze({automatic:true});
window.HubertUI={select,ensure:async id=>{if(selected?.id!==id)await select(id);return analyze({automatic:true});}};
stop.onclick=()=>{cancel();$('hubertStatus').textContent='中止しました。録音と既存の音響分析は残ります。';};
const oldOpen=window.AnalysisUI.open,oldForget=window.AnalysisUI.forget;
window.AnalysisUI.open=(id,auto)=>{select(id);return oldOpen(id,auto);};
window.AnalysisUI.forget=id=>{if(selected?.id===id){cancel();selected=null;card.hidden=true;}return oldForget(id);};
const oldRemove=RecordingStore.remove;
RecordingStore.remove=async id=>{await oldRemove(id);await PhonemeStore.removeForRecording(id);};
document.querySelectorAll('[data-screen]').forEach(button=>button.addEventListener('click',()=>{if(button.dataset.screen!=='analysis'&&worker){cancel();$('hubertStatus').textContent='画面を移動したため音素分析を中止しました。';}}));
window.addEventListener('pagehide',cancel);
})();
