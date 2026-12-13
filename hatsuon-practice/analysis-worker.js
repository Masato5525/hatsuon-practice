'use strict';
importScripts('./analysis-core.js','./pitch-core.js','./formant-core.js');
self.onmessage=async({data})=>{
 const progress=(base,scale)=>value=>self.postMessage({type:'progress',value:base+Math.round(value*scale)});
 try{
  const result=await BasicAnalysis.analyze(data.blob,data.options,progress(0,.4));
  result.pitch=await PitchAnalysis.analyze(data.blob,data.options,progress(40,.35));
  result.formants=await FormantAnalysis.analyze(data.blob,result,progress(75,.25));
  const arrays=[result.waveMin,result.waveMax,result.spectrum,result.rms,result.peaks,result.times,
   result.pitch.f0,result.pitch.strength,result.pitch.states,result.pitch.times,...result.formants.tracks,result.formants.states];
  self.postMessage({type:'result',result},arrays.map(a=>a.buffer));
 }catch(error){self.postMessage({type:'error',message:error.message||'分析できませんでした。'});}
};
