(function(){
'use strict';
// Research module only. No app code imports this file.
const COST={match:0,substitution:1,deletion:1,insertion:1};
function compare(expected,actual,{maxCells=20000}={}){
 if(!Array.isArray(expected)||!Array.isArray(actual)||expected.some(x=>!x||typeof x.token!=='string'||!x.token||!Number.isInteger(x.charIndex)||x.charIndex<0||!['consonant','vowel','other'].includes(x.role))||actual.some(x=>typeof x!=='string'||!x))throw TypeError('Invalid phoneme sequence');
 const m=expected.length,n=actual.length;
 if(!Number.isInteger(maxCells)||maxCells<1)throw TypeError('Invalid cell limit');
 if((m+1)*(n+1)>maxCells)return {status:'resource-limited',pronunciationJudgment:'withheld',expectedLength:m,actualLength:n};
 if(!m)return {status:'unsupported-target',pronunciationJudgment:'withheld',expectedLength:0,actualLength:n};
 if(!n)return {status:'unrecognized',pronunciationJudgment:'withheld',minimumCost:m,
  phonemes:expected.map((x,i)=>({...x,expectedIndex:i,status:'missing',actualCandidates:[],certain:true})),extras:[],counts:{insertion:{min:0,max:0},deletion:{min:m,max:m},substitution:{min:0,max:0}}};
 const f=Array.from({length:m+1},()=>new Int32Array(n+1));
 const b=Array.from({length:m+1},()=>new Int32Array(n+1));
 for(let i=0;i<=m;i++)f[i][0]=i;
 for(let j=0;j<=n;j++)f[0][j]=j;
 for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)f[i][j]=Math.min(f[i-1][j-1]+(expected[i-1].token===actual[j-1]?0:1),f[i-1][j]+1,f[i][j-1]+1);
 for(let i=m;i>=0;i--)for(let j=n;j>=0;j--){
  if(i===m&&j===n)continue;
  let best=Infinity;
  if(i<m&&j<n)best=Math.min(best,b[i+1][j+1]+(expected[i].token===actual[j]?0:1));
  if(i<m)best=Math.min(best,b[i+1][j]+1);
  if(j<n)best=Math.min(best,b[i][j+1]+1);
  b[i][j]=best;
 }
 const optimum=f[m][n],phonemeOptions=Array.from({length:m},()=>new Map()),actualOptions=Array.from({length:n},()=>new Map());
 const edges=Array.from({length:m+1},()=>Array.from({length:n+1},()=>[]));
 function edge(i,j,ni,nj,operation,expectedIndex,actualIndex,cost){
  if(f[i][j]+cost+b[ni][nj]!==optimum)return;
  edges[i][j].push({ni,nj,operation});
  if(expectedIndex!==null)phonemeOptions[expectedIndex].set(operation+':'+(actualIndex??'none'),{operation,actualIndex});
  if(actualIndex!==null)actualOptions[actualIndex].set(operation+':'+(expectedIndex??'none'),{operation,expectedIndex});
 }
 for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
  if(i<m&&j<n){const operation=expected[i].token===actual[j]?'match':'substitution';edge(i,j,i+1,j+1,operation,i,j,COST[operation]);}
  if(i<m)edge(i,j,i+1,j,'deletion',i,null,1);
  if(j<n)edge(i,j,i,j+1,'insertion',null,j,1);
 }
 const phonemes=expected.map((x,i)=>{
  const options=[...phonemeOptions[i].values()];
  const certain=options.length===1;
  const choice=certain?options[0]:null;
  return {...x,expectedIndex:i,status:certain?choice.operation==='deletion'?'missing':choice.operation:'ambiguous',certain,
   actualCandidates:[...new Set(options.filter(o=>o.actualIndex!==null).map(o=>o.actualIndex))].sort((a,b)=>a-b),
   possibleStatuses:[...new Set(options.map(o=>o.operation==='deletion'?'missing':o.operation))].sort()};
 });
 const extras=actual.map((token,j)=>{
  const options=[...actualOptions[j].values()];
  const insertion=options.some(x=>x.operation==='insertion');
  const certain=insertion&&options.every(x=>x.operation==='insertion');
  const nearbyDuplicate=(j>0&&actual[j-1]===token)||(j+1<n&&actual[j+1]===token);
  return {actualIndex:j,token,status:certain?'extra':insertion?'ambiguous':'aligned',
   duplicateVowelCandidate:insertion&&nearbyDuplicate&&expected.some(x=>x.role==='vowel'&&x.token===token),
   expectedCandidates:[...new Set(options.filter(x=>x.expectedIndex!==null).map(x=>x.expectedIndex))].sort((a,b)=>a-b)};
 }).filter(x=>x.status!=='aligned');
 // Count each edit type over every optimum path, without enumerating paths.
 const counts={};
 for(const type of ['insertion','deletion','substitution']){
  const low=Array.from({length:m+1},()=>Array(n+1).fill(Infinity));
  const high=Array.from({length:m+1},()=>Array(n+1).fill(-Infinity));
  low[0][0]=high[0][0]=0;
  for(let i=0;i<=m;i++)for(let j=0;j<=n;j++)if(Number.isFinite(low[i][j]))for(const e of edges[i][j]){
   const add=Number(e.operation===type);
   low[e.ni][e.nj]=Math.min(low[e.ni][e.nj],low[i][j]+add);
   high[e.ni][e.nj]=Math.max(high[e.ni][e.nj],high[i][j]+add);
  }
  counts[type]={min:low[m][n],max:high[m][n]};
 }
 const ambiguous=phonemes.some(x=>!x.certain)||extras.some(x=>x.status==='ambiguous')||Object.values(counts).some(x=>x.min!==x.max);
 return {status:ambiguous?'ambiguous':'compared',pronunciationJudgment:'withheld',minimumCost:optimum,phonemes,extras,counts};
}


