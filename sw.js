// Change VERSION when publishing a new release.
const VERSION='hatsuon-v27-live-hold';
const PREFIX='hatsuon-'+self.registration.scope+'-';
const CACHE=PREFIX+VERSION;
const ASSETS=['./','./index.html','./articulation-animation.js','./recording-audio.js','./recording-store.js','./practice-guide.css?v=21','./practice-guide.js?v=21','./recording-ui.js?v=15','./recording-worklet.js','./analysis-core.js','./analysis-worker.js','./pitch-core.js','./formant-core.js','./formant-core.js?v=23','./live-ui.css?v=27','./live-stability.js?v=26','./live-feedback.js?v=25','./live-ui.js?v=27','./live-worker.js?v=23','./vowel-map.css?v=22','./vowel-data.js','./vowel-compare.js?v=19','./sequence-core.js','./sequence-ui.js?v=15','./vowel-pairs.js?v=18','./vowel-map.js?v=22','./analysis-ui.js?v=15','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(a=>new Request(new URL(a,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const urls=ASSETS.map(a=>new URL(a,self.registration.scope).href);
 if(req.mode==='navigate'&&req.url.startsWith(self.registration.scope)){
  e.respondWith(fetch(req).then(r=>{if(!r.ok)throw Error('Navigation failed');const copy=r.clone();return caches.open(CACHE).then(c=>c.put(req,copy)).then(()=>r);}).catch(()=>caches.open(CACHE).then(async c=>(await c.match(req))||(await c.match('./index.html'))||Response.error())));return;
 }
 if(!urls.includes(req.url))return;
 e.respondWith(caches.open(CACHE).then(async c=>(await c.match(req))||fetch(req)));
});
