const C='foto3d-v2',CORE=['./','index.html','three.min.js','bust.js','lamp.js','manifest.webmanifest','icon-192.png','icon-512.png','archivo-400.woff2','archivo-600.woff2','archivo-800.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('foto3d-')&&n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
// Große Modelldateien aus dem Speicher, alles andere zuerst aus dem Netz
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 const net=()=>fetch(r).then(a=>{if(a.ok){const k=a.clone();e.waitUntil(caches.open(C).then(c=>c.put(r,k)))}return a}),old=()=>caches.open(C).then(c=>c.match(r,{ignoreSearch:true}));
 e.respondWith(/(_data|_bin|_loader|face_mesh|segmentation|three\.min)\.js$|\.woff2$/.test(u.pathname)?old().then(a=>a||net()):net().catch(()=>old().then(a=>a||Response.error())))});
