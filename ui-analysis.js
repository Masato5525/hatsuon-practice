// Present existing measurements first; keep detailed charts and settings available.
(function(){
'use strict';
const $=id=>document.getElementById(id),panel=$('analysisPanel'),results=$('analysisResults');
const overview=document.createElement('section');overview.id='analysisOverview';
overview.innerHTML='<h3>音響分析の要点</h3><dl><div><dt>練習した文字</dt><dd id="overviewTarget"></dd></div><div><dt>響きが近い候補</dt><dd id="overviewCandidate"></dd></div></dl><details class="analysisMore"><summary>結果の補足と次の練習</summary><dl><div><dt>確認が必要な点</dt><dd id="overviewIssue"></dd></div><div><dt>次に試すこと</dt><dd id="overviewTip"></dd></div></dl><p>音響値だけで発音の正誤や聞き取りやすさは判定できません。</p></details>';
const graph=document.createElement('section');graph.id='analysisMainGraph';
graph.innerHTML='<h3>主なグラフ</h3><p id="analysisGraphEmpty" hidden>5音の区間を確認すると母音マップを表示します。</p>';
const map=$('vowelMap');graph.append(map);
const mapMore=document.createElement('details');mapMore.className='analysisMore';mapMore.innerHTML='<summary>過去との比較・母音同士の比較</summary>';
mapMore.append($('previousComparison'),$('pairPanel'));map.append(mapMore);
const simple=$('simpleReport'),practice=$('nextPractice'),sequence=$('sequencePanel');
results.prepend(overview);$('quickResult').after($('analysisModes'),sequence,graph,practice,simple);
panel.querySelector('#analysisTitle').after(results);
const details=document.createElement('details');details.id='analysisDetails';details.className='analysisMore';
details.innerHTML='<summary>音響データの詳細（波形・スペクトログラム・F0・F1〜F3）</summary>';
details.append(...results.querySelectorAll(':scope > .detailOnly'));results.append(details);
details.open=panel.dataset.mode==='detail';
details.addEventListener('toggle',()=>{if(details.open)requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));});
for(const button of $('analysisModes').children)button.addEventListener('click',()=>{details.open=button.dataset.mode==='detail';});
const setup=document.createElement('details');setup.id='analysisSetup';setup.className='analysisMore';
setup.innerHTML='<summary>保存済みの結果・手動再分析</summary>';
const savedLabel=panel.querySelector('label[for="savedAnalyses"]'),savedTools=$('savedAnalyses').closest('.tools');
setup.append(savedLabel,savedTools,panel.querySelector(':scope > .detailOnly'));$('analysisProgress').after(setup);
setup.append($('analysisStart'));
const actions=document.createElement('div');actions.id='analysisActions';actions.className='tools';
actions.innerHTML='<button type="button" id="analysisRepeat">もう一度練習する</button><button type="button" id="analysisLearn">発音方法を確認する</button><button type="button" id="analysisHistory">練習履歴を見る</button>';
results.append(actions);
let current=null;
$('analysisRepeat').onclick=()=>{if(current)RecordingUI.startPractice(current.target);};
$('analysisLearn').onclick=()=>{if(!current)return;const letter=data.some(item=>item.ch===current.target)?current.target:'あ';choose(letter,false);document.querySelector('[data-screen=learn]').click();};
$('analysisHistory').onclick=()=>window.UIShell?.showHistory();
function update(item,result){
 current=item;
 $('overviewTarget').textContent='「'+item.target+'」';
 const candidate=$('simpleSounds').querySelector('span');
 const fiveVowels=item.target===SequenceCore.target||item.target==='あいうえお';
 const newSequence=!!PracticeGuide.sequenceLetters(item.target)&&!fiveVowels;
 $('overviewCandidate').textContent=newSequence?'文字別の音響評価は未対応です。音素の確認で録音全体の音素列を確認してください。':fiveVowels?'各音の参考候補は下の一覧で確認できます。':candidate?.textContent||$('simpleSounds').textContent||'判定不能';
 $('overviewIssue').textContent=result.clipped?'録音レベルが大きすぎる部分があります。':'判定不能。音声だけでは問題点を特定できません。';
 $('overviewTip').textContent=newSequence?'音素の認識結果は発音の正誤を示しません。':$('nextPracticeText').textContent||'測定可能な声を録音し、教材の動きも確認してください。';
 $('analysisGraphEmpty').textContent=newSequence?'この連続発音の文字別母音マップは未対応です。録音全体の波形と音素列を確認してください。':'5音の区間を確認すると母音マップを表示します。';
 $('analysisGraphEmpty').hidden=!map.hidden;
}
window.UIAnalysis={update,clear:()=>{current=null;}};
})();
