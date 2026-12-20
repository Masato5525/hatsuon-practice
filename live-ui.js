// Live visual practice. PCM stays in memory and is never saved or uploaded.
(function(){
'use strict';
const $=id=>document.getElementById(id),svgNS='http://www.w3.org/2000/svg';
const plot=$('livePlot'),svg=document.createElementNS(svgNS,'svg');
svg.setAttribute('viewBox','0 0 360 268');
svg.innerHTML='<path d="M48 38H336V238H48Z" fill="#f6fafb" stroke="#b4cbd0"/><path d="M96 38V238M144 38V238M192 38V238M240 38V238M288 38V238M48 78H336M48 118H336M48 158H336M48 198H336" stroke="#d6e4e7" fill="none"/><g fill="#425e6b" font-size="13"><text x="135" y="20">← F2 が大きい（Hz）</text><text x="6" y="20">F1 ↓</text><text x="48" y="259">3500</text><text x="144" y="259">2500</text><text x="240" y="259">1500</text><text x="336" y="259">500</text><text x="8" y="42">100</text><text x="8" y="242">1350</text></g>';
plot.append(svg);
const tones={'あ':'#b34222','い':'#2159a0','う':'#08766c','え':'#814295','お':'#80570c'};
const coords=(f1,f2)=>[48+(3500-f2)*288/3000,38+(f1-100)*200/1250];
let target=Object.hasOwn(tones,$('recordVowel').value)?$('recordVowel').value:'あ',targetEpoch=0,pendingEpoch=0;
const targetGroup=document.createElement('div');targetGroup.className='liveTargets';targetGroup.setAttribute('role','group');targetGroup.setAttribute('aria-label','確認する母音');
for(const vowel of Object.keys(tones)){const button=document.createElement('button');button.type='button';button.textContent=vowel;button.dataset.vowel=vowel;button.onclick=()=>selectTarget(vowel);targetGroup.append(button);}
$('liveHeading').after(targetGroup);
for(const [v,group] of Object.entries(VowelData)){
 for(const [f1,f2] of group.points){
  const dot=document.createElementNS(svgNS,'circle'),[x,y]=coords(f1,f2);
  dot.setAttribute('cx',x);dot.setAttribute('cy',y);dot.setAttribute('r',3);
  dot.setAttribute('fill',tones[v]);dot.dataset.study=v;svg.append(dot);
 }
}
const range=document.createElementNS(svgNS,'rect');
range.dataset.targetRange='true';
svg.append(range);
function drawRange(){const points=VowelData[target].points,f1s=points.map(p=>p[0]),f2s=points.map(p=>p[1]);const [left,top]=coords(Math.min(...f1s),Math.max(...f2s)),[right,bottom]=coords(Math.max(...f1s),Math.min(...f2s));for(const [name,value] of Object.entries({x:left,y:top,width:right-left,height:bottom-top}))range.setAttribute(name,value);range.style.stroke=tones[target];range.style.fill=tones[target];$('liveMapLegend').textContent='小さい色付きの点は研究データの5母音、点線の枠は研究データ「'+target+'」'+points.length+'点の最小・最大です。紫の線は直近約1秒、赤い点は現在の声、白抜きの点は停止後の代表位置です。枠は合格範囲ではありません。';}
const pastLayer=document.createElementNS(svgNS,'g');svg.append(pastLayer);
const trail=document.createElementNS(svgNS,'polyline');trail.dataset.trail='true';trail.style.display='none';svg.append(trail);
function drawTrail(){
 const points=stability.trail();
 trail.setAttribute('points',points.map(p=>coords(p.f1,p.f2).join(',')).join(' '));
 trail.style.display=points.length>=2?'':'none';
}
let pastRequest=0;
$('livePast').onchange=async()=>{
 const request=++pastRequest;pastLayer.replaceChildren();
 if(!$('livePast').checked){$('livePastStatus').textContent='過去の点は非表示です。';return;}
 $('livePastStatus').textContent='過去の録音を読み込んでいます…';
 try{
  const rows=await RecordingStore.vowelHistory();
  if(request!==pastRequest||!$('livePast').checked)return;
  const selected=rows.filter(r=>r.target===target&&r.version===FormantAnalysis.VERSION&&r.stable&&!r.stable.reference&&!r.stable.sparseHarmonics&&
   r.stable.end-r.stable.start>=.1-1e-8&&r.stable.values[0]>=100&&r.stable.values[0]<=1350&&r.stable.values[1]>=500&&r.stable.values[1]<=3500).slice(0,20);
  for(const row of selected){
   const [x,y]=coords(...row.stable.values),circle=document.createElementNS(svgNS,'circle');
   circle.dataset.past='true';circle.setAttribute('cx',x);circle.setAttribute('cy',y);circle.setAttribute('r',5);
   pastLayer.append(circle);
  }
  $('livePastStatus').textContent=selected.length?'比較できる過去の「'+target+'」 '+selected.length+'件を表示中（新しい順、最大20件）':'比較できる過去の「'+target+'」はありません。';
 }catch{$('livePastStatus').textContent='過去の録音を読み込めませんでした。';}
};
const stability=LiveStability.create();
const candidateTracker=LiveStability.createCandidate(VowelCompare.compare);
const representative=document.createElementNS(svgNS,'circle');
representative.dataset.representative='true';representative.setAttribute('r',9);representative.hidden=true;representative.style.display='none';svg.append(representative);
const current=document.createElementNS(svgNS,'circle');
current.dataset.current='true';current.setAttribute('r',10);current.hidden=true;svg.append(current);
let stream=null,context=null,source=null,analyser=null,worker=null,timer=null,pending=false,serial=0,started=false,sentAt=0,lastPoint=null,sharedSession=null;
const status=text=>$('liveStatus').textContent=text;
const readout=document.createElement('div');readout.id='liveReadout';readout.setAttribute('aria-label','母音位置の測定値');
readout.innerHTML='<div><span>F1</span><strong id="liveF1">—</strong></div><div><span>F2</span><strong id="liveF2">—</strong></div><div><span>位置</span><strong id="livePointState">未測定</strong></div><div><span>測定状態</span><strong id="liveMeasureState">停止中</strong></div><div><span>母音候補</span><strong id="liveCandidateState">未確認</strong></div>';
$('livePlot').after(readout);
const reasonText={input:'入力を確認できません',quiet:'声量が小さいため測定できません',clipped:'音が大きすぎて測定できません',periodicity:'声の周期を確認できません',formant:'F1・F2を特定できません',highPitch:'声の高さに対してF1が不確かです'};
function setReadout(point,state,reason=''){$('liveF1').textContent=point?Math.round(point.f1)+' Hz':'—';$('liveF2').textContent=point?Math.round(point.f2)+' Hz':'—';$('livePointState').textContent=point?state:'未測定';$('liveMeasureState').textContent=reason||state;readout.dataset.state=state;}
function selectTarget(value){
 if(!Object.hasOwn(tones,value)||target===value&&targetEpoch)return;
 target=value;targetEpoch++;stability.reset();candidateTracker.reset();lastPoint=null;current.hidden=true;current.style.display='none';current.dataset.held='false';trail.style.display='none';representative.hidden=true;representative.style.display='none';$('liveFinal').textContent='';setReadout(null,'未測定',started?'測定待ち':'停止中');$('liveCandidateState').textContent='未確認';
 $('liveHeading').textContent='「'+value+'」のリアルタイム練習';$('livePrompt').textContent='「'+value+'ー」とゆっくり発音してください。';$('liveAdvice').textContent=LiveFeedback.describe(null,value);drawRange();
 for(const button of targetGroup.children){const active=button.dataset.vowel===value;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
 status(started?'マイク使用中。新しい母音の位置を測定します。':'停止中。開始ボタンでマイクを使います。');
 pastRequest++;pastLayer.replaceChildren();if($('livePast').checked)$('livePast').onchange();else $('livePastStatus').textContent='過去の点は非表示です。';
}
function dot(point,reason){
 const time=performance.now(),candidate=candidateTracker.update(point,time);
 point=stability.update(point,time);drawTrail();$('liveAdvice').textContent=LiveFeedback.describeCandidate(candidate,target);
 $('liveCandidateState').textContent=candidate.state==='stable'?'参考候補「'+candidate.name+'」':candidate.state==='warming'?'確認中':candidate.state==='ambiguous'?'絞れません':'未確認';
 if(!point){
  current.dataset.held=lastPoint?'true':'false';
  const why=reasonText[reason]||'測定できません';
  setReadout(lastPoint,lastPoint?'最後の測定':'未測定',why);
  status('マイク使用中。'+why+'。'+(lastPoint?'最後に測定した位置を表示しています。':'位置は表示していません。'));
  return;
 }
 const [x,y]=coords(point.f1,point.f2);
 if(x<48||x>336||y<38||y>238){dot(null);return;}
 current.setAttribute('cx',x);current.setAttribute('cy',y);
 lastPoint=point;current.hidden=false;current.style.display='';current.dataset.held='false';
 setReadout(point,'現在の測定','有効');
 status('マイク使用中。F1 '+Math.round(point.f1)+' Hz、F2 '+Math.round(point.f2)+' Hz（参考値）');
}
async function stop(message='停止しました。マイクを解放しました。'){
 if(sharedSession){stopShared(message);return;}
 serial++;started=false;pending=false;
 if(timer){clearInterval(timer);timer=null;}
 worker?.terminate();worker=null;
 if(stream){stream.getTracks().forEach(track=>{track.onended=null;track.stop();});stream=null;}
 source?.disconnect();source=null;analyser?.disconnect();analyser=null;
 const old=context;context=null;
 if(old)await old.close().catch(()=>{});
 trail.style.display='none';if(lastPoint)current.dataset.held='true';setReadout(lastPoint,lastPoint?'最後の測定':'未測定','停止中');$('liveCandidateState').textContent='停止中（'+$('liveCandidateState').textContent+'）';
 const final=stability.finish();
 if(final){const [x,y]=coords(final.f1,final.f2);representative.setAttribute('cx',x);representative.setAttribute('cy',y);representative.hidden=false;representative.style.display='';$('liveFinal').textContent='直近10秒の代表位置　F1 '+Math.round(final.f1)+' Hz、F2 '+Math.round(final.f2)+' Hz（'+final.frames+'回の測定、参考値）';}
 else $('liveFinal').textContent='代表位置を出すには、測定できる声をもう少し続けてください。';
 $('livePanel').classList.remove('is-live');$('liveStart').disabled=false;$('liveStop').disabled=true;
 RecordingUI.setAnalysisBusy(false);status(lastPoint&&message==='停止しました。マイクを解放しました。'?'停止しました。マイクを解放しました。最後に測定した位置を表示しています。':message);
}
function startShared(session){
 if(started||!session?.analyser||!session?.context||!window.Worker)return false;
 let sharedWorker;try{sharedWorker=new Worker('./live-worker.js?v=r5-1');}catch{status('録音中のリアルタイム表示は利用できません。録音は続けられます。');return false;}
 sharedSession=session;started=true;$('livePanel').hidden=false;const mine=++serial;pending=false;stability.reset();lastPoint=null;
 current.hidden=true;current.style.display='none';current.dataset.held='false';trail.style.display='none';setReadout(null,'未測定','測定待ち');candidateTracker.reset();$('liveCandidateState').textContent='未確認';
 representative.hidden=true;representative.style.display='none';$('liveFinal').textContent='';$('liveAdvice').textContent=LiveFeedback.describe(null,target);
 $('livePanel').classList.add('is-live','is-shared');$('liveStart').disabled=true;$('liveStop').disabled=true;
 worker=sharedWorker;
 worker.onmessage=({data})=>{if(mine!==serial)return;pending=false;if(pendingEpoch!==targetEpoch)return;if(data.error){dot(null);status('分析できませんでした。'+data.error);}else dot(data.point,data.reason);};
 worker.onerror=()=>stopShared('リアルタイム表示を停止しました。録音は続いています。');
 const buffer=new Float32Array(session.analyser.fftSize);
 timer=setInterval(()=>{if(pending||!started||session.context?.state!=='running')return;session.analyser.getFloatTimeDomainData(buffer);const pcm=buffer.slice();pending=true;pendingEpoch=targetEpoch;worker.postMessage({id:mine,pcm,rate:session.context.sampleRate},[pcm.buffer]);},40);
 status('録音中。声を出すと現在の位置を表示します。');return true;
}
function stopShared(message='録音を停止しました。最後の測定位置を表示しています。'){
 if(!sharedSession)return;
 serial++;started=false;pending=false;sharedSession=null;if(timer){clearInterval(timer);timer=null;}worker?.terminate();worker=null;
 trail.style.display='none';if(lastPoint)current.dataset.held='true';setReadout(lastPoint,lastPoint?'最後の測定':'未測定','停止中');$('liveCandidateState').textContent='停止中（'+$('liveCandidateState').textContent+'）';
 const final=stability.finish();
 if(final){const [x,y]=coords(final.f1,final.f2);representative.setAttribute('cx',x);representative.setAttribute('cy',y);representative.hidden=false;representative.style.display='';$('liveFinal').textContent='直近10秒の代表位置　F1 '+Math.round(final.f1)+' Hz、F2 '+Math.round(final.f2)+' Hz（'+final.frames+'回の測定、参考値）';}
 else $('liveFinal').textContent='代表位置を出すには、測定できる声をもう少し続けてください。';
 $('livePanel').classList.remove('is-live','is-shared');$('liveStart').disabled=false;$('liveStop').disabled=true;status(!lastPoint&&message==='録音を停止しました。最後の測定位置を表示しています。'?'録音を停止しました。発音位置は測定できませんでした。':message);
}
async function start(){
 if(started||RecordingUI.isBusy())return;
 started=true;const mine=++serial;stability.reset();candidateTracker.reset();lastPoint=null;current.hidden=true;current.style.display='none';current.dataset.held='false';trail.style.display='none';$('liveAdvice').textContent=LiveFeedback.describe(null,target);representative.hidden=true;representative.style.display='none';$('liveFinal').textContent='';setReadout(null,'未測定','マイク準備中');$('liveCandidateState').textContent='未確認';
 $('livePanel').classList.add('is-live');$('liveStart').disabled=true;$('liveStop').disabled=false;
 RecordingUI.setAnalysisBusy(true);status('マイクの利用許可を確認しています…');
 try{
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!isSecureContext||!Context||!navigator.mediaDevices?.getUserMedia||!window.Worker)throw Error('このブラウザではマイクによるリアルタイム分析を利用できません。');
  context=new Context();await context.resume();
  const opened=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  if(!started||mine!==serial){opened.getTracks().forEach(track=>track.stop());return;}
  stream=opened;
  stream.getTracks().forEach(track=>track.onended=()=>stop('マイクが切断されました。'));
  source=context.createMediaStreamSource(stream);analyser=context.createAnalyser();analyser.fftSize=4096;
  source.connect(analyser);
  worker=new Worker('./live-worker.js?v=r5-1');
  worker.onmessage=({data})=>{if(mine!==serial)return;pending=false;if(pendingEpoch!==targetEpoch)return;$('liveStatus').dataset.processingMs=String(Math.round(performance.now()-sentAt));if(data.error){dot(null);status('分析できませんでした。'+data.error);}else dot(data.point,data.reason);};
  worker.onerror=()=>stop('分析処理を開始できませんでした。マイクを解放しました。');
  const buffer=new Float32Array(analyser.fftSize);
  timer=setInterval(()=>{
   if(pending||!started||!context||context.state!=='running')return;
   analyser.getFloatTimeDomainData(buffer);
   const pcm=buffer.slice();pending=true;pendingEpoch=targetEpoch;sentAt=performance.now();worker.postMessage({id:mine,pcm,rate:context.sampleRate},[pcm.buffer]);
  },40);
  status('マイク使用中。声を出すと現在の位置を表示します。');
 }catch(e){if(mine===serial)await stop(e.name==='NotAllowedError'?'マイクが許可されませんでした。端末の設定を確認してください。':e.message||'マイクを利用できません。');}
}
$('liveStart').onclick=start;$('liveStop').onclick=()=>stop();
window.LiveUI={attach:startShared,detach:stopShared,stop,isActive:()=>started,selectTarget};
$('recordVowel').addEventListener('change',()=>{if(!$('recordScreen').classList.contains('realtimeMode')&&Object.hasOwn(tones,$('recordVowel').value))selectTarget($('recordVowel').value);});
selectTarget(target);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&started)stop('画面が非表示になったため停止しました。マイクを解放しました。');});
window.addEventListener('pagehide',()=>{if(started)stop();});
})();
