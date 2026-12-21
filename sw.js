// Change VERSION when publishing a new release.
const VERSION='hatsuon-v52-analysis-focus-u6';
const PREFIX='hatsuon-'+self.registration.scope+'-';
const CACHE=PREFIX+VERSION;
const MODEL_CACHE=PREFIX+'hubert-model-v1';
const ASSETS=['./analysis-focus.css?v=u6-1','./analysis-focus.js?v=u6-1','./hubert-ui.css?v=auto-1','./d2-evaluation-browser.js?v=d3-3-1','./hubert-ui.js?v=u6-1','./auto-analysis.js?v=u6-1','./hubert-worker.js','./phoneme-store.js?v=auto-1','./vendor/transformers.web.js','./models/air-air/japanese-hubert-base-phoneme-ctc-v4-ONNX/config.json','./models/air-air/japanese-hubert-base-phoneme-ctc-v4-ONNX/preprocessor_config.json','./models/air-air/japanese-hubert-base-phoneme-ctc-v4-ONNX/vocab.json','./','./index.html','./ui-shell.css?v=auto-1','./ui-shell.js?v=d4-7-1','./ui-learn.css?v=30','./ui-learn.js?v=d4-7-1','./ui-record.css?v=d4-7-1','./ui-record.js?v=r4-2','./ui-analysis.css?v=d4-7-1','./ui-analysis.js?v=u6-1','./ui-history.css?v=34','./ui-history.js?v=34','./articulation-animation.js','./recording-audio.js?v=31','./recording-store.js?v=auto-1','./practice-guide.css?v=21','./practice-guide.js?v=u6-1','./recording-ui.js?v=r4-1','./recording-worklet.js','./analysis-core.js','./analysis-worker.js','./pitch-core.js','./formant-core.js','./formant-core.js?v=r5-1','./live-ui.css?v=r5-1','./live-stability.js?v=r5-1','./live-feedback.js?v=r5-1','./live-ui.js?v=r5-1','./live-worker.js?v=r5-1','./vowel-map.css?v=22','./vowel-data.js','./vowel-compare.js?v=19','./sequence-core.js','./sequence-ui.js?v=u6-1','./vowel-pairs.js?v=18','./vowel-map.js?v=22','./analysis-ui.js?v=u6-1','./practice-course.css?v=d5-1','./practice-menu.js?v=d5-1','./practice-course.js?v=d5-1','./practice-live-mode.css?v=r4-2','./practice-live-mode.js?v=r4-2','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(a=>new Request(new URL(a,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE&&k!==MODEL_CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 if(req.url.startsWith(self.registration.scope)&&/\/(?:onnx\/model_q4\.onnx|vendor\/ort-wasm-simd-threaded(?:\.asyncify)?\.(?:mjs|wasm))$/.test(new URL(req.url).pathname)){
  e.respondWith(caches.open(MODEL_CACHE).then(async c=>{const hit=await c.match(req);if(hit)return hit;const response=await fetch(req);if(response.ok){try{await c.put(req,response.clone());}catch{}}return response;}));return;
 }
 const urls=ASSETS.map(a=>new URL(a,self.registration.scope).href);
 if(req.mode==='navigate'&&req.url.startsWith(self.registration.scope)){
  e.respondWith(fetch(req).then(r=>{if(!r.ok)throw Error('Navigation failed');const copy=r.clone();return caches.open(CACHE).then(c=>c.put(req,copy)).then(()=>r);}).catch(()=>caches.open(CACHE).then(async c=>(await c.match(req))||(await c.match('./index.html'))||Response.error())));return;
 }
 if(!urls.includes(req.url))return;
 e.respondWith(caches.open(CACHE).then(async c=>(await c.match(req))||fetch(req)));
});
