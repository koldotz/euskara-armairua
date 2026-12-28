/* ── Euskara Armairua · service worker ──────────────────────────────────
   Cachea las páginas y datos del sitio para que funcione sin conexión
   (uso en clase). Estrategia: stale-while-revalidate para el mismo origen;
   las fuentes/CDN y Supabase van siempre a la red (fuera de scope).      */
var CACHE = 'armairua-v48';
var ASSETS = [
  'index.html', 'ikasgela.html', 'gramatika.html', 'glosario.html', 'geruzak.html',
  'a1.html', 'a2.html', 'b1.html', 'armairua-b1-ikasgaiak.js', 'armairua-b1-azterketa.js', 'armairua-b1-akademia.js',
  'kasuen-zuhaitza.html', 'eskemak.html', 'armairua-eskemak-motorra.js', 'nire-herria.html', 'nor-naiz.html', 'esaldi-eraikitzailea.html', 'kasuak-aurkezpena.html',
  'gramatika-sakonean.html', 'bakarka-hiztegia.html', 'bakarka-hiztegia.json', 'hitz-motorra.html', 'armairua-hitz-motorra.js', 'armairua-hitz-esaldiak.js',
  'bakarka-1-sintesia.html', 'bakarka-3-sintesia.html', 'bilduma.html',
  'buruko-neurona.html', 'armairua-buruko-neurona-data.js', 'armairua-buruko-neurona-motorra.js', 'armairua-buruko-neurona.js',
  'lan-mahaia.html', 'lan-mahaia/katalogoa.json', 'lan-mahaia-udazkena.html', 'armairua-testu-librea.js',
  'sarea-mintzatzen.html', 'armairua-sarea-mintzatzen-motorra.js', 'armairua-sarea-mintzatzen.js', 'armairua-pisuak.js',
  'jokoa.html', 'armairua-jokoa-data.js', 'armairua-orduak.js', 'armairua-jokoa-motorra.js', 'armairua-jokoa.js',
  'armairua-gramatika-data.js', 'armairua-glosario.js', 'armairua-export.js',
  'armairua-a1-plan.js', 'armairua-a1-data.js', 'armairua-esaldiak-data.js',
  'armairua-a1-mintzamena-data.js',
  'armairua-geruzak-betaurrekoak.js',
  'armairua-a2-ostalaritza-data.js',
  'armairua-cloud.js', 'config.js', 'armairua-libreta.js', 'armairua-libreta-a1.js',
  'armairua-akatsak.js', 'armairua-koadernoa-egiaztatu.js', 'armairua-hitza.js',
  'armairua-iturriak.js', 'armairua-koadernoa-iturriak.js', 'armairua-a1-arian-orria.js',
  'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return c.addAll(ASSETS.map(function(u){ return new Request(u, { cache: 'reload' }); }));
    }).then(function(){ return self.skipWaiting(); }).catch(function(){})
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(ks){
      // solo las versiones viejas de ESTE sitio: koldotz.github.io también aloja arian-a1
      // (mismo origen, mismas cachés), y su caché «koadernoa-…» no se toca
      return Promise.all(ks.map(function(k){ return k.indexOf('armairua-') === 0 && k !== CACHE ? caches.delete(k) : null; }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;   // CDN de fuentes, Supabase… → red normal
  if (/\.mp3$/.test(url.pathname)) return;           // los audios piden trozos (206), que no se pueden guardar en la caché

  e.respondWith(
    caches.match(req).then(function(cached){
      var net = fetch(req).then(function(res){
        if (res && res.ok && res.type === 'basic'){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return res;
      }).catch(function(){
        // sin red: cae al caché; si es una navegación sin caché, sirve la portada
        return cached || (req.mode === 'navigate' ? caches.match('index.html') : undefined);
      });
      return cached || net;
    })
  );
});
