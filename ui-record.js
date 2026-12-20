// Keep the existing recorder and live map, with one clear recording flow.
(function(){
'use strict';
const $=id=>document.getElementById(id),screen=$('recordScreen'),panel=$('recordHeading').parentElement;
$('recordHeading').textContent='発音練習・録音';
const shortIntro=document.createElement('p');shortIntro.className='recordIntro';shortIntro.textContent='声とグラフを見ながら録音します。';panel.querySelector('#recordHeading').after(shortIntro);
const target=$('recordVowel'),targetBox=document.createElement('div');targetBox.className='recordTarget';
// Recording targets must be ready before the optional HuBERT UI initializes.
const legacy=target.querySelector('option[value="あーいーうーえーおー"]');
for(const {ch} of data.slice(0,46)){
 if(![...target.options].some(option=>option.value===ch))target.add(new Option(ch,ch),legacy);
}
const sequenceTargets=['あいうえお','かきくけこ','さしすせそ','たちつてと','なにぬねの','はひふへほ','まみむめも','やゆよ','らりるれろ','わをん'];
for(const value of sequenceTargets){
 if(![...target.options].some(option=>option.value===value))target.add(new Option('連続（'+value+'）',value));
}
targetBox.innerHTML='<strong id="recordTargetTitle"></strong><p id="recordTip"></p>';
target.after(targetBox);
const selector=$('kanaSelector'),mode=document.createElement('div');mode.className='recordMode';mode.setAttribute('role','group');mode.setAttribute('aria-label','練習の種類');
mode.innerHTML='<button type="button" data-record-mode="single">単音</button><button type="button" data-record-mode="sequence">連続</button>';
selector.before(mode);
const picker=document.createElement('details');picker.className='recordPicker';picker.innerHTML='<summary>五十音から文字を選ぶ</summary>';
selector.before(picker);picker.append(selector);
const sequences=document.createElement('div');sequences.id='recordSequences';sequences.className='recordSequences';sequences.hidden=true;
sequences.innerHTML='<h2>続けて発音する行を選ぶ</h2>';
for(const value of sequenceTargets){
 const button=document.createElement('button');button.type='button';button.textContent=value;button.dataset.target=value;
 button.onclick=()=>{if(target.disabled)return;target.value=value;target.dispatchEvent(new Event('change'));};sequences.append(button);
}
picker.after(sequences);
const fallback=document.createElement('details');fallback.className='recordTargetFallback';fallback.innerHTML='<summary>選択中の発音対象を確認・変更</summary>';
const targetLabel=target.previousElementSibling;target.parentNode.insertBefore(fallback,targetLabel);fallback.append(targetLabel,target);
const unavailable=document.createElement('p');unavailable.id='recordUnavailable';unavailable.className='muted';unavailable.hidden=true;selector.append(unavailable);
const capture=$('capturePanel'),live=$('livePanel'),buttons=$('recButtons');
const metrics=document.createElement('div');metrics.className='recordMetrics';metrics.append($('recordStatus'),$('elapsed'));$('voiceCue').after(metrics);
buttons.after(live);capture.append($('previewBox'));
const analyze=document.createElement('button');analyze.type='button';analyze.id='saveAndAnalyze';analyze.textContent='保存して分析する';
$('recordSave').before(analyze);
const settings=document.createElement('details');settings.className='recordSettings';
settings.innerHTML='<summary>録音と保存の設定・音声ファイルの取り込み</summary>';
const options=panel.querySelector('.autoOptions'),file=$('audioFile'),fileLabel=panel.querySelector('label[for="audioFile"]');
const fileBox=file.parentElement,fileHelp=fileBox.nextElementSibling;
const introductions=[...panel.querySelectorAll(':scope > p')].filter(p=>p!==shortIntro).slice(0,2);
settings.append(...introductions,options,fileLabel,fileBox,fileHelp);panel.querySelector('hr')?.remove();panel.append(settings);
function update(){
 const value=target.value,item=data.find(row=>row.ch===value),vowel='あいうえお'.includes(value)&&value.length===1,sequence=PracticeGuide.sequenceLetters(value);
 const continuous=!!sequence;picker.hidden=continuous;sequences.hidden=!continuous;
 for(const button of mode.querySelectorAll('button')){const active=(button.dataset.recordMode==='sequence')===continuous;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
 for(const button of sequences.querySelectorAll('button'))button.classList.toggle('active',button.dataset.target===value);
 $('recordTargetTitle').textContent=sequence?'連続「'+sequence.join('・')+'」を発音':'「'+value+'」を発音';
 $('recordTip').textContent=sequence?sequence.map(letter=>letter+'ー').join(' → ')+'の順に、全体を15秒以内で発音します。':vowel?'「いー」と伸ばし、唇を軽く横へ。':item?item.act.split('。')[0]+'。':'発音する文字を確認してください。';
 screen.classList.toggle('recordI',vowel);
 live.hidden=!vowel&&!screen.classList.contains('realtimeMode');$('recordWave').hidden=vowel;
}
mode.addEventListener('click',event=>{const button=event.target.closest('button[data-record-mode]');if(!button||target.disabled)return;const value=button.dataset.recordMode==='sequence'?'あいうえお':(data.some(row=>row.ch===selected)&&[...target.options].some(option=>option.value===selected)?selected:'あ');target.value=value;target.dispatchEvent(new Event('change'));});
selector.addEventListener('click',event=>{if(!event.target.closest('#grid button'))return;queueMicrotask(()=>{const ok=[...target.options].some(option=>option.value===selected);unavailable.hidden=ok;unavailable.textContent=ok?'':'「'+selected+'」の音素分析は未対応です。基本46文字から選んでください。';if(ok&&!target.disabled)picker.open=false;});});
target.addEventListener('change',update);update();
})();
