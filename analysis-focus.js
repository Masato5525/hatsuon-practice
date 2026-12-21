// Compact result view. Reads saved results; never changes the analysis or stores.
(function(){
'use strict';
const $=id=>document.getElementById(id),panel=$('analysisPanel');
const deep=document.createElement('div');deep.id='analysisDeep';
while(panel.firstChild)deep.append(panel.firstChild);
panel.append(deep);
const focus=document.createElement('section');focus.id='analysisFocus';focus.hidden=true;
focus.innerHTML='<h2>発音分析結果</h2><strong id="focusTarget"></strong><p id="focusAcoustic" role="status">音響分析：未分析</p><p id="focusPhoneme" role="status">音素分析：未分析</p><p id="focusProgress" aria-live="polite"></p><div id="focusVowel" hidden><h3>母音分析</h3><div id="focusGraph"></div><div id="focusSequence"></div></div><div id="focusConsonant" hidden><h3>子音分析</h3><div id="focusCards"></div></div><div class="focusActions"><button type="button" id="focusPlay">録音を再生</button><button type="button" id="focusDetail">詳細を確認</button><button type="button" id="focusRetry" hidden>分析を再試行</button></div><audio id="focusAudio" controls hidden preload="metadata"></audio><p class="focusNote">モデルが認識した音素との照合です。発音の正誤は判定できません。</p>';
panel.prepend(focus);
const detailNav=document.createElement('div');detailNav.id='focusDetailNav';
detailNav.innerHTML='<button type="button" id="focusBack">分析画面に戻る</button><div class="focusTabs" role="group" aria-label="詳細分析"><button type="button" data-focus-tab="vowel">母音分析</button><button type="button" data-focus-tab="consonant">子音分析</button><button type="button" data-focus-tab="phoneme">音素認識</button><button type="button" data-focus-tab="wave">区間・波形</button><button type="button" data-focus-tab="info">分析情報・再分析</button></div>';
deep.prepend(detailNav);
let selected=null,serial=0,acoustic='未分析',phoneme='未分析',audioUrl=null,view='focus',tab='phoneme';
const isVowel=target=>'あいうえお'.includes(target)&&target.length===1||target==='あいうえお'||target==='あーいーうーえーおー';
const graph=$('analysisMainGraph'),sequence=$('sequencePanel'),graphHome=graph.parentElement,sequenceHome=sequence.parentElement;
function place(){
 if(!selected)return;
 const main=view==='focus'&&isVowel(selected.target);
 (main?$('focusGraph'):graphHome).append(graph);
 (main?$('focusSequence'):sequenceHome).append(sequence);
 $('focusVowel').hidden=!isVowel(selected.target);
 $('focusConsonant').hidden=isVowel(selected.target);
}
function display(){focus.hidden=view!=='focus';deep.hidden=view!=='detail';panel.dataset.focusView=view;place();if(view==='detail')showTab(tab);}
function showTab(next){tab=next;deep.dataset.focusTab=next;for(const b of detailNav.querySelectorAll('[data-focus-tab]')){b.classList.toggle('active',b.dataset.focusTab===next);b.setAttribute('aria-pressed',String(b.dataset.focusTab===next));}if(next==='wave'){$('analysisDetails').open=true;requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));}}
function state(){if(!selected)return;$('focusAcoustic').textContent='音響分析：'+acoustic;$('focusPhoneme').textContent='音素分析：'+phoneme;$('focusRetry').hidden=!(/失敗/.test(acoustic)||/失敗/.test(phoneme));}
function phonemeLabel(row,tokens){const labels={match:'✓ 一致',substitution:'! 不一致',missing:'○ 欠落',ambiguous:'? 対応不確定'};const candidate=row.status==='substitution'&&row.actualCandidates?.length===1?tokens[row.actualCandidates[0]]:null;return {state:labels[row.status]||'? 対応不確定',detected:row.status==='match'?row.token:candidate|| (row.status==='missing'?'検出されず':'特定できず')};}
function renderCards(entry){
 const box=$('focusCards');box.replaceChildren();if(!selected||isVowel(selected.target))return;
 const expected=D2Evaluation.expectedFor(selected.target)||[];
 if(!entry){box.textContent='保存された音素結果はまだありません。';return;}
 const result=D2Evaluation.evaluateSaved({id:selected.id,target:selected.target},entry);
 if(result.status==='unrecognized'){box.textContent='× 認識不能。発音の誤りを示すものではありません。';return;}
 const rows=result.comparison?.phonemes;
 if(!rows){box.textContent='? 対応不確定。音素を照合できません。';return;}
 const groups=new Map();for(const x of expected){if(!groups.has(x.charIndex))groups.set(x.charIndex,{letter:x.character,rows:[]});}
 for(const row of rows)groups.get(row.charIndex)?.rows.push(row);
 for(const group of groups.values()){
  const card=document.createElement('section');card.className='focusCard';const title=document.createElement('h4');title.textContent='「'+group.letter+'」';card.append(title);
  for(const row of group.rows.filter(x=>x.role==='consonant'||x.role==='other'||group.letter==='を')){const line=document.createElement('p');line.className='focusState state-'+row.status;const value=phonemeLabel(row,entry.tokens||[]);line.textContent=(row.role==='other'?'音素':row.role==='vowel'?'母音':'子音')+'：期待 '+row.token+' ／ 検出 '+value.detected+' ／ '+value.state;card.append(line);}
  if(!group.rows.some(x=>x.role==='consonant'||x.role==='other')){const p=document.createElement('p');p.textContent='子音：対象なし（母音の文字）';card.prepend(p);}
  box.append(card);
 }
 if(result.comparison?.extras?.length){const p=document.createElement('p');p.textContent='列全体に追加音素または追加候補があります。どの文字かは詳細で確認してください。';box.append(p);}
}
async function refresh(id,token){
 try{const [snapshots,entries]=await Promise.all([RecordingStore.snapshots(id),PhonemeStore.forRecording(id)]);if(token!==serial||selected?.id!==id)return;
  acoustic=snapshots.length?'完了':acoustic==='分析中'||acoustic==='区間確認待ち'||acoustic==='失敗'?acoustic:'未分析';
  phoneme=entries.length?'完了':phoneme==='分析中'||phoneme==='失敗'?phoneme:'未分析';
  renderCards(entries[0]);state();
 }catch{if(token===serial){phoneme='結果の読込失敗';state();}}
}
function revoke(){if(audioUrl){URL.revokeObjectURL(audioUrl);audioUrl=null;}$('focusAudio').pause();$('focusAudio').removeAttribute('src');$('focusAudio').hidden=true;}
async function open(id,auto){
 const token=++serial;revoke();selected=null;acoustic='未分析';phoneme='未分析';view='focus';tab='phoneme';focus.hidden=false;deep.hidden=true;$('focusTarget').textContent='録音を開いています…';$('focusAcoustic').textContent='音響分析：未分析';$('focusPhoneme').textContent='音素分析：未分析';$('focusRetry').hidden=true;$('focusProgress').textContent='';
 const promise=oldOpen(id,auto);
 try{const item=await RecordingStore.get(id);if(token!==serial)return promise;if(!item)throw Error('録音が見つかりません。');selected={id,target:item.target};$('focusTarget').textContent='「'+item.target+'」';place();state();refresh(id,token);}
 catch(e){if(token===serial){$('focusTarget').textContent='録音を開けません';$('focusProgress').textContent=e.message;}}
 return promise;
}
const oldOpen=AnalysisUI.open,oldForget=AnalysisUI.forget;
AnalysisUI.open=open;
AnalysisUI.forget=id=>{if(selected?.id===id){++serial;selected=null;revoke();focus.hidden=true;deep.hidden=false;}return oldForget(id);};
const oldUpdate=UIAnalysis.update;
UIAnalysis.update=(item,result)=>{oldUpdate(item,result);if(selected?.id===item.id){acoustic=result.sequence&&!result.sequence.confirmed?'区間確認待ち':'完了';state();place();}};
window.addEventListener('hatsuon:acoustic',e=>{if(e.detail?.recordingId!==selected?.id)return;acoustic=({saved:'完了',failed:'失敗','needs-confirmation':'区間確認待ち'})[e.detail.state]||acoustic;state();});
window.addEventListener('hatsuon:phoneme',e=>{if(e.detail?.recordingId!==selected?.id)return;phoneme=e.detail.state==='saved'?'完了':'失敗';state();refresh(selected.id,serial);});
window.addEventListener('hatsuon:analysis-progress',e=>{if(e.detail?.recordingId!==selected?.id)return;$('focusProgress').textContent=e.detail.text;if(e.detail.text?.includes('音素'))phoneme='分析中';else acoustic='分析中';state();});
window.addEventListener('hatsuon:auto-status',e=>{if(e.detail?.recordingId!==selected?.id)return;$('focusProgress').textContent=e.detail.text;if(e.detail.canRetry)$('focusRetry').hidden=false;});
$('focusDetail').onclick=()=>{if(!selected)return;view='detail';showTab(isVowel(selected.target)?'vowel':'consonant');display();panel.scrollIntoView({block:'start'});};
$('focusBack').onclick=()=>{view='focus';display();panel.scrollIntoView({block:'start'});};
detailNav.querySelectorAll('[data-focus-tab]').forEach(button=>button.onclick=()=>showTab(button.dataset.focusTab));
$('focusRetry').onclick=()=>{if(selected)AutoAnalysis.retry(selected.id);};
$('focusPlay').onclick=async()=>{if(!selected)return;const id=selected.id;try{const row=await RecordingStore.get(id);if(selected?.id!==id||!row)return;revoke();audioUrl=URL.createObjectURL(row.blob);const player=$('focusAudio');player.src=audioUrl;player.hidden=false;await player.play();}catch{$('focusProgress').textContent='再生できませんでした。詳細または履歴から確認してください。';}};
window.addEventListener('pagehide',revoke);
})();
