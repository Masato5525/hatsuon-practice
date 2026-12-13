// Experimental geometry in log-frequency space. No target label, score or diagnosis.
(function(root){
'use strict';
function compare(point,groups=root.VowelData){
 if(!point)return '比較する点を選んでください。';
 if(point.flags.length)return '参考値のため、近い母音は判定保留です。';
 const {f1,f2}=point;
 if(!(f1>0&&f2>f1))return '信頼できる測定値がありません。';
 const ranked=Object.entries(groups).map(([name,{points}])=>{
  const distances=points.map(([a,b])=>Math.hypot(Math.log(f1/a),Math.log(f2/b))).sort((a,b)=>a-b);
  return {name,d:distances[2]};
 }).sort((a,b)=>a.d-b.d);
 const [first,second]=ranked;
 // Require three nearby speakers. These are conservative display rules, not probabilities.
 if(first.d>.22)return '研究データから離れているため、近い母音は判定保留です。';
 if(second.d-first.d<.055){
  const close=ranked.filter(x=>x.d-first.d<.055).map(x=>'「'+x.name+'」').join('・');
  return close+'の候補が近く、1音に絞れません。';
 }
 return '響きが近い候補は「'+first.name+'」です。';
}
root.VowelCompare={compare};
})(globalThis);
