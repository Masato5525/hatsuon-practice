// Display measured F1/F2 only. Labels come from the learner's recording target.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const colors={'あ':'#b34222','い':'#2159a0','う':'#08766c','え':'#814295','お':'#80570c'};
const enabled=new Set(Object.keys(colors));
let current=null,past=[],visible=[],selected=null,request=0,note='',target='',session=[],retry='';
const removed=new Set();
const date=p=>new Date(p.createdAt).toLocaleString('ja-JP');
function point(record,stable,version,channel){
 const [f1,f2]=stable?.values||[];
 if(!Object.hasOwn(colors,record.target)||!Number.isFinite(f1)||!Number.isFinite(f2)||
    f1<100||f1>1350||f2<500||f2>3500)return null;
 const flags=[];
 if(stable.end-stable.start<.1-1e-8)flags.push('短い区間');
 if(stable.sparseHarmonics)flags.push('F1に注意');
 if(stable.reference)flags.push('F2の候補が複数');
 return {id:record.id,target:record.target,createdAt:record.createdAt,version,channel,
  start:stable.start,end:stable.end,f1,f2,flags,x:48+(3500-f2)*288/3000,y:38+(f1-100)*200/1250};
}
function title(p){
 return (session.includes(p)?'今回':'過去')+'「'+p.target+'」 '+date(p)+(p.flags.length?'（参考値）':'');
}
function study(p){
 const group=VowelData[p?.target||target];
 $('studyDots').replaceChildren();
 $('studyPanel').hidden=!$('studyToggle').checked||!group;
 if($('studyPanel').hidden)return;
 for(const pair of [...group.points,group.center]){
  const dot=document.createElement('span');
  if(pair===group.center)dot.className='center';
  dot.style.left=(48+(3500-pair[1])*288/3000)/360*100+'%';
  dot.style.top=(38+(pair[0]-100)*200/1250)/268*100+'%';
  $('studyDots').append(dot);
 }
 $('studyName').textContent='研究データ「'+(p?.target||target)+'」'+(p?'':'（今回の練習対象）');
 $('studyMatch').textContent=VowelCompare.compare(p);
 const hz=(a,b)=>'F1 '+Math.round(a)+' Hz　F2 '+Math.round(b)+' Hz';
 $('studyValues').textContent='選択中　'+(p?hz(p.f1,p.f2)+(p.flags.length?' ※参考値':''):'—')+'\n研究中心　'+hz(...group.center);
}
$('studyToggle').onchange=()=>study(selected);
function select(p){
 study(p);
 selected=p;
 $('mapList').selectedIndex=visible.indexOf(p)+($('mapList').options.length>visible.length?1:0);
 const detail=$('mapDetail');detail.replaceChildren();
 for(const item of visible)item.marker.setAttribute('aria-pressed',String(item===p));
 if(!p)return;
 const label=document.createElement('div'),values=document.createElement('strong'),meta=document.createElement('small');
 label.textContent=title(p);
 values.textContent='F1 '+Math.round(p.f1)+' Hz　F2 '+Math.round(p.f2)+' Hz';
 meta.textContent=(p.flags.length?'参考値 · '+p.flags.join(' / '):'通常推定')+'　'+p.start.toFixed(3)+'〜'+p.end.toFixed(3)+' 秒　ch'+(p.channel+1)+'　'+p.version;
 detail.append(label,values,meta);
}
function choose(p){
 const plot=$('mapPlot').getBoundingClientRect();
 const near=visible.filter(q=>Math.hypot((q.x-p.x)*plot.width/360,(q.y-p.y)*plot.height/268)<14);
 select(selected===p&&near.length>1?near[(near.indexOf(p)+1)%near.length]:p);
}
function draw(){
 const rows=[...session,...($('mapPast').checked?past:[])].filter(p=>p&&enabled.has(p.target));
 visible=rows.filter(p=>!p.flags.length||$('mapRefs').checked);
 const hidden=rows.length-visible.length;
 const state=[visible.length+'件を表示'];
 if(!current)state.push('今回の代表値は測定不能です。');
 else if(!enabled.has(current.target))state.push('今回の「'+current.target+'」は非表示です。');
 else if(!visible.includes(current))state.push('今回は参考値です。「参考値も表示」で確認できます。');
 if(hidden)state.push('参考値 '+hidden+'件を非表示');
 if(note&&$('mapPast').checked)state.push(note);
 $('mapState').textContent=state.join('　');
 const markers=document.createDocumentFragment(),options=document.createDocumentFragment();
 for(const p of visible){
  const b=document.createElement('button');
  b.type='button';b.textContent=p.target;b.className=(session.includes(p)?'current ':'')+(p.flags.length?'reference':'');
  b.style.setProperty('--tone',colors[p.target]);b.style.left=p.x/360*100+'%';b.style.top=p.y/268*100+'%';
  b.setAttribute('aria-label',title(p)+' F1 '+Math.round(p.f1)+' Hz F2 '+Math.round(p.f2)+' Hz');
  b.onclick=event=>event.detail?choose(p):select(p);
  p.marker=b;markers.append(b);options.append(new Option(title(p),p.id));
 }
 $('mapPoints').replaceChildren(markers);
 const noCurrent=!visible.includes(current);
 $('mapList').replaceChildren(options);
 if(noCurrent&&visible.length)$('mapList').prepend(new Option('比較する点を選択',''));
 $('mapList').disabled=!visible.length;
 if(!visible.length)$('mapList').add(new Option('表示できる点がありません',''));
 select(visible.includes(selected)?selected:noCurrent?null:current);
}
for(const [vowel,color] of Object.entries(colors)){
 const b=document.createElement('button');
 b.type='button';b.textContent=vowel;b.style.setProperty('--tone',color);b.setAttribute('aria-pressed','true');
 b.onclick=()=>{
  if(enabled.has(vowel))enabled.delete(vowel);else enabled.add(vowel);
  b.setAttribute('aria-pressed',String(enabled.has(vowel)));draw();
 };
 $('mapFilters').append(b);
}
$('mapList').onchange=()=>select(visible[$('mapList').selectedIndex-($('mapList').options.length-visible.length)]||null);
$('mapPast').onchange=draw;
$('mapRefs').onchange=()=>{if($('mapRefs').checked&&current?.flags.length)selected=current;draw();};
$('mapHistory').onclick=()=>$('analysisBack').click();
$('mapRetry').onclick=()=>{
 if(RecordingUI.isBusy())return;
 if(!$('previewBox').hidden){
  $('previewBox').scrollIntoView({block:'center'});
  $('recordStatus').textContent='未保存の音声があります。先に保存するか、録音し直すかを選んでください。';
  return;
 }
 $('recordVowel').value=retry;
 $('recordVowel').dispatchEvent(new Event('change'));
 $('recordVowel').scrollIntoView({block:'center'});$('recordVowel').focus({preventScroll:true});
};
function clear(){
 request++;removed.clear();past=[];visible=[];session=[];current=null;selected=null;note='';target='';
 $('mapList').replaceChildren();$('mapPoints').replaceChildren();$('mapDetail').replaceChildren();
}
async function show(record,result,index=0){
 clear();const token=request;
 retry=record.target;
 const parts=result.sequence?.parts||[{target:retry,stable:result.formants.stable}];
 target=parts[index].target;
 session=parts.map(p=>point({...record,target:p.target},p.stable,result.formants.version,result.channel));
 current=session[index];
 note='保存結果を読み込み中…';draw();
 try{
  const rows=await RecordingStore.vowelHistory(record.id);
  if(token!==request)return;
  past=rows.filter(row=>!removed.has(row.id)).map(row=>point(row,row.stable,row.version,row.channel)).filter(Boolean);
  note=past.length?'':'ほかの録音の保存結果はまだありません。';
 }catch{
  if(token!==request)return;
  note='過去の点を読み込めませんでした。';
 }
 draw();
}
function forget(id){
 if(!target)return;
 removed.add(id);
 past=past.filter(p=>p.id!==id);
 if(current||visible.length)draw();
}
window.VowelMap={show,clear,forget};
})();
