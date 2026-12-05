const C='raysdompet-v24',A=['./','index.html','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u0=new URL(e.request.url);if(e.request.method==='POST'&&u0.searchParams.get('a')==='share'){e.respondWith((async()=>{const fd=await e.request.formData(),c=await caches.open('rd-share'),files=fd.getAll('media').filter(f=>f&&f.size);const meta={title:fd.get('title')||'',text:fd.get('text')||'',url:fd.get('url')||'',n:files.length,names:files.map(f=>f.name),types:files.map(f=>f.type)};await c.put('/_share/meta',new Response(JSON.stringify(meta),{headers:{'content-type':'application/json'}}));for(let i=0;i<files.length;i++)await c.put('/_share/f'+i,new Response(files[i]));return Response.redirect(new URL('./?a=share',self.registration.scope).href,303)})());return}
  const r=e.request,u=new URL(r.url);
  const own=u.origin===location.origin,font=/(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)$/.test(u.hostname);
  if(r.method!=='GET'||!(own||font))return;
  e.respondWith(fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp)).catch(()=>{})}return res}).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
