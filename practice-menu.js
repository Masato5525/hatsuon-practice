// Guided exercises; the existing lesson and phoneme data remain authoritative.
(function(root){
'use strict';
const rows=[
 {id:'a',name:'あ行',letters:'あいうえお',focus:'い',stable:'い',pair:'い→う、い→え',word:'いえ',point:'口の開きと舌の高さ、唇の丸みを見比べる'},
 {id:'ka',name:'か行',letters:'かきくけこ',focus:'か',stable:'か',pair:'か→き、く→け',word:'かお',point:'舌の奥を付け、短く離して母音へつなぐ'},
 {id:'sa',name:'さ行',letters:'さしすせそ',focus:'し',stable:'し',pair:'さ→し、す→せ',word:'さかな',point:'細い息を出す。「し」はほかのさ行と形が異なる'},
 {id:'ta',name:'た行',letters:'たちつてと',focus:'つ',stable:'つ',pair:'た→ち、つ→て',word:'たこ',point:'舌先を付けて離す。「ち」「つ」の違いも見る'},
 {id:'na',name:'な行',letters:'なにぬねの',focus:'な',stable:'な',pair:'な→に、ぬ→ね',word:'なつ',point:'鼻への響きから母音へ途切れずにつなぐ'},
 {id:'ha',name:'は行',letters:'はひふへほ',focus:'ふ',stable:'ふ',pair:'は→ひ、ふ→へ',word:'はな',point:'息の通り道を見る。「ひ」「ふ」は口の形が異なる'},
 {id:'ma',name:'ま行',letters:'まみむめも',focus:'ま',stable:'ま',pair:'ま→み、む→め',word:'まど',point:'唇を閉じ、鼻に響かせてから開く'},
 {id:'ya',name:'や行',letters:'やゆよ',focus:'や',stable:'や',pair:'や→ゆ、ゆ→よ',word:'やま',point:'子音から母音へ滑らかにつなぐ'},
 {id:'ra',name:'ら行',letters:'らりるれろ',focus:'ら',stable:'ら',pair:'ら→り、る→れ',word:'らく',point:'舌先を短く接触させ、長く押し付けない'},
 {id:'wa',name:'わ行',letters:'わをん',focus:'わ',stable:'わ',pair:'わ→を、を→ん',word:'わに',point:'「わ」「を」「ん」は異なる動き。「ん」は鼻へ響かせる'}
];
function rowFor(letter){return rows.find(row=>row.letters.includes(letter))||null;}
function build(id){
 const single=id.startsWith('single:');
 const letter=single?id.slice(7):null;
 const row=single?rowFor(letter):rows.find(x=>x.id===id);
 if(!row||single&&!row.letters.includes(letter))return null;
 const focus=letter||row.focus;
 const letters=single?[letter]:[...row.letters];
 const neighbor=[...row.letters].find(ch=>ch!==focus)||focus;
 const tasks=[
  [{label:`「${focus}」の発音方法を教材で確認`,target:focus,type:'lesson',reps:1}],
  letters.map(ch=>({label:`「${ch}」を短く1音`,target:ch,type:'record',reps:single?3:row.letters.length===3?2:1})),
  [{label:`「${focus}」を短く、形を確認`,target:focus,type:'record',reps:2},{label:`「${focus}」を約2秒伸ばす`,target:focus,type:'long',reps:2}],
  [{label:single?`「${focus}→${neighbor}」を区切ってから続ける`:`「${row.pair}」を区切ってから続ける`,target:null,type:'manual',reps:3}],
  [{label:`「${row.letters}」を続けて発音`,target:row.letters,type:'sequence',reps:1},{label:`短い単語「${row.word}」を発音`,target:null,type:'word',reps:2}]
 ];
 return {id,title:single?`「${letter}」の個別練習`:`${row.name}コース`,row,focus,steps:tasks};
}
root.PracticeMenu={rows,rowFor,build};
})(globalThis);
