// Advisory text derived from acoustic proximity, never a diagnosis of articulation.
(function(root){
'use strict';
function describe(point,target='い',compare=root.VowelCompare.compare){
 if(!point)return '発音位置を測定できません。一定の声量でゆっくり発声してください。';
 const result=compare({...point,flags:[]});
 const name=result.match(/^響きが近い候補は「([あいうえお])」です。$/)?.[1];
 if(name===target)return '研究データでは選択中の「'+target+'」に近い候補です。今の位置を参考にしてください。発音の正しさは判定できません。';
 if(name)return '研究データでは「'+name+'」に近い候補です。選択中の「'+target+'」との位置の違いをマップで確認してください。発音の誤りとは限りません。';
 return '研究データとの比較は判定保留です。一定の声量でゆっくり発声し、点の動きを見てください。';
}
root.LiveFeedback={describe};
})(globalThis);
