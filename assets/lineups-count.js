/* Visitor counting for the standalone lineup pages (they do not load the main app).
   Same consent keys and rules as core/events.js: nothing loads before the visitor accepts. */
(function(){
  'use strict';
  var ID='G-ZXW8LP39JY',KEY='zivozone_consent_v1',OUT='zivozone_ga4_opt_out_v1227';
  var ar=document.documentElement.lang!=='en';
  var T=ar?{l:'خصوصيتك.',x:'نستخدم تحليلات اختيارية لتحسين ZIVOZONE، ولا نفعّلها إلا بموافقتك.',p:'الخصوصية',y:'موافق',n:'رفض',s:'إعدادات الخصوصية'}
    :{l:'Your privacy.',x:'We use optional analytics to improve ZIVOZONE, and only turn them on with your consent.',p:'Privacy',y:'Accept',n:'Decline',s:'Privacy settings'};
  var loaded=false;
  function get(){try{var v=localStorage.getItem(KEY);if(v==='granted'||v==='denied')return v;if(localStorage.getItem(OUT)==='1')return'denied'}catch(e){}return null}
  function count(){
    window['ga-disable-'+ID]=false;
    if(loaded)return;loaded=true;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){window.dataLayer.push(arguments)};
    window.gtag('js',new Date());
    window.gtag('config',ID,{send_page_view:false,anonymize_ip:true,transport_type:'beacon'});
    window.gtag('event','page_view',{page_path:location.pathname,page_title:document.title.slice(0,150),page_location:location.origin+location.pathname+location.search});
    var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+ID;document.head.appendChild(s);
  }
  function clear(){
    window['ga-disable-'+ID]=true;
    document.cookie.split(';').forEach(function(c){var n=c.split('=')[0].trim();
      if(n==='_ga'||n.indexOf('_ga_')===0||n==='_gid')['','; domain='+location.hostname,'; domain=.'+location.hostname].forEach(function(d){document.cookie=n+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'+d})});
  }
  function set(v){
    try{localStorage.setItem(KEY,v);if(v==='granted')localStorage.removeItem(OUT);else localStorage.setItem(OUT,'1')}catch(e){}
    var b=document.getElementById('zv-consent');if(b)b.remove();
    if(v==='granted')count();else clear();
  }
  function ask(){
    if(document.getElementById('zv-consent'))return;
    var b=document.createElement('div');b.id='zv-consent';b.setAttribute('role','dialog');b.setAttribute('aria-label',T.l);
    b.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9999;max-width:720px;margin:0 auto;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:14px 16px;border-radius:16px;background:#0b1224;color:#e8eeff;border:1px solid rgba(53,220,255,.25);box-shadow:0 12px 40px rgba(0,0,0,.45);font-size:.95rem;line-height:1.6';
    b.innerHTML='<p style="margin:0;flex:1 1 260px;color:#e8eeff"><strong>'+T.l+'</strong> '+T.x+' <a href="/privacy/" style="color:#35dcff">'+T.p+'</a></p><div style="display:flex;gap:8px"><button type="button" data-v="denied">'+T.n+'</button><button type="button" data-v="granted">'+T.y+'</button></div>';
    Array.prototype.forEach.call(b.querySelectorAll('button'),function(k){var y=k.dataset.v==='granted';
      k.style.cssText='font:inherit;font-weight:700;min-height:44px;padding:8px 18px;border-radius:12px;cursor:pointer;border:1px solid #35dcff;'+(y?'background:#35dcff;color:#04121a':'background:transparent;color:#e8eeff');
      k.onclick=function(){set(k.dataset.v)}});
    document.body.appendChild(b);
  }
  var f=document.querySelector('footer');
  if(f){var k=document.createElement('button');k.type='button';k.textContent=T.s;k.style.cssText='font:inherit;color:var(--acc);background:none;border:0;padding:0 6px;text-decoration:underline;cursor:pointer';k.onclick=ask;f.appendChild(k)}
  var v=get();
  if(v==='granted')count();else if(v===null)ask();
})();
