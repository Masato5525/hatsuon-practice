// Three destinations; existing lesson, recorder, analysis and history nodes keep their handlers.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const home=$('practiceScreen'),record=$('recordScreen'),history=$('historyScreen');
home.id='homeScreen';home.hidden=true;
const learn=document.createElement('main');learn.id='learnScreen';learn.hidden=true;
const lesson=$('lesson');learn.append(lesson);home.after(learn);
const selector=$('kanaSelector');
for(const child of [...home.children])if(!child.contains(selector))learn.append(child);
const oldLayout=selector.parentElement;
record.prepend(selector);oldLayout.remove();
const extra=document.createElement('details');extra.className='homeExtra';extra.innerHTML='<summary>練習記録の管理</summary>';
extra.append($('export'),$('storage'));selector.append(extra);
const analysis=document.createElement('main');analysis.id='analysisScreen';analysis.hidden=true;
const panel=$('analysisPanel');analysis.append(panel);
const empty=document.createElement('section');empty.className='panel';empty.id='analysisEmpty';
empty.innerHTML='<h2>音声分析</h2><p>保存した録音を分析できます。</p><button type="button" id="emptyToRecord">録音する</button>';
analysis.prepend(empty);record.after(analysis);
const historyDetails=document.createElement('details');historyDetails.id='analysisHistoryDetails';historyDetails.className='panel analysisMore';
historyDetails.innerHTML='<summary>過去の記録・音声を確認する</summary>';
history.hidden=false;historyDetails.append(history);analysis.append(historyDetails);
const nav=document.querySelector('.screenNav');
const icons={learn:'<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>',record:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"/>',analysis:'<path d="M3 21h18M6 17v-5m4 5V8m4 9v-3m4 3V5M4 10l5-4 5 5 6-8"/>'};
nav.innerHTML=[['learn','教材'],['record','練習'],['analysis','分析']].map(([id,label])=>`<button type="button" data-screen="${id}" aria-controls="${id}Screen" aria-label="${label}" aria-current="${id==='record'?'page':'false'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id]}</svg><span>${label}</span></button>`).join('');
nav.querySelector('[data-screen=record]').classList.add('active');record.hidden=false;
const go=id=>nav.querySelector(`[data-screen=${id}]`)?.click();
$('emptyToRecord').onclick=()=>go('record');
function showHistory(){go('analysis');historyDetails.open=true;historyDetails.scrollIntoView({block:'start'});$('refreshHistory').click();}
historyDetails.addEventListener('toggle',()=>{if(historyDetails.open)$('refreshHistory').click();});
learn.addEventListener('click',e=>{if(e.target.closest('.backToGrid')){e.preventDefault();go('record');selector.scrollIntoView({block:'start'});}});
selector.addEventListener('click',e=>{if(e.target.closest('#grid button,#basic,#extra'))queueMicrotask(()=>{
 const target=$('recordVowel');if(!target.disabled&&[...target.options].some(option=>option.value===selected)){target.value=selected;target.dispatchEvent(new Event('change'));}
});},true);
window.UIShell={refreshAnalysis:()=>{empty.hidden=!panel.hidden;},showHistory};
const quick=document.querySelector('.quickLinks a[href="#lesson"]');
quick?.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();go('learn');},true);
})();
