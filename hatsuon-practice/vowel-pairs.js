// Compare a learner's recordings, independently of the research samples.
(function(root){
'use strict';
const vowels=[...'あいうえお'];
function median(numbers){
 const sorted=numbers.slice().sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);
 return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
}
function summarize(session,history,version){
 const groups=vowels.map(target=>{
  const rows=[],seen=new Set();
  // Current selection first, then history (newest first), once per recording.
  for(const p of [...session,...history]){
   if(!p||p.target!==target||!version||p.version!==version||p.flags.length||
      !Number.isFinite(p.f1)||!Number.isFinite(p.f2)||p.f1<=0||p.f2<=p.f1||seen.has(p.id))continue;
   rows.push(p);seen.add(p.id);
   if(rows.length===5)break;
  }
  return {target,count:rows.length,current:rows.some(p=>session.includes(p)),
   f1:rows.length?median(rows.map(p=>p.f1)):null,f2:rows.length?median(rows.map(p=>p.f2)):null};
 });
 const usable=groups.filter(g=>g.count);
 const pairs=[];
 for(const [i,a] of usable.entries())for(const b of usable.slice(i+1)){
  const distance=Math.hypot(Math.log(a.f1/b.f1),Math.log(a.f2/b.f2));
  pairs.push({label:a.target+'・'+b.target,distance});
 }
 pairs.sort((a,b)=>a.distance-b.distance);
 return {groups,pairs};
}
root.VowelPairs={summarize};
})(globalThis);
