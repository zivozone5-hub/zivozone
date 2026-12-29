const CACHE='zivozone-shell-v1230';
const APP_CODE=/\.(?:js|css)(?:\?.*)?$/i;
const HTML=/\.html(?:\?.*)?$/i;
const CONTENT=/\/data\/(?:health|stories)\//i;
const STORY_ROUTE=/^\/stories(?:\/|$)/i;
const SHARE_ROUTE=/^\/share(?:\/|$)/i;
const LEGAL_ROUTE=/^\/(?:privacy|terms)(?:\/|$)/i;
const SHELL=[
  '/',
  '/index.html',
  '/dist/styles/index.css?v=1230.283',
  '/dist/styles/core.css?v=1230.283',
  '/dist/styles/player-hub.css?v=1230.283',
  '/assets/icons/zivo-192.png',
  '/assets/icons/zivo-512.png',
  '/manifest.webmanifest'
];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).catch(err=>console.warn('ZIVOZONE cache install:',err)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('zivozone-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function networkFirst(request){
  try{const res=await fetch(request,{cache:'no-store'});if(res.ok){const c=await caches.open(CACHE);await c.put(request,res.clone())}return res}catch(_){return caches.match(request).then(hit=>hit||caches.match('/index.html'))}
}
async function cacheFirst(request){
  const hit=await caches.match(request);if(hit)return hit;
  try{const res=await fetch(request);if(res.ok){const c=await caches.open(CACHE);await c.put(request,res.clone())}return res}catch(_){return caches.match('/index.html')}
}
async function staleWhileRevalidate(request){
  const c=await caches.open(CACHE),hit=await c.match(request);
  const net=fetch(request).then(res=>{if(res.ok)c.put(request,res.clone());return res}).catch(()=>null);
  return hit||(await net)||new Response('',{status:504});
}
self.addEventListener('fetch',event=>{
  const u=new URL(event.request.url);if(event.request.method!=='GET'||u.origin!==location.origin)return;
  // Pages come from the network first, so returning visitors always get the published version.
  if(event.request.mode==='navigate'||HTML.test(u.pathname)||u.pathname==='/'){event.respondWith(networkFirst(event.request));return}
  // V1230.86 — every .js/.css URL on this site is version-stamped (?v=<release>) by release.py, so a
  // new release always means a new URL; the OLD url is simply never requested again. That makes
  // no-store+network-first on JS/CSS pure waste: it was forcing a full re-download of the ~1.6MB
  // bundle (and every CSS file) on every single page view, even for a returning visitor on the exact
  // same version. cacheFirst is safe here for the same reason index.html itself CAN'T use it (its own
  // URL never changes) — see the Cache-Control note in firebase.json for the matching HTTP-cache fix.
  if(APP_CODE.test(u.pathname)){event.respondWith(cacheFirst(event.request));return}
  if(CONTENT.test(u.pathname)){event.respondWith(staleWhileRevalidate(event.request));return}
  if(STORY_ROUTE.test(u.pathname)||SHARE_ROUTE.test(u.pathname)||LEGAL_ROUTE.test(u.pathname)){event.respondWith(networkFirst(event.request));return}
  if(u.pathname==='/stories'||u.pathname==='/health'||u.pathname==='/challenges'||u.pathname.startsWith('/health/')||u.pathname.startsWith('/challenges/')){event.respondWith(fetch(event.request).catch(()=>caches.match('/index.html')));return}
  event.respondWith(cacheFirst(event.request));
});
