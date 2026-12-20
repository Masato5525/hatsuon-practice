(function(){
'use strict';
const KEY='hatsuon.practiceCourse.v1';
const $=id=>document.getElementById(id);
const panel=document.createElement('section');panel.id='practiceCourse';panel.className='panel practiceCourse';
panel.innerHTML='<details id="coursePicker"><summary>5分コースを選ぶ（10行・46文字）</summary><div class="courseChoice"><label>行コース<select id="courseRow"></select></label><button type="button" id="courseRowStart">行コースを始める</button><label>1文字コース<select id="courseSingle"></select></label><button type="button" id="courseSingleStart">1文字を練習する</button></div></details><div id="courseCurrent" hidden><p id="courseProgress" class="muted"></p><h2 id="courseTitle"></h2><div class="courseBar" role="progressbar" aria-label="コースの進捗" aria-valuemin="0" aria-valuemax="5"><span></span></div><p id="coursePoint"></p><p id="courseTask"></p><p id="courseCount"></p><p id="courseSupport" class="muted"></p><div class="courseActions"><button type="button" id="courseLesson">教材を見る</button><button type="button" id="courseRecord">録音する</button><button type="button" id="courseAnalysis" hidden>分析結果を見る</button><button type="button" id="courseDone">今回の練習を終えた</button></div><div class="courseActions courseSecondary"><button type="button" id="courseRepeat">同じ練習をもう一度</button><button type="button" id="coursePrevious">前へ</button><button type="button" id="coursePause">中断</button></div></div><details id="courseHistory"><summary>これまでのコース記録</summary><p id="courseHistoryText"></p></details><p id="courseStatus" role="status" aria-live="polite"></p>';
$('recordScreen').prepend(panel);
const rowSelect=$('courseRow'),singleSelect=$('courseSingle');
for(const row of PracticeMenu.rows){rowSelect.add(new Option(`${row.name}（${row.letters}）`,row.id));}
for(const item of data.slice(0,46))singleSelect.add(new Option(`${item.ch}（${item.row}）`,'single:'+item.ch));
let store={active:null,history:[]};
try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved&&Array.isArray(saved.history))store.history=saved.history;if(saved?.active&&PracticeMenu.build(saved.active.id))store.active=saved.active;}catch{}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(store));$('courseStatus').textContent='進捗をこの端末に保存しました。';return true;}catch{$('courseStatus').textContent='進捗を保存できません。録音データは別に保存されます。';return false;}}
function current(){const active=store.active,menu=active&&PracticeMenu.build(active.id);if(!menu)return null;const list=menu.steps[active.step];const task=list?.[active.task];return task?{active,menu,task,list}:null;}
function history(){const count=store.history.length;const completed=store.history.filter(x=>x.status==='本人が完了').length;$('courseHistoryText').textContent=`実施 ${count} 回／本人が完了 ${completed} 回。`+(count?' 最近：'+store.history.slice(-5).reverse().map(x=>`${x.title}（${x.status}・${new Date(x.endedAt).toLocaleDateString('ja-JP')}）`).join('、'):'');}
function render(){
 const info=current();$('courseCurrent').hidden=!info;history();if(!info)return;
 const {active,menu,task}=info;const step=active.step+1;
 const names=['発音方法の確認','単音練習','発音の安定練習','音の切り替え','連続発音・単語'];
 $('courseProgress').textContent=`STEP ${step} / 5　${names[active.step]}　約5分コース`;
 $('courseTitle').textContent=menu.title;
 $('coursePoint').textContent=`確認点：${menu.row.point}`;
 $('courseTask').textContent=task.label;
 $('courseCount').textContent=`${active.count+1} / ${task.reps} 回　（このSTEPの ${active.task+1} / ${info.list.length} 項目）`;
 $('courseSupport').textContent=task.type==='record'||task.type==='sequence'?'録音・音素照合に対応。認識結果は発音の正誤ではありません。':task.type==='long'?'単音として録音できます。長音専用の音素照合は未対応です。':task.type==='lesson'?'既存の発音教材を確認してから進めます。':'この発語全体の音素照合は未対応です。口・舌・息を確認しながら練習します。';
 $('courseRecord').hidden=!['record','long','sequence'].includes(task.type);
 $('courseLesson').hidden=task.type==='sequence';
 $('courseAnalysis').hidden=!active.lastRecordingId;
 $('coursePrevious').disabled=active.step===0&&active.task===0&&active.count===0;
 const bar=panel.querySelector('.courseBar');bar.setAttribute('aria-valuenow',String(active.step));bar.querySelector('span').style.width=`${active.step*20}%`;
}
function locked(){if(window.RecordingUI?.isBusy()||$('recordVowel').disabled){$('courseStatus').textContent='録音中または未保存の音声があります。保存・やり直し後に進めてください。';return true;}return false;}
function start(id){if(locked())return;const menu=PracticeMenu.build(id);if(!menu)return;if(store.active&&!confirm('進行中のコースを中断して新しく始めますか？'))return;if(store.active)archive('中断');store.active={id,step:0,task:0,count:0,lastRecordingId:null,recordingIds:[],startedAt:new Date().toISOString()};persist();render();$('coursePicker').open=false;panel.scrollIntoView({block:'start'});}
function archive(status){const a=store.active;if(!a)return;store.history.push({title:PracticeMenu.build(a.id)?.title||a.id,status,startedAt:a.startedAt,endedAt:new Date().toISOString(),recordingIds:a.recordingIds||[]});store.active=null;}
function advance(){const info=current();if(!info)return;const a=info.active;if(a.count+1<info.task.reps){a.count++;a.lastRecordingId=null;}else if(a.task+1<info.list.length){a.task++;a.count=0;a.lastRecordingId=null;}else if(a.step<4){a.step++;a.task=0;a.count=0;a.lastRecordingId=null;}else{archive('本人が完了');$('courseStatus').textContent='コースを終了しました。';}persist();render();}
function previous(){const info=current();if(!info)return;const a=info.active;if(a.count>0)a.count--;else if(a.task>0){a.task--;a.count=info.list[a.task].reps-1;}else if(a.step>0){a.step--;a.task=info.menu.steps[a.step].length-1;a.count=info.menu.steps[a.step][a.task].reps-1;}a.lastRecordingId=null;persist();render();}
$('courseRowStart').onclick=()=>start(rowSelect.value);
$('courseSingleStart').onclick=()=>start(singleSelect.value);
$('courseDone').onclick=()=>{if(!locked())advance();};
$('courseRepeat').onclick=()=>{if(locked())return;const info=current();if(!info)return;info.active.count=0;info.active.lastRecordingId=null;persist();render();};
$('coursePrevious').onclick=()=>{if(!locked())previous();};
$('coursePause').onclick=()=>{if(locked())return;archive('中断');persist();render();};
$('courseLesson').onclick=()=>{const info=current();if(!info)return;const letter=info.task.target&&info.task.target.length===1?info.task.target:info.menu.focus;choose(letter,false);document.querySelector('[data-screen=learn]').click();};
$('courseRecord').onclick=()=>{const info=current();if(!info||!info.task.target)return;window.RecordingUI?.startPractice(info.task.target);};
$('courseAnalysis').onclick=()=>{const id=store.active?.lastRecordingId;if(id)window.AnalysisUI?.open(id);};
window.addEventListener('hatsuon:recording-saved',event=>{const info=current(),id=event.detail?.id,target=event.detail?.target;if(!info||!id||target!==info.task.target)return;info.active.lastRecordingId=id;(info.active.recordingIds??=[]).push(id);persist();render();$('courseStatus').textContent='録音を保存しました。分析結果を確認してから、繰り返すか次へ進めます。';});
render();
})();