'use strict';
// Shared expected phonemes for single kana and the supported ordered sequences.

const syllables={
 'あ':['a'],'い':['i'],'う':['u'],'え':['e'],'お':['o'],
 'か':['k','a'],'き':['k','i'],'く':['k','u'],'け':['k','e'],'こ':['k','o'],
 'さ':['s','a'],'し':['sh','i'],'す':['s','u'],'せ':['s','e'],'そ':['s','o'],
 'た':['t','a'],'ち':['ch','i'],'つ':['ts','u'],'て':['t','e'],'と':['t','o'],
 'な':['n','a'],'に':['n','i'],'ぬ':['n','u'],'ね':['n','e'],'の':['n','o'],
 'は':['h','a'],'ひ':['h','i'],'ふ':['f','u'],'へ':['h','e'],'ほ':['h','o'],
 'ま':['m','a'],'み':['m','i'],'む':['m','u'],'め':['m','e'],'も':['m','o'],
 'や':['y','a'],'ゆ':['y','u'],'よ':['y','o'],
 'ら':['r','a'],'り':['r','i'],'る':['r','u'],'れ':['r','e'],'ろ':['r','o'],
 'わ':['w','a'],'を':['o'],'ん':['N']
};
const sequences={
 'あーいーうーえーおー':'あいうえお',
 'あいうえお':'あいうえお','かきくけこ':'かきくけこ',
 'さしすせそ':'さしすせそ','たちつてと':'たちつてと',
 'なにぬねの':'なにぬねの','はひふへほ':'はひふへほ',
 'まみむめも':'まみむめも','やゆよ':'やゆよ',
 'らりるれろ':'らりるれろ','わをん':'わをん'
};
function expectedFor(target){
 const chars=syllables[target]?[target]:[...(sequences[target]||'')];
 if(!chars.length||chars.some(x=>!syllables[x]))return null;
 return chars.flatMap((character,charIndex)=>syllables[character].map((token,index)=>({token,charIndex,character,role:character==='ん'?'other':syllables[character].length===1?'vowel':index?'vowel':'consonant'})));
}
const base=(status,message,recordingId)=>({status,message,recordingId,pronunciationJudgment:'withheld'});
function evaluateSaved(record,entry){
 if(!record?.id)return base('missing-recording','録音が見つかりません。',record?.id??null);
 if(!entry)return base('no-result','保存済みの音素結果はありません。',record.id);
 if(entry.recordingId!==record.id)return base('invalid-result','録音IDが一致しないため、結果を表示できません。',record.id);
 if(entry.target!==record.target)return base('stale-target','録音の対象文字と保存結果が異なります。',record.id);
 const expected=expectedFor(record.target);
 if(!expected)return base('unsupported-target','この練習対象の音素照合は未対応です。',record.id);
 if(!Array.isArray(entry.tokens)||entry.tokens.some(x=>typeof x!=='string'||!x)||!['recognized','unrecognized'].includes(entry.status))return base('invalid-result','保存結果の形式を確認できません。',record.id);
 if((entry.status==='unrecognized')!==(!entry.tokens.length))return base('invalid-result','保存結果の状態と音素列が一致しません。',record.id);
 const rawTokens=entry.tokens.slice();
 const result=compare(expected,rawTokens);
 const labels={compared:'練習対象とモデルの音素を照合しました。発音の正しさは判定できません。',
  ambiguous:'一部の音素は対応を決められません。発音の正しさは判定できません。',
  unrecognized:'音素を認識できませんでした。発音の誤りを示すものではありません。',
  'resource-limited':'音素列が長いため照合を保留しました。'};
 return {status:result.status,message:labels[result.status],pronunciationJudgment:'withheld',recordingId:record.id,
  sourceResultId:entry.id??null,target:record.target,modelId:entry.modelId??null,
  modelVersion:entry.modelVersion??null,preprocessVersion:entry.preprocessVersion??null,
  rawTokens,tokenTimes:null,expected,comparison:result};
}
async function loadEvaluation(recordingId,{getRecording,listPhonemeResults}){
 if(typeof getRecording!=='function'||typeof listPhonemeResults!=='function')throw TypeError('Read-only readers required');
 const record=await getRecording(recordingId);
 if(!record)return evaluateSaved(null,null);
 const rows=await listPhonemeResults(recordingId);
 if(!Array.isArray(rows))return base('invalid-result','保存結果の一覧を確認できません。',recordingId);
 const selected=rows.filter(x=>x?.recordingId===recordingId).sort((a,b)=>String(b.savedAt??'').localeCompare(String(a.savedAt??'')))[0];
 return evaluateSaved(record,selected);
}
globalThis.D2Evaluation={singleTargets:Object.keys(syllables),sequenceTargets:Object.keys(sequences),expectedFor,evaluateSaved,loadEvaluation,compare};

})();
