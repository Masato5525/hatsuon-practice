(function(){
'use strict';
const $=id=>document.getElementById(id),screen=$('recordScreen'),live=$('livePanel');
const children=[...screen.children];
const tabs=document.createElement('div');tabs.className='practiceTabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','練習方法');
tabs.innerHTML='<button type="button" id="guidedTab">5分コース</button><button type="button" id="realtimeTab">リアルタイム練習</button>';
const guided=document.createElement('div');guided.id='guidedView';
const realtime=document.createElement('div');realtime.id='realtimeView';realtime.hidden=true;
guided.append(...children);screen.append(tabs,guided,realtime);
const status=document.createElement('p');status.id='practiceModeStatus';status.setAttribute('role','status');tabs.after(status);
function show(mode){
 if(mode==='realtime'&&(window.RecordingUI?.isBusy()||$('recordVowel').disabled)){status.textContent='録音・分析または未保存の音声があります。終了後に切り替えてください。';return false;}
 if(mode==='guided'&&window.LiveUI?.isActive()){status.textContent='リアルタイム練習を停止してから切り替えてください。';return false;}
 status.textContent='';const liveMode=mode==='realtime';
 screen.classList.toggle('realtimeMode',liveMode);
 guided.hidden=liveMode;realtime.hidden=!liveMode;
 if(liveMode){realtime.append(live);live.hidden=false;const value=$('recordVowel').value;if('あいうえお'.includes(value)&&value.length===1)window.LiveUI?.selectTarget(value);}
 else{$('recButtons').after(live);const value=$('recordVowel').value;live.hidden=!(value.length===1&&'あいうえお'.includes(value));}
 for(const [id,active] of [['guidedTab',!liveMode],['realtimeTab',liveMode]]){const button=$(id);button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
 return true;
}
$('guidedTab').onclick=()=>show('guided');$('realtimeTab').onclick=()=>show('realtime');
document.querySelector('[data-screen=record]').addEventListener('click',()=>{if(!screen.hidden&&screen.classList.contains('realtimeMode')&&!window.LiveUI?.isActive())show('guided');});
window.PracticeMode={showGuided:()=>show('guided'),showRealtime:()=>show('realtime')};
show('guided');
})();
